"use client";

import * as React from "react";
import { ArrowUp02Icon, Tick02Icon } from "@hugeicons/core-free-icons";

import { bayer, DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";
import { DitherText } from "@/registry/dither/lib/dither-text";
import { Icon } from "@/registry/dither/lib/icon";
import { MomentSweep } from "@/registry/dither/lib/moment-sweep";
import { emitMoment, getMomentPrefs, SIGNATURE_STOPS } from "@/registry/dither/lib/moments";
import { valueNoise } from "@/registry/dither/lib/organic-field";
import { clamp, drawField, easeInOut, easeOut, type FieldRaster, flush, lerp, makeRaster, pack, reducedMotion, sdCircle, seg, slowFactor, smin, toRgb } from "@/registry/dither/lib/pixel-shape";
import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * LiftAction: a commitment you make with your hand. The handle sits in
 * a pool; lift it and a liquid neck holds it back while a tide of dither
 * rises behind. The neck snaps: it is armed, and the signature colours
 * light up in the tide. Let go and it leaves for good: the handle comes
 * apart into dots while the work runs, and is solid again once it is
 * done. Let go earlier and it falls back, nothing happened.
 *
 * Without dragging: press and hold (pointer, Enter or Space), it lifts
 * by itself; let go once it is armed. Assistive tech: a plain click.
 * Reduced motion: same states, no tide, no flight.
 * ------------------------------------------------------------------ */

type Phase = "rest" | "leaving" | "pending" | "success";

export interface LiftActionProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** What is being confirmed (amount, recipient…). Dissolves once it is sent. */
  children: React.ReactNode;
  /** The work. A rejection drops the handle back with `errorLabel`. */
  onAction: () => Promise<unknown>;
  /** "Lift to pay" */
  label: string;
  /** "Let go to pay" */
  armedLabel: string;
  /** Sentence shown while the work runs. */
  pendingLabel: string;
  errorLabel?: string;
  /** Shown once it is done, under the check. */
  success: React.ReactNode;
  icon?: React.ReactNode;
  /** Change it to start over. */
  resetKey?: unknown;
}

const R = 32; // handle radius
const REST = 60; // handle centre, from the bottom
const ORB_Y = 84; // where it goes while the work runs, from the top
const TRAVEL = 132; // px to lift before it is armed
const HOLD_AFTER = 260; // ms still before it lifts by itself
const HOLD_LIFT = 900; // ms it then takes

interface Engine {
  raster: FieldRaster | null;
  raf: number;
  last: number;
  t: number;
  /** Lift in px, its velocity, and who drives it. */
  y: number;
  v: number;
  held: boolean;
  still: boolean;
  from: number;
  heldFor: number;
  /** 0…1: colour spreading once armed. */
  arm: number;
  tide: number;
  /** Flight to the orb: ms since it left, -1 = not flying. */
  fly: number;
  flyFrom: number;
  /** Orb solidity 0 (dust) … 1 (the handle), and where it is heading; -1 = no orb. */
  solid: number;
  want: 0 | 1;
  settled: "success" | "error" | null;
}

