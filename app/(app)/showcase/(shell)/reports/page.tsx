import type { Metadata } from "next";

import { ReportsView } from "@/components/showcase/views/reports-view";

export const metadata: Metadata = { title: "Reports · Showcase" };

export default function Reports() {
  return <ReportsView />;
}
