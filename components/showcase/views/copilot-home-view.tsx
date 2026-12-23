"use client";

import * as React from "react";
import { Analytics01Icon, File02Icon, Message01Icon, Search01Icon, UserMultiple02Icon } from "@hugeicons/core-free-icons";

import { CompanionAnchor } from "@/registry/dither/blocks/companion";
import { StarterPrompt } from "@/registry/dither/blocks/starter-prompt";
import { Icon } from "@/registry/dither/lib/icon";
import { Button } from "@/registry/dither/ui/button";

import { CopilotChat, CopilotComposer, CopilotMessages, useCopilot } from "../copilot-composer";
import { PageLink } from "../page-transition";

const replies = {
  fast: "Here is the short version. The week is on track: 50 of 82 points are shipped, the checkout redesign is two steps from done, and Mobile app is the one squad with too much to do. Shall I write it up as a report?",
  slow: "I went through six sprints and 48 critique notes. Three things come back: reviews wait on one person, mobile work is planned on two people instead of four, and the best weeks are the ones with fewer than five open tasks per squad.",
};

const starters = [
  { icon: Analytics01Icon, title: "Sum up the week", description: "Delivery, risks and what is due" },
  { icon: Search01Icon, title: "Compare the last six sprints", description: "A deeper look, takes a moment" },
  { icon: UserMultiple02Icon, title: "Prepare my 1:1 with Hugo", description: "Open points and good news" },
  { icon: File02Icon, title: "Draft the Friday update", description: "Five lines for the whole company" },
];

const recents = [
  { href: "/showcase/copilot-chat", title: "Q4 delivery report", when: "9:41" },
  { href: "/showcase/chats/checkout-research", title: "Checkout research", when: "8:55" },
  { href: "/showcase/chats/hiring-brief", title: "Draft hiring brief", when: "8:20" },
];

function Welcome() {
  const { send } = useCopilot();
  return (
    <div className="my-auto flex flex-col items-center gap-8 py-8">
      <div className="flex flex-col items-center gap-4 text-center">
        <CompanionAnchor size={150} />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-semibold tracking-tight">Good morning, Léa</h1>
          <p className="text-muted-foreground">What should we look at first?</p>
        </div>
      </div>
      <div className="grid w-full gap-2 @xl:grid-cols-2">
        {starters.map((s) => <StarterPrompt key={s.title} className="max-w-none" icon={<Icon icon={s.icon} />} title={s.title} description={s.description} onClick={() => send(s.title)} />)}
      </div>
      <section className="flex w-full flex-col gap-1">
        <h2 className="px-3 text-xs font-medium text-muted-foreground">Pick up where you left off</h2>
        {recents.map((r) => (
          <PageLink key={r.href} href={r.href} className="flex h-control items-center gap-3 rounded-control px-3 text-sm outline-none hover:bg-hover focus-visible:shadow-focus">
            <Icon icon={Message01Icon} className="text-muted-foreground" />
            <span className="flex-1 truncate">{r.title}</span>
            <span className="font-mono text-xs text-muted-foreground">{r.when}</span>
          </PageLink>
        ))}
      </section>
    </div>
  );
}

function Conversation({ onReset }: { onReset: () => void }) {
  const { messages } = useCopilot();
  if (!messages.length) return <Welcome />;
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="truncate text-lg font-semibold tracking-tight">{messages[0].text}</h1>
        <Button variant="outline" size="sm" onClick={onReset}>New chat</Button>
      </div>
      <CopilotMessages />
    </>
  );
}

/** A new chat: the companion and four ways to start. The first message turns the page into the conversation. */
export function CopilotHomeView() {
  const [chat, setChat] = React.useState(0);
  return (
    <CopilotChat key={chat} replies={replies} className="mx-auto flex w-full max-w-2xl min-w-0 flex-1 flex-col gap-5 p-5 md:p-6">
      <Conversation onReset={() => setChat((n) => n + 1)} />
      <div className="sticky bottom-3 z-20 mt-auto">
        <CopilotComposer placeholder="Ask anything about your work…" />
      </div>
    </CopilotChat>
  );
}
