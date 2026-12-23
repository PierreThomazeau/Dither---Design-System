/* Frost: text stays at 4.5:1 over the worst backgrounds, the right surfaces carry it, and it turns solid
   under "Reduce transparency". Usage: pnpm qa:frost */
import { BASE, launch } from "./shared.mjs";

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail !== "" ? ` ${JSON.stringify(detail)}` : ""}`);
};

/** Lowest text contrast over black, white and the chart colours. The blur is ignored: a large flat colour is the worst case. */
const contrasts = (page) =>
  page.evaluate(() => {
    const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    const paint = (...layers) => {
      ctx.clearRect(0, 0, 1, 1);
      for (const c of layers) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); }
      return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = `
      <div data-t="panel" class="frost"><i class="text-foreground"></i><i class="text-muted-foreground"></i></div>
      <div data-t="error on a panel" class="frost"><i class="text-destructive-ink"></i></div>
      <div data-t="panel, hovered item" class="frost"><b class="bg-hover"></b><i class="text-foreground"></i><i class="text-muted-foreground"></i></div>
      <div data-t="button on an image" class="frost-control"><i class="text-foreground"></i></div>
      <div data-t="button on frost" class="frost"><b class="frost-control"></b><i class="text-foreground"></i></div>
      <div data-t="deep veil" class="frost-veil-deep"><section class="dark on-veil"><i class="text-foreground"></i><i class="text-muted-foreground"></i></section></div>
      <div data-t="button on the deep veil" class="frost-veil-deep"><section class="dark on-veil"><b class="frost-control"></b><i class="text-foreground"></i></section></div>`;
    const css = (e, p) => getComputedStyle(e)[p];
    const root = getComputedStyle(document.documentElement);
    const behind = ["#000", "#fff", ...[1, 2, 3, 4, 5].map((n) => root.getPropertyValue(`--chart-${n}`).trim())];
    const out = [...host.children].map((el) => {
      const layers = [css(el, "backgroundColor"), ...[...el.querySelectorAll("b")].map((b) => css(b, "backgroundColor"))];
      const worst = Math.min(...[...el.querySelectorAll("i")].flatMap((i) => behind.map((b) => ratio(paint(b, ...layers), paint(css(i, "color"))))));
      return [el.dataset.t, Math.round(worst * 100) / 100];
    });
    host.remove();
    return out;
  });

for (const theme of ["light", "dark"]) {
  const { browser, context } = await launch({ theme });
  const page = await context.newPage();
  await page.goto(`${BASE}/docs/foundations/materials`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  for (const [name, r] of await contrasts(page)) check(`${theme}: ${name}`, r >= 4.5, r);

  // One layer of frost: the panel or the page behind it.
  for (const [name, frosted] of [["popover", true], ["dropdown-menu", true], ["select", true], ["dialog", false], ["sheet", false], ["drawer", false]]) {
    await page.goto(`${BASE}/docs/components/${name}`, { waitUntil: "load" });
    await page.waitForTimeout(1000);
    await page.locator(`[data-slot=${name}-trigger]`).first().click();
    await page.waitForTimeout(900);
    const s = await page.evaluate((n) => {
      const blur = (e) => !!e && getComputedStyle(e).backdropFilter.includes("blur");
      return { panel: blur(document.querySelector(`[data-slot=${n}-content]`)), page: blur(document.querySelector("[data-slot=dialog-overlay], [data-slot=drawer-overlay]")) };
    }, name);
    check(`${theme}: ${name} frosts ${frosted ? "the panel" : "the page"} only`, s.panel === frosted && s.page === !frosted, s);
  }

  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
  const solid = await page.evaluate(() => {
    const el = document.body.appendChild(Object.assign(document.createElement("div"), { className: "frost" }));
    const probe = document.body.appendChild(Object.assign(document.createElement("div"), { className: "bg-surface" }));
    const same = getComputedStyle(el).backgroundColor === getComputedStyle(probe).backgroundColor;
    el.remove();
    probe.remove();
    return same;
  });
  check(`${theme}: solid under reduced transparency`, solid);
  await browser.close();
}
console.log(failed ? `\n${failed} failed` : "\nAll good");
process.exit(failed ? 1 : 0);
