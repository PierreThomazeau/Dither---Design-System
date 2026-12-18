"use client";

import * as React from "react";
import { ArrowUp02Icon, SentIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";
import { ActionButton } from "@/registry/dither/ui/action-button";
import { Button } from "@/registry/dither/ui/button";

export default function ActionButtonDemo() {
  const [round, setRound] = React.useState(0);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <ActionButton resetKey={round} icon={<Icon icon={ArrowUp02Icon} />} pendingLabel="Paying" successLabel="Paid" onAction={() => new Promise((r) => setTimeout(r, 900))}>
          Pay now
        </ActionButton>
        <ActionButton resetKey={round} icon={<Icon icon={SentIcon} />} pendingLabel="Sending" successLabel="Sent" onAction={() => new Promise((r) => setTimeout(r, 700))}>
          Send invoice
        </ActionButton>
      </div>
      <Button variant="ghost" size="sm" onClick={() => setRound((n) => n + 1)}>
        Reset
      </Button>
    </div>
  );
}
