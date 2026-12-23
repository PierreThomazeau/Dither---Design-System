import type { Metadata } from "next";

import { LibraryView } from "@/components/showcase/views/library-view";

export const metadata: Metadata = { title: "Library · Showcase" };

export default function Library() {
  return <LibraryView />;
}
