import type { Metadata } from "next";

import { AppShell } from "@/components/showcase/app-shell";
import { northwind } from "@/components/showcase/nav";
import { PageHeader } from "@/components/showcase/page-header";
import { UpgradeView } from "@/components/showcase/views/upgrade-view";

export const metadata: Metadata = { title: "Upgrade · Showcase" };

export default function UpgradePage() {
  return (
    <AppShell {...northwind("Settings")} breadcrumb={["Settings", "Billing", "Upgrade"]}>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Upgrade your plan" status="Currently on Team · 12 seats" />
        <UpgradeView />
      </div>
    </AppShell>
  );
}
