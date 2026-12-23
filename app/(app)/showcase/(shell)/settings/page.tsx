import type { Metadata } from "next";

import { SettingsView } from "@/components/showcase/views/settings-view";

export const metadata: Metadata = { title: "Settings · Showcase" };

export default function Settings() {
  return <SettingsView />;
}
