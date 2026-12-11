// Fotografa a página tela a tela, no computador e no celular, e lista erros de console.
// Uso: node scripts/shot-page.mjs <pasta-saida> [url]
import { chromium, devices } from "playwright";
const out = process.argv[2] ?? ".";
const url = process.argv[3] ?? "http://localhost:3000/";
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
for (const [name, opts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["mobile", devices["iPhone 13"]]]) {
  const page = await (await browser.newContext(opts)).newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(4000);
  const { height, overflow } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, overflow: document.documentElement.scrollWidth - innerWidth }));
  const step = page.viewportSize().height - 80;
  for (let y = 0, n = 0; y < height; y += step, n++) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${out}/${name}-${n}.png` });
  }
  console.log(name, { height, overflow, errors });
}
await browser.close();
