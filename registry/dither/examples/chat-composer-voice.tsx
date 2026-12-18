"use client";

import * as React from "react";

import { ChatComposer } from "@/registry/dither/blocks/chat-composer";

/** Mic: the glow grows out of it and rises with the voice. Send: it settles into a wave while busy. */
export default function ChatComposerVoice() {
  const [listening, setListening] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!busy) return;
    const id = window.setTimeout(() => setBusy(false), 3200);
    return () => window.clearTimeout(id);
  }, [busy]);
  return (
    <div className="w-full max-w-xl">
      <ChatComposer
        showTools={false}
        showFooter={false}
        placeholder="Ask me anything…"
        listening={listening}
        onListeningChange={setListening}
        busy={busy}
        onStop={() => setBusy(false)}
        onSubmit={() => setBusy(true)}
      />
    </div>
  );
}
