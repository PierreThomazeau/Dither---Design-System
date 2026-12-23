"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { useTheme } from "next-themes";
import { Menu01Icon, Moon02Icon, Notification02Icon, Search01Icon, SidebarLeft01Icon, SidebarRight01Icon, SparklesIcon, Sun03Icon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";

import { LogoMark } from "@/components/site/logo";
import { CompanionPresence } from "@/registry/dither/blocks/companion";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Button } from "@/registry/dither/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/registry/dither/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/registry/dither/ui/popover";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/registry/dither/ui/sheet";
import { SidePanel, SidePanelInset, SidePanelLayout, SidePanelProvider, SidePanelTrigger, useSidePanel } from "@/registry/dither/ui/side-panel";

import { AssistantPanel } from "./assistant-panel";
import { CreateDialog, type CreateKind } from "./create-dialog";
import { placeOf, workspaces, type NavItem, type Place, type ShellAction, type Workspace } from "./nav";
import { AllScreensLink, PageLink, PageTransition, usePageMove } from "./page-transition";
import { ShowcasePalette } from "./palette";
import { useDemo } from "./store";

const ShellContext = React.createContext<{
  slot: HTMLElement | null;
  register: (label: string) => () => void;
  run: (action: ShellAction) => void;
} | null>(null);

/** Opens what the shell owns from any page: the search palette, the assistant, a new task or expense. */
export function useShell() {
  const ctx = React.useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used inside <AppShell>.");
  return ctx;
}

/** A button that opens something of the shell (server pages can use it too). */
export function ShellButton({ action, onClick, ...props }: React.ComponentProps<typeof Button> & { action: ShellAction }) {
  const { run } = useShell();
  return (
    <Button
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) run(action);
      }}
      {...props}
    />
  );
}

/** The page's own content for the right-hand Side Panel (SidePanelHeader / Content / Footer). */
export function PagePanel({ label, children }: { label: string; children: React.ReactNode }) {
  const { slot, register } = useShell();
  React.useEffect(() => register(label), [register, label]);
  return slot ? createPortal(children, slot) : null;
}

const rowClass = "flex h-control-xs w-full items-center gap-2.5 rounded-control px-2.5 text-left text-sm text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:shadow-focus";

function NavCount({ count }: { count: NonNullable<NavItem["count"]> }) {
  const threads = useDemo("threads");
  const invoices = useDemo("invoices");
  const n = count === "unread" ? threads.filter((t) => t.unread && !t.archived).length : invoices.filter((i) => i.status === "Pending" || i.status === "Overdue").length;
  return n ? <span className="font-mono text-xs tabular">{n}</span> : null;
}

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <PageLink
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(rowClass, active && "bg-surface font-medium text-foreground shadow-xs dark:bg-background-muted")}
    >
      <Icon icon={item.icon} />
      <span className="flex-1 truncate">{item.label}</span>
      {item.count ? <NavCount count={item.count} /> : null}
    </PageLink>
  );
}

const notifications = [
  { title: "Hugo asked about the API rate limits", time: "08:12", href: "/showcase/inbox" },
  { title: "Offsite Lisbon is waiting for your approval", time: "Yesterday", href: "/showcase/cash-flow" },
  { title: "Sprint 24 retro was shared with you", time: "Mon", href: "/showcase/reports/sprint-24-retro" },
];

