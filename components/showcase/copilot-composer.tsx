"use client";

import * as React from "react";

import { ChatComposer } from "@/registry/dither/blocks/chat-composer";
import { CompanionLayer, type CompanionPhase } from "@/registry/dither/blocks/companion";

import { ChatMessages, useSimulatedAssistant, type Replies } from "./assistant-panel";

type Assistant = ReturnType<typeof useSimulatedAssistant> & { phase: CompanionPhase };
const CopilotContext = React.createContext<Assistant | null>(null);

export function useCopilot() {
  const ctx = React.useContext(CopilotContext);
  if (!ctx) throw new Error("useCopilot must be used inside <CopilotChat>.");
  return ctx;
}

/** Copilot conversation column: one companion (placed by <CompanionAnchor />), driven by the composer below. */
export function CopilotChat({ className, replies, children }: { className?: string; replies?: Replies; children: React.ReactNode }) {
  const assistant = useSimulatedAssistant(replies);
  const [phase, setPhase] = React.useState<CompanionPhase>("idle");
  return (
    <CopilotContext.Provider value={{ ...assistant, phase }}>
      <CompanionLayer companion={{ status: assistant.status, onPhaseChange: setPhase }} className={className}>
        {children}
      </CompanionLayer>
    </CopilotContext.Provider>
  );
}

/** What was said since the page opened, kept in view while it is written. */
export function CopilotMessages() {
  const { messages, phase } = useCopilot();
  const end = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "end" });
  }, [messages]);
  return (
    <>
      <ChatMessages messages={messages} phase={phase} companionSize={72} />
      <div ref={end} className="-mt-5 h-0 scroll-mb-56" />
    </>
  );
}

const narrow = "(max-width: 639px)";
const onNarrow = (notify: () => void) => {
  const media = window.matchMedia(narrow);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

/** Sits at the bottom of the conversation, on an opaque ground: the text scrolls away behind the box, not between its buttons. */
export function CopilotComposer({ placeholder = "Ask Copilot to refine, chart or share the report…", prompts = [] }: { placeholder?: string; prompts?: string[] }) {
  const a = useCopilot();
  const isNarrow = React.useSyncExternalStore(onNarrow, () => window.matchMedia(narrow).matches, () => false);
  return (
    <div className="relative isolate flex min-w-0 flex-col gap-2 before:absolute before:inset-x-0 before:top-10 before:-bottom-6 before:-z-10 before:bg-background">
      <ChatComposer showTools={!isNarrow} placeholder={placeholder} mode="Agent" busy={a.busy} onStop={a.stop} onSubmit={(v) => a.send(v)} onValueChange={a.typing} />
      {prompts.length && !a.messages.length ? (
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap">
          {prompts.map((p) => (
            <button key={p} type="button" onClick={() => a.send(p)} className="inline-flex h-control-sm shrink-0 items-center rounded-control border bg-surface px-3 text-sm font-medium outline-none hover:bg-hover focus-visible:shadow-focus">
              {p}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
