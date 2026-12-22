import type { Metadata } from "next";

import { AppShell } from "@/components/showcase/app-shell";
import { lumen } from "@/components/showcase/nav";
import { PageHeader } from "@/components/showcase/page-header";
import { TransferView } from "@/components/showcase/views/transfer-view";

export const metadata: Metadata = { title: "Pay suppliers · Showcase" };

export default function TransferPage() {
  return (
    <AppShell {...lumen("Cash flow")} breadcrumb={["Cash flow", "Transfer"]}>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Pay suppliers" status="3 payments due this week" />
        <TransferView />
      </div>
    </AppShell>
  );
}
