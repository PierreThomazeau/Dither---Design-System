import type { Metadata } from "next";

import { InboxView } from "@/components/showcase/views/inbox-view";

export const metadata: Metadata = { title: "Inbox · Showcase" };

export default function Inbox() {
  return <InboxView />;
}
