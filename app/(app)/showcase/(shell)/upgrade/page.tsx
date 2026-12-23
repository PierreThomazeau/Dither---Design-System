import type { Metadata } from "next";

import { PageHeader } from "@/components/showcase/page-header";
import { UpgradeView } from "@/components/showcase/views/upgrade-view";

export const metadata: Metadata = { title: "Upgrade · Showcase" };

export default function UpgradePage() {
  return (
    <>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Upgrade your plan" status="Currently on Team · 12 seats" />
        <UpgradeView />
      </div>
    </>
  );
}
