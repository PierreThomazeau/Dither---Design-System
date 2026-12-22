"use client";

import * as React from "react";

import { bayer, DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";
import { runDitherStep, stopDitherStep } from "@/registry/dither/lib/organic-dither";
import { clamp, easeInOut, lerp, reducedMotion, slowFactor, toRgb } from "@/registry/dither/lib/pixel-shape";
import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * FlowMap: what goes where, and how much. Nodes are ordinary cards you
 * can move; links are dither, and their density is their traffic. Dots
 * bunch up into packets that travel at a constant speed: more traffic,
 * more packets, never faster. A blocked link comes apart half way and
 * stands still; once it is fixed, the dots run through to the end.
 * ------------------------------------------------------------------ */

export type FlowTone = "neutral" | "highlight" | "destructive";

export interface FlowLink {
  id: string;
  /** Node id, or "node/port". */
  from: string;
  to: string;
  /** Traffic, 0…1. 0 = connected but quiet. */
  volume?: number;
  tone?: FlowTone;
  /** Nothing gets through: the link dissolves before the target. */
  blocked?: boolean;
  /** Chip on the link. */
  label?: React.ReactNode;
  /** The link as a sentence, for assistive tech. */
  description?: string;
}

const TONES: Record<FlowTone, string> = { neutral: "--foreground", highlight: "--chart-1", destructive: "--destructive" };
const SPEED = 64; // px per second

const FlowContext = React.createContext<{ invalidate: () => void }>({ invalidate: () => {} });

interface Trace {
  key: string;
  len: number;
  /** col, row, distance along, distance across (cells): 4 numbers per dot. */
  cells: Float32Array;
  mid: [number, number];
  ends: [number, number][];
}
interface Live {
  trace: Trace | null;
  /** How far the dots get (0…1 of the length), eased. */
  reach: number;
  volume: number;
  travel: number;
}

/** The dots a link may light: every grid cell within 4 cells of a cubic between two points. */
function traceLink(key: string, a: [number, number], b: [number, number], dir: 1 | -1): Trace {
  const bend = Math.max(28, Math.abs(b[0] - a[0]) * 0.5) * dir;
  const P = [a, [a[0] + bend, a[1]], [b[0] - bend, b[1]], b];
  const at = (t: number, k: 0 | 1) => {
    const u = 1 - t;
    return u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k];
  };
  const steps = Math.max(24, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.4));
  const near = new Map<number, [number, number, number, number]>();
  let len = 0, px = a[0], py = a[1];
  for (let i = 0; i <= steps; i++) {
    const x = at(i / steps, 0), y = at(i / steps, 1);
    const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
    len += d;
    const nx = d ? -dy / d : 0, ny = d ? dx / d : 1;
    for (let j = -4; j <= 4; j += 0.5) {
      const c = Math.floor((x + nx * j * DITHER_CELL) / DITHER_CELL), r = Math.floor((y + ny * j * DITHER_CELL) / DITHER_CELL);
      const id = r * 8192 + c, off = Math.hypot((c + 0.5) * DITHER_CELL - x, (r + 0.5) * DITHER_CELL - y) / DITHER_CELL;
      const known = near.get(id);
      if (!known || known[3] > off) near.set(id, [c, r, len, off]);
    }
    px = x;
    py = y;
  }
  return { key, len, cells: Float32Array.from([...near.values()].flat()), mid: [at(0.5, 0), at(0.5, 1)], ends: [a, b] };
}

export interface FlowMapProps extends React.ComponentProps<"div"> {
  links: FlowLink[];
  /** Accessible name of the map. */
  label: string;
  height?: number;
  /** Under this width the map scrolls sideways. */
  minWidth?: number;
}

