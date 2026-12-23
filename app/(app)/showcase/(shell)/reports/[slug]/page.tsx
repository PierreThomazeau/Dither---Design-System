import type { Metadata } from "next";

import { CapacityReport } from "@/components/showcase/views/capacity-report";
import { RetroReport } from "@/components/showcase/views/retro-report";

const reports = {
  "q4-capacity-plan": { title: "Q4 capacity plan", View: CapacityReport },
  "sprint-24-retro": { title: "Sprint 24 retro", View: RetroReport },
};
type Slug = keyof typeof reports;
type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(reports).map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${reports[(await params).slug as Slug].title} · Showcase` };
}

export default async function ReportPage({ params }: Props) {
  const { View } = reports[(await params).slug as Slug];
  return <View />;
}
