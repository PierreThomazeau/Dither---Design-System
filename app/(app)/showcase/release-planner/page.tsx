import type { Metadata } from "next";

import { AppShell } from "@/components/showcase/app-shell";
import { northwind } from "@/components/showcase/nav";
import { PageHeader } from "@/components/showcase/page-header";
import { ReleasePlannerView } from "@/components/showcase/views/release-planner-view";

export const metadata: Metadata = { title: "Release planner · Showcase" };

export default function ReleasePlannerPage() {
  return (
    <AppShell {...northwind("Planning")} breadcrumb={["Planning", "Release planner"]}>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Release planner" status="Week 49 · 3 releases" />
        <ReleasePlannerView />
      </div>
    </AppShell>
  );
}
