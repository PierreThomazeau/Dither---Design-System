import { ScreenFrame } from "@/components/showcase/page-transition";

export default function ShowcaseLayout({ children }: { children: React.ReactNode }) {
  return <ScreenFrame>{children}</ScreenFrame>;
}
