import type { Metadata } from "next";

import { AllScreensLink } from "@/components/showcase/page-transition";
import { LogoMark } from "@/components/site/logo";
import { photoSrc } from "@/components/site/photos";
import { SignInView } from "@/components/showcase/views/sign-in-view";
import { CompanionPresence } from "@/registry/dither/blocks/companion";
import { GrainImage } from "@/registry/dither/lib/grain-image";

export const metadata: Metadata = { title: "Sign in · Showcase" };

export default function SignInPage() {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-2">
      <section className="relative hidden overflow-hidden lg:block">
        {/* Framed so the white text stays on the dark ground: never narrower than its crop, and light inks in both themes. */}
        <GrainImage
          src={photoSrc("anemones-meadow")}
          alt=""
          palette="night"
          zoom={2.2}
          focus={[0.62, 0.5]}
          develop
          priority
          className="light absolute inset-y-0 left-0 w-full min-w-[86dvh]"
        />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <AllScreensLink className="flex items-center gap-2 text-sm font-semibold">
            <span className="flex size-7 items-center justify-center rounded-full bg-white text-black">
              <LogoMark className="size-3.5" />
            </span>
            Northwind Studio
          </AllScreensLink>
          <blockquote className="flex max-w-md flex-col gap-3">
            <p className="text-2xl leading-snug font-semibold tracking-tight">“Our delivery reviews went from two hours to twenty minutes.”</p>
            <footer className="text-sm text-white/80">Inès Tanaka · Product lead</footer>
          </blockquote>
        </div>
      </section>
      <section className="flex items-center justify-center p-6">
        <SignInView />
      </section>
      <CompanionPresence side="bottom-right" />
    </main>
  );
}
