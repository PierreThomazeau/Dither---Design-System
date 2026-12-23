"use client";

import * as React from "react";
import { SparklesIcon } from "@hugeicons/core-free-icons";

import { CompanionAnchor, type CompanionPhase, type CompanionStatus } from "@/registry/dither/blocks/companion";
import { Bubble, Message } from "@/registry/dither/blocks/message";
import { Icon } from "@/registry/dither/lib/icon";

/* ------------------------------------------------------------------ *
 * Simulated assistant for the showcase: no network, canned answers.
 * The prompt picks the scenario: "deep / analysis" = slow (the
 * companion gets bored, then lazy, its dots turn red), "live / error" =
 * error, anything else = a quick answer.
 * ------------------------------------------------------------------ */

type ChatMessage = {
  id: number;
  from: "user" | "assistant";
  text: string;
  state?: "thinking" | "streaming" | "done" | "error" | "stopped";
  meta?: string;
};

type Scenario = "fast" | "slow" | "error";

export type Replies = Record<Exclude<Scenario, "error">, string>;
function pickScenario(text: string): Scenario {
  const t = text.toLowerCase();
  if (/(live|error|fail|break)/.test(t)) return "error";
  if (/(deep|analy|compare|sprints)/.test(t)) return "slow";
  return "fast";
}

export function useSimulatedAssistant(replies: Replies) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [status, setStatus] = React.useState<CompanionStatus>("idle");
  const timers = React.useRef<number[]>([]);
  const nextId = React.useRef(1);

  const clear = React.useCallback(() => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  }, []);
  React.useEffect(() => clear, [clear]);

  const patch = (id: number, p: Partial<ChatMessage>) => setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, ...p } : m)));

  const send = (text: string) => {
    clear();
    const scenario = pickScenario(text);
    const userId = nextId.current++;
    const id = nextId.current++;
    setMessages((ms) => [...ms, { id: userId, from: "user", text }, { id, from: "assistant", text: "", state: "thinking" }]);
    setStatus("thinking");
    const started = performance.now();
    const think = scenario === "slow" ? 13000 : scenario === "error" ? 2800 : 1600;
    timers.current.push(
      window.setTimeout(() => {
        if (scenario === "error") {
          patch(id, { state: "error", text: "I couldn't reach the live data source. Try again in a moment." });
          setStatus("error");
          return;
        }
        setStatus("responding");
        const reply = replies[scenario];
        let i = 0;
        const iv = window.setInterval(() => {
          i = Math.min(reply.length, i + 3);
          patch(id, { state: "streaming", text: reply.slice(0, i) });
          if (i >= reply.length) {
            window.clearInterval(iv);
            const secs = Math.round((performance.now() - started) / 1000);
            patch(id, { state: "done", meta: `Atlas 2 · ${secs} s` });
            setStatus("done");
          }
        }, 28);
        timers.current.push(iv);
      }, think),
    );
  };

  const stop = () => {
    clear();
    setMessages((ms) => ms.map((m) => (m.state === "thinking" || m.state === "streaming" ? { ...m, state: "stopped", text: m.text || "Stopped." } : m)));
    setStatus("idle");
  };

  /** Typing puts the companion in "listening" (unless it is busy). */
  const typing = (value: string) =>
    setStatus((s) => (s === "thinking" || s === "responding" ? s : value.trim() ? "listening" : "idle"));

  const busy = status === "thinking" || status === "responding";
  return { messages, status, busy, send, stop, typing };
}

const THINKING_TEXT: Partial<Record<CompanionPhase, string>> = {
  thinking: "Thinking…",
  slow: "Still thinking, this one takes a while…",
  stalled: "Taking longer than usual…",
};

/** The messages of a simulated chat. The companion stands on the last answer. */
export function ChatMessages({ messages, phase, companionSize = 72 }: { messages: ChatMessage[]; phase: CompanionPhase; companionSize?: number }) {
  const lastAssistant = messages.findLast((m) => m.from === "assistant")?.id;
  return messages.map((m) =>
    m.from === "user" ? (
      <Message key={m.id} from="user">
        <Bubble>{m.text}</Bubble>
      </Message>
    ) : (
      <Message key={m.id} from="assistant" meta={m.id === lastAssistant ? undefined : m.meta} className="[&>div]:max-w-full">
        {m.id === lastAssistant ? <CompanionAnchor size={companionSize} className="-mb-1" /> : null}
        {m.state === "thinking" ? (
          <p className="flex items-center gap-1.5 px-1 text-sm text-muted-foreground" aria-live="polite">
            <Icon icon={SparklesIcon} size={14} />
            {THINKING_TEXT[phase] ?? "Thinking…"}
          </p>
        ) : (
          <Bubble variant={m.state === "error" ? "error" : undefined}>{m.text}</Bubble>
        )}
        {m.id === lastAssistant && m.meta ? <span className="px-1 font-mono text-xs text-muted-foreground tabular">{m.meta}</span> : null}
      </Message>
    ),
  );
}
