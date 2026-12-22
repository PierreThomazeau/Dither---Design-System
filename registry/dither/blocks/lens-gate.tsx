"use client";

import * as React from "react";

import { motionFactor } from "@/registry/dither/lib/moments";
import { BAYER4, clamp, easeInOut, easeOut, lerp, seg, slowFactor, toRgb } from "@/registry/dither/lib/pixel-shape";
import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * Lens Gate: the opening of a sign-in screen.
 *
 * A horizon in dither, a wordmark, and a glass lens resting on the
 * crest. Pull the lens up (or press it): it magnifies what it passes
 * over, the wordmark thins out to dots, the edge of the horizon takes
 * the chart colours. Let go high enough and the lens turns solid and
 * grows into the card (`children`); let go too early and it falls back.
 * Density tells how close the page is to opening.
 *
 * One WebGL2 fragment shader draws the scene in device pixels, on the
 * system grid (1px dot, 2px cell, Bayer 4×4). It renders only while
 * something moves: at rest, and once open, nothing runs. Without WebGL2
 * the card is simply there.
 * ------------------------------------------------------------------ */

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uSize;     // css px
uniform float uDpr;
uniform vec4 uDome;     // centre x, y, radius, visible height
uniform float uTurn;    // the skin rolls a little as the lens moves
uniform vec4 uLens;     // centre x, y, half width, half height
uniform float uCorner;
uniform float uLensOn;
uniform float uPull;    // 0 at rest, 1 when letting go opens
uniform float uGrain;   // speed of the lens: its edge breaks into pixels
uniform float uSolid;   // the lens turns into the card
uniform float uText;    // how much of the wordmark is left
uniform vec4 uTextBox;
uniform sampler2D uTextTex;
uniform sampler2D uPhotoTex;
uniform float uPhoto;    // width / height of the photo, 0 without one
uniform float uBayer[16];
uniform vec3 uInk, uSurface, uShell;
uniform vec3 uC1, uC2, uC3, uC4;
out vec4 outColor;

