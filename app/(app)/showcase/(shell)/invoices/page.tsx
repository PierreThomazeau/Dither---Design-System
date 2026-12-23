import type { Metadata } from "next";

import { InvoicesView } from "@/components/showcase/views/invoices-view";

export const metadata: Metadata = { title: "Invoices · Showcase" };

export default function Invoices() {
  return <InvoicesView />;
}
