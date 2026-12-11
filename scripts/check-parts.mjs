import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"] });
// grade sobre o carro na vista geral; imprime a peça sob cada ponto
const pts = [];
for (const fy of [0.3, 0.4, 0.5]) for (const fx of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) pts.push([fx, fy]);
for (const body of ["SUV", "Sedã", "Picape"]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("http://localhost:3210/", { waitUntil: "networkidle" });
  await page.locator('#onde-doi [aria-label="Tipo de visualização"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(2000);
  await page.getByRole("button", { name: body, exact: true }).click();
  await page.waitForTimeout(3500);
  const canvas = page.locator("#onde-doi canvas").first();
  await canvas.scrollIntoViewIfNeeded();
  const res = [];
  const views = process.argv[2] === "--rear" ? 4 : 0; // --rear: gira 180° e confere traseira e lado esquerdo
  for (let i = 0; i < views; i++) {
    await page.getByRole("button", { name: "Girar para a esquerda" }).click();
    await page.waitForTimeout(500);
  }
  if (views) await page.waitForTimeout(1200);
  for (const [fx, fy] of pts) {
    const b = await canvas.boundingBox();
    await page.mouse.move(b.x + b.width * fx, b.y + b.height * fy);
    await page.waitForTimeout(250);
    const t = (await page.locator("#onde-doi").getByText(/^Marcando/i).first().innerText()).split("·")[1]?.trim() ?? "-";
    res.push(`${fx},${fy} ${t}`);
  }
  await page.screenshot({ path: `/private/tmp/claude-501/s/776748905253/scratchpad/shots/grid-${body}${process.argv[2] === "--rear" ? "-rear" : ""}.png` });
  console.log("== " + body + "\n" + res.join("\n"));
  await page.close();
}
await browser.close();
