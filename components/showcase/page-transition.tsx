"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { pageMove } from "./nav";
import { screens } from "./screens";

/* ------------------------------------------------------------------ *
 * Moving between showcase screens. A link knows where it starts and
 * where it leads, so it names the direction of the move; the page is
 * then uncovered by a dither front going that way
 * (styles/page-transition.css). From the index, the card itself grows
 * into the screen.
 * ------------------------------------------------------------------ */

const PAGE = {
  "page-down": "page page-down",
  "page-up": "page page-up",
  "page-forward": "page page-forward",
  "page-back": "page page-back",
  // The card grows into the whole screen: nothing moves inside it.
  "screen-open": "none",
  "screen-close": "none",
  // The browser's back button carries no direction.
  default: "page page-back",
};

const SCREEN = { "screen-open": "screen", "screen-close": "screen", default: "none" };

const screenName = (slug: string) => `screen-${slug.replace(/\W/g, "-")}`;

/** The page area of the shell. A new page is a new element, so it also starts scrolled to the top. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <React.ViewTransition key={pathname} enter={PAGE} exit={PAGE} default="none">
      {children}
    </React.ViewTransition>
  );
}

/** The whole screen, shared with its card on the index. */
export function ScreenFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <React.ViewTransition name={screenName(pathname.replace("/showcase/", ""))} share={SCREEN} default="none">
      <div className="flex min-h-dvh flex-col bg-background">{children}</div>
    </React.ViewTransition>
  );
}

/** The picture of a card on the index. */
export function ScreenThumb({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <React.ViewTransition name={screenName(slug)} share={SCREEN} default="none">
      {children}
    </React.ViewTransition>
  );
}

/** Link to a screen from the index: the card grows into it. */
export function ScreenLink(props: React.ComponentProps<typeof Link>) {
  return <Link transitionTypes={["screen-open"]} {...props} />;
}

/** Back to the index, at the category of the current screen: the screen shrinks into its card. */
export function AllScreensLink(props: Omit<React.ComponentProps<typeof Link>, "href">) {
  const pathname = usePathname();
  const category = screens.find((s) => `/showcase/${s.slug}` === pathname)?.category;
  return <Link href={category ? `/showcase#${category}` : "/showcase"} transitionTypes={["screen-close"]} {...props} />;
}

/** Link between two screens of the showcase. */
export function PageLink({ href, ...props }: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string }) {
  const from = usePathname();
  return <Link href={href} transitionTypes={[pageMove(from, href)]} {...props} />;
}

/** The same move from code (menus, command palette, after a form). */
export function usePageMove() {
  const from = usePathname();
  const router = useRouter();
  return (href: string) => {
    if (href !== from) router.push(href, { transitionTypes: [pageMove(from, href)] });
  };
}
