import { chromium, devices } from "playwright";
const out = process.argv[2] ?? ".";
const url = process.argv[3] ?? "http://localhost:3210/";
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
  await page.waitForTimeout(3500);
  const canvas = page.locator("#onde-doi canvas").first();
  const has3D = await canvas.count();
  await page.screenshot({ path: `${out}/damage-${name}-0.png` });
  if (has3D) {
    const b = await canvas.boundingBox();
    // amassado na lateral
    await page.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.58);
    await page.waitForTimeout(1200);
    await page.getByRole("radio", { name: /Arranhão/ }).click();
    await page.getByRole("button", { name: "Vista geral" }).click();
    await page.waitForTimeout(900);
    await page.mouse.click(b.x + b.width * 0.36, b.y + b.height * 0.6);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/damage-${name}-1.png` });
    await page.getByRole("button", { name: "Vista geral" }).click();
    await page.getByRole("button", { name: "SUV" }).click();
    await page.getByRole("button", { name: "Noite" }).click();
    await page.locator("#onde-doi").getByRole("button", { name: "Vermelho" }).click();
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `${out}/damage-${name}-2.png` });
    await page.getByRole("button", { name: "Picape" }).click();
    await page.getByRole("button", { name: "Pátio" }).click();
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `${out}/damage-${name}-3.png` });
  }
  await page.getByRole("button", { name: "Planta 2D" }).click();
  await page.getByRole("radio", { name: /Sem brilho/ }).click();
  await page.getByRole("button", { name: /^Capô/ }).click();
  await page.getByRole("textbox", { name: "Modelo" }).fill("Onix");
  await page.getByRole("textbox", { name: "Ano" }).fill("2019");
  await page.getByRole("radio", { name: "Sim" }).click();
  await page.getByRole("textbox", { name: "Seguradora" }).fill("Minha seguradora");
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/damage-${name}-4.png`, fullPage: false });
  await page.locator('section[aria-label^="Resumo"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${out}/damage-${name}-5.png` });
  const href = await page.locator("#onde-doi").getByRole("link", { name: /WhatsApp/ }).getAttribute("href");
  console.log(name, { has3D, errors: errors.filter((e) => !e.includes("DevTools")), msg: decodeURIComponent(href.split("text=")[1]) });
  await ctx.close();
}
await browser.close();
