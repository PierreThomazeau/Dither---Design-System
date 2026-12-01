"use client";

import * as React from "react";
import type * as THREE_NS from "three";

import { BAYER_4, DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";
import { runDitherStep, stopDitherStep } from "@/registry/dither/lib/organic-dither";
import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * Dither3D: a real three.js scene seen through the Dither grid. The
 * scene renders at grid resolution (one pixel per 4px cell) into an
 * offscreen WebGL canvas; each cell becomes a 2px dot when its
 * brightness passes the Bayer 4×4 threshold, in the scene's own colour.
 * Scenes: "globe" (Natural Earth land mask, day / night terminator with
 * an aurora edge, rim light) and "logo" (the Dither mark extruded, lit
 * by the chart colours). Colours come from the tokens and follow the
 * theme. Shared dither loop, paused off-screen; one still frame under
 * reduced motion. The pointer tilts the scene a little.
 * ------------------------------------------------------------------ */

type Scene = "globe" | "logo";
type RGB = [number, number, number];
type THREE = typeof THREE_NS;

const FRAME = "M34.7196 34.7192H13.2821V13.2817H34.7196V34.7192ZM20.6151 20.6147V27.3843H27.3856V20.6147H20.6151Z";
const CROSS = "M27.3848 20.6146H46V27.3842H27.3848V45.9994H20.6152V27.3842H2V20.6146H20.6152V1.99939H27.3848V20.6146ZM20.6152 20.6146V27.3842H27.3848V20.6146H20.6152Z";

function readTheme(el: Element) {
  const cs = getComputedStyle(el);
  const probe = document.createElement("canvas").getContext("2d")!;
  const rgb = (name: string): RGB => {
    probe.fillStyle = "#808080";
    probe.fillStyle = cs.getPropertyValue(name).trim() || "#808080";
    const v = String(probe.fillStyle);
    const m = /^#([0-9a-f]{6})$/i.exec(v);
    if (m) {
      const n = parseInt(m[1], 16);
      return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    const r = /rgba?\(([^)]+)\)/.exec(v);
    return r ? (r[1].split(",").slice(0, 3).map((x) => Number(x) / 255) as RGB) : [0.5, 0.5, 0.5];
  };
  const bg = rgb("--background");
  const dark = bg[0] * 0.3 + bg[1] * 0.59 + bg[2] * 0.11 < 0.5;
  return { dark, c1: rgb("--chart-1"), c2: rgb("--chart-2"), c3: rgb("--chart-3"), c4: rgb("--chart-4"), c5: rgb("--chart-5"), brand: rgb("--brand"), positive: rgb("--positive") };
}
type Theme = ReturnType<typeof readTheme>;

type Built = { scene: THREE_NS.Scene; camera: THREE_NS.PerspectiveCamera; update: (t: number, tilt: { x: number; y: number }) => void; retheme: (th: Theme) => void; dispose: () => void };

function buildGlobe(T: THREE, th: Theme, onReady: () => void): Built {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 20);
  camera.position.set(0, 0, 4.9);
  const tex = new T.TextureLoader().load("/landing/earth-land.png", onReady);
  tex.colorSpace = T.NoColorSpace;
  const v3 = (c: RGB) => new T.Vector3(...c);
  const uniforms = {
    uLand: { value: tex },
    uLight: { value: new T.Vector3(-0.9, 0.35, 0.55).normalize() },
    uA: { value: v3(th.c5) },
    uB: { value: v3(th.c1) },
    uOcean: { value: v3(th.brand) },
    uRim: { value: v3(th.c3) },
    uEdge: { value: v3(th.c4) },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vView;
      void main() {
        vUv = uv;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vView = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uLand; uniform vec3 uLight, uA, uB, uOcean, uRim, uEdge;
      varying vec2 vUv; varying vec3 vN; varying vec3 vView;
      void main() {
        float land = texture2D(uLand, vUv).r;
        float ndl = dot(normalize(vN), uLight);
        float day = smoothstep(-0.12, 0.45, ndl);
        vec3 landC = mix(uA, uB, smoothstep(0.2, 0.8, vUv.y));
        vec3 col = mix(uOcean * 0.1, landC * 1.1, land) * (0.04 + 0.96 * day);
        // Aurora along the terminator, on the night side.
        float edge = exp(-pow((ndl + 0.08) / 0.1, 2.0));
        col += mix(uEdge, uRim, vUv.y) * edge * 0.4 * (0.35 + 0.65 * land);
        // Thin atmosphere on the rim, brighter on the lit side.
        float fres = pow(1.0 - max(dot(normalize(vN), vView), 0.0), 3.0);
        col += uRim * fres * (0.2 + 0.4 * day);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const globe = new T.Mesh(new T.SphereGeometry(1, 64, 48), mat);
  const tiltGroup = new T.Group();
  tiltGroup.rotation.z = 0.36;
  tiltGroup.add(globe);
  scene.add(tiltGroup);
  return {
    scene,
    camera,
    update: (t, tilt) => {
      globe.rotation.y = t * 0.18 + 2.2;
      tiltGroup.rotation.x = tilt.y * 0.25;
      tiltGroup.rotation.y = tilt.x * 0.3;
    },
    retheme: (n) => {
      uniforms.uA.value = v3(n.c5);
      uniforms.uB.value = v3(n.c1);
      uniforms.uOcean.value = v3(n.brand);
      uniforms.uRim.value = v3(n.c3);
      uniforms.uEdge.value = v3(n.c4);
    },
    dispose: () => {
      globe.geometry.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

async function buildLogo(T: THREE, th: Theme): Promise<Built> {
  const { SVGLoader } = await import("three/examples/jsm/loaders/SVGLoader.js");
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 8.2);
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="${CROSS}"/><path d="${FRAME}"/></svg>`);
  const body = new T.MeshStandardMaterial({ color: 0xa6a6a6, metalness: 0.2, roughness: 0.5 });
  const frameMat = new T.MeshStandardMaterial({ color: 0x5e5e5e, metalness: 0.1, roughness: 0.6 });
  const mark = new T.Group();
  const geos: THREE_NS.BufferGeometry[] = [];
  svg.paths.forEach((p, i) => {
    for (const shape of SVGLoader.createShapes(p)) {
      const geo = new T.ExtrudeGeometry(shape, { depth: i === 0 ? 7 : 4, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.6, bevelSegments: 3 });
      geo.translate(-24, -24, i === 0 ? -3.5 : -7.5);
      geos.push(geo);
      mark.add(new T.Mesh(geo, i === 0 ? body : frameMat));
    }
  });
  mark.scale.set(1 / 15, -1 / 15, 1 / 15);
  const pivot = new T.Group();
  pivot.add(mark);
  scene.add(pivot);
  const col = (c: RGB) => new T.Color(...c);
  const l1 = new T.DirectionalLight(col(th.c1), 3.2);
  l1.position.set(-3, 2, 3);
  const l2 = new T.DirectionalLight(col(th.c3), 2.6);
  l2.position.set(3, 1, 2);
  const l3 = new T.DirectionalLight(col(th.c4), 2.2);
  l3.position.set(0, -3, 2);
  const amb = new T.AmbientLight(0xffffff, 0.06);
  scene.add(l1, l2, l3, amb);
  return {
    scene,
    camera,
    update: (t, tilt) => {
      pivot.rotation.y = t * 0.4 + tilt.x * 0.4;
      pivot.rotation.x = Math.sin(t * 0.4) * 0.18 + tilt.y * 0.3;
    },
    retheme: (n) => {
      l1.color = col(n.c1);
      l2.color = col(n.c3);
      l3.color = col(n.c4);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      body.dispose();
      frameMat.dispose();
    },
  };
}

export function Dither3D({ scene: kind, label, className }: { scene: Scene; label: string; className?: string }) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const host = hostRef.current, canvas = canvasRef.current;
    if (!host || !canvas) return;
    let disposed = false;
    let cleanup = () => {};
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    import("three").then(async (T) => {
      if (disposed) return;
      let theme = readTheme(host);
      let renderer: THREE_NS.WebGLRenderer;
      try {
        renderer = new T.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
      } catch {
        return; // No WebGL: the card keeps its plain surface.
      }
      renderer.setPixelRatio(1);
      renderer.setClearColor(0x000000, 1);
      renderer.outputColorSpace = T.SRGBColorSpace;
      let ready = kind === "logo";
      const built = kind === "globe" ? buildGlobe(T, theme, () => ((ready = true), draw(performance.now()))) : await buildLogo(T, theme);
      if (disposed) {
        built.dispose();
        renderer.dispose();
        return;
      }
      const grid = document.createElement("canvas");
      const g = grid.getContext("2d", { willReadFrequently: true })!;
      const ctx = canvas.getContext("2d")!;
      let out: ImageData | null = null;
      let gw = 0, gh = 0;
      const tilt = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
      const t0 = performance.now();
      let visible = false;
      let last = 0;

      function draw(now: number) {
        if (!out || !ready) return;
        tilt.x += (aim.x - tilt.x) * 0.08;
        tilt.y += (aim.y - tilt.y) * 0.08;
        built.update(reduced ? 0.8 : (now - t0) / 1000, tilt);
        renderer.render(built.scene, built.camera);
        g.clearRect(0, 0, gw, gh);
        g.drawImage(renderer.domElement, 0, 0, gw, gh);
        const src = g.getImageData(0, 0, gw, gh).data;
        const px = new Uint32Array(out.data.buffer);
        px.fill(0);
        const W = out.width, H = out.height, o = (DITHER_CELL - DITHER_DOT) >> 1;
        for (let y = 0; y < gh; y++) {
          for (let x = 0; x < gw; x++) {
            const i = (y * gw + x) * 4;
            let r = src[i], gg = src[i + 1], b = src[i + 2];
            const v = Math.max(r, gg, b) / 255;
            if (v < 0.05 + ((BAYER_4[y & 3][x & 3] + 0.5) / 16) * 0.9) continue;
            if (theme.dark) {
              // Lift so the colour reads as light on a dark surface.
              const k = (255 * (0.6 + 0.4 * v)) / Math.max(1, r, gg, b);
              r = Math.min(255, r * k);
              gg = Math.min(255, gg * k);
              b = Math.min(255, b * k);
            } else {
              // On a light surface the dot is ink: same hue, deeper.
              const k = (255 * (0.5 + 0.2 * v)) / Math.max(1, r, gg, b);
              r *= k;
              gg *= k;
              b *= k;
            }
            const color = (255 << 24) | ((b | 0) << 16) | ((gg | 0) << 8) | (r | 0);
            const ox = x * DITHER_CELL + o, oy = y * DITHER_CELL + o;
            for (let yy = oy; yy < oy + DITHER_DOT && yy < H; yy++) for (let xx = ox; xx < ox + DITHER_DOT && xx < W; xx++) px[yy * W + xx] = color;
          }
        }
        ctx.putImageData(out, 0, 0);
      }

      const resize = () => {
        const r = host.getBoundingClientRect();
        const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
        canvas.width = w;
        canvas.height = h;
        gw = Math.ceil(w / DITHER_CELL);
        gh = Math.ceil(h / DITHER_CELL);
        grid.width = gw;
        grid.height = gh;
        renderer.setSize(gw, gh, false);
        built.camera.aspect = gw / gh;
        built.camera.updateProjectionMatrix();
        out = ctx.createImageData(w, h);
        draw(performance.now());
      };

      // ~30 fps on the shared dither loop, only while visible.
      const step = (now: number) => {
        if (!visible) return false;
        if (now - last > 33) {
          last = now;
          draw(now);
        }
        return true;
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !reduced) runDitherStep(step);
      });
      io.observe(host);
      const onMove = (e: PointerEvent) => {
        const r = host.getBoundingClientRect();
        aim.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        aim.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      };
      const onLeave = () => {
        aim.x = 0;
        aim.y = 0;
      };
      if (!reduced) {
        host.addEventListener("pointermove", onMove);
        host.addEventListener("pointerleave", onLeave);
      }
      const mo = new MutationObserver(() => {
        theme = readTheme(host);
        built.retheme(theme);
        draw(performance.now());
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
      resize();

      cleanup = () => {
        ro.disconnect();
        io.disconnect();
        mo.disconnect();
        stopDitherStep(step);
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerleave", onLeave);
        built.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [kind]);

  return (
    <div ref={hostRef} role="img" aria-label={label} className={cn("relative overflow-hidden", className)}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full [image-rendering:pixelated]" />
    </div>
  );
}
