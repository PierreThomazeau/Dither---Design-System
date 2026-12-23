import type { Metadata } from "next";

import { AllScreensLink } from "@/components/showcase/page-transition";
import { LogoMark } from "@/components/site/logo";
import { photoSrc } from "@/components/site/photos";
import { SignInView } from "@/components/showcase/views/sign-in-view";
import { CompanionPresence } from "@/registry/dither/blocks/companion";
import { GrainImage } from "@/registry/dither/lib/grain-image";
import { Button } from "@/registry/dither/ui/button";

export const metadata: Metadata = { title: "Sign in · Showcase" };

/** The picture fills the screen; everything on it is frost, so no text ever touches the image. */
export default function SignInPage() {
  return (
    <main data-full-bleed className="relative isolate flex min-h-dvh flex-col items-center justify-center px-4 py-20">
      <GrainImage
        src={photoSrc("leaves")}
        alt=""
        palette="moss"
        zoom={1.3}
        focus={[0.5, 0.42]}
        develop
        priority
        className="light fixed inset-0 -z-10"
      />
      <Button asChild variant="frost" size="sm" className="absolute top-4 left-4 sm:top-6 sm:left-6">
        <AllScreensLink>
          <LogoMark className="size-3.5" />
          Northwind Studio
        </AllScreensLink>
      </Button>
      <SignInView frost />
      <CompanionPresence side="bottom-right" />
    </main>
  );
}