function Notifications() {
  const [open, setOpen] = React.useState(false);
  const [seen, setSeen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setSeen(true); }}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-xs" aria-label={seen ? "Notifications" : `Notifications, ${notifications.length} new`} className="relative">
          <Icon icon={Notification02Icon} />
          {seen ? null : <span className="absolute top-1 right-1 size-1.5 rounded-full bg-brand" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" side="top" className="w-80 gap-1 p-2">
        <PopoverTitle className="px-2 py-1">Notifications</PopoverTitle>
        {notifications.map((n) => (
          <PageLink key={n.title} href={n.href} onClick={() => setOpen(false)} className="flex items-baseline gap-3 rounded-control-min px-2 py-2 outline-none hover:bg-hover focus-visible:shadow-focus">
            <span className="flex-1">{n.title}</span>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">{n.time}</span>
          </PageLink>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function WorkspaceMenu({ workspace, onNavigate }: { workspace: Workspace; onNavigate?: () => void }) {
  const go = usePageMove();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-control w-full shrink-0 items-center gap-2.5 rounded-control px-1.5 text-left outline-none hover:bg-hover focus-visible:shadow-focus">
        <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-primary-foreground">
          <LogoMark className="size-3.5" />
        </span>
        <span className="flex-1 truncate text-sm font-semibold">{workspace.name}</span>
        <Icon icon={UnfoldMoreIcon} className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={workspace.id}
          onValueChange={(id) => {
            onNavigate?.();
            go(workspaces.find((w) => w.id === id)!.home);
          }}
        >
          {workspaces.map((w) => (
            <DropdownMenuRadioItem key={w.id} value={w.id}>{w.name}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => { onNavigate?.(); go(workspace.settings); }}>Settings</DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/showcase/sign-in">Sign out</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Workspace, quick actions, navigation and account: the sidebar, and the sheet on small screens. */
function SidebarContent({ place, onNavigate }: { place: Place; onNavigate?: () => void }) {
  const { run } = useShell();
  const { workspace } = place;
  return (
    <>
      <WorkspaceMenu workspace={workspace} onNavigate={onNavigate} />
      <nav className="flex flex-col gap-0.5" aria-label="Quick actions">
        {workspace.actions.map((a) =>
          a.href ? (
            <PageLink key={a.label} href={a.href} onClick={onNavigate} className={rowClass}>
              <Icon icon={a.icon} />
              {a.label}
            </PageLink>
          ) : (
            <button key={a.label} type="button" className={rowClass} onClick={() => { onNavigate?.(); if (a.action) run(a.action); }}>
              <Icon icon={a.icon} />
              {a.label}
            </button>
          ),
        )}
      </nav>
      {workspace.sections.map((s) => (
        <nav key={s.title ?? "main"} className="flex flex-col gap-0.5" aria-label={s.title ?? "Main"}>
          {s.title ? <span className="px-2.5 pb-1 text-xs text-muted-foreground">{s.title}</span> : null}
          {s.items.map((item) => (
            <NavLink key={item.href} item={item} active={item.href === place.active} onNavigate={onNavigate} />
          ))}
        </nav>
      ))}
      <div className="mt-auto flex items-center gap-2.5 px-1.5">
        <Avatar size="sm">
          <AvatarFallback>{workspace.user.initials}</AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{workspace.user.name}</span>
          <span className="truncate text-xs text-muted-foreground">{workspace.user.role}</span>
        </span>
        <Notifications />
      </div>
    </>
  );
}

const noop = () => () => {};

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // The theme is only known in the browser: render a neutral state on the server to avoid a hydration mismatch.
  const mounted = React.useSyncExternalStore(noop, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <Button variant="outline" size="icon-sm" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setTheme(dark ? "light" : "dark")}>
      <Icon icon={dark ? Sun03Icon : Moon02Icon} />
    </Button>
  );
}

const slowMoListeners = new Set<() => void>();
function subscribeSlowMo(l: () => void) {
  if (slowMoListeners.size === 0) {
    try {
      if (localStorage.getItem("dither-slowmo") === "1") document.documentElement.setAttribute("data-slowmo", "");
    } catch {}
  }
  slowMoListeners.add(l);
  queueMicrotask(l);
  return () => void slowMoListeners.delete(l);
}

/** Slow motion ×4 for the pixel animations (pixel-shape clocks + the panels' CSS holds), to read a contour frame by frame. */
function SlowMoToggle() {
  // The attribute on <html> is the store (restored from localStorage on first read).
  const on = React.useSyncExternalStore(
    subscribeSlowMo,
    () => document.documentElement.hasAttribute("data-slowmo"),
    () => false,
  );
  const toggle = () => {
    const next = !on;
    document.documentElement.toggleAttribute("data-slowmo", next);
    try {
      localStorage.setItem("dither-slowmo", next ? "1" : "0");
    } catch {}
    slowMoListeners.forEach((l) => l());
  };
  return (
    <Button variant="outline" size="sm" aria-pressed={on} onClick={toggle} className="hidden aria-pressed:bg-hover md:inline-flex">
      <span className="font-mono tabular">{on ? "×4" : "×1"}</span>
      Slow
    </Button>
  );
}

const pixelListeners = new Set<() => void>();
function subscribePixel(l: () => void) {
  if (pixelListeners.size === 0) {
    try {
      if (localStorage.getItem("dither-pixel") === "2") document.documentElement.setAttribute("data-pixel", "2");
    } catch {}
  }
  pixelListeners.add(l);
  queueMicrotask(l);
  return () => void pixelListeners.delete(l);
}

/** Pixel size of the shape engine (merge, erosion, hover, gather): 1 or 2 px, as the prototype's slider. */
function PixelSizeToggle() {
  const two = React.useSyncExternalStore(
    subscribePixel,
    () => document.documentElement.getAttribute("data-pixel") === "2",
    () => false,
  );
  const toggle = () => {
    const next = !two;
    if (next) document.documentElement.setAttribute("data-pixel", "2");
    else document.documentElement.removeAttribute("data-pixel");
    try {
      localStorage.setItem("dither-pixel", next ? "2" : "1");
    } catch {}
    pixelListeners.forEach((l) => l());
  };
  return (
    <Button variant="outline" size="sm" aria-pressed={two} onClick={toggle} className="hidden aria-pressed:bg-hover md:inline-flex">
      <span className="font-mono tabular">{two ? "2px" : "1px"}</span>
      Pixel
    </Button>
  );
}

const subscribeResize = (l: () => void) => {
  window.addEventListener("resize", l);
  return () => window.removeEventListener("resize", l);
};

/**
 * One Side Panel, two views: the page's own panel ("default", filled by <PagePanel>) and the AI assistant.
 * The assistant is mounted on first open and kept: the conversation survives closing it and changing page.
 * On small screens it covers the page instead of pushing it.
 */
function ShellPanel({ label, slotRef }: { label: string | null; slotRef: (el: HTMLElement | null) => void }) {
  const { open, view, setOpen } = useSidePanel();
  const assistant = view === "assistant" || !label;
  const viewport = React.useSyncExternalStore(subscribeResize, () => window.innerWidth, () => 1280);
  const [assistantMounted, setAssistantMounted] = React.useState(false);
  if (open && view === "assistant" && !assistantMounted) setAssistantMounted(true);
  // The page left with its panel open: close it.
  const orphan = open && view !== "assistant" && !label;
  React.useEffect(() => {
    if (orphan) setOpen(false);
  }, [orphan, setOpen]);
  return (
    <SidePanel label={assistant ? "AI assistant" : label} width={Math.min(assistant ? 400 : 380, viewport)} className="max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-40 max-md:bg-background max-md:[&>div]:pl-2">
      {assistantMounted ? (
        <div className={cn("flex min-h-0 flex-1 flex-col", !assistant && "hidden")}>
          <AssistantPanel />
        </div>
      ) : null}
      <div ref={slotRef} className={cn("flex min-h-0 flex-1 flex-col", assistant && "hidden")} />
    </SidePanel>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const place = placeOf(pathname);
  const { open: panelOpen, view, toggleView } = useSidePanel();
  const [sidebar, setSidebar] = React.useState(true);
  const [menu, setMenu] = React.useState(false);
  const [palette, setPalette] = React.useState(false);
  const [create, setCreate] = React.useState<CreateKind | null>(null);
  const [slot, setSlot] = React.useState<HTMLElement | null>(null);
  const [panelLabel, setPanelLabel] = React.useState<string | null>(null);

  const register = React.useCallback((label: string) => {
    setPanelLabel(label);
    return () => setPanelLabel((l) => (l === label ? null : l));
  }, []);
  const run = (action: ShellAction) => {
    if (action === "assistant") {
      if (!(panelOpen && view === "assistant")) toggleView("assistant");
    } else if (action === "search") setPalette(true);
    else setCreate(action);
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      setPalette((o) => !o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <ShellContext.Provider value={{ slot, register, run }}>
      <div className="relative flex h-dvh overflow-hidden bg-background text-foreground">
        <aside className={cn("hidden h-dvh w-60 shrink-0 flex-col gap-5 overflow-y-auto px-3 py-4 lg:flex", !sidebar && "lg:hidden")}>
          <SidebarContent place={place} />
        </aside>
        <SidePanelLayout>
          <SidePanelInset>
            <header className="flex h-16 shrink-0 items-center gap-2 px-4 md:px-6">
              <Button variant="outline" size="icon-sm" aria-label={sidebar ? "Hide sidebar" : "Show sidebar"} aria-pressed={!sidebar} className="hidden lg:inline-flex" onClick={() => setSidebar((o) => !o)}>
                <Icon icon={SidebarLeft01Icon} />
              </Button>
              <Sheet open={menu} onOpenChange={setMenu}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon-sm" aria-label="Open menu" className="lg:hidden">
                    <Icon icon={Menu01Icon} />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" aria-describedby={undefined} className="w-72 p-4 pt-14">
                  <SheetTitle className="sr-only">Menu</SheetTitle>
                  <SidebarContent place={place} onNavigate={() => setMenu(false)} />
                </SheetContent>
              </Sheet>
              <nav aria-label="Breadcrumb" className="flex h-control-sm min-w-0 items-center gap-2 rounded-control border bg-surface px-4 text-sm">
                {place.crumbs.map((c, i) => {
                  const last = i === place.crumbs.length - 1;
                  return (
                    <React.Fragment key={c.label}>
                      {i > 0 ? <span className="text-muted-foreground max-sm:hidden">/</span> : null}
                      {last || !c.href ? (
                        <span aria-current={last ? "page" : undefined} className={cn("truncate", last ? "font-medium" : "text-muted-foreground max-sm:hidden")}>{c.label}</span>
                      ) : (
                        <PageLink href={c.href} className="truncate rounded-control text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus max-sm:hidden">{c.label}</PageLink>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
              <div className="ml-auto flex items-center gap-1.5">
                <Button variant="outline" size="icon-sm" aria-label="Search" aria-keyshortcuts="Meta+K Control+K" onClick={() => setPalette(true)}>
                  <Icon icon={Search01Icon} />
                </Button>
                <SlowMoToggle />
                <PixelSizeToggle />
                <ThemeToggle />
                {panelLabel ? (
                  <SidePanelTrigger asChild view="default">
                    <Button variant="outline" size="icon-sm" aria-label={`Toggle ${panelLabel.toLowerCase()} panel`}>
                      <Icon icon={SidebarRight01Icon} />
                    </Button>
                  </SidePanelTrigger>
                ) : null}
                <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
                  <AllScreensLink>All screens</AllScreensLink>
                </Button>
                <SidePanelTrigger asChild view="assistant">
                  <Button variant="outline" size="sm" aria-label="AI assistant" className="aria-expanded:bg-hover">
                    <Icon icon={SparklesIcon} />
                    <span className="hidden sm:inline">AI assistant</span>
                  </Button>
                </SidePanelTrigger>
              </div>
            </header>
            <PageTransition>
              <main className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain bg-background">{children}</main>
            </PageTransition>
          </SidePanelInset>
          <ShellPanel label={panelLabel} slotRef={setSlot} />
          <CompanionPresence className="lg:left-64" />
        </SidePanelLayout>
        <ShowcasePalette open={palette} onOpenChange={setPalette} run={run} />
        <CreateDialog kind={create} onClose={() => setCreate(null)} />
      </div>
    </ShellContext.Provider>
  );
}

/**
 * Showcase app shell, mounted once for every screen: the sidebar, the top bar and the assistant stay in
 * place while the page changes under them (PageTransition). The workspace, the highlighted entry and the
 * breadcrumb come from the path (nav.ts). Only <main> scrolls; PageHeader sticks to the top of it.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidePanelProvider defaultView="assistant">
      <Shell>{children}</Shell>
    </SidePanelProvider>
  );
}
