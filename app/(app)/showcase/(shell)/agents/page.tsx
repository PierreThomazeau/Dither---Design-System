import type { Metadata } from "next";

import { AgentsView } from "@/components/showcase/views/agents-view";

export const metadata: Metadata = { title: "Agents · Showcase" };

export default function Agents() {
  return <AgentsView />;
}
