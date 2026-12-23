import type { Metadata } from "next";

import { PageHeader } from "@/components/showcase/page-header";
import { TransferView } from "@/components/showcase/views/transfer-view";

export const metadata: Metadata = { title: "Pay suppliers · Showcase" };

export default function TransferPage() {
  return (
    <>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Pay suppliers" status="3 payments due this week" />
        <TransferView />
      </div>
    </>
  );
}
