import type { Metadata } from "next";

import { CopilotHomeView } from "@/components/showcase/views/copilot-home-view";

export const metadata: Metadata = { title: "Copilot home · Showcase" };

export default function CopilotHome() {
  return <CopilotHomeView />;
}
