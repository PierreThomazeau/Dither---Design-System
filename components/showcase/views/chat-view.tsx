"use client";

import * as React from "react";
import { File02Icon } from "@hugeicons/core-free-icons";

import { CompanionAnchor } from "@/registry/dither/blocks/companion";
import { Bubble, Message } from "@/registry/dither/blocks/message";
import { ReasoningBlock } from "@/registry/dither/blocks/reasoning-block";
import { ResponseActions } from "@/registry/dither/blocks/response-actions";
import { SourceCard } from "@/registry/dither/blocks/source-card";
import { SplitBar } from "@/registry/dither/charts/split-bar";
import { Icon } from "@/registry/dither/lib/icon";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";

import type { Replies } from "../assistant-panel";
import { CopilotChat, CopilotComposer, CopilotMessages } from "../copilot-composer";
import { Panel } from "../page-header";

const card = "w-full rounded-field border bg-surface p-4 shadow-xs";

type Chat = {
  question: string;
  asked: string;
  thought: { label: string; text: string };
  answer: React.ReactNode;
  copy: string;
  sources: { title: string; meta: string; file?: boolean }[];
  prompts: string[];
  placeholder: string;
  replies: Replies;
};

const chats = {
  "checkout-research": {
    question: "We ran 12 interviews about the checkout. What stops people, and what should we fix first?",
    asked: "You · 8:55",
    thought: { label: "Thought for 14 seconds", text: "Read 12 transcripts, grouped what people said by step, then counted how many people met each problem before ranking them." },
    answer: (
      <>
        <Bubble>People do not leave because of the price. They leave because they see it too late: 9 of 12 only found the total on the last page.</Bubble>
        <div className={card}>
          <h2 className="text-sm font-semibold">What people said about each step</h2>
          <p className="mb-2 text-xs text-muted-foreground">Remarks, against and in favour</p>
          <SplitBar negativeLabel="Against" positiveLabel="In favour" data={[{ label: "Total", value: -9 }, { label: "Card form", value: -6 }, { label: "Address", value: -3 }, { label: "Speed", value: 5 }, { label: "Receipt", value: 8 }]} />
        </div>
        <Bubble>I would start with the total: show it from the first page, taxes included. The card form comes next, its error messages do not say which field is wrong.</Bubble>
      </>
    ),
    copy: "Show the total from the first page, taxes included. Then fix the error messages of the card form.",
    sources: [{ title: "Interviews, week 46", meta: "12 transcripts", file: true }, { title: "Checkout redesign", meta: "Board, ATL-142" }, { title: "critique-notes-w46.pdf", meta: "Uploaded by you", file: true }],
    prompts: ["Turn this into two tasks", "Quote three people", "Write a test plan"],
    placeholder: "Ask about the interviews…",
    replies: {
      fast: "Done. I kept it to the two problems most people met: the total that comes too late and the card errors that do not name the field. Shall I add them to the board, under ATL-142?",
      slow: "I read the 12 interviews again next to the numbers. The people who saw the total early finished twice as often, whatever the amount. That makes it the first thing to test, before the card form.",
    },
  },
  "hiring-brief": {
    question: "Draft a hiring brief for an iOS engineer in the Mobile app squad. One page, plain words.",
    asked: "You · 8:20",
    thought: { label: "Thought for 6 seconds", text: "Took the squad's mission and its next two sprints, then kept only what someone needs to decide whether to apply." },
    answer: (
      <>
        <Bubble>Here is a first draft. It leaves out the salary range, which Antoine has to confirm.</Bubble>
        <article className={`${card} flex flex-col gap-4 md:p-6`}>
          <h2 className="text-xl font-semibold tracking-tight">iOS engineer, Mobile app</h2>
          <p className="text-sm leading-6">You will build the app our customers open on the train: boards that work without a connection, and notifications people are glad to get. You join Malik and Chloé, a squad of two that should be four.</p>
          <div className="grid gap-4 @xl:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold">Your first three months</h3>
              <ul className="flex list-disc flex-col gap-1 pl-4 text-sm leading-6 text-muted-foreground">
                <li>Ship offline boards on iOS</li>
                <li>Cut the start-up time in half</li>
                <li>Share the on-call week with the squad</li>
              </ul>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold">What we look for</h3>
              <ul className="flex list-disc flex-col gap-1 pl-4 text-sm leading-6 text-muted-foreground">
                <li>An app in the store you are proud of</li>
                <li>Clear writing, in English</li>
                <li>Care for people who cannot see or tap well</li>
              </ul>
            </div>
          </div>
        </article>
      </>
    ),
    copy: "iOS engineer, Mobile app. You will build the app our customers open on the train.",
    sources: [{ title: "Mobile hiring", meta: "Email from Malik" }, { title: "Q4 capacity plan", meta: "Report" }],
    prompts: ["Make it shorter", "Write the Android version", "Add interview questions"],
    placeholder: "Ask for a change to the brief…",
    replies: {
      fast: "Done, the brief is updated. The mission now comes first and the list of tools is gone. Malik can read it before it goes online. Shall I send it to him?",
      slow: "I compared it with the last five briefs. The ones that name the first project get more answers, so I moved offline boards to the top and cut everything that any company could have written.",
    },
  },
} satisfies Record<string, Chat>;
export type ChatSlug = keyof typeof chats;

/** A past chat that can go on: the answer, its sources, and the composer. */
export function ChatView({ slug }: { slug: ChatSlug }) {
  const c: Chat = chats[slug];
  return (
    <div className="grid flex-1 gap-5 p-5 md:p-6 @5xl:grid-cols-[1fr_300px]">
      <CopilotChat replies={c.replies} className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-5">
        <Message from="user" meta={c.asked} avatar={<Avatar size="xs"><AvatarFallback>LD</AvatarFallback></Avatar>}>
          <Bubble>{c.question}</Bubble>
        </Message>
        <Message from="assistant" meta="Copilot" className="[&>div]:max-w-full [&>div]:min-w-0 [&>div]:flex-1">
          <CompanionAnchor size={72} className="-mb-1" />
          <ReasoningBlock label={c.thought.label}>{c.thought.text}</ReasoningBlock>
          {c.answer}
          <ResponseActions copyText={c.copy} className="-ml-1.5" />
        </Message>
        <CopilotMessages />
        <div className="sticky bottom-3 z-20 mt-auto">
          <CopilotComposer placeholder={c.placeholder} prompts={c.prompts} />
        </div>
      </CopilotChat>
      <aside>
        <Panel title="Sources" subtitle={`${c.sources.length} used in this answer`}>
          <div className="flex flex-col gap-2">
            {c.sources.map((s, i) => <SourceCard key={s.title} index={i + 1} icon={s.file ? <Icon icon={File02Icon} /> : undefined} title={s.title} meta={s.meta} className="max-w-none" />)}
          </div>
        </Panel>
      </aside>
    </div>
  );
}
