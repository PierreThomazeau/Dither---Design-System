import { AppShell } from "@/components/showcase/app-shell";

/** One shell for all the screens with a sidebar: it stays mounted while the page changes. */
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
