import type { Metadata } from "next";

import { RevenueView } from "@/components/showcase/views/revenue-view";

export const metadata: Metadata = { title: "Revenue analytics · Showcase" };

export default function RevenueAnalytics() {
  return <RevenueView />;
}
