"use client";

import * as React from "react";
import { Archive02Icon, ArrowLeft01Icon, Mail01Icon, StarIcon } from "@hugeicons/core-free-icons";

import { ChatComposer } from "@/registry/dither/blocks/chat-composer";
import { Timeline, TimelineItem } from "@/registry/dither/blocks/timeline";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/dither/ui/empty";
import { Tabs, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";
import { toast } from "@/registry/dither/ui/toast";

import { SearchField } from "../controls";
import { PageLink } from "../page-transition";
import { patchThread, squads, useDemo, type Thread } from "../store";

const activity: Record<string, React.ReactNode> = {
  review: (
    <>
      <TimelineItem status="success" title="Review slides shared" time="10:15" />
      <TimelineItem title="Commented on ATL-142" time="Yesterday" />
      <TimelineItem status="warning" title="Accessibility sign-off pending" time="Mon" />
    </>
  ),
  limits: (
    <>
      <TimelineItem title="Moved ATL-149 to In progress" time="Yesterday" />
      <TimelineItem status="success" title="Closed ATL-128" time="Nov 20" />
    </>
  ),
  budget: <TimelineItem status="success" title="Approved the hiring plan" time="Yesterday" />,
  referral: (
    <>
      <TimelineItem title="Started the A/B test" time="Mon" />
      <TimelineItem status="success" title="Closed ATL-133" time="Nov 19" />
    </>
  ),
  hiring: (
    <>
      <TimelineItem title="Shared 4 profiles" time="Mon" />
      <TimelineItem status="warning" title="Mobile app at 125% capacity" time="Mon" />
    </>
  ),
};

function ThreadRow({ thread: t, active, onOpen }: { thread: Thread; active: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={active ? "true" : undefined}
      className={cn("flex w-full gap-3 rounded-field p-3 text-left outline-none hover:bg-hover focus-visible:shadow-focus", active && "lg:bg-background-muted")}
    >
      <Avatar size="sm"><AvatarFallback>{t.who}</AvatarFallback></Avatar>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-sm", t.unread ? "font-semibold" : "font-medium")}>{t.name}</span>
          {t.unread ? <span className="size-1.5 shrink-0 rounded-full bg-brand" role="img" aria-label="Unread" /> : null}
          {t.starred ? <Icon icon={StarIcon} size={12} className="shrink-0 fill-current" /> : null}
          <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">{t.time}</span>
        </span>
        <span className="truncate text-sm">{t.subject}</span>
        <span className="truncate text-xs text-muted-foreground">{t.mails.at(-1)?.body}</span>
      </span>
    </button>
  );
}

/** Three panes; below lg, the list and the conversation take turns. */
export function InboxView() {
  const threads = useDemo("threads").filter((t) => !t.archived);
  const [query, setQuery] = React.useState("");
  const [tab, setTab] = React.useState("all");
  const [id, setId] = React.useState("review");
  const [reading, setReading] = React.useState(false);
  const q = query.trim().toLowerCase();
  const shown = threads.filter(
    (t) => (tab === "all" || (tab === "unread" ? t.unread : t.mention)) && (!q || `${t.name} ${t.subject} ${t.mails.map((m) => m.body).join(" ")}`.toLowerCase().includes(q)),
  );
  const thread = threads.find((t) => t.id === id) ?? threads[0];
  const unread = threads.filter((t) => t.unread).length;
  const squad = squads.find((s) => s.lead === thread?.name);

  const open = (t: Thread) => {
    setId(t.id);
    setReading(true);
    if (t.unread) patchThread(t.id, { unread: false });
  };
  const archive = (t: Thread) => {
    patchThread(t.id, { archived: true });
    setReading(false);
    toast.undo(`Archived “${t.subject}”`, { onUndo: () => patchThread(t.id, { archived: false }) });
  };

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[320px_1fr] xl:grid-cols-[320px_1fr_260px]">
      <section aria-label="Conversations" className={cn("min-w-0 flex-col gap-3 p-4 lg:flex lg:border-r", reading ? "hidden" : "flex")}>
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold tracking-tight">Inbox</h1>
          <span className="font-mono text-xs text-muted-foreground tabular">{unread} unread</span>
        </div>
        <SearchField value={query} onValueChange={setQuery} label="Search messages" className="max-w-none" />
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList size="xs" className="w-full">
            <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
            <TabsTrigger value="unread" className="flex-1">Unread</TabsTrigger>
            <TabsTrigger value="mentions" className="flex-1">Mentions</TabsTrigger>
          </TabsList>
        </Tabs>
        {shown.length ? (
          <ul className="flex flex-col gap-1">
            {shown.map((t) => <li key={t.id}><ThreadRow thread={t} active={t.id === thread?.id} onOpen={() => open(t)} /></li>)}
          </ul>
        ) : (
          <Empty variant="dither" className="max-h-72">
            <EmptyHeader>
              <EmptyTitle>{q ? "No message matches" : "Nothing here"}</EmptyTitle>
              <EmptyDescription>{q ? "Try a name or a word from the message." : "You are up to date."}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>
      {thread ? (
        <>
          <section aria-label="Conversation" className={cn("min-w-0 flex-col lg:flex", reading ? "flex" : "hidden")}>
            <header className="flex items-center gap-2 border-b px-5 py-3">
              <Button variant="ghost" size="icon-sm" aria-label="Back to messages" className="-ml-2 lg:hidden" onClick={() => setReading(false)}><Icon icon={ArrowLeft01Icon} /></Button>
              <div className="flex min-w-0 flex-col">
                <h2 className="truncate text-base font-semibold">{thread.subject}</h2>
                <span className="text-xs text-muted-foreground">{thread.name}, you · {thread.mails.length} {thread.mails.length === 1 ? "message" : "messages"}</span>
              </div>
              <div className="ml-auto flex gap-1">
                <Button variant="ghost" size="icon-sm" aria-label="Star" aria-pressed={!!thread.starred} className="aria-pressed:[&_svg]:fill-current" onClick={() => patchThread(thread.id, { starred: !thread.starred })}><Icon icon={StarIcon} /></Button>
                <Button variant="ghost" size="icon-sm" aria-label="Mark as unread" onClick={() => { patchThread(thread.id, { unread: true }); setReading(false); }}><Icon icon={Mail01Icon} /></Button>
                <Button variant="ghost" size="icon-sm" aria-label="Archive" onClick={() => archive(thread)}><Icon icon={Archive02Icon} /></Button>
              </div>
            </header>
            <div className="flex flex-1 flex-col gap-6 p-5">
              {thread.mails.map((m, i) => (
                <article key={i} className="flex gap-3">
                  <Avatar size="sm"><AvatarFallback>{m.who}</AvatarFallback></Avatar>
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold">{m.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{m.time}</span>
                    </p>
                    <p className="text-sm leading-6">{m.body}</p>
                  </div>
                </article>
              ))}
              <div className="sticky bottom-4 mt-auto">
                <ChatComposer
                  key={thread.id}
                  showTools={false}
                  showFooter={false}
                  placeholder={`Reply to ${thread.name.split(" ")[0]}…`}
                  onSubmit={(body) => patchThread(thread.id, { time: "Now", mails: [...thread.mails, { who: "CM", name: "Claire Martin", time: "Just now", body }] })}
                />
              </div>
            </div>
          </section>
          <aside aria-label="Details" className="hidden flex-col gap-5 border-l p-5 xl:flex">
            <div className="flex flex-col items-center gap-2 text-center">
              <Avatar size="xl"><AvatarFallback>{thread.who}</AvatarFallback></Avatar>
              <span className="text-sm font-semibold">{thread.name}</span>
              <span className="text-xs text-muted-foreground">{thread.role}</span>
              {thread.tag ? <Badge variant="outline">{thread.tag}</Badge> : null}
              {squad ? <Button asChild variant="outline" size="sm" className="mt-1"><PageLink href={`/showcase/squads/${squad.slug}`}>Open {squad.name}</PageLink></Button> : null}
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-medium text-muted-foreground">Related activity</h3>
              <Timeline>{activity[thread.id]}</Timeline>
            </div>
          </aside>
        </>
      ) : (
        <Empty variant="dither" className="m-5">
          <EmptyHeader>
            <EmptyTitle>Inbox zero</EmptyTitle>
            <EmptyDescription>Everything is archived.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  );
}
