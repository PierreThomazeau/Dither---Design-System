import Link from "next/link";

import { Logo } from "@/components/site/logo";
import { photoSrc } from "@/components/site/photos";
import { GrainImage } from "@/registry/dither/lib/grain-image";
import { gitConfig, version } from "@/lib/shared";

const columns = [
  {
    title: "Product",
    links: [
      ["Docs", "/docs"],
      ["Components", "/docs/components/button"],
      ["Charts", "/docs/charts"],
      ["Showcase", "/showcase"],
    ],
  },
  {
    title: "Resources",
    links: [
      ["Tokens", "/tokens"],
      ["Installation", "/docs/installation"],
      ["MCP server", "/docs/mcp"],
      ["llms.txt", "/llms.txt"],
    ],
  },
  {
    title: "Project",
    links: [
      ["License", "/license"],
      ["GitHub", `https://github.com/${gitConfig.user}/${gitConfig.repo}`],
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">A React + Tailwind design system with a pixel dither texture as its signature.</p>
          <span className="font-mono text-xs text-muted-foreground">v{version}</span>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2 text-sm">
            <span className="font-medium text-foreground">{c.title}</span>
            {c.links.map(([label, href]) => (
              <Link key={href} href={href} className="w-fit text-muted-foreground hover:text-foreground">
                {label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      {/* The page ends in the leaves. */}
      <GrainImage src={photoSrc("leaves")} alt="" focus={[0.5, 0.3]} dissolve="top" reach={0.8} className="h-56 w-full md:h-80" />
    </footer>
  );
}
