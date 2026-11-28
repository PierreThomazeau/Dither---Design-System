import type { Metadata } from "next";

import { AppShell } from "@/components/showcase/app-shell";
import { northwind } from "@/components/showcase/nav";
import { PageHeader } from "@/components/showcase/page-header";
import { FilesView } from "@/components/showcase/views/files-view";
import { UsageMeter } from "@/registry/dither/blocks/usage-meter";
import { Timeline, TimelineItem } from "@/registry/dither/blocks/timeline";
import { Button } from "@/registry/dither/ui/button";

export const metadata: Metadata = { title: "Files · Showcase" };

export default function FilesPage() {
  return (
    <AppShell {...northwind("Files")} breadcrumb={["Files", "Design system"]}>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Files" status="Synced 1 min ago" people={["LD", "MR", "IT"]} actions={<Button variant="outline">New folder</Button>} />
        <div className="grid gap-6 @5xl:grid-cols-[1fr_300px]">
          <FilesView />
          <aside className="flex flex-col gap-4">
            <section className="flex flex-col gap-4 rounded-surface border bg-surface p-4 shadow-xs">
              <UsageMeter
                label="Storage"
                max={100}
                segments={[
                  { label: "Images", value: 46 },
                  { label: "Documents", value: 18 },
                ]}
                caption="64 of 100 GB"
                format={(n) => `${n} GB`}
              />
            </section>
            <section className="flex flex-col gap-3 rounded-surface border bg-surface p-4 shadow-xs">
              <h2 className="text-sm font-semibold">Activity</h2>
              <Timeline>
                <TimelineItem status="success" title="Léa uploaded Hero — Q4 launch" time="2 min ago" />
                <TimelineItem title="Marc renamed Checkout flows" time="1 h ago" />
                <TimelineItem status="warning" title="Storage at 64 %" description="Archive old exports to free space." time="today" />
                <TimelineItem title="Inès shared Sprint 24 retro" time="yesterday" />
              </Timeline>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
