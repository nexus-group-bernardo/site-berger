// Vista geral de cada carroceria (desktop e celular), para avaliar a apresentação do 3D.
import { chromium, devices } from "playwright";
const out = process.argv[2] ?? ".";
const url = process.argv[3] ?? "http://localhost:3210/";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"] });
for (const [name, opts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["mobile", devices["iPhone 13"]]]) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator('#onde-doi [aria-label="Tipo de visualização"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const canvasBox = page.locator("#onde-doi canvas").first();
  for (const body of ["Sedã", "SUV", "Picape"]) {
    await page.getByRole("button", { name: body, exact: true }).click();
    await page.waitForTimeout(3000);
    await canvasBox.scrollIntoViewIfNeeded();
    const b = await canvasBox.boundingBox();
    const tag = body.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
    await page.screenshot({ path: `${out}/view-${name}-${tag}.png`, clip: { x: 0, y: Math.max(0, b.y - 10), width: opts.viewport?.width ?? 390, height: Math.min(b.height + 80, 900) } });
  }
  await ctx.close();
}
await browser.close();
