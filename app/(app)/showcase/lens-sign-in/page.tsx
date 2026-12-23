import type { Metadata } from "next";

import { LensSignInView } from "@/components/showcase/views/lens-sign-in-view";

export const metadata: Metadata = { title: "Lens sign in · Showcase" };

export default function LensSignInPage() {
  return (
    <main className="bg-background">
      <LensSignInView />
    </main>
  );
}
