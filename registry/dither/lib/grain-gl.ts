/* ------------------------------------------------------------------ *
 * GPU renderer that turns a photo into an abstract image (GrainImage).
 *
 * One hidden WebGL2 canvas for the whole page: each image renders its
 * frame there at device pixels, then copies it to its own 2D canvas.
 *
 *  1. The photo is melted: a wide blur and a slow warp leave the shapes.
 *  2. Its colours are replaced. The photo only says "ground" or "shape":
 *     its main colour axis (see grain-stats.ts) becomes one value, read
 *     through the five inks of a palette.
 *  3. The grain sits on the system grid (1px dots on a 2px grid, Bayer
 *     8×8): dots read a little further or shorter in the palette, so the
 *     colours meet in dots.
 *  4. The weave: part of the shape is set in small pixel glyphs, on an
 *     8px grid, heavier where the shape is stronger.
 *
 * Density, 0 to 2: from 0 to 1 more and more dots appear, from 1 to 2
 * the gaps between them fill until the image is whole. An edge that
 * dissolves and an image that develops both move along that scale.
 * ------------------------------------------------------------------ */

import { readStats } from "@/registry/dither/lib/grain-stats";

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uPhoto;
uniform vec2 uSize;    // css px
uniform vec2 uOrigin;  // device px, bottom-left of the viewport
uniform float uH;      // device px
uniform float uDpr;
uniform float uCell;
uniform float uDot;
uniform vec2 uCover;   // share of the photo shown on each axis
uniform vec2 uFocus;
uniform float uLod;
uniform float uGrain;
uniform float uDensity;
uniform vec2 uDir;     // towards the edge that dissolves, 0 = none
uniform float uReach;
uniform float uGround;
uniform float uMelt;   // blur radius, css px
uniform float uWarp;   // css px
uniform vec3 uMean;    // the photo's average colour
uniform vec3 uAxis;    // its main colour axis, from the ground to the shapes
uniform vec3 uAxis2;
uniform vec3 uRange;   // where the axis starts, crosses into the shape, ends
uniform float uSpread;
uniform vec3 uInks[5]; // ground, second ground, edge, core, light
uniform vec2 uWeave;   // from, to: share of the width
uniform float uT;
out vec4 outColor;

const int B4[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
const int Q[4] = int[4](0, 2, 3, 1);
const float WEAVE = 8.0;
// Pixel glyphs, 5×5, from light to heavy: dot, plus, ring, cross with an open centre, block.
const int GLYPHS[5] = int[5](4096, 145536, 469440, 4353156, 33408895);

float bayer8(ivec2 c) {
  int x = c.x & 7, y = c.y & 7;
  return (4.0 * float(B4[(y & 3) * 4 + (x & 3)]) + float(Q[(y >> 2) * 2 + (x >> 2)]) + 0.5) / 64.0;
}
float hash(ivec2 c) {
  uint h = uint(c.x) * 374761393u + uint(c.y) * 668265263u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return float(h ^ (h >> 16u)) / 4294967296.0;
}
float vnoise(vec2 v) {
  ivec2 i = ivec2(floor(v));
  vec2 f = fract(v);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + ivec2(1, 0)), f.x), mix(hash(i + ivec2(0, 1)), hash(i + ivec2(1, 1)), f.x), f.y);
}
float fbm(vec2 v) { return (vnoise(v) * 4.0 + vnoise(v * 2.03 + 7.0) * 2.0 + vnoise(v * 4.1 + 19.0)) / 7.0; }
float luma(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }

vec2 cover(vec2 px) { return uFocus * (1.0 - uCover) + (px / uSize) * uCover; }

/* The photo, melted: only large soft shapes are left. */
vec3 melt(vec2 px) {
  vec2 q = px / max(uSize.x, uSize.y) * 3.2;
  px += (vec2(fbm(q + 3.0 + uT * 0.02), fbm(q + 41.0 - uT * 0.02)) - 0.5) * 2.0 * uWarp;
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 28; i++) {
    float k = (float(i) + 0.5) / 28.0;
    float a = float(i) * 2.399963;
    float w = exp(-2.2 * k);
    sum += w * textureLod(uPhoto, cover(px + sqrt(k) * uMelt * vec2(cos(a), sin(a))), uLod + log2(max(1.0, uMelt * 0.22))).rgb;
    total += w;
  }
  return sum / total;
}
/* x: 0 = ground, 1 = heart of the shape. y: second colour of the ground. */
vec2 read(vec2 px) {
  vec3 c = melt(px) - uMean;
  float a = dot(c, uAxis);
  float x = a < uRange.y ? 0.42 * (a - uRange.x) / (uRange.y - uRange.x) : 0.42 + 0.58 * (a - uRange.y) / (uRange.z - uRange.y);
  float y = 0.5 + dot(c, uAxis2) / uSpread * 0.35 + (fbm(px / max(uSize.x, uSize.y) * 1.7 + 11.0) - 0.5) * 1.1;
  return vec2(x, y);
}
/* Mixed in linear light, so two inks never meet in grey. */
vec3 blend(vec3 a, vec3 b, float t) { return sqrt(mix(a * a, b * b, clamp(t, 0.0, 1.0))); }
vec3 ink(vec2 f) {
  vec3 c = blend(uInks[0], uInks[1], smoothstep(0.25, 0.95, f.y));
  c = blend(c, uInks[2], smoothstep(0.24, 0.56, f.x));
  c = blend(c, uInks[3], smoothstep(0.5, 0.86, f.x));
  return blend(c, uInks[4], smoothstep(0.8, 1.12, f.x) * 0.85);
}

