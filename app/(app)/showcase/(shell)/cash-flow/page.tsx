import type { Metadata } from "next";

import { CashFlowView } from "@/components/showcase/views/cash-flow-view";

export const metadata: Metadata = { title: "Cash flow · Showcase" };

export default function CashFlow() {
  return <CashFlowView />;
}
