/* Proximity hover: the pixels never show over what covers their button, and leave nothing behind.
   Usage: pnpm qa:hover [--only overlays,tour] [--theme dark] */
import { allPages, BASE, launch, only } from "./shared.mjs";

const theme = process.argv.includes("--theme") ? process.argv[process.argv.indexOf("--theme") + 1] : "light";
const parts = only() ?? ["overlays", "tour"];
let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(detail)}`}`);
};
const { browser, context } = await launch({ theme });
const overlaysNow = (page) => page.evaluate(() => document.querySelectorAll("canvas[data-pixel-hover]").length);
const open = async (path) => {
  const page = await context.newPage();
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForTimeout(1200);
  return page;
};

async function overlay(name) {
  const page = await open(`/docs/components/${name}`);
  const trigger = page.locator(`[data-slot=${name}-trigger]`).first();
  await trigger.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 200));
  const b = await trigger.boundingBox();
  const at = { x: b.x + 6, y: b.y + b.height / 2 };
  await page.mouse.move(at.x - 20, at.y, { steps: 4 });
  await page.waitForTimeout(250);
  check(`${name}: trigger reacts when nothing covers it`, (await overlaysNow(page)) > 0);
  await page.mouse.click(at.x, at.y);
  const modal = name !== "popover";
  const canvasOfTrigger = () =>
    page.evaluate(({ b }) => [...document.querySelectorAll("canvas[data-pixel-hover]")].filter((c) => { const r = c.getBoundingClientRect(); return Math.abs(r.x + 10 - b.x) < 3 && Math.abs(r.y + 10 - b.y) < 3; }).map((c) => +c.style.zIndex), { b });
  await page.waitForTimeout(700);
  await page.mouse.move(at.x - 14, at.y, { steps: 4 });
  await page.waitForTimeout(250);
  let z = await canvasOfTrigger();
  check(`${name}: nothing over the page while open`, modal ? z.length === 0 : z.every((v) => v < 50), z);
  // Inside the panel, its own buttons still react; closing it from one takes the pixels away with it.
  const inside = page.locator(`[data-slot=${name}-content] [data-pixel-hover]`).last();
  if (await inside.count()) {
    const c = await inside.boundingBox();
    await page.mouse.move(c.x + 8, c.y + c.height / 2, { steps: 4 });
    await page.waitForTimeout(250);
    check(`${name}: buttons inside react`, (await overlaysNow(page)) > 0);
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(120);
  const during = await page.evaluate((n) => (document.querySelector(`[data-slot=${n}-content]`) ? [...document.querySelectorAll("canvas[data-pixel-hover]")].filter((c) => +c.style.zIndex >= 50).length : 0), name);
  check(`${name}: nothing left sharp over the closing panel`, during === 0, during);
  await page.waitForTimeout(900);
  await page.mouse.move(at.x - 20, at.y, { steps: 4 });
  await page.waitForTimeout(250);
  check(`${name}: trigger reacts again once closed`, (await overlaysNow(page)) > 0);
  await page.close();
}

/** Every marked element of a page: pixels only where the element is on top, and nothing left once the pointer has gone. */
async function tour(path) {
  const page = await open(path);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const n = Math.min(12, await page.locator("[data-pixel-hover]:not(canvas):visible").count());
  const bad = [];
  for (let i = 0; i < n; i++) {
    const el = page.locator("[data-pixel-hover]:not(canvas):visible").nth(i);
    const b = await el.boundingBox();
    if (!b || b.y < 0 || b.y > 780) continue;
    await page.mouse.move(b.x + 5, b.y + b.height / 2, { steps: 2 });
    await page.waitForTimeout(100);
    // A canvas whose button is not what one sees at its place.
    const covered = await page.evaluate(() =>
      [...document.querySelectorAll("canvas[data-pixel-hover]")].filter((c) => {
        const r = c.getBoundingClientRect();
        const owner = [...document.querySelectorAll("[data-pixel-hover]:not(canvas)")].filter((e) => { const q = e.getBoundingClientRect(); return Math.abs(q.x - 10 - r.x) < 2 && Math.abs(q.y - 10 - r.y) < 2; });
        const pts = [[0.5, 0.5], [0.1, 0.5], [0.9, 0.5], [0.5, 0.1], [0.5, 0.9]];
        return owner.length > 0 && !owner.some((e) => { const q = e.getBoundingClientRect(); return pts.some(([u, v]) => e.contains(document.elementFromPoint(q.x + q.width * u, q.y + q.height * v))); });
      }).length,
    );
    if (covered) bad.push(i);
  }
  await page.mouse.move(640, 799);
  await page.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent("pointerleave")));
  await page.waitForTimeout(1300);
  const left = await page.evaluate(() => [document.querySelectorAll("canvas[data-pixel-hover]").length, [...document.querySelectorAll("[data-pixel-hover]:not(canvas)")].filter((e) => e.style.maskImage).length]);
  check(`${path} (${n})`, !bad.length && !left[0] && !left[1] && !errors.length, { bad, left, errors });
  await page.close();
}

const pool = async (items, fn, k = 3) => {
  const q = [...items];
  await Promise.all(Array.from({ length: k }, async () => { while (q.length) await fn(q.shift()); }));
};
if (parts.includes("overlays")) await pool(["dialog", "sheet", "drawer", "popover", "dropdown-menu"], overlay, 2);
if (parts.includes("tour")) await pool(allPages().filter((p) => p.startsWith("/showcase") || p === "/" || /components\/(button|toggle|action-button|toast|data-table)$/.test(p) || p.endsWith("/chip")), tour);
await browser.close();
console.log(failed ? `\n${failed} failed` : "\nHover passes");
process.exit(failed ? 1 : 0);
