import type * as Three from "three";

import { DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";

/* ------------------------------------------------------------------ *
 * The companion drawn in 3D dither: no material, no colour surface,
 * only the system dot (1px on the 2px grid) set where the volume needs
 * ink. Two passes: the scene writes a density (0…1 = dots, 1…2 = the
 * gaps fill until the ink is solid), then a flat pass thresholds it on
 * the grid at one buffer pixel per CSS pixel.
 * Ink means shadow on a light page and light on a dark one, so the
 * relief is the right way round in both themes, and the page shows
 * between the dots.
 * ------------------------------------------------------------------ */

/** Where a density comes from: only the body takes the status colour and the success band. */
const PART = { body: "0.0", screen: "0.5", floor: "1.0" };

const VERTEX = /* glsl */ `
  varying vec3 vN; varying vec3 vWorld; varying vec3 vLocal; varying vec2 vUv;
  void main() {
    vUv = uv;
    vLocal = position;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/* One lamp close to the body (its flat front still gets a gradient), a weak fill, a highlight, and a rim that closes the outline. */
const BODY = /* glsl */ `
  uniform float uDark;
  varying vec3 vN; varying vec3 vWorld; varying vec3 vLocal;
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 l = normalize(vec3(-2.4, 4.2, 3.4) - vWorld);
    float key = max(dot(n, l) * 0.8 + 0.2, 0.0);
    float fill = max(dot(n, normalize(vec3(0.9, 0.1, 0.5))), 0.0);
    float spec = pow(max(dot(n, normalize(l + v)), 0.0), 26.0);
    float lum = clamp(0.04 + key * key * 0.82 + fill * 0.1 + spec * 0.4, 0.0, 1.0);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    float d = mix(1.0 - lum, 0.16 + lum * 1.1, uDark);
    d = clamp(0.06 + d * 0.88 + rim * 1.1, 0.0, 2.0);
    gl_FragColor = vec4(d * 0.5, clamp(vLocal.y * 0.5, 0.0, 1.0), ${PART.body}, 1.0);
  }`;

/* The screen is dark glass and the face is light: dense dots around an empty face on a light page, a solid face on a
   dark one. A slow reflection thins the dots towards the lamp, so the glass is dither too, never a flat block. */
const SCREEN = /* glsl */ `
  uniform float uDark; uniform float uRadius; uniform float uSmall; uniform sampler2D uFace;
  varying vec2 vUv;
  void main() {
    vec2 q = abs(vUv - 0.5) - 0.5 + uRadius;
    if (length(max(q, 0.0)) > uRadius) discard;
    float face = smoothstep(0.25, 0.75, texture2D(uFace, vUv).a);
    // Clear ground around the strokes: no stray dot may touch an eye or the mouth.
    float near = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7854;
      near = max(near, texture2D(uFace, vUv + vec2(cos(a), sin(a)) * mix(0.025, 0.055, uSmall)).a);
    }
    float edge = 1.0 - smoothstep(0.0, 0.07, uRadius - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0));
    float sheen = clamp(smoothstep(1.0, 1.75, (1.0 - vUv.x) * 0.7 + vUv.y) + edge * 0.3, 0.0, 1.0);
    sheen *= 1.0 - smoothstep(0.2, 0.6, near);
    float solid = max(near, uSmall) * 0.15;
    float ink = mix((1.85 + solid - sheen * 0.95) * (1.0 - face), mix(sheen * 0.42, 2.0, face), uDark);
    gl_FragColor = vec4(ink * 0.5, 0.0, ${PART.screen}, 1.0);
  }`;

const FLOOR = /* glsl */ `
  uniform float uLift;
  varying vec3 vLocal;
  void main() {
    float r = length(vLocal.xy / vec2(1.45, 1.0));
    float d = (1.0 - smoothstep(0.35, 1.0, r)) * 0.7 * uLift;
    if (d < 0.01) discard;
    gl_FragColor = vec4(d * 0.5, 0.0, ${PART.floor}, 1.0);
  }`;

const FLAT_VERTEX = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FLAT = /* glsl */ `
  uniform sampler2D uScene; uniform vec2 uSize;
  uniform vec3 uLow, uInk, uFaceInk, uTint, uStops[5];
  uniform float uShare, uReveal, uSweep, uSweepAmt, uTime;
  float bayer2(vec2 p) { p = mod(floor(p), 2.0); return mod(2.0 * p.x + 3.0 * p.y, 4.0); }
  float bayer8(vec2 p) { return (bayer2(p) * 16.0 + bayer2(p * 0.5) * 4.0 + bayer2(p * 0.25) + 0.5) / 64.0; }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 px = floor(gl_FragCoord.xy);
    vec2 cell = floor(px / ${DITHER_CELL.toFixed(1)});
    vec2 sub = px - cell * ${DITHER_CELL.toFixed(1)};
    vec4 s = texture2D(uScene, gl_FragCoord.xy / uSize);
    if (s.a < 0.5) discard;
    float d = s.r / s.a * 2.0;
    float body = 1.0 - step(0.25, s.b / s.a);
    float ground = step(0.75, s.b / s.a);
    float y = s.g / s.a * 2.0;
    float band = smoothstep(0.85, 0.0, abs(y - uSweep)) * uSweepAmt * body;
    d = max(d, band * 1.5) * uReveal;
    // The dot of the cell first (density 0…1), then the gaps around it, in the same order (1…2).
    float t = bayer8(cell);
    bool dot_ = sub.x < ${DITHER_DOT.toFixed(1)} && sub.y < ${DITHER_DOT.toFixed(1)};
    if (d <= (dot_ ? t : 1.0 + t)) discard;
    vec3 ink = mix(uLow, uInk, smoothstep(0.05, 0.6, d));
    // Status: dots change colour one by one, never a blend.
    float h = hash(cell);
    if (h < uShare) ink = uTint;
    if (band > h * 0.9 + 0.05) ink = uStops[int(mod(floor(y * 2.2 + uTime * 3.0 + h * 1.2), 5.0))];
    ink = mix(mix(ink, uFaceInk, 1.0 - body), uLow, ground);
    gl_FragColor = vec4(ink, 1.0);
  }`;

export interface CompanionInks {
  /** The page behind it is dark: ink draws the light instead of the shadow. */
  dark: boolean;
  low: Three.Color;
  ink: Three.Color;
  face: Three.Color;
  /** Status colour, and the share of the dots that take it (0…1). */
  tint: Three.Color;
  share: number;
  stops: Three.Color[];
}

export type CompanionDither = ReturnType<typeof createCompanionDither>;

export function createCompanionDither(THREE: typeof Three, face: HTMLCanvasElement, screenRadius: number) {
  const faceTex = new THREE.CanvasTexture(face);
  const uDark = { value: 0 };
  const uSmall = { value: 0 };
  const uLift = { value: 1 };
  const body = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: BODY, uniforms: { uDark } });
  const screen = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: SCREEN, uniforms: { uDark, uSmall, uFace: { value: faceTex }, uRadius: { value: screenRadius } } });
  const floorMat = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FLOOR, uniforms: { uLift }, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.1), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = -1;

  // Twice the final size: the linear read averages four samples, so the outline and the face are clean.
  const target = new THREE.WebGLRenderTarget(2, 2);
  const v3 = () => ({ value: new THREE.Vector3() });
  const uniforms = {
    uScene: { value: target.texture },
    uSize: { value: new THREE.Vector2(1, 1) },
    uLow: v3(), uInk: v3(), uFaceInk: v3(), uTint: v3(),
    uStops: { value: Array.from({ length: 5 }, () => new THREE.Vector3()) },
    uShare: { value: 0 }, uReveal: { value: 1 }, uSweep: { value: -10 }, uSweepAmt: { value: 0 }, uTime: { value: 0 },
  };
  const flatMat = new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: FLAT, uniforms, depthTest: false, depthWrite: false });
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flatMat);
  flat.frustumCulled = false;
  const flatScene = new THREE.Scene();
  flatScene.add(flat);

  // The flat pass writes CSS colours as they are, without the renderer's colour conversion.
  const rgb = { r: 0, g: 0, b: 0 };
  const put = (v: Three.Vector3, c: Three.Color) => {
    c.getRGB(rgb as Three.RGB, THREE.SRGBColorSpace);
    v.set(rgb.r, rgb.g, rgb.b);
  };

  return {
    body,
    screen,
    /** Contact shadow, in the scene only in this mode. */
    floor,
    resize(w: number, h: number) {
      target.setSize(w * 2, h * 2);
      uniforms.uSize.value.set(w, h);
      uSmall.value = Math.min(1, Math.max(0, (240 - h) / 80));
    },
    faceChanged() {
      faceTex.needsUpdate = true;
    },
    render(renderer: Three.WebGLRenderer, scene: Three.Scene, camera: Three.Camera, inks: CompanionInks, state: { reveal: number; lift: number; sweep: number; sweepAmt: number; time: number }) {
      uDark.value = inks.dark ? 1 : 0;
      uLift.value = 1 - Math.min(1, state.lift) * 0.75;
      put(uniforms.uLow.value, inks.low);
      put(uniforms.uInk.value, inks.ink);
      put(uniforms.uFaceInk.value, inks.face);
      put(uniforms.uTint.value, inks.tint);
      inks.stops.forEach((c, i) => put(uniforms.uStops.value[i], c));
      uniforms.uShare.value = inks.share;
      uniforms.uReveal.value = state.reveal;
      uniforms.uSweep.value = state.sweep;
      uniforms.uSweepAmt.value = state.sweepAmt;
      uniforms.uTime.value = state.time;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(flatScene, camera);
    },
    dispose() {
      for (const d of [faceTex, body, screen, floorMat, floor.geometry, target, flatMat, flat.geometry]) d.dispose();
    },
  };
}
