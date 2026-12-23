import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight01Icon, SquareLock02Icon } from "@hugeicons/core-free-icons";

import { PUBLIC_SCREENS } from "@/lib/access";
import { hasAccess } from "@/lib/access-server";
import { ScreenLink, ScreenThumb } from "@/components/showcase/page-transition";
import { categories, previewOf, screens } from "@/components/showcase/screens";
import { Icon } from "@/registry/dither/lib/icon";
import { Badge } from "@/registry/dither/ui/badge";

export const metadata: Metadata = {
  title: "Showcase",
  description: `${screens.length} connected product screens built only with Dither components, sorted by type.`,
};

export default async function ShowcaseIndex() {
  const unlocked = await hasAccess();
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-12 md:py-16">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-muted-foreground">Dither / Showcase</p>
        <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Showcase</h1>
        <p className="max-w-2xl text-muted-foreground">
          {screens.length} screens of three connected products, assembled only from Dither components, blocks and charts. Open one, then move around with its sidebar
          or ⌘K. Every screen works in light and dark; the ones marked Moments play the success, gather and delete moments.
          {unlocked ? null : " The first screen is open to everyone; the others open with your access code."}
        </p>
        <nav aria-label="Categories" className="flex flex-wrap gap-2 pt-2">
          {categories.map((c) => (
            <a key={c.id} href={`#${c.id}`} className="inline-flex h-control-sm items-center gap-2 rounded-control border bg-surface px-4 text-sm outline-none hover:bg-hover focus-visible:shadow-focus">
              {c.title}
              <span className="font-mono text-xs text-muted-foreground tabular">{screens.filter((s) => s.category === c.id).length}</span>
            </a>
          ))}
        </nav>
      </header>
      {categories.map((c) => (
      <section key={c.id} id={c.id} className="flex scroll-mt-20 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight">{c.title}</h2>
          <p className="text-sm text-muted-foreground">{c.description}</p>
        </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {screens.filter((s) => s.category === c.id).map((s) => {
          // Without the code, locked screens stay frozen: their preview, a lock, and a link to unlock.
          const locked = !unlocked && !PUBLIC_SCREENS.has(s.slug);
          return (
          <li key={s.slug}>
            <ScreenLink
              href={locked ? `/access?next=/showcase/${s.slug}` : `/showcase/${s.slug}`}
              aria-label={locked ? `${s.title} (needs the access code)` : undefined}
              data-pixel-hover=""
              className="group flex h-full flex-col gap-1 rounded-surface bg-background-muted p-1 outline-none focus-visible:shadow-focus"
            >
              <ScreenThumb slug={s.slug}>
              <div className="relative isolate aspect-[16/10] overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border bg-surface">
                {/* Preview of the screen (generated from the live page, light and dark). */}
                <Image
                  src={`/showcase/${previewOf(s.slug)}-light.webp`}
                  alt={`${s.title} screen, light mode`}
                  fill
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover object-top-left transition-transform duration-(--duration-liquid) ease-(--ease-out-soft) group-hover:scale-[1.03] dark:hidden" style={locked ? { scale: "1" } : undefined}
                />
                <Image
                  src={`/showcase/${previewOf(s.slug)}-dark.webp`}
                  alt={`${s.title} screen, dark mode`}
                  fill
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="hidden object-cover object-top-left transition-transform duration-(--duration-liquid) ease-(--ease-out-soft) group-hover:scale-[1.03] dark:block" style={locked ? { scale: "1" } : undefined}
                />
                {s.moments ? <Badge variant="tag" className="absolute top-3 left-3">Moments</Badge> : null}
                {locked ? (
                  <span className="absolute top-2.5 right-2.5 flex h-7 items-center gap-1.5 frost-control rounded-full px-2.5 text-xs font-medium">
                    <Icon icon={SquareLock02Icon} className="size-3.5" />
                    Access code
                  </span>
                ) : (
                  <span className="absolute top-2.5 right-2.5 flex size-7 items-center justify-center rounded-full frost-control">
                    <Icon icon={ArrowUpRight01Icon} className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                )}
              </div>
              </ScreenThumb>
              <div className="flex flex-col gap-0.5 px-3 pt-2 pb-3">
                <span className="text-sm font-semibold">{s.title}</span>
                <span className="text-sm text-muted-foreground">{s.description}</span>
                <span className="mt-1 font-mono text-xs text-muted-foreground">{s.workspace}</span>
              </div>
            </ScreenLink>
          </li>
          );
        })}
      </ul>
      </section>
      ))}
    </main>
  );
}
