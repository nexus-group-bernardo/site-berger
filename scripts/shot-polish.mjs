import { chromium, devices } from "playwright";
const out = process.argv[2] ?? ".";
const url = process.argv[3] ?? "http://localhost:3210/";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"] });
for (const [name, ctxOpts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["mobile", devices["iPhone 13"]]]) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: "networkidle" });
  const box = await page.locator('#polimento [role="application"]').boundingBox();
  await page.locator('#polimento [role="application"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/polish-${name}-0.png` });
  const b = await page.locator('#polimento [role="application"]').boundingBox();
  // polir a metade esquerda com a mouse (no mobile também, via mouse emulado)
  await page.mouse.move(b.x + 20, b.y + 30);
  await page.mouse.down();
  for (let row = 0; row < 14; row++) {
    const y = b.y + 20 + row * (b.height - 40) / 13;
    await page.mouse.move(b.x + (row % 2 ? 20 : b.width * 0.55), y, { steps: 14 });
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/polish-${name}-1.png` });
  await page.mouse.up();
  const pct1 = await page.locator('#polimento [aria-live="polite"]').first().innerText();
  await page.locator("#polimento").getByRole("button", { name: "Polir tudo" }).click();
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${out}/polish-${name}-2.png` });
  const pct2 = await page.locator('#polimento [aria-live="polite"]').first().innerText();
  await page.locator("#polimento").getByRole("button", { name: "Vermelho" }).click();
  await page.locator("#polimento").getByRole("button", { name: "Riscar de novo" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/polish-${name}-3.png` });
  console.log(name, { pct1, pct2, errors });
  await ctx.close();
}
await browser.close();
