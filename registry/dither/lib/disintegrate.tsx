"use client";

import * as React from "react";

import { erodeElement } from "@/registry/dither/lib/shape-erode";
import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * Disintegrate: delete as a pixel moment. When `gone` turns true the
 * element erodes through its REAL shape (its rounded rect), from the
 * point where it was pressed (a trash button) or else from its contour
 * inward; only the front is dithered, a few stray cells leave from the
 * edge in its own colours, and its row closes while it goes. Then
 * `onGone`. Mounted with `reassemble` (after an undo), it grows back
 * from the inside out and ends net. Reduced motion: fade and collapse.
 * See lib/shape-erode.ts.
 * ------------------------------------------------------------------ */

export interface DisintegrateProps extends React.ComponentProps<"div"> {
  gone?: boolean;
  onGone?: () => void;
  /** Play the reverse on mount (the item came back from an undo). */
  reassemble?: boolean;
  /** ms at normal speed. */
  duration?: number;
}

function Disintegrate({ gone = false, onGone, reassemble = false, duration = 900, className, children, ...props }: DisintegrateProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = React.useState(false);
  // Back from an undo: reopen the row.
  if (!gone && collapsed) setCollapsed(false);
  const goneCb = React.useRef(onGone);
  React.useEffect(() => {
    goneCb.current = onGone;
  });

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!gone) {
      el.style.opacity = "";
      return;
    }
    let closed = false;
    void erodeElement(el, {
      mode: "out",
      duration,
      from: "auto",
      // The row closes while the element is still going (one gesture, no empty gap).
      onProgress: (k) => {
        if (!closed && k > 0.6) {
          closed = true;
          setCollapsed(true);
        }
      },
    }).then(() => setTimeout(() => goneCb.current?.(), 120));
  }, [gone, duration]);

  React.useEffect(() => {
    const el = ref.current;
    if (!reassemble || !el) return;
    // Let the row reopen first, then grow the element back from the inside.
    el.style.opacity = "0";
    const t = window.setTimeout(() => void erodeElement(el, { mode: "in", duration: duration * 0.8, from: "contour" }), 200);
    return () => window.clearTimeout(t);
  }, [reassemble, duration]);

  return (
    <div
      data-slot="disintegrate"
      data-gone={gone || undefined}
      className={cn("grid transition-[grid-template-rows,opacity] duration-200 ease-(--motion-open-ease)", collapsed ? "grid-rows-[0fr]" : "grid-rows-[1fr]", className)}
      {...props}
    >
      <div ref={ref} className="min-h-0">
        {children}
      </div>
    </div>
  );
}

export { Disintegrate };
