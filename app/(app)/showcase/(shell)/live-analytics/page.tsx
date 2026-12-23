import type { Metadata } from "next";
import { SparklesIcon } from "@hugeicons/core-free-icons";

import { Panel } from "@/components/showcase/page-header";
import { PageLink } from "@/components/showcase/page-transition";
import { EventStream, LiveHeader, LiveProvider, TopPages, VisitorsNow } from "@/components/showcase/views/live-parts";
import { ActivityHeatmap } from "@/registry/dither/blocks/activity-heatmap";
import { AnnouncementBar } from "@/registry/dither/blocks/announcement-bar";
import { Gauge } from "@/registry/dither/blocks/gauge";
import { UsageMeter } from "@/registry/dither/blocks/usage-meter";
import { Icon } from "@/registry/dither/lib/icon";

export const metadata: Metadata = { title: "Live analytics · Showcase" };

const heat = Array.from({ length: 20 * 7 }, (_, i) => {
  const weekday = i % 7;
  const wave = Math.sin(i / 9) * 3 + Math.cos(i / 4) * 2;
  return weekday > 4 ? Math.max(0, Math.round(wave / 2)) : Math.max(0, Math.round(wave + 3));
});

export default function LiveAnalytics() {
  return (
    <LiveProvider>
      <AnnouncementBar variant="promo" icon={<Icon icon={SparklesIcon} />} action={<PageLink href="/showcase/reports">See the reports</PageLink>} className="mt-1">
        The weekly numbers are ready to share.
      </AnnouncementBar>
      <div className="flex flex-col gap-5 p-5 md:p-6">
        <LiveHeader />
        <div className="grid gap-4 @4xl:grid-cols-3">
          <VisitorsNow />
          <Panel title="Site health" subtitle="Uptime, errors and latency">
            <div className="flex flex-wrap items-end justify-around gap-4">
              <Gauge value={94} label="Health score" status="good" className="w-32" />
              <Gauge value={68} label="Latency score" status="warning" className="w-32" />
            </div>
          </Panel>
          <Panel title="Quotas" subtitle="Resets Dec 1">
            <UsageMeter label="Events" max={5_000_000} segments={[{ label: "Tracked", value: 3_100_000 }, { label: "Replays", value: 600_000 }]} caption="74% used" format={(n) => `${(n / 1_000_000).toFixed(1)}M`} />
            <UsageMeter label="Seats" max={25} segments={[{ label: "Members", value: 24 }]} status="critical" caption="1 seat left" />
          </Panel>
        </div>
        <div className="grid gap-4 @5xl:grid-cols-[1.4fr_1fr]">
          <Panel title="Daily activity" subtitle="Sessions per day · last 20 weeks">
            <div className="overflow-x-auto">
              <ActivityHeatmap values={heat} start="2026-07-06" unit="sessions" />
            </div>
          </Panel>
          <TopPages />
        </div>
        <EventStream />
      </div>
    </LiveProvider>
  );
}
