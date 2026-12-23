import type { Metadata } from "next";

import { PlanningView } from "@/components/showcase/views/planning-view";

export const metadata: Metadata = { title: "Planning · Showcase" };

export default function Planning() {
  return <PlanningView />;
}