export function LiftAction({ children, onAction, label, armedLabel, pendingLabel, errorLabel = "It didn’t go through. Lift to try again", success, icon, resetKey, className, ...props }: LiftActionProps) {
  const [phase, setPhase] = React.useState<Phase>("rest");
  const [armed, setArmed] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [sweep, setSweep] = React.useState(0);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const handleRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const doneRef = React.useRef<HTMLDivElement>(null);
  const e = React.useRef<Engine>({ raster: null, raf: 0, last: 0, t: 0, y: 0, v: 0, held: false, still: true, from: 0, heldFor: 0, arm: 0, tide: 0, fly: -1, flyFrom: 0, solid: -1, want: 0, settled: null });
  const phaseRef = React.useRef<Phase>("rest");
  const act = React.useRef(onAction);
  React.useEffect(() => {
    act.current = onAction;
  });
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const place = (y: number) => {
    if (handleRef.current) handleRef.current.style.transform = `translateY(${-y}px)`;
  };
  const show = (on: boolean) => {
    if (buttonRef.current) buttonRef.current.style.opacity = on ? "" : "0";
  };

  /** Back to the start: at once (reset) or falling (error). */
  const rest = (fall: boolean) => {
    const s = e.current;
    s.settled = null;
    s.fly = -1;
    s.solid = -1;
    s.held = false;
    s.arm = 0;
    s.v = 0;
    if (!fall) {
      s.y = 0;
      s.tide = 0;
      place(0);
    }
    show(true);
    setArmed(false);
    go("rest");
  };

  const land = () => {
    const s = e.current;
    if (s.settled === "success") {
      setSweep((n) => n + 1);
      emitMoment("success", pendingLabel);
      s.solid = -1;
      go("success");
    } else if (s.settled === "error") {
      emitMoment("error", errorLabel);
      setFailed(true);
      rest(true);
    }
  };

  const frame = (now: number) => {
    const s = e.current, root = rootRef.current, canvas = canvasRef.current;
    if (!root || !canvas) return;
    const w = root.clientWidth, h = root.clientHeight;
    if (!s.raster || s.raster.w !== w || s.raster.h !== h) s.raster = makeRaster(canvas, w, h);
    const r = s.raster;
    const dt = Math.min(48, now - (s.last || now)) / slowFactor();
    s.last = now;
    s.t += dt / 1000;
    const calm = reducedMotion();
    const orbLift = h - REST - ORB_Y;

    // 1. The handle: held, falling back, or flying to the orb.
    if (s.fly >= 0 && s.solid < 0) {
      s.fly += dt;
      const p = calm ? 1 : clamp(s.fly / 420);
      s.y = lerp(s.flyFrom, orbLift, easeOut(p));
      if (p >= 1) {
        s.solid = 1;
        s.want = 0;
        show(false);
        go("pending");
      }
    } else if (s.solid < 0) {
      if (s.held) {
        s.heldFor += dt;
        if (s.still && s.heldFor > HOLD_AFTER) s.y = Math.max(s.y, easeInOut(clamp((s.heldFor - HOLD_AFTER) / HOLD_LIFT)) * (TRAVEL + 14));
      } else if (s.y !== 0 || s.v !== 0) {
        // Falls back into the pool on a damped spring.
        const k = dt / 1000;
        s.v += (-320 * s.y - 26 * s.v) * k;
        s.y += s.v * k;
        if (Math.abs(s.y) < 0.3 && Math.abs(s.v) < 4) s.y = s.v = 0;
      }
    }
    place(s.y);
    const isArmed = s.held && s.y >= TRAVEL;
    setArmed((a) => (a === isArmed ? a : isArmed));
    const lifting = s.solid < 0 && s.fly < 0;
    s.arm = clamp(s.arm + (isArmed || s.fly >= 0 ? dt / 420 : -dt / 260));
    const tideTo = lifting ? clamp(s.y / TRAVEL, 0, 1.1) : 0;
    s.tide += (tideTo - s.tide) * Math.min(1, dt / (lifting ? 90 : 170));
    if (Math.abs(s.tide) < 0.004 && !tideTo) s.tide = 0;

    // 2. The orb: solid ↔ dust.
    if (s.solid >= 0) {
      if (s.settled && s.solid <= 0) s.want = 1;
      s.solid = clamp(s.solid + ((s.want ? 1 : -1) * dt) / (calm ? 1 : 460));
      if (s.want === 1 && s.solid >= 1) land();
    }

    // 3. Paint: tide and orb on the 2px grid, the pool and its neck as one field.
    r.buf.fill(0);
    const cx = w / 2, ink = pack(toRgb("--foreground", root)), body = pack(toRgb("--primary", root));
    const cell = DITHER_CELL, PW = canvas.width, PH = canvas.height;
    const put = (c: number, y: number, side: number, color: number) => {
      const X0 = Math.round(c * cell * r.dpr), Y0 = Math.round(y * r.dpr), n = Math.round(side * r.dpr);
      for (let Y = Math.max(0, Y0); Y < Math.min(PH, Y0 + n); Y++) for (let X = X0; X < Math.min(PW, X0 + n); X++) r.buf[Y * PW + X] = color;
    };
    const cols = Math.ceil(w / cell);
    if (s.tide > 0 && !calm) {
      const tones = SIGNATURE_STOPS.map((c) => pack(toRgb(c, root)));
      const spread = easeInOut(s.arm) * (w * 0.75);
      for (let c = 0; c < cols; c++) {
        const x = (c + 0.5) * cell, off = (x - cx) / w;
        const swell = 0.42 + 0.34 * Math.exp(-((off * 3.4) ** 2)) + 0.5 * valueNoise(x * 0.014 + s.t * 0.35, s.t * 0.5, 3);
        const top = swell * s.tide * (REST + TRAVEL) * 0.95;
        const f = ((x / w) * 1.15 + s.t * 0.05) % 1 * tones.length;
        const i = Math.floor(f) % tones.length;
        const lit = Math.abs(x - cx) < spread - 26 * valueNoise(c * 0.2, 1, 9);
        for (let q = 0; q * cell < top; q++) {
          const d = (1 - (q * cell) / top) * 1.12 + 0.22 * (valueNoise(c * 0.22, q * 0.22 - s.t * 2.2, 7) - 0.5);
          if (d <= bayer(c, q)) continue;
          put(c, h - (q + 1) * cell, DITHER_DOT, lit ? (bayer(c + 3, q + 5) < f - Math.floor(f) ? tones[(i + 1) % tones.length] : tones[i]) : ink);
        }
      }
    }
    if (s.solid >= 0) {
      const reach = 74, solid = easeInOut(s.solid), wave = 34 + ((s.t * 34) % (reach - 34)); // the ring dies before the sentence
      const c0 = Math.max(0, Math.floor((cx - reach) / cell)), c1 = Math.min(cols, Math.ceil((cx + reach) / cell));
      for (let q = Math.max(0, Math.floor((ORB_Y - reach) / cell)); q * cell < Math.min(h, ORB_Y + reach); q++) {
        for (let c = c0; c < c1; c++) {
          const d0 = Math.hypot((c + 0.5) * cell - cx, (q + 0.5) * cell - ORB_Y);
          const core = d0 < 46 ? 1.7 * (1 - d0 / 46) ** 0.85 * (0.86 + 0.14 * Math.sin(s.t * 4)) : 0;
          const ring = calm ? 0 : 0.55 * Math.exp(-(((d0 - wave) / 5) ** 2)) * (1 - (wave - 34) / (reach - 34));
          const grain = 0.3 * (valueNoise(c * 0.25 + s.t, q * 0.25 - s.t, 4) - 0.5) * (1 - solid);
          const d = lerp(core + ring + (core || ring > 0.03 ? grain : 0), d0 < R ? 2.2 : 0, solid);
          const th = bayer(c, q);
          if (d > th) put(c, q * cell, d - 1 > th ? cell : DITHER_DOT, body);
        }
      }
    }
    if (lifting && s.y > 0.5 && !calm) {
      // The pool swells under the handle; the neck thins and snaps exactly when it is armed.
      const p = clamp(s.y / TRAVEL), hy = h - REST - s.y;
      const swell = Math.sin(Math.PI * clamp(p * 0.92 + 0.08)) ** 0.8;
      const poolR = 74, poolY = h + poolR - 30 * swell;
      const gap = Math.max(0, poolY - poolR - (hy + R));
      const k = p < 1 ? gap * 1.75 * (1 - seg(p, 0.72, 1) ** 2) + 6 * swell : 0;
      const waist = hy + R + gap * 0.5;
      drawField(r, {
        sdf: (x, y) => smin(sdCircle(x, y, cx, hy, R - 1), sdCircle(x, y, cx, poolY, poolR), k),
        grain: (_, y) => Math.exp(-(((y - waist) / (10 + gap * 0.4)) ** 2)) * seg(p, 0.05, 0.6) + (y > h - 12 ? 0.3 : 0),
        color: () => body,
        net: false,
        clock: s.t * 1000,
        y0: hy - R - 12,
        y1: h,
        clear: false,
      });
    }
    flush(r);
    const busy = s.held || s.fly >= 0 || s.y !== 0 || s.tide > 0 || s.arm > 0 || s.solid >= 0;
    s.raf = busy && phaseRef.current !== "success" ? requestAnimationFrame(frame) : 0;
    if (!s.raf) {
      r.buf.fill(0);
      flush(r);
      s.last = 0;
    }
  };

  const wake = () => {
    if (!e.current.raf) e.current.raf = requestAnimationFrame(frame);
  };
  React.useEffect(() => {
    const s = e.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  const [key, setKey] = React.useState(resetKey);
  if (key !== resetKey) {
    setKey(resetKey);
    setPhase("rest");
    setFailed(false);
    setArmed(false);
  }
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    rest(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  // The success takes the focus the handle had.
  React.useEffect(() => {
    if (phase === "success") doneRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const launch = () => {
    const s = e.current;
    if (phaseRef.current !== "rest") return;
    s.held = false;
    s.fly = 0;
    s.flyFrom = s.y;
    s.settled = null;
    setFailed(false);
    go("leaving");
    Promise.resolve()
      .then(() => act.current())
      .then(
        () => (s.settled = "success"),
        () => (s.settled = "error"),
      );
    wake();
  };
  const grab = (clientY: number) => {
    const s = e.current;
    if (phaseRef.current !== "rest" || s.held) return;
    Object.assign(s, { held: true, still: true, from: clientY + s.y, heldFor: 0, v: 0 });
    wake();
  };
  const drop = (commit: boolean) => {
    const s = e.current;
    if (!s.held) return;
    if (commit && s.y >= TRAVEL) launch();
    else s.held = false;
  };
  // A light tick in the hand the moment it is armed.
  React.useEffect(() => {
    if (armed && getMomentPrefs().haptics) navigator.vibrate?.(8);
  }, [armed]);

  const resting = phase === "rest" || phase === "leaving";
  return (
    <div ref={rootRef} data-slot="lift-action" data-phase={phase} data-armed={armed || undefined} className={cn("relative isolate flex min-h-[420px] w-full flex-col items-center overflow-hidden text-center", className)} {...props}>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {phase === "success" ? <MomentSweep play={sweep} direction="up" duration={1100} /> : null}
      {resting ? (
        <>
          <div className={cn("flex w-full flex-col items-center px-6 pt-10", phase === "leaving" && "animate-[dither-resolve_300ms_steps(1,end)_reverse_both]")}>{children}</div>
          <div ref={handleRef} className="absolute flex flex-col items-center gap-3" style={{ bottom: REST - R }}>
            <span className={cn("text-sm transition-opacity", armed ? "font-medium text-foreground" : "text-muted-foreground", phase === "leaving" && "opacity-0")}>
              {armed ? armedLabel : failed ? errorLabel : label}
            </span>
            <button
              ref={buttonRef}
              type="button"
              aria-label={label}
              data-slot="lift-handle"
              className="flex size-16 cursor-grab touch-none items-center justify-center rounded-full bg-primary text-primary-foreground outline-none select-none focus-visible:shadow-focus active:cursor-grabbing"
              onPointerDown={(ev) => {
                if (ev.button !== 0) return;
                ev.currentTarget.setPointerCapture(ev.pointerId);
                grab(ev.clientY);
              }}
              onPointerMove={(ev) => {
                const s = e.current;
                if (!s.held) return;
                const y = s.from - ev.clientY;
                if (s.still && Math.abs(y - s.y) < 4) return;
                if (s.still) s.from = ev.clientY + s.y; // the hand takes over from where it stands
                s.still = false;
                const lift = s.from - ev.clientY;
                s.y = lift <= 0 ? 0 : lift > TRAVEL ? TRAVEL + (lift - TRAVEL) * 0.35 : lift;
              }}
              onPointerUp={() => drop(true)}
              onPointerCancel={() => drop(false)}
              onContextMenu={(ev) => ev.preventDefault()}
              onKeyDown={(ev) => {
                if (ev.key === "Escape") drop(false);
                if (ev.key !== "Enter" && ev.key !== " ") return;
                ev.preventDefault();
                if (!ev.repeat) grab(0);
              }}
              onKeyUp={(ev) => {
                if (ev.key !== "Enter" && ev.key !== " ") return;
                ev.preventDefault();
                drop(true);
              }}
              onBlur={() => drop(false)}
              // Assistive tech clicks without a pointer or a key.
              onClick={(ev) => ev.detail === 0 && launch()}
            >
              {icon ?? <Icon icon={ArrowUp02Icon} size={20} />}
            </button>
          </div>
        </>
      ) : null}
      <div role="status" className="contents">
        {phase === "pending" ? (
          <p className="absolute inset-x-6 text-base font-medium" style={{ top: ORB_Y + 72 }}>
            <DitherText text={pendingLabel} duration={420} />
          </p>
        ) : null}
        {phase === "success" ? (
          <div ref={doneRef} tabIndex={-1} className="flex w-full flex-1 flex-col items-center px-6 pb-7 outline-none" style={{ paddingTop: ORB_Y - R }}>
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Icon icon={Tick02Icon} size={24} strokeWidth={2} className="motion-safe:animate-[liquid-pop_var(--duration-liquid)_var(--ease-out-soft)]" />
            </span>
            {success}
          </div>
        ) : null}
      </div>
    </div>
  );
}
