import type { Metadata } from "next";

import { OnboardingView } from "@/components/showcase/views/onboarding-view";

export const metadata: Metadata = { title: "Onboarding · Showcase" };

export default function Onboarding() {
  return <OnboardingView />;
}