float bayer(vec2 c) { ivec2 i = ivec2(c) & 3; return uBayer[i.y * 4 + i.x]; }
float hash(vec2 c) {
  uvec2 q = uvec2(ivec2(c));
  uint h = q.x * 374761393u + q.y * 668265263u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return float(h ^ (h >> 16u)) / 4294967296.0;
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float skin(vec2 p) { return vnoise(p) * 0.65 + vnoise(p * 2.1 + 17.0) * 0.35; }

vec3 ramp(float i) {
  if (i < 1.0) return mix(uC2, vec3(0.0), 0.5);
  if (i < 2.0) return uC2;
  if (i < 3.0) return mix(uC2, uC3, 0.5);
  if (i < 4.0) return uC3;
  return mix(uC3, vec3(1.0), 0.6);
}
// Cold on the left, warm on the right, violet between; dithered, never blended.
vec3 edgeColor(float x, float th) {
  float k = clamp(x, 0.0, 1.0) * 2.0;
  return k + th < 1.0 ? uC1 : (k + th < 2.0 ? uC3 : uC4);
}

// What is on the page at \`s\`. \`cell\` / \`isDot\` belong to the screen, so magnified content keeps the system dot.
// \`grain\` 1 = through the dither, 0 = clean (what the lens shows of a photo).
vec4 scene(vec2 s, vec2 cell, bool isDot, float th, float grain) {
  vec2 q = s - uDome.xy;
  float d = length(q) - uDome.z;
  float side = 0.5 + 0.5 * q.x / min(uDome.z, uSize.x * 0.5);
  if (d < 0.0) {
    if (uPhoto > 0.0) {
      // The photo wraps around the horizon: across along the curve, down from the crest.
      // On wide screens it stops growing and continues mirrored, or the subject loses its scale.
      float span = min(uSize.x * 1.04, 820.0);
      float along = atan(q.x, -q.y) * uDome.z + uTurn * 40.0;
      vec3 c = texture(uPhotoTex, vec2(0.5 + along / span, (-d) / span * uPhoto)).rgb;
      float deep = clamp(-d / uDome.w, 0.0, 1.0);
      c *= mix(1.12 + 0.2 * uPull, 0.2, smoothstep(0.25, 1.0, deep));
      // A shade under the hint, so white text reads on any photo.
      vec2 hint = (s - vec2(uSize.x * 0.5, uSize.y - 42.0)) / vec2(170.0, 58.0);
      c *= 1.0 - 0.72 * exp(-dot(hint, hint)) * (1.0 - uSolid) * uLensOn;
      c *= 1.0 - 0.3 * pow(abs(side * 2.0 - 1.0), 3.0);
      float lit = exp(d / (9.0 + 20.0 * uPull)) * (0.5 + 0.4 * uPull);
      if (lit > th * 1.05) return vec4(edgeColor(side, bayer(cell.yx + 1.0)), 1.0);
      // The grain (same recipe as every photo of the system): only the dot of each cell prints the
      // colour in five steps, half mixed; between the dots the photo stays as it is.
      vec3 steps = floor(clamp(c, 0.0, 1.0) * 5.0 + th) / 5.0;
      steps += 0.1 * step(th, dot(c, vec3(0.3, 0.6, 0.1)) * 1.4);
      return vec4(clamp(mix(c, steps, isDot ? 0.5 * grain : 0.0), 0.0, 1.0), 1.0);
    }
    vec3 n = vec3(q / uDome.z, 0.0);
    n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy)));
    vec2 t = n.xy / (1.0 + n.z) * uDome.z / 7.0 + vec2(uTurn, 0.0);
    float bump = (skin(t + vec2(0.35, 0.45)) - skin(t - vec2(0.35, 0.45))) * 1.5;
    float depth = clamp(-d / uDome.w, 0.0, 1.0);
    float glow = exp(-length(s - uLens.xy) / 190.0) * (0.1 + 0.3 * uPull) * uLensOn;
    float v = 0.86 - 1.0 * pow(depth, 0.55) + bump * (0.75 - 0.65 * depth) + glow;
    v -= 0.28 * pow(abs(side * 2.0 - 1.0), 2.0);
    float i = floor(clamp(v, 0.0, 0.999) * 4.0 + th);
    // The lit rim of the horizon.
    float rim = exp(d / (7.0 + 16.0 * uPull)) * (0.55 + 0.45 * uPull);
    if (rim > th * 1.05) return vec4(edgeColor(side, bayer(cell.yx + 1.0)), 1.0);
    if (isDot && fract(clamp(v, 0.0, 0.999) * 4.0) > th * 0.8) i += 1.0;
    return vec4(ramp(i), 1.0);
  }
  vec4 c = vec4(0.0);
  float air = exp(-d / (12.0 + 60.0 * uPull)) * (0.3 + 0.45 * uPull);
  if (isDot && air > th) c = vec4(edgeColor(side, bayer(cell.yx + 1.0)), 1.0);
  vec2 uv = (s - uTextBox.xy) / uTextBox.zw;
  if (uText > 0.0 && all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)))) {
    float a = texture(uTextTex, uv).a;
    if (uText < 1.0) a *= step(bayer(floor(gl_FragCoord.xy / uDpr)) * 0.75 + hash(floor(s / 3.0)) * 0.25, uText);
    c = mix(c, vec4(uInk, 1.0), a);
  }
  return c;
}

