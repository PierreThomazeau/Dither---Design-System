/** Showcase categories, in display order. */
export const categories = [
  { id: "dashboards", title: "Dashboards", description: "KPIs, charts and live data at a glance." },
  { id: "workflows", title: "Workflows", description: "Boards, tables, files and imports: work that moves, with moments." },
  { id: "ai", title: "AI", description: "Agents, reasoning and the companion." },
  { id: "account", title: "Account & settings", description: "Sign-in, billing, settings and setup." },
] as const;

export type ScreenCategory = (typeof categories)[number]["id"];

/** The showcase screens. `moments` marks screens that play the success / gather / delete moments. */
export const screens: { slug: string; title: string; description: string; workspace: string; category: ScreenCategory; moments?: boolean }[] = [
  { slug: "team-overview", title: "Team overview", description: "KPIs, workload, lead performance, rituals and an AI recap.", workspace: "Northwind Studio", category: "dashboards" },
  { slug: "finance-overview", title: "Finance overview", description: "Cash forecast, spend breakdown, approvals and transactions.", workspace: "Lumen Finance", category: "dashboards" },
  { slug: "revenue-analytics", title: "Revenue analytics", description: "Streams, bridge, ranking, costs and conversion funnel.", workspace: "Lumen Finance", category: "dashboards" },
  { slug: "live-analytics", title: "Live analytics", description: "Live visitors, health gauges, quotas, heatmap and event stream.", workspace: "Lumen Finance", category: "dashboards" },
  { slug: "release-planner", title: "Release planner", description: "Drag releases along the week and see how much support load is left for the weekend.", workspace: "Northwind Studio", category: "dashboards" },
  { slug: "transfer", title: "Pay suppliers", description: "Lift the handle out of the pool to pay; the cash forecast answers next to it.", workspace: "Lumen Finance", category: "workflows", moments: true },
  { slug: "files", title: "Files", description: "Uploads that gather into their preview at 100 %, undoable delete.", workspace: "Northwind Studio", category: "workflows", moments: true },
  { slug: "data-import", title: "Data import", description: "CSV mapping, density progress, rows gathering into the table.", workspace: "Lumen Finance", category: "workflows", moments: true },
  { slug: "liquid-moments", title: "Liquid moments", description: "Pay turns the page behind a wave of colour; Notify lands a glass toast. Both with dither dots on top.", workspace: "Northwind Studio", category: "workflows", moments: true },
  { slug: "kanban-board", title: "Kanban board", description: "Sprint board with task cards, priorities and subtasks.", workspace: "Northwind Studio", category: "workflows" },
  { slug: "invoices", title: "Invoices", description: "Table with filters, selection, pagination and bulk actions.", workspace: "Lumen Finance", category: "workflows" },
  { slug: "inbox", title: "Inbox", description: "Three panes: conversations, thread and contact details.", workspace: "Northwind Studio", category: "workflows" },
  { slug: "planning", title: "Planning", description: "Week calendar of rituals and time in meetings.", workspace: "Northwind Studio", category: "workflows" },
  { slug: "copilot-chat", title: "Copilot chat", description: "Agent run with reasoning, steps, sources and the companion.", workspace: "Atlas Copilot", category: "ai" },
  { slug: "connections", title: "Connections", description: "What an agent reads and writes, as links whose density is their traffic.", workspace: "Atlas Copilot", category: "ai", moments: true },
  { slug: "command-palette", title: "Command palette", description: "The ⌘K palette open over the dashboard.", workspace: "Northwind Studio", category: "ai" },
  { slug: "sign-in", title: "Sign in", description: "Email, one-time code, then the welcome develops in the signature.", workspace: "Northwind Studio", category: "account", moments: true },
  { slug: "lens-sign-in", title: "Lens sign in", description: "Pull the lens up from the horizon: it becomes the sign-in card.", workspace: "Northwind Studio", category: "account" },
  { slug: "upgrade", title: "Upgrade", description: "Plan, seats and payment; paying sweeps the button, the receipt develops.", workspace: "Northwind Studio", category: "account", moments: true },
  { slug: "settings", title: "Settings", description: "Brand files, revocable API keys, workspace form and save moment.", workspace: "Northwind Studio", category: "account", moments: true },
  { slug: "onboarding", title: "Onboarding", description: "Setup wizard with box choices and a checklist.", workspace: "Northwind Studio", category: "account" },
];
