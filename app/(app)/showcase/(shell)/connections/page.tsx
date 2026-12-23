import type { Metadata } from "next";

import { PageHeader } from "@/components/showcase/page-header";
import { ConnectionsView } from "@/components/showcase/views/connections-view";

export const metadata: Metadata = { title: "Connections · Showcase" };

export default function ConnectionsPage() {
  return (
    <>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Connections" status="Checked a minute ago" />
        <ConnectionsView />
      </div>
    </>
  );
}
