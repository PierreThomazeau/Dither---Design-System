/* ------------------------------------------------------------------ *
 * Access code (Pierre): Dither is free but not open source. A preview is
 * public (a few core primitives, the principles, tokens and the first
 * showcase screen); everything with real added value (blocks, charts,
 * AI, moments, the dither itself, the other screens, the MCP server and
 * llms files) opens with a code. The code lives in DITHER_ACCESS_CODE
 * (Vercel env), never in the repository. The browser keeps a cookie
 * holding a hash of the code, so changing the code signs everyone out.
 * Tools (shadcn CLI, MCP clients) send it as `Authorization: Bearer <code>`.
 * ------------------------------------------------------------------ */

import registry from "@/registry.json";

export const ACCESS_COOKIE = "dither-access";

/** Core primitives open without the code (close to stock shadcn: little added value). */
export const PUBLIC_COMPONENTS = [
  "button", "input", "textarea", "select", "tabs", "checkbox", "radio-group", "switch",
  "toggle", "badge", "kbd", "avatar", "separator", "tooltip", "alert",
] as const;

/** Public docs pages, by slug ("" = the docs home). */
const PUBLIC_DOCS = new Set<string>([
  "", "installation", "changelog", "foundations/principles", "foundations/tokens",
  ...PUBLIC_COMPONENTS.map((c) => `components/${c}`),
]);

/** Public showcase screens; the others are shown frozen (preview image) on the index. */
export const PUBLIC_SCREENS = new Set(["team-overview"]);

type RegistryItem = { name: string; registryDependencies?: string[] };

/** Public registry items: the public components, everything they install, and the theme. */
const PUBLIC_REGISTRY = (() => {
  const items = new Map((registry.items as RegistryItem[]).map((i) => [i.name, i]));
  const out = new Set<string>();
  const add = (name: string) => {
    const item = items.get(name);
    if (!item || out.has(name)) return;
    out.add(name);
    for (const d of item.registryDependencies ?? []) add(d.replace(/^@dither\//, ""));
  };
  for (const c of PUBLIC_COMPONENTS) add(c);
  add("theme");
  return out;
})();

const docSlug = (rest: string) => rest.replace(/^\//, "").replace(/\.(md|mdx|txt)$/, "").replace(/\/$/, "");

export function isPublicDoc(url: string) {
  const path = url.split("#")[0];
  if (path === "/docs") return true;
  return path.startsWith("/docs/") && PUBLIC_DOCS.has(docSlug(path.slice(5)));
}

/** Does this path need the code? Landing, license, access page, tokens, assets and the public preview don't. */
export function isGated(pathname: string) {
  if (pathname.startsWith("/docs.")) return false; // the docs home as markdown
  if (pathname === "/docs" || pathname.startsWith("/docs/")) return !isPublicDoc(pathname);
  if (pathname.startsWith("/llms.mdx/docs")) return !PUBLIC_DOCS.has(docSlug(pathname.slice("/llms.mdx/docs".length)).replace(/^index$/, ""));
  if (pathname.startsWith("/showcase/")) return !PUBLIC_SCREENS.has(pathname.split("/")[2] ?? "");
  if (pathname.startsWith("/r/")) return !PUBLIC_REGISTRY.has(pathname.slice(3).replace(/\.json$/, ""));
  return ["/mcp", "/llms"].some((p) => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(`${p}.`) || pathname.startsWith(`${p}-`));
}

/** The configured code. In development, "dither" when nothing is set; in production, none (the gate stays closed). */
export function accessCode(): string | null {
  const code = process.env.DITHER_ACCESS_CODE?.trim();
  if (code) return code;
  return process.env.NODE_ENV === "production" ? null : "dither";
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`dither-access-v1:${text}`));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time comparison of two strings of hex. */
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Cookie value for a valid code. */
export async function accessToken(code: string) {
  return sha256(code);
}

/** Is this submitted code the right one? */
export async function checkCode(submitted: string) {
  const code = accessCode();
  if (!code || !submitted) return false;
  return same(await sha256(submitted.trim()), await sha256(code));
}

/** Is this cookie value (or bearer code) valid? */
export async function checkAccess({ cookie, bearer }: { cookie?: string; bearer?: string }) {
  const code = accessCode();
  if (!code) return false;
  const expected = await sha256(code);
  if (cookie && same(cookie, expected)) return true;
  if (bearer && same(await sha256(bearer.trim()), expected)) return true;
  return false;
}

/** Only same-site paths after unlocking (no open redirect). */
export function safeNext(next: string | null | undefined) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/docs";
  return next;
}
