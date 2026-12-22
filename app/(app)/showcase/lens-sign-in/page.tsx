import type { Metadata } from "next";

import { LensSignInView } from "@/components/showcase/views/lens-sign-in-view";
import { CompanionPresence } from "@/registry/dither/blocks/companion";

export const metadata: Metadata = { title: "Lens sign in · Showcase" };

export default function LensSignInPage() {
  return (
    <main className="bg-background">
      <LensSignInView />
      <CompanionPresence side="bottom-right" />
    </main>
  );
}
