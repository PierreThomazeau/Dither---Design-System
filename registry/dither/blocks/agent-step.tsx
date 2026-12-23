"use client";

import * as React from "react";
import { CheckmarkCircle02Icon, Loading03Icon } from "@hugeicons/core-free-icons";

import { DensityPlot, type Shade } from "@/registry/dither/lib/density-plot";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";

type AgentStepStatus = "done" | "running" | "queued";

const statusIcon: Record<AgentStepStatus, React.ReactNode> = {
  done: <Icon icon={CheckmarkCircle02Icon} className="text-positive-ink" />,
  running: <Icon icon={Loading03Icon} className="animate-spin text-brand-ink motion-reduce:animate-none" />,
  queued: <span className="m-0.5 size-3 rounded-full border-[1.5px] border-border-strong" />,
};

function AgentSteps({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol data-slot="agent-steps" className={cn("flex flex-col", className)} {...props} />;
}

export interface AgentStepProps extends Omit<React.ComponentProps<"li">, "title"> {
  status?: AgentStepStatus;
  title: React.ReactNode;
  /** Tool name, query, file… in muted text. */
  detail?: React.ReactNode;
}

/** The thread to the next step: solid once done, thinning ahead while it runs, a few dots when it waits. */
const thread: Record<AgentStepStatus, Shade> = {
  done: (_, __, out) => {
    out.d = 1.2;
    out.c = 0;
  },
  running: (_, y, out, { h }) => {
    out.d = 1.1 * (y / h) ** 0.8;
    out.c = 0;
  },
  queued: (_, __, out) => {
    out.d = 0.28;
    out.c = 0;
  },
};
const THREAD_TONE: Record<AgentStepStatus, readonly string[]> = { done: ["--border-strong"], running: ["--brand"], queued: ["--border-strong"] };

/** One step of an AI agent run (tool call, search…): Done / Running / Queued. */
function AgentStep({ status = "queued", title, detail, className, ...props }: AgentStepProps) {
  return (
    <li
      data-slot="agent-step"
      data-status={status}
      aria-current={status === "running" ? "step" : undefined}
      className={cn("group/agent-step relative flex items-center gap-2 pb-4 text-sm last:pb-0", status === "queued" && "text-muted-foreground", className)}
      {...props}
    >
      <span className="flex size-4 shrink-0 items-center justify-center">{statusIcon[status]}</span>
      <span aria-hidden="true" className="absolute bottom-0.5 left-1.5 h-3 w-1 group-last/agent-step:hidden">
        <DensityPlot shade={thread[status]} colors={THREAD_TONE[status]} />
      </span>
      <span className={cn("font-medium", status === "queued" && "font-normal")}>{title}</span>
      {detail ? <span className="min-w-0 truncate font-mono text-xs text-muted-foreground">{detail}</span> : null}
      <span className="sr-only">({status})</span>
    </li>
  );
}

export { AgentStep, AgentSteps, type AgentStepStatus };
