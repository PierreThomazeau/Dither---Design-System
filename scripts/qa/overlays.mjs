/* Overlays: open, close, and turn around half way (closed while opening, reopened while closing).
   Usage: pnpm qa:overlays [--only popover,select] [--theme dark] */
import { BASE, launch, only } from "./shared.mjs";

const ALL = ["popover", "dropdown-menu", "select", "dialog", "sheet", "drawer"];
const PRESS = ["popover", "dropdown-menu", "select"]; // the trigger stays reachable while the panel closes
const theme = process.argv.includes("--theme") ? process.argv[process.argv.indexOf("--theme") + 1] : "light";
let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(detail)}`}`);
};

async function run(name, browserContext) {
  const page = await browserContext.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${BASE}/docs/components/${name}`, { waitUntil: "load" });
  await page.waitForTimeout(1200);
  const trigger = page.locator(`[data-slot=${name}-trigger]`).first();
  await trigger.scrollIntoViewIfNeeded();
  const box = await trigger.boundingBox();
  const press = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  // The panel as it is painted: erosion layers = canvases above it (z 90), burst = z 60.
  const state = () =>
    page.evaluate((n) => {
      const el = document.querySelector(`[data-slot=${n}-content]`);
      const canvases = (z) => [...document.querySelectorAll("body > canvas")].filter((c) => c.style.zIndex === z).length;
      const cs = el && getComputedStyle(el);
      return { state: el?.dataset.state ?? "gone", opacity: cs?.opacity, mask: !!el?.style.maskImage, erosions: canvases("90"), bursts: canvases("60"), page: getComputedStyle(document.body).pointerEvents };
    }, name);
  const settled = (s) => s.state === "open" && s.opacity === "1" && !s.mask;
  const wait = (ms) => page.waitForTimeout(ms);
  const close = () => page.keyboard.press("Escape");

  await press();
  await wait(900);
  let s = await state();
  check(`${name}: opens`, settled(s), s);

  // Every frame of the closing: once the erosion has started, the whole panel must never show again.
  await page.evaluate((n) => {
    let started = false;
    window.__flashes = 0;
    const until = performance.now() + 900;
    const look = () => {
      const el = document.querySelector(`[data-slot=${n}-content]`);
      if (el?.dataset.state === "closed") {
        const masked = !!el.style.maskImage;
        if (started && !masked && getComputedStyle(el).opacity !== "0") window.__flashes++;
        started ||= masked;
      }
      if (performance.now() < until) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, name);
  await close();
  await wait(60);
  s = await state();
  check(`${name}: goes back into its trigger`, s.state === "closed" && s.bursts === 1, s);
  check(`${name}: page answers while it closes`, s.page !== "none", s);
  await wait(900);
  s = await state();
  const flashes = await page.evaluate(() => window.__flashes);
  check(`${name}: never flashes back while it closes`, flashes === 0, { flashes });
  check(`${name}: gone once closed`, s.state === "gone" && s.erosions + s.bursts === 0, s);

  await press();
  await wait(100);
  await close();
  await wait(40);
  s = await state();
  check(`${name}: closed while opening, one erosion`, s.state === "gone" || (s.state === "closed" && s.erosions <= 1), s);
  await wait(900);
  s = await state();
  check(`${name}: closed while opening, gone`, s.state === "gone", s);

  for (const how of PRESS.includes(name) ? ["press", "keyboard"] : ["keyboard"]) {
    await press();
    await wait(900);
    await close();
    await wait(100);
    if (how === "press") await press();
    else {
      await trigger.evaluate((e) => e.focus());
      await page.keyboard.press("Enter");
    }
    await wait(1000);
    s = await state();
    check(`${name}: reopened while closing (${how}), visible`, settled(s), s);
    await close();
    await wait(900);
    s = await state();
    check(`${name}: closes again (${how})`, s.state === "gone", s);
  }

  if (name === "dropdown-menu") {
    const boxes = page.locator("[data-slot=dropdown-menu-checkbox-item]");
    const triggers = page.locator("[data-slot=dropdown-menu-trigger]");
    for (let i = 0; i < (await triggers.count()); i++) {
      await triggers.nth(i).click();
      await wait(600);
      if (await boxes.count()) {
        const before = await boxes.first().getAttribute("aria-checked");
        await boxes.first().dblclick();
        await wait(900);
        await triggers.nth(i).click();
        await wait(600);
        const after = await boxes.first().getAttribute("aria-checked");
        check(`${name}: a double click chooses once`, before !== after, { before, after });
        break;
      }
      await close();
      await wait(700);
    }
  }
  check(`${name}: no page error`, errors.length === 0, errors);
  await page.close();
}

const { browser, context } = await launch({ theme });
for (const name of only() ?? ALL) await run(name, context);
await browser.close();
console.log(failed ? `\n${failed} failed` : "\nAll overlays pass");
process.exit(failed ? 1 : 0);
