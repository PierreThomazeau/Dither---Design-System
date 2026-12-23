import type { Metadata } from "next";

import { PageHeader } from "@/components/showcase/page-header";
import { ReleasePlannerView } from "@/components/showcase/views/release-planner-view";

export const metadata: Metadata = { title: "Release planner · Showcase" };

export default function ReleasePlannerPage() {
  return (
    <>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Release planner" status="Week 49 · 3 releases" />
        <ReleasePlannerView />
      </div>
    </>
  );
}
