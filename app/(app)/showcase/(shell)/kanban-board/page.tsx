import type { Metadata } from "next";

import { KanbanView } from "@/components/showcase/views/kanban-view";

export const metadata: Metadata = { title: "Kanban board · Showcase" };

export default function KanbanBoard() {
  return <KanbanView />;
}