float sdBox(vec2 p, vec2 h, float r) {
  vec2 q = abs(p) - (h - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 dev = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y);
  vec2 p = dev / uDpr;
  vec2 px = floor(p);
  vec2 cell = floor(px * 0.5);
  bool isDot = mod(px.x, 2.0) < 0.5 && mod(px.y, 2.0) < 0.5;
  float th = bayer(cell);

  if (uLensOn < 0.5) { outColor = scene(p, cell, isDot, th, 1.0); return; }

  vec2 lp = p - uLens.xy;
  float sd = sdBox(lp, uLens.zw, uCorner);
  float fine = bayer(px);
  float inside = clamp(0.5 - sd * uDpr, 0.0, 1.0);
  if (uGrain > 0.02 && abs(sd) < 14.0) {
    vec2 mid = px + 0.5 - uLens.xy;
    float e = sdBox(mid, uLens.zw, uCorner) + (hash(px) - 0.5) * 6.0 * uGrain;
    inside = 0.5 - e / (1.0 + 7.0 * uGrain) > fine ? 1.0 : 0.0;
  }

  // Outside: the page, and the lens's own colour in the air around it.
  vec4 page = vec4(0.0);
  vec2 dir = lp / max(1.0, length(lp));
  float turn = 0.5 + 0.5 * dir.x;
  if (inside < 1.0) {
    page = scene(p, cell, isDot, th, 1.0);
    float halo = exp(-max(sd, 0.0) / (5.0 + 13.0 * uPull)) * (0.25 + 0.6 * uPull) * (1.0 - uSolid);
    if (isDot && halo > th) page = vec4(edgeColor(turn, bayer(cell.yx + 1.0)), 1.0);
  }
  if (inside <= 0.0) { outColor = page; return; }

  // Inside: a glass ball. Magnified in the middle, the surroundings folded in at the rim.
  float u = clamp(1.0 + sd / min(uLens.z, uLens.w), 0.0, 1.0);
  float bend = mix(0.52 + 1.75 * pow(u, 5.0), 1.0, uSolid);
  vec4 seen = scene(uLens.xy + lp * bend, cell, isDot, th, 0.0);
  vec3 glass = mix(uSurface, seen.rgb, seen.a);
  // Light caught by the edge, up and to the left, and the chart colours opposite it.
  float catchLight = pow(u, 9.0) * clamp(-0.2 - dir.x * 0.55 - dir.y * 0.85, 0.0, 1.0);
  if (catchLight > th) glass = mix(uSurface, vec3(1.0), 0.6);
  float fringe = pow(u, 14.0) * (0.25 + 0.6 * uPull) * (1.0 - uSolid);
  if (fringe > bayer(cell + 2.0)) glass = edgeColor(turn, bayer(cell.yx));
  if (uSolid > 0.0 && uSolid * 1.05 > th) glass = uShell;
  // One crisp contour.
  float line = clamp(1.4 - abs(sd + 0.8) * 1.2, 0.0, 1.0) * (1.0 - uGrain) * (1.0 - uSolid);
  glass = mix(glass, uSurface, line * 0.9);
  outColor = mix(page, vec4(glass, 1.0), inside);
}`;

type Colors = Record<"uInk" | "uSurface" | "uShell" | "uC1" | "uC2" | "uC3" | "uC4", string>;
const COLORS: Colors = {
  uInk: "--foreground",
  uSurface: "--surface",
  uShell: "--background-muted",
  uC1: "--chart-1",
  uC2: "--chart-2",
  uC3: "--chart-3",
  uC4: "--chart-4",
};

function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      if (process.env.NODE_ENV !== "production") console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  // Unit 0: the wordmark. Unit 1: the photo.
  const textures = [0, 1].map((unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT],
      [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return texture;
  });
  const cache = new Map<string, WebGLUniformLocation | null>();
  const loc = (name: string) => {
    if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
    return cache.get(name)!;
  };
  gl.uniform1fv(loc("uBayer"), BAYER4);
  gl.uniform1i(loc("uTextTex"), 0);
  gl.uniform1i(loc("uPhotoTex"), 1);
  return {
    f: (name: string, ...v: number[]) => {
      if (v.length === 1) gl.uniform1f(loc(name), v[0]);
      else if (v.length === 2) gl.uniform2f(loc(name), v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(loc(name), v[0], v[1], v[2]);
      else gl.uniform4f(loc(name), v[0], v[1], v[2], v[3]);
    },
    texture: (unit: 0 | 1, source: HTMLCanvasElement | HTMLImageElement) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    },
    draw: () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose: () => {
      for (const t of textures) gl.deleteTexture(t);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    },
  };
}

/** The wordmark as a texture, in the exact font of its (transparent) DOM element. */
function paintText(el: HTMLElement, dpr: number) {
  const cs = getComputedStyle(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";
  ctx.fillText(el.textContent ?? "", w / 2, h / 2);
  return canvas;
}

async function loadImage(src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  return img;
}

const OPEN_MS = 1000;
const ENTER_MS = 900;
/** Share of the opening after which the card starts to show. */
const REVEAL_AT = 0.86;

export interface LensGateProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** The wordmark in the middle of the closed gate. */
  brand: string;
  /** What to do, on the horizon. Also names the lens for screen readers. */
  hint?: string;
  /** Replaces the hint once letting go would open. */
  releaseHint?: string;
  /**
   * A photo for the horizon (same origin or CORS). Outside the lens it shows through the dither, inside it is clean.
   * Without one, the horizon is drawn in the chart colours.
   */
  image?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The card the lens becomes. Give it `rounded-surface`: the lens grows into its box. */
  children: React.ReactNode;
}

/** A sign-in opening: pull the lens up from the horizon, it becomes the card. Fills its box. */
function LensGate({
  brand,
  hint = "Pull up to sign in",
  releaseHint = "Let go to sign in",
  image,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  children,
  ...props
}: LensGateProps) {
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  // The card shows once the lens has reached its box, not as soon as the gate opens.
  const [revealed, setRevealed] = React.useState(open);
  const [ready, setReady] = React.useState(false);
  const [armed, setArmed] = React.useState(false);

  const rootRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const brandRef = React.useRef<HTMLParagraphElement>(null);
  const lensRef = React.useRef<HTMLButtonElement>(null);
  const cardRef = React.useRef<HTMLDivElement>(null);
  const engine = React.useRef<{ setOpen: (open: boolean) => void } | null>(null);
  const initialOpen = React.useRef(open);
  const focusCard = React.useRef<"field" | "card" | null>(null);

  const changeOpen = React.useEffectEvent((next: boolean) => {
    setOpenState(next);
    onOpenChange?.(next);
  });

  React.useEffect(() => {
    const root = rootRef.current!, canvas = canvasRef.current!, brandEl = brandRef.current!, lensEl = lensRef.current!;
    const gl = createRenderer(canvas);
    if (!gl) {
      engine.current = { setOpen: setRevealed };
      setRevealed(true);
      changeOpen(true);
      return;
    }

    let W = 0, H = 0, dpr = 1, R = 84, crest = 230, domeR = 800, threshold = 150;
    let raf = 0, last = 0;
    let phase: "enter" | "rest" | "drag" | "open" | "done" = initialOpen.current ? "done" : "enter";
    let clock = 0;
    let hover = 0;
    // The lens: position relative to its place on the crest, and its speed.
    let x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0;
    let grab = { id: -1, x: 0, y: 0, moved: 0 };
    let from = { x: 0, y: 0, pull: 0 };
    let card = { x: 0, y: 0, w: 1, h: 1, r: 32 };
    let isArmed = false;

    const homeY = () => H - crest;
    const pullNow = () => clamp(-y / threshold);

    const measure = () => {
      const r = root.getBoundingClientRect();
      W = r.width;
      H = r.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      R = clamp(Math.min(W, H) * 0.15, 64, 124);
      crest = clamp(H * 0.27, 150, 270);
      domeR = clamp(W * 0.72, 320, 1150);
      threshold = clamp(H * 0.2, 90, 170);
      gl.texture(0, paintText(brandEl, dpr));
      const b = brandEl.getBoundingClientRect();
      gl.f("uTextBox", b.left - r.left, b.top - r.top, b.width, b.height);
      gl.f("uSize", W, H);
      gl.f("uDpr", dpr);
      lensEl.style.width = lensEl.style.height = `${R * 2}px`;
    };
    const measureCard = () => {
      const el = cardRef.current!.firstElementChild ?? cardRef.current!;
      const r = root.getBoundingClientRect(), b = el.getBoundingClientRect();
      card = { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2, w: b.width, h: b.height, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
    };
    const theme = () => {
      for (const [name, token] of Object.entries(COLORS)) {
        const [r, g, b] = toRgb(token, root);
        gl.f(name, r / 255, g / 255, b / 255);
      }
    };

    const draw = () => {
      let lx = W / 2 + x, ly = homeY() + y, hw = R, hh = R, corner = R;
      let pull = pullNow(), solid = 0, text = 1 - pull * 0.8, rise = 1, low = 0;
      let grain = clamp((Math.hypot(vx, vy) - 260) / 1400) * 0.7;
      if (phase === "enter") {
        // The horizon comes up, then the lens, like something dawning.
        const k = clock / ENTER_MS;
        rise = easeOut(seg(k, 0, 0.8));
        text = seg(k, 0.25, 1);
        ly += (1 - easeOut(seg(k, 0.15, 1))) * R * 1.6;
      } else if (phase === "open") {
        const k = clock / OPEN_MS;
        const go = easeInOut(seg(k, 0, 0.62)), grow = easeInOut(seg(k, 0.3, REVEAL_AT));
        lx = lerp(W / 2 + from.x, card.x, go);
        ly = lerp(homeY() + from.y, card.y, go);
        hw = lerp(R, card.w / 2, grow);
        hh = lerp(R, card.h / 2, grow);
        corner = lerp(R, card.r, grow);
        pull = lerp(from.pull, 1, seg(k, 0, 0.3)) * (1 - 0.75 * seg(k, 0.5, 1));
        solid = seg(k, 0.35, 0.78);
        text = (1 - from.pull * 0.8) * (1 - seg(k, 0, 0.35));
        low = easeInOut(seg(k, 0.1, 1));
        grain = Math.sin(Math.PI * seg(k, 0.25, REVEAL_AT)) * 0.8;
      } else if (phase === "done") {
        pull = 0.25;
        text = 0;
        low = 1;
      }
      const h = crest * rise * lerp(1, 0.56, low);
      gl.f("uDome", W / 2, H - h + domeR, domeR, crest);
      gl.f("uTurn", (phase === "open" ? from.x * (1 - low) : x) * 0.02);
      gl.f("uLens", lx, ly, hw, hh);
      gl.f("uCorner", Math.min(corner, hw, hh));
      gl.f("uLensOn", phase === "done" ? 0 : 1);
      gl.f("uPull", pull);
      gl.f("uGrain", grain);
      gl.f("uSolid", solid);
      gl.f("uText", text);
      gl.draw();
      lensEl.style.transform = `translate(${W / 2 + x - R}px, ${homeY() + y - R}px)`;
    };

    const step = (now: number) => {
      const real = Math.min(48, now - last);
      last = now;
      const dt = real / slowFactor();
      raf = 0;
      if (phase === "enter") {
        clock += dt;
        if (clock >= ENTER_MS) phase = "rest";
      } else if (phase === "open") {
        clock += dt;
        if (clock >= OPEN_MS * REVEAL_AT) setRevealed(true);
        // The lens stays under the card while the card resolves, then leaves the canvas.
        if (clock >= OPEN_MS + 250) phase = "done";
      } else if (phase !== "done") {
        // Held: close behind the finger. Released: back to the crest with one small bounce.
        const [k, c] = phase === "drag" ? [900, 58] : [210, 20];
        const goalY = phase === "drag" ? ty : -7 * hover, goalX = phase === "drag" ? tx : 0;
        for (let left = dt / 1000; left > 0; left -= 0.008) {
          const s = Math.min(0.008, left);
          vx += ((goalX - x) * k - vx * c) * s;
          vy += ((goalY - y) * k - vy * c) * s;
          x += vx * s;
          y += vy * s;
        }
        if (Math.abs(goalX - x) + Math.abs(goalY - y) < 0.1 && Math.hypot(vx, vy) < 2) {
          x = goalX;
          y = goalY;
          vx = vy = 0;
          draw();
          return;
        }
      }
      draw();
      if (phase !== "done") wake();
    };
    const wake = () => {
      if (raf) return;
      if (!last || performance.now() - last > 100) last = performance.now();
      raf = requestAnimationFrame(step);
    };
    const arm = (next: boolean) => {
      if (next === isArmed) return;
      isArmed = next;
      setArmed(next);
    };

    const start = () => {
      if (phase === "open" || phase === "done") return;
      measureCard();
      from = { x, y, pull: pullNow() };
      arm(false);
      clock = 0;
      if (motionFactor() === 0) {
        phase = "done";
        setRevealed(true);
        draw();
        return;
      }
      phase = "open";
      wake();
    };
    engine.current = {
      setOpen: (next) => {
        if (next) return start();
        if (phase !== "open" && phase !== "done") return;
        setRevealed(false);
        x = y = vx = vy = clock = 0;
        phase = motionFactor() === 0 ? "rest" : "enter";
        if (phase === "rest") draw();
        else wake();
      },
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || phase === "open" || phase === "done") return;
      lensEl.setPointerCapture(e.pointerId);
      grab = { id: e.pointerId, x: e.clientX - x, y: e.clientY - y, moved: 0 };
      tx = x;
      ty = y;
      phase = "drag";
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (phase !== "drag" || e.pointerId !== grab.id) return;
      const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
      grab.moved = Math.max(grab.moved, Math.hypot(dx - tx, dy - ty), Math.hypot(dx, dy));
      tx = clamp(dx, -W / 2 + R * 0.4, W / 2 - R * 0.4);
      // Up follows the finger; down, the horizon resists.
      ty = dy < 0 ? Math.max(dy, R * 1.1 - homeY()) : dy * 0.2;
      arm(-ty >= threshold);
      wake();
    };
    const onUp = (e: PointerEvent) => {
      if (phase !== "drag" || e.pointerId !== grab.id) return;
      phase = "rest";
      const flick = vy < -900 && -y > threshold * 0.35;
      // A real pull opens here; a plain press is left to the click event.
      if (e.type === "pointerup" && grab.moved > 5 && (isArmed || flick)) {
        focusCard.current = e.pointerType === "touch" ? "card" : "field";
        changeOpen(true);
      } else {
        arm(false);
        wake();
      }
    };
    const onClick = (e: MouseEvent) => {
      // detail 0: keyboard or assistive technology.
      if (e.detail !== 0 && grab.moved > 5) return;
      focusCard.current = (e as PointerEvent).pointerType === "touch" ? "card" : "field";
      changeOpen(true);
    };
    const onHover = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hover = e.type === "pointerenter" ? 1 : 0;
      if (phase === "rest") wake();
    };
    const onLost = () => {
      phase = "done";
      setRevealed(true);
      changeOpen(true);
    };

    let loaded = false;
    const refresh = () => {
      measure();
      if (!loaded) return;
      if (phase === "open") measureCard();
      draw();
    };
    theme();
    if (phase === "enter" && motionFactor() === 0) phase = "rest";
    const ro = new ResizeObserver(refresh);
    ro.observe(root);
    const mo = new MutationObserver(() => {
      theme();
      if (loaded) draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    let alive = true;
    // The scene starts once the font and the photo are there (a photo that fails leaves the drawn horizon).
    const photo = image ? loadImage(image).catch(() => null) : null;
    Promise.all([photo, document.fonts.ready]).then(([img]) => {
      if (!alive) return;
      loaded = true;
      if (img) {
        gl.texture(1, img);
        gl.f("uPhoto", img.naturalWidth / img.naturalHeight);
      }
      refresh();
      setReady(true);
      if (phase === "enter") wake();
    });

    lensEl.addEventListener("pointerdown", onDown);
    lensEl.addEventListener("pointermove", onMove);
    lensEl.addEventListener("pointerup", onUp);
    lensEl.addEventListener("pointercancel", onUp);
    lensEl.addEventListener("pointerenter", onHover);
    lensEl.addEventListener("pointerleave", onHover);
    lensEl.addEventListener("click", onClick);
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      lensEl.removeEventListener("pointerdown", onDown);
      lensEl.removeEventListener("pointermove", onMove);
      lensEl.removeEventListener("pointerup", onUp);
      lensEl.removeEventListener("pointercancel", onUp);
      lensEl.removeEventListener("pointerenter", onHover);
      lensEl.removeEventListener("pointerleave", onHover);
      lensEl.removeEventListener("click", onClick);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.dispose();
      engine.current = null;
    };
  }, [image]);

  React.useEffect(() => {
    engine.current?.setOpen(open);
  }, [open]);

  // The lens is gone: focus goes to the first field (on touch, to the card, so no keyboard jumps up).
  React.useEffect(() => {
    if (!revealed || !focusCard.current) return;
    const host = cardRef.current!;
    const field = focusCard.current === "field" ? host.querySelector<HTMLElement>("input:not([disabled]), button:not([disabled]), a[href]") : null;
    focusCard.current = null;
    (field ?? host).focus({ preventScroll: true });
  }, [revealed]);

  return (
    <section
      ref={rootRef}
      data-slot="lens-gate"
      data-state={open ? "open" : "closed"}
      className={cn("relative isolate flex items-center justify-center overflow-hidden bg-background p-6", className)}
      {...props}
    >
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full" />
      {/* The canvas draws the wordmark: this one gives its place, its font and its name. */}
      <p
        ref={brandRef}
        aria-hidden={open || undefined}
        className="pointer-events-none absolute top-[36%] left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2 text-5xl font-semibold tracking-tight whitespace-nowrap text-transparent select-none sm:text-6xl"
      >
        {brand}
      </p>
      <button
        ref={lensRef}
        type="button"
        aria-label={hint}
        hidden={open}
        className="absolute top-0 left-0 cursor-grab touch-none rounded-full outline-none select-none focus-visible:shadow-focus active:cursor-grabbing"
      />
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-5 text-center text-sm font-medium text-white transition-opacity duration-200 ease-out",
          (open || !ready) && "opacity-0",
        )}
      >
        {/* The horizon is dark here (checked on its pixels); the soft shade helps when a photo is not. */}
        <span className="inline-block bg-radial from-black/40 to-transparent to-70% px-10 py-3">{armed ? releaseHint : hint}</span>
      </span>
      <div
        ref={cardRef}
        tabIndex={-1}
        inert={!revealed}
        className={cn(
          "flex w-full justify-center outline-none",
          revealed ? "motion-safe:animate-[pixel-in_240ms_steps(1,end)_both]" : "invisible",
        )}
      >
        {children}
      </div>
    </section>
  );
}

export { LensGate };
