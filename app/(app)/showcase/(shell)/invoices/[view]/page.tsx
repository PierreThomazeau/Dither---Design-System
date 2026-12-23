import type { Metadata } from "next";

import { InvoicesView } from "@/components/showcase/views/invoices-view";

const views = ["overdue", "enterprise"] as const;

export const metadata: Metadata = { title: "Invoices · Showcase" };
export const dynamicParams = false;
export const generateStaticParams = () => views.map((view) => ({ view }));

/** A saved view of the invoices: the same screen with its filters already set. */
export default async function InvoicesSavedView({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  return <InvoicesView view={views.find((v) => v === view)} />;
}
