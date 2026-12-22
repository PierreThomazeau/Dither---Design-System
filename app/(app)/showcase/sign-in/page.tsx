import type { Metadata } from "next";

import { SignInScreen } from "@/components/showcase/views/sign-in-view";
import { CompanionPresence } from "@/registry/dither/blocks/companion";

export const metadata: Metadata = { title: "Sign in · Showcase" };

export default function SignInPage() {
  return (
    <main className="bg-background">
      <h1 className="sr-only">Sign in to Northwind</h1>
      <SignInScreen />
      <CompanionPresence side="bottom-right" />
    </main>
  );
}
