import {
  Analytics01Icon,
  Calendar01Icon,
  ChartHistogramIcon,
  DashboardSquare01Icon,
  Folder02Icon,
  Home01Icon,
  Invoice03Icon,
  KanbanIcon,
  Mail01Icon,
  Message01Icon,
  Note01Icon,
  PlusSignIcon,
  Search01Icon,
  Settings01Icon,
  SparklesIcon,
  Target02Icon,
  Upload04Icon,
  UserMultiple02Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

/** What a quick action does: these open something over the page instead of leaving it. */
export type ShellAction = "task" | "expense" | "assistant" | "search";

export interface NavItem {
  label: string;
  icon: IconSvgElement;
  href: string;
  /** Live count on the right, read from the demo data. */
  count?: "unread" | "open-invoices";
}

export interface Workspace {
  id: "northwind" | "lumen" | "atlas";
  name: string;
  home: string;
  user: { name: string; role: string; initials: string };
  settings: string;
  actions: { label: string; icon: IconSvgElement; action?: ShellAction; href?: string }[];
  sections: { title?: string; items: NavItem[] }[];
}

const at = (path: string) => `/showcase/${path}`;

/** The three products of the showcase. Every link leads to a screen. */
export const workspaces: Workspace[] = [
  {
    id: "northwind",
    name: "Northwind Studio",
    home: at("team-overview"),
    settings: at("settings"),
    user: { name: "Claire Martin", role: "Head of Delivery", initials: "CM" },
    actions: [
      { label: "New task", icon: PlusSignIcon, action: "task" },
      { label: "Ask Copilot", icon: SparklesIcon, action: "assistant" },
    ],
    sections: [
      {
        items: [
          { label: "Overview", icon: DashboardSquare01Icon, href: at("team-overview") },
          { label: "Board", icon: KanbanIcon, href: at("kanban-board") },
          { label: "Planning", icon: Calendar01Icon, href: at("planning") },
          { label: "Inbox", icon: Mail01Icon, href: at("inbox"), count: "unread" },
          { label: "Files", icon: Folder02Icon, href: at("files") },
          { label: "Reports", icon: Analytics01Icon, href: at("reports") },
          { label: "Settings", icon: Settings01Icon, href: at("settings") },
        ],
      },
      {
        title: "Squads",
        items: [
          { label: "Growth", icon: Target02Icon, href: at("squads/growth") },
          { label: "Core platform", icon: Target02Icon, href: at("squads/core-platform") },
          { label: "Design system", icon: Target02Icon, href: at("squads/design-system") },
          { label: "Mobile app", icon: Target02Icon, href: at("squads/mobile-app") },
        ],
      },
      {
        title: "Recents",
        items: [
          { label: "Q4 capacity plan", icon: Note01Icon, href: at("reports/q4-capacity-plan") },
          { label: "Sprint 24 retro", icon: Note01Icon, href: at("reports/sprint-24-retro") },
        ],
      },
    ],
  },
  {
    id: "lumen",
    name: "Lumen Finance",
    home: at("finance-overview"),
    settings: at("settings"),
    user: { name: "Antoine Roux", role: "Chief Financial Officer", initials: "AR" },
    actions: [
      { label: "New expense", icon: PlusSignIcon, action: "expense" },
      { label: "Ask Copilot", icon: SparklesIcon, action: "assistant" },
    ],
    sections: [
      {
        items: [
          { label: "Overview", icon: DashboardSquare01Icon, href: at("finance-overview") },
          { label: "Revenue", icon: ChartHistogramIcon, href: at("revenue-analytics") },
          { label: "Cash flow", icon: Wallet01Icon, href: at("cash-flow") },
          { label: "Invoices", icon: Invoice03Icon, href: at("invoices"), count: "open-invoices" },
          { label: "Import", icon: Upload04Icon, href: at("data-import") },
          { label: "Live", icon: Analytics01Icon, href: at("live-analytics") },
        ],
      },
      {
        title: "Saved views",
        items: [
          { label: "Overdue", icon: Folder02Icon, href: at("invoices/overdue") },
          { label: "Enterprise customers", icon: UserMultiple02Icon, href: at("invoices/enterprise") },
        ],
      },
    ],
  },
  {
    id: "atlas",
    name: "Atlas Copilot",
    home: at("copilot-home"),
    settings: at("settings"),
    user: { name: "Léa Dubois", role: "Pro plan", initials: "LD" },
    actions: [
      { label: "New chat", icon: PlusSignIcon, href: at("copilot-home") },
      { label: "Search", icon: Search01Icon, action: "search" },
    ],
    sections: [
      {
        items: [
          { label: "Home", icon: Home01Icon, href: at("copilot-home") },
          { label: "Agents", icon: SparklesIcon, href: at("agents") },
          { label: "Library", icon: Folder02Icon, href: at("library") },
        ],
      },
      {
        title: "Today",
        items: [
          { label: "Q4 delivery report", icon: Message01Icon, href: at("copilot-chat") },
          { label: "Checkout research", icon: Message01Icon, href: at("chats/checkout-research") },
          { label: "Draft hiring brief", icon: Message01Icon, href: at("chats/hiring-brief") },
        ],
      },
    ],
  },
];

/** Screens that are not in a sidebar themselves: the entry they belong to, and their name in the breadcrumb. */
const children: Record<string, { parent: string; label: string }> = {
  [at("command-palette")]: { parent: at("team-overview"), label: "Command palette" },
  [at("liquid-moments")]: { parent: at("team-overview"), label: "Liquid moments" },
  [at("release-planner")]: { parent: at("planning"), label: "Release planner" },
  [at("upgrade")]: { parent: at("settings"), label: "Upgrade" },
  [at("transfer")]: { parent: at("cash-flow"), label: "Pay suppliers" },
  [at("connections")]: { parent: at("agents"), label: "Connections" },
};

export interface Place {
  workspace: Workspace;
  /** Path of the highlighted sidebar entry. */
  active: string;
  /** Position of that entry in the sidebar, top to bottom. */
  index: number;
  crumbs: { label: string; href?: string }[];
}

/** Where a path sits: its workspace, its sidebar entry and its breadcrumb. */
export function placeOf(pathname: string): Place {
  const child = children[pathname];
  const active = child?.parent ?? pathname;
  for (const workspace of workspaces) {
    const items = workspace.sections.flatMap((s) => s.items.map((item) => ({ ...item, section: s.title })));
    const index = items.findIndex((i) => i.href === active);
    if (index < 0) continue;
    const item = items[index];
    // "reports/sprint-24-retro" also hangs under Reports.
    const above = items.find((i) => i !== item && item.href.startsWith(`${i.href}/`));
    const crumbs: Place["crumbs"] = above ? [{ label: above.label, href: above.href }] : item.section ? [{ label: item.section }] : [];
    crumbs.push({ label: item.label, href: item.href });
    if (child) crumbs.push({ label: child.label });
    return { workspace, active, index, crumbs };
  }
  return { workspace: workspaces[0], active: "", index: -1, crumbs: [{ label: "Showcase" }] };
}

export type PageMove = "page-down" | "page-up" | "page-forward" | "page-back";

/** Direction of a move: along the sidebar, one level deeper or back, or across workspaces. */
export function pageMove(from: string, to: string): PageMove {
  const a = placeOf(from);
  const b = placeOf(to);
  if (a.workspace !== b.workspace) return workspaces.indexOf(b.workspace) > workspaces.indexOf(a.workspace) ? "page-forward" : "page-back";
  if (to.startsWith(`${from}/`)) return "page-forward";
  if (from.startsWith(`${to}/`)) return "page-back";
  if (a.active === b.active) return b.crumbs.length > a.crumbs.length ? "page-forward" : "page-back";
  return b.index > a.index ? "page-down" : "page-up";
}
