import { chromium } from "playwright";
const out = process.argv[2] ?? ".";
const url = process.argv[3] ?? "http://localhost:3211/";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
// 1) movimento reduzido: narrativas viram listas estáticas, sem Lenis
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: "reduce" });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: "networkidle" });
const dia = await page.evaluate(() => ({ h: document.querySelector("#dia").offsetHeight, camadas: document.querySelector("#camadas").offsetHeight, lenis: document.documentElement.classList.contains("lenis") }));
console.log("reduced-motion", dia);
await page.locator("#dia").scrollIntoViewIfNeeded();
await page.screenshot({ path: `${out}/reduced-dia.png` });
// 2) teclado: sequência de foco a partir do topo
await page.goto(url, { waitUntil: "networkidle" });
const seq = [];
for (let i = 0; i < 14; i++) {
  await page.keyboard.press("Tab");
  seq.push(await page.evaluate(() => { const a = document.activeElement; return (a.getAttribute("aria-label") || a.textContent || a.tagName).trim().slice(0, 40); }));
}
console.log("tab order", seq);
// 3) polimento pelo teclado
await page.locator("#polimento [role=application]").focus();
await page.waitForTimeout(800);
for (let i = 0; i < 30; i++) await page.keyboard.press(i % 10 < 5 ? "ArrowRight" : "ArrowDown");
console.log("polish by keyboard", await page.locator("#polimento [aria-live=polite]").first().innerText());
// 4) planta 2D por teclado
await page.locator('#onde-doi').getByRole("button", { name: "Planta 2D" }).click();
await page.locator('#onde-doi g[role=button]').first().focus();
await page.keyboard.press("Enter");
console.log("2D by keyboard", await page.locator("#onde-doi li").first().innerText());
await page.screenshot({ path: `${out}/kbd-focus.png` });
await browser.close();
