import { DitherFill } from "@/registry/dither/lib/dither";

/** A total and its bar, without a label over each part: for parts too thin to carry one. What is left is dither. */
export function HoursBar({ total, display, caption, parts, legend = false }: { total: number; display: string; caption: string; parts: { label: string; value: number; tone: string }[]; legend?: boolean }) {
  const used = parts.reduce((sum, part) => sum + part.value, 0);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <span className="font-heading text-3xl leading-none font-semibold tracking-tight tabular">{display}</span>
        <span className="text-sm text-muted-foreground">{caption}</span>
      </div>
      <div role="meter" aria-label="Hours used" aria-valuemin={0} aria-valuemax={total} aria-valuenow={used} className="flex h-3 gap-1">
        {parts.map((part) => (
          <span key={part.label} className={`h-full rounded-[3px] transition-[width] duration-(--duration-liquid) ease-(--ease-out-soft) ${part.tone}`} style={{ width: `${(part.value / total) * 100}%` }} />
        ))}
        {used < total ? <span className="relative h-full flex-1 overflow-hidden rounded-[3px]"><DitherFill variant="organic" /></span> : null}
      </div>
      {legend ? (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {parts.map((part) => (
            <span key={part.label} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-[2px] ${part.tone}`} />{part.label} <span className="font-mono text-foreground tabular">{part.value}h</span></span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