void main() {
  vec2 dev = vec2(gl_FragCoord.x - uOrigin.x, uH - (gl_FragCoord.y - uOrigin.y));
  vec2 px = dev / uDpr;
  ivec2 cell = ivec2(floor(px / uCell));
  vec2 mid = (vec2(cell) + 0.5) * uCell;
  vec2 inside = px - vec2(cell) * uCell;
  float pad = (uCell - uDot) * 0.5;
  // Snapped to device pixels, so every dot is as sharp as the next.
  bool isDot = all(greaterThanEqual(floor(inside * uDpr), vec2(floor(pad * uDpr)))) && all(lessThan(floor(inside * uDpr), vec2(floor(pad * uDpr) + floor(uDot * uDpr + 0.5))));
  float b = bayer8(cell);

  float density = uDensity;
  vec2 pull = vec2(0.0);
  if (uDir != vec2(0.0)) {
    // 0 on the edge that dissolves, 1 where the photo is whole.
    vec2 s = mid / uSize;
    float along = uDir.x != 0.0 ? (uDir.x > 0.0 ? 1.0 - s.x : s.x) : (uDir.y > 0.0 ? 1.0 - s.y : s.y);
    float e = clamp(along / uReach, 0.0, 1.0);
    // Shapes that stand out from the page hold on longer than the rest.
    float hold = abs(luma(ink(read(mid))) - uGround);
    float n = fbm(mid * 0.011 + vec2(uT * 0.03, -uT * 0.02));
    float ragged = (n - 0.5) * 1.5 + (hold - 0.5) * 0.9;
    density = min(density, e * 2.7 - 0.35 + ragged * (1.0 - smoothstep(0.75, 1.0, e)) * smoothstep(0.0, 0.2, e));
    // The colours of the photo are drawn out towards the edge, like a trail.
    pull = -uDir * (1.0 - smoothstep(0.2, 1.4, density)) * uReach * uSize * 0.22;
  }

  vec2 f = read(mid + pull);
  // Two grains: the dot of the grid, ordered, and a finer noise on every pixel.
  float fine = hash(ivec2(floor(px)) + 911) - 0.5;
  float shift = isDot ? (b - 0.5) * 0.3 : 0.0;
  vec3 col = ink(f + vec2(shift + fine * 0.12, shift * 1.4 + fine * 0.3) * uGrain);
  col *= 1.0 + (isDot ? (b - 0.5) * 0.16 : 0.0) * uGrain + fine * 0.14 * uGrain;

  if (uWeave.y > uWeave.x) {
    vec2 box = floor(px / WEAVE);
    vec2 at = (box + 0.5) * WEAVE;
    // Straight sides on the grid, a ragged top and bottom.
    float across = at.x / uSize.x;
    vec2 g = read(at);
    float weight = (g.x - 0.44) * 2.3 + (hash(ivec2(box) + 77) - 0.5) * 0.5 + (fbm(box * 0.16) - 0.5) * 1.3;
    if (across > uWeave.x && across < uWeave.y && g.x > 0.42 && weight > 0.0) {
      ivec2 bit = ivec2(floor(px - box * WEAVE)) - 1;
      int glyph = GLYPHS[clamp(int(weight * 5.0), 0, 4)];
      if (all(greaterThanEqual(bit, ivec2(0))) && all(lessThan(bit, ivec2(5))) && ((glyph >> (bit.y * 5 + bit.x)) & 1) == 1)
        col = blend(col, uInks[4], 0.9);
    }
  }
  // Dots on their own lose their colour: it is raised, and on a light page near-black ones take the hue they hide.
  float alone = 1.0 - smoothstep(0.6, 1.9, density);
  col = clamp(mix(vec3(luma(col)), col, 1.0 + alone * 0.6), 0.0, 1.0);
  float top = max(col.r, max(col.g, col.b));
  float low = min(col.r, min(col.g, col.b));
  vec3 hue = clamp((col - low * 0.6) * (0.55 / max(0.06, top - low * 0.6)), 0.0, 1.0);
  col = mix(col, max(col, hue), alone * uGround * (1.0 - smoothstep(0.25, 0.6, top)));

  // The gaps fill pixel by pixel, not cell by cell.
  ivec2 gap = ivec2(floor(inside / uDot));
  bool lit = isDot ? b < density : bayer8(cell + gap * ivec2(3, 5)) < density - 1.0;
  outColor = lit ? vec4(col, 1.0) : vec4(0.0);
}`;

const UNIFORMS = [
  "uPhoto", "uSize", "uOrigin", "uH", "uDpr", "uCell", "uDot", "uCover", "uFocus", "uLod",
  "uGrain", "uDensity", "uDir", "uReach", "uGround", "uT",
  "uMelt", "uWarp", "uMean", "uAxis", "uAxis2", "uRange", "uSpread", "uInks", "uWeave",
] as const;

type Loc = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
type State = { gl: WebGL2RenderingContext; canvas: HTMLCanvasElement; loc: Loc; textures: WeakMap<HTMLImageElement, WebGLTexture> };

let state: State | null | false = null; // null = not tried, false = unavailable

function init(): State | false {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) return false;
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const loc = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(prog, n)])) as Loc;
    // A lost context starts over on the next frame, with new textures.
    canvas.addEventListener("webglcontextlost", () => {
      state = null;
    });
    return { gl, canvas, loc, textures: new WeakMap() };
  } catch {
    return false;
  }
}

function texture(s: State, img: HTMLImageElement) {
  const { gl } = s;
  const hit = s.textures.get(img);
  if (hit) {
    gl.bindTexture(gl.TEXTURE_2D, hit);
    return;
  }
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  s.textures.set(img, tex);
}

/** Frees a photo's texture. */
export function releaseGrain(img: HTMLImageElement) {
  if (!state) return;
  const tex = state.textures.get(img);
  if (tex) state.gl.deleteTexture(tex);
  state.textures.delete(img);
}

export type RGB = readonly [number, number, number];
export type GrainEdge = "none" | "top" | "right" | "bottom" | "left";

const DIRECTIONS: Record<GrainEdge, [number, number]> = { none: [0, 0], top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };

export interface GrainFrame {
  img: HTMLImageElement;
  /** CSS size. */
  w: number;
  h: number;
  dpr: number;
  cell: number;
  dot: number;
  /** Strength of the grain, 0–1. */
  grain: number;
  /** 0 = nothing, 1 = every dot, 2 = the whole image. */
  density: number;
  dissolve: GrainEdge;
  /** Share of the box the dissolving edge takes. */
  reach: number;
  /** Point of the photo kept in view when it is cropped, 0–1. */
  focus: [number, number];
  /** 1 = the photo just covers its box. */
  zoom: number;
  /** How far the photo is melted, 0–1. */
  melt: number;
  /** Ground, second ground, edge, core, light: 0–1 RGB. */
  inks: readonly RGB[];
  /** Part of the width where the shape is set in glyphs. */
  weave: readonly [number, number] | null;
  /** Luminance of the page behind, 0–1. */
  ground: number;
  t: number;
}

/** Draws one frame into `ctx` (sized w × h × dpr). False when WebGL2 is missing: show the plain photo. */
export function renderGrain(ctx: CanvasRenderingContext2D, f: GrainFrame): boolean {
  if (state === null) state = init();
  if (!state) return false;
  const { gl, canvas, loc } = state;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  if (canvas.width < W || canvas.height < H) {
    canvas.width = Math.max(canvas.width, W);
    canvas.height = Math.max(canvas.height, H);
  }
  const y0 = canvas.height - H;
  gl.viewport(0, y0, W, H);
  texture(state, f.img);
  const iw = f.img.naturalWidth, ih = f.img.naturalHeight;
  const scale = Math.max(f.w / iw, f.h / ih) * f.zoom; // object-fit: cover
  gl.uniform1i(loc.uPhoto, 0);
  gl.uniform2f(loc.uSize, f.w, f.h);
  gl.uniform2f(loc.uOrigin, 0, y0);
  gl.uniform1f(loc.uH, H);
  gl.uniform1f(loc.uDpr, f.dpr);
  gl.uniform1f(loc.uCell, f.cell);
  gl.uniform1f(loc.uDot, f.dot);
  gl.uniform2f(loc.uCover, f.w / (iw * scale), f.h / (ih * scale));
  gl.uniform2f(loc.uFocus, f.focus[0], f.focus[1]);
  gl.uniform1f(loc.uLod, Math.max(0, Math.log2(f.cell / scale)));
  gl.uniform1f(loc.uGrain, f.grain);
  gl.uniform1f(loc.uDensity, f.density);
  gl.uniform2f(loc.uDir, ...DIRECTIONS[f.dissolve]);
  gl.uniform1f(loc.uReach, Math.max(0.01, f.reach));
  const stats = readStats(f.img, f.focus, f.zoom);
  const side = Math.min(f.w, f.h);
  gl.uniform1f(loc.uMelt, 2 + f.melt * side * 0.09);
  gl.uniform1f(loc.uWarp, f.melt * side * 0.07);
  gl.uniform3f(loc.uMean, ...stats.mean);
  gl.uniform3f(loc.uAxis, ...stats.axis);
  gl.uniform3f(loc.uAxis2, ...stats.axis2);
  gl.uniform3f(loc.uRange, ...stats.range);
  gl.uniform1f(loc.uSpread, stats.spread);
  gl.uniform3fv(loc.uInks, f.inks.flat());
  gl.uniform2f(loc.uWeave, ...(f.weave ?? ([0, 0] as const)));
  gl.uniform1f(loc.uGround, f.ground);
  gl.uniform1f(loc.uT, f.t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(canvas, 0, 0, W, H, 0, 0, W, H);
  return true;
}