export function FlowMap({ links, label, height = 400, minWidth = 640, className, children, ...props }: FlowMapProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const engine = React.useRef({ links, dirty: true, kick: () => {} });
  const invalidate = React.useCallback(() => {
    engine.current.dirty = true;
    engine.current.kick();
  }, []);
  React.useEffect(() => {
    engine.current.links = links;
    invalidate();
  }, [links, invalidate]);

  React.useEffect(() => {
    const root = rootRef.current, canvas = canvasRef.current, ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;
    const eng = engine.current;
    const live = new Map<string, Live>();
    let w = 0, h = 0, last = 0, visible = true;
    let tones: Record<string, string> = {};
    const readTones = () => {
      tones = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, `rgb(${toRgb(v, root).join(",")})`]));
    };
    readTones();

    const anchor = (ref: string, box: DOMRect, right: boolean): [number, number] | null => {
      const [id, port] = ref.split("/");
      const node = root.querySelector<HTMLElement>(`[data-flow-node="${CSS.escape(id)}"]`);
      if (!node) return null;
      const n = node.getBoundingClientRect();
      const p = (port && node.querySelector(`[data-flow-port="${CSS.escape(port)}"]`)?.getBoundingClientRect()) || n;
      return [(right ? n.right + 5 : n.left - 5) - box.left, p.top + p.height / 2 - box.top];
    };

    const measure = () => {
      eng.dirty = false;
      const box = root.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (w !== box.width || h !== box.height || canvas.width !== Math.round(box.width * dpr)) {
        w = box.width;
        h = box.height;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const ids = new Set(eng.links.map((l) => l.id));
      for (const id of live.keys()) if (!ids.has(id)) live.delete(id);
      for (const l of eng.links) {
        const mid = (ref: string) => {
          const a = anchor(ref, box, false), b = anchor(ref, box, true);
          return a && b ? (a[0] + b[0]) / 2 : 0;
        };
        const forward = mid(l.from) <= mid(l.to);
        const a = anchor(l.from, box, forward), b = anchor(l.to, box, !forward);
        const known = live.get(l.id) ?? { trace: null, reach: 0, volume: l.volume ?? 0.5, travel: 0 };
        live.set(l.id, known);
        if (!a || !b) {
          known.trace = null;
          continue;
        }
        const key = [...a, ...b].map(Math.round).join();
        if (known.trace?.key !== key) known.trace = traceLink(key, a, b, forward ? 1 : -1);
        const chip = root.querySelector<HTMLElement>(`[data-flow-label="${CSS.escape(l.id)}"]`);
        if (chip) {
          chip.style.transform = `translate(${known.trace.mid[0]}px, ${known.trace.mid[1]}px) translate(-50%, -50%)`;
          chip.style.opacity = "1";
        }
      }
    };

    /** Draws a frame; returns whether something still moves. */
    const draw = (dt: number, still: boolean) => {
      ctx.clearRect(0, 0, w, h);
      let moving = false;
      for (const l of eng.links) {
        const s = live.get(l.id);
        if (!s?.trace) continue;
        const goal = l.blocked ? 0.52 : 1, vol = l.volume ?? 0.5;
        s.reach = still ? goal : goal > s.reach ? Math.min(goal, s.reach + dt / 700) : Math.max(goal, s.reach - dt / 450);
        s.volume = still ? vol : s.volume + (vol - s.volume) * Math.min(1, dt / 220);
        const flowing = !l.blocked && s.volume > 0.02;
        if (flowing && !still) s.travel += (SPEED * dt) / 1000;
        if (flowing || s.reach !== goal || Math.abs(vol - s.volume) > 0.01) moving = true;
        const { cells, len } = s.trace;
        const count = Math.max(1, Math.round(len / lerp(240, 64, s.volume)));
        const gap = len / count, sigma = lerp(11, 17, s.volume);
        const front = easeInOut(s.reach) * (len + 30), frayed = l.blocked ? len * 0.42 : 26;
        const base = 0.42 + 0.5 * s.volume;
        ctx.fillStyle = tones[l.tone ?? "neutral"];
        for (let i = 0; i < cells.length; i += 4) {
          const along = cells[i + 2], off = cells[i + 3];
          const open = clamp((front - along) / frayed);
          if (open <= 0) continue;
          // Packets: a short head, a longer tail, so the direction reads even in a still.
          const ahead = (((along - s.travel) % gap) + gap) % gap, behind = gap - ahead;
          const packet = flowing ? Math.max(Math.exp(-((ahead / (sigma * 0.45)) ** 2)), Math.exp(-((behind / (sigma * 1.7)) ** 2))) : 0;
          const half = 1.25 + packet * lerp(1.4, 2.9, s.volume);
          if (off >= half) continue;
          const d = open * (base * (off < 0.75 ? 1 : 0.35) + 1.35 * packet) * (1 - (off / half) ** 2);
          const th = bayer(cells[i], cells[i + 1]);
          if (d <= th) continue;
          const side = d - 1 > th ? DITHER_CELL : DITHER_DOT;
          ctx.fillRect(cells[i] * DITHER_CELL, cells[i + 1] * DITHER_CELL, side, side);
        }
        // Sockets: solid where it arrives, hollow where nothing does.
        s.trace.ends.forEach(([x, y], k) => {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          if (k === 1 && (l.blocked || s.reach < 1)) {
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = ctx.fillStyle;
            ctx.stroke();
          } else ctx.fill();
        });
      }
      return moving;
    };

    const loop = (now: number) => {
      const dt = Math.min(48, now - (last || now)) / slowFactor();
      last = now;
      if (eng.dirty) measure();
      const moving = draw(dt, reducedMotion()) && !reducedMotion();
      if (!moving) last = 0;
      return visible && (moving || eng.dirty);
    };
    eng.kick = () => visible && runDitherStep(loop);
    const again = () => {
      eng.dirty = true;
      eng.kick();
    };
    const ro = new ResizeObserver(again);
    ro.observe(root);
    root.querySelectorAll("[data-flow-node]").forEach((n) => ro.observe(n));
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) again();
      else stopDitherStep(loop);
    });
    io.observe(root);
    const mo = new MutationObserver(() => {
      readTones();
      again();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => {
      stopDitherStep(loop);
      eng.kick = () => {};
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  const context = React.useMemo(() => ({ invalidate }), [invalidate]);
  return (
    <FlowContext value={context}>
      <div data-slot="flow-map" className={cn("w-full overflow-x-auto", className)} {...props}>
        <div ref={rootRef} role="group" aria-label={label} className="relative isolate" style={{ height, minWidth }}>
          <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />
          {links.map((l) =>
            l.label ? (
              <span
                key={l.id}
                data-flow-label={l.id}
                aria-hidden={l.description ? true : undefined}
                className={cn(
                  "pointer-events-none absolute top-0 left-0 flex h-6 items-center gap-1 rounded-full border bg-surface px-2.5 text-xs whitespace-nowrap opacity-0 tabular-nums",
                  l.tone === "destructive" ? "text-destructive-ink" : "text-muted-foreground",
                )}
              >
                {l.label}
              </span>
            ) : null,
          )}
          <ul className="sr-only">
            {links.map((l) => (l.description ? <li key={l.id}>{l.description}</li> : null))}
          </ul>
          {children}
        </div>
      </div>
    </FlowContext>
  );
}

export interface FlowNodeProps extends Omit<React.ComponentProps<"div">, "id"> {
  id: string;
  /** Where it starts: x as a share of the free width (0 = left edge, 1 = right edge), y in px. */
  x: number;
  y: number;
  /** Accessible name ("Payments, source"). */
  label: string;
  fixed?: boolean;
}

/** A card on the map. Drag it, or focus it and use the arrow keys. Controls inside keep working. */
export function FlowNode({ id, x, y, label, fixed = false, className, children, ...props }: FlowNodeProps) {
  const { invalidate } = React.useContext(FlowContext);
  const ref = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState({ x, y });
  const [held, setHeld] = React.useState(false);
  const start = React.useRef({ px: 0, py: 0, x: 0, y: 0 });
  React.useLayoutEffect(() => invalidate(), [pos, invalidate]);

  const move = (from: { x: number; y: number }, dx: number, dy: number) => {
    const el = ref.current, map = el?.parentElement;
    if (!el || !map) return;
    const free = Math.max(1, map.clientWidth - el.offsetWidth), room = Math.max(0, map.clientHeight - el.offsetHeight);
    setPos({ x: clamp(from.x + dx / free), y: clamp(from.y + dy, 0, room) });
  };
  return (
    <div
      ref={ref}
      data-slot="flow-node"
      data-flow-node={id}
      data-held={held || undefined}
      role="group"
      aria-label={label}
      aria-roledescription={fixed ? undefined : "movable card"}
      tabIndex={fixed ? undefined : 0}
      onPointerDown={(e) => {
        if (fixed || e.button !== 0 || (e.target as Element).closest("button, a, input, label, [role=switch], [role=combobox]")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { px: e.clientX, py: e.clientY, ...pos };
        setHeld(true);
      }}
      onPointerMove={(e) => held && move(start.current, e.clientX - start.current.px, e.clientY - start.current.py)}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onKeyDown={(e) => {
        const by = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
        if (fixed || !by || e.target !== e.currentTarget) return;
        e.preventDefault();
        move(pos, by[0], by[1]);
      }}
      className={cn(
        "absolute rounded-field border bg-surface p-3 shadow-xs outline-none focus-visible:shadow-focus",
        !fixed && "cursor-grab touch-none select-none data-held:z-10 data-held:cursor-grabbing data-held:border-border-strong",
        className,
      )}
      style={{ left: `${pos.x * 100}%`, top: pos.y, transform: `translateX(${-pos.x * 100}%)` }}
      {...props}
    >
      {children}
    </div>
  );
}

/** A row of a node that links attach to ("node/port"). */
export function FlowPort({ id, className, ...props }: React.ComponentProps<"div"> & { id: string }) {
  return <div data-slot="flow-port" data-flow-port={id} className={cn("flex h-control-sm items-center gap-2 rounded-control-min px-2.5 text-sm", className)} {...props} />;
}
