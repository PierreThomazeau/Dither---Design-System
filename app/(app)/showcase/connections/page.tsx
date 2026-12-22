import type { Metadata } from "next";

import { AppShell } from "@/components/showcase/app-shell";
import { atlas } from "@/components/showcase/nav";
import { PageHeader } from "@/components/showcase/page-header";
import { ConnectionsView } from "@/components/showcase/views/connections-view";

export const metadata: Metadata = { title: "Connections · Showcase" };

export default function ConnectionsPage() {
  return (
    <AppShell {...atlas("Agents")} breadcrumb={["Agents", "Atlas agent", "Connections"]}>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Connections" status="Checked a minute ago" />
        <ConnectionsView />
      </div>
    </AppShell>
  );
}
