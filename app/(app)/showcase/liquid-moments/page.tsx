import type { Metadata } from "next";

import { LiquidMomentsView } from "@/components/showcase/views/liquid-moments-view";

export const metadata: Metadata = { title: "Liquid moments · Showcase" };

export default function LiquidMomentsPage() {
  return <LiquidMomentsView />;
}
