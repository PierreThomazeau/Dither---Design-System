import type { Metadata } from "next";

import { AppShell } from "@/components/showcase/app-shell";
import { lumen } from "@/components/showcase/nav";
import { PageHeader } from "@/components/showcase/page-header";
import { ImportView } from "@/components/showcase/views/import-view";

export const metadata: Metadata = { title: "Data import · Showcase" };

export default function DataImportPage() {
  return (
    <AppShell {...lumen("Import")} breadcrumb={["Finance", "Import"]}>
      <div className="flex flex-col gap-6 p-5 md:p-6">
        <PageHeader title="Import transactions" status="Last import 3 days ago" />
        <div className="mx-auto w-full max-w-4xl">
          <ImportView />
        </div>
      </div>
    </AppShell>
  );
}
