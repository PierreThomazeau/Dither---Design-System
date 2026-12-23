/** The squads of Northwind Studio (plain data: server pages read it too). */
export const squads = [
  { slug: "growth", name: "Growth", lead: "Inès Moreau", initials: "IM", focus: "3 initiatives", done: 18, total: 24, tone: "bg-chart-1" },
  { slug: "core-platform", name: "Core platform", lead: "Hugo Lambert", initials: "HL", focus: "on call", done: 11, total: 22, tone: "bg-chart-4" },
  { slug: "design-system", name: "Design system", lead: "Léa Dubois", initials: "LD", focus: "v4 release", done: 16, total: 16, tone: "bg-informative" },
  { slug: "mobile-app", name: "Mobile app", lead: "Malik Benali", initials: "MB", focus: "hiring 2", done: 5, total: 20, tone: "bg-chart-2" },
] as const;
export type SquadSlug = (typeof squads)[number]["slug"];
export const squadOf = (slug: SquadSlug) => squads.find((s) => s.slug === slug)!;
