// Carroceria com modelo importado: vista geral, clique em peças, cores e ambientes.
// Uso: node scripts/shot-model.mjs <pasta> [url] [SUV|Sedã|Picape]
import { chromium, devices } from "playwright";
const out = process.argv[2] ?? ".";
const url = process.argv[3] ?? "http://localhost:3210/";
const body = process.argv[4] ?? "SUV";
const tag = body.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"] });
for (const [name, ctxOpts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["mobile", devices["iPhone 13"]]]) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errors.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator('#onde-doi [aria-label="Tipo de visualização"]').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 60));
  await page.waitForTimeout(2500);
  await page.getByRole("button", { name: body, exact: true }).click();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${out}/${tag}-${name}-0.png` });
  const canvas = page.locator("#onde-doi canvas").first();
  const picks = [];
  for (const [fx, fy, t] of [[0.5, 0.6, /Amassado/], [0.3, 0.62, /Arranhão/], [0.72, 0.45, /Sem brilho/]]) {
    await page.getByRole("radio", { name: t }).click();
    await page.getByRole("button", { name: "Vista geral" }).click();
    await page.waitForTimeout(900);
    await canvas.scrollIntoViewIfNeeded();
    const b = await canvas.boundingBox();
    await page.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
    await page.waitForTimeout(1300);
    picks.push(await page.locator("#onde-doi li").allInnerTexts());
  }
  await page.screenshot({ path: `${out}/${tag}-${name}-1.png` });
  await page.getByRole("button", { name: "Vista geral" }).click();
  await page.locator("#onde-doi").getByRole("button", { name: "Vermelho" }).click();
  await page.getByRole("button", { name: "Pátio" }).click();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${out}/${tag}-${name}-2.png` });
  await page.locator("#onde-doi").getByRole("button", { name: "Preto" }).click();
  await page.getByRole("button", { name: "Noite" }).click();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${out}/${tag}-${name}-3.png` });
  console.log(name, { picks: picks.at(-1).filter((t) => /amassado|arranh|brilho/i.test(t)).map((t) => t.replace(/\s+/g, ' ').slice(0, 80)), errors: errors.filter((e) => !e.includes("DevTools")) });
  await ctx.close();
}
await browser.close();
