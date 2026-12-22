/* ------------------------------------------------------------------ *
 * GPU renderer for photos with a dither grain (GrainImage).
 *
 * One hidden WebGL2 canvas for the whole page: each photo renders its
 * frame there at device pixels, then copies it to its own 2D canvas.
 *
 * Everything sits on the system grid (1px dots on a 2px grid, Bayer 8×8):
 *  - grain: the dot of each cell prints the photo in a few tones, the
 *    pixels between the dots stay the photo itself. Light by design.
 *  - density, 0 to 2: from 0 to 1 more and more dots appear, from 1 to 2
 *    the gaps between them fill until the photo is whole. An edge that
 *    dissolves and a photo that develops both move along that scale.
 * ------------------------------------------------------------------ */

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
uniform vec3 uShade;
uniform float uGround;
uniform float uT;
out vec4 outColor;

const int B4[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
const int Q[4] = int[4](0, 2, 3, 1);
const float TONES = 4.0;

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
/* One grade for every photo: more contrast, richer colour, shadows pulled to the same deep tone. */
vec3 grade(vec3 c) {
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.45);
  float l = luma(c);
  c = clamp(mix(vec3(l), c, 1.14), 0.0, 1.0);
  return mix(c, max(c, uShade), 0.7 * (1.0 - smoothstep(0.0, 0.3, l)));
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
    float hold = abs(luma(textureLod(uPhoto, cover(mid), uLod + 3.5).rgb) - uGround);
    float n = fbm(mid * 0.011 + vec2(uT * 0.03, -uT * 0.02));
    float ragged = (n - 0.5) * 1.5 + (hold - 0.5) * 0.9;
    density = min(density, e * 2.7 - 0.35 + ragged * (1.0 - smoothstep(0.75, 1.0, e)) * smoothstep(0.0, 0.2, e));
    // The colours of the photo are drawn out towards the edge, like a trail.
    pull = -uDir * (1.0 - smoothstep(0.2, 1.4, density)) * uReach * uSize * 0.22;
  }

  vec3 photo = grade(textureLod(uPhoto, cover(px + pull), max(0.0, uLod - 1.0)).rgb);
  vec3 tone = grade(textureLod(uPhoto, cover(mid + pull), uLod).rgb);
  vec3 print = floor(tone * TONES + b) / TONES;
  vec3 col = isDot ? mix(photo, print, uGrain) : photo;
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
  "uGrain", "uDensity", "uDir", "uReach", "uShade", "uGround", "uT",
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
  /** 0 = the photo alone, 1 = every dot fully printed. */
  grain: number;
  /** 0 = nothing, 1 = every dot, 2 = the whole photo. */
  density: number;
  dissolve: GrainEdge;
  /** Share of the box the dissolving edge takes. */
  reach: number;
  /** Point of the photo kept in view when it is cropped, 0–1. */
  focus: [number, number];
  /** Tone the shadows are pulled to, 0–1 RGB. */
  shade: [number, number, number];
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
  const scale = Math.max(f.w / iw, f.h / ih); // object-fit: cover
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
  gl.uniform3f(loc.uShade, ...f.shade);
  gl.uniform1f(loc.uGround, f.ground);
  gl.uniform1f(loc.uT, f.t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(canvas, 0, 0, W, H, 0, 0, W, H);
  return true;
}
