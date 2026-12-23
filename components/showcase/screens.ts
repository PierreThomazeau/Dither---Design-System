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
  { slug: "squads/growth", title: "Squad", description: "How one squad delivers, who is in it, and its tasks from the board.", workspace: "Northwind Studio", category: "dashboards" },
  { slug: "reports", title: "Reports", description: "Delivery and goals of the quarter, then every report.", workspace: "Northwind Studio", category: "dashboards" },
  { slug: "cash-flow", title: "Cash flow", description: "Forecast, movements of the month and expenses to approve.", workspace: "Lumen Finance", category: "dashboards" },
  { slug: "transfer", title: "Pay suppliers", description: "Lift the handle out of the pool to pay; the cash forecast answers next to it.", workspace: "Lumen Finance", category: "workflows", moments: true },
  { slug: "files", title: "Files", description: "Uploads that gather into their preview at 100 %, undoable delete.", workspace: "Northwind Studio", category: "workflows", moments: true },
  { slug: "data-import", title: "Data import", description: "CSV mapping, density progress, rows gathering into the table.", workspace: "Lumen Finance", category: "workflows", moments: true },
  { slug: "liquid-moments", title: "Liquid moments", description: "Pay turns the page behind a wave of colour; Notify lands a glass toast. Both with dither dots on top.", workspace: "Northwind Studio", category: "workflows", moments: true },
  { slug: "kanban-board", title: "Kanban board", description: "Sprint board with drag and drop, a list, a timeline and the task on the side.", workspace: "Northwind Studio", category: "workflows" },
  { slug: "invoices", title: "Invoices", description: "Filters, pages, bulk actions and the invoice on the side.", workspace: "Lumen Finance", category: "workflows" },
  { slug: "inbox", title: "Inbox", description: "Read, search, reply, star and archive with undo.", workspace: "Northwind Studio", category: "workflows" },
  { slug: "planning", title: "Planning", description: "Day, week and month of rituals, filtered by squad.", workspace: "Northwind Studio", category: "workflows" },
  { slug: "reports/q4-capacity-plan", title: "Capacity plan", description: "A report you can answer: lend hours from one squad to another until everyone fits.", workspace: "Northwind Studio", category: "workflows" },
  { slug: "reports/sprint-24-retro", title: "Sprint retro", description: "Notes, votes, and decisions that become tasks on the board.", workspace: "Northwind Studio", category: "workflows" },
  { slug: "copilot-home", title: "Copilot home", description: "A new chat: the companion, four ways to start, and the conversation.", workspace: "Atlas Copilot", category: "ai" },
  { slug: "copilot-chat", title: "Copilot chat", description: "Agent run with reasoning, steps, sources and the companion.", workspace: "Atlas Copilot", category: "ai" },
  { slug: "chats/checkout-research", title: "Research chat", description: "Twelve interviews summed up, with a chart and its sources.", workspace: "Atlas Copilot", category: "ai" },
  { slug: "agents", title: "Agents", description: "Turn agents on or off, run one and watch its steps.", workspace: "Atlas Copilot", category: "ai" },
  { slug: "library", title: "Library", description: "What Copilot made and read, with abstract covers.", workspace: "Atlas Copilot", category: "ai" },
  { slug: "connections", title: "Connections", description: "What an agent reads and writes, as links whose density is their traffic.", workspace: "Atlas Copilot", category: "ai", moments: true },
  { slug: "command-palette", title: "Command palette", description: "The ⌘K palette: every page of the three workspaces.", workspace: "Northwind Studio", category: "ai" },
  { slug: "sign-in", title: "Sign in", description: "Email, one-time code, then the welcome develops in the signature.", workspace: "Northwind Studio", category: "account", moments: true },
  { slug: "lens-sign-in", title: "Lens sign in", description: "Pull the lens up from the horizon: it becomes the sign-in card.", workspace: "Northwind Studio", category: "account" },
  { slug: "upgrade", title: "Upgrade", description: "Plan, seats and payment; paying sweeps the button, the receipt develops.", workspace: "Northwind Studio", category: "account", moments: true },
  { slug: "settings", title: "Settings", description: "Seven sections: members, billing, API keys, security and more.", workspace: "Northwind Studio", category: "account", moments: true },
  { slug: "onboarding", title: "Onboarding", description: "Four steps; your answers decide which screen opens.", workspace: "Northwind Studio", category: "account" },
];

/** File name of a screen's preview: /showcase/<name>-light.webp and -dark.webp. */
export const previewOf = (slug: string) => slug.replace(/\//g, "-");
