import { chromium, devices } from "playwright";
const out = process.argv[2] ?? ".";
const url = process.argv[3] ?? "http://localhost:3210/";
const only = process.argv[4];
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"] });
for (const [name, opts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["mobile", devices["iPhone 13"]]]) {
  if (only && only !== name) continue;
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/page-${name}-hero.png` });
  // desamassa dois
  const c = page.locator("#topo canvas");
  const b = await c.boundingBox();
  const spots = name === "mobile" ? [[0.7, 0.3], [0.25, 0.36]] : [[0.8, 0.42], [0.62, 0.66]];
  for (const [x, y] of spots) await page.mouse.click(b.x + x * b.width, b.y + (1 - y) * b.height);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/page-${name}-hero2.png` });
  const sel = ["#servicos", "#servico-arranhoes", "#polimento", "#dia", "#camadas", "#onde-doi", "#seguro", "#endereco", "footer"];
  for (const s of sel) {
    const y = await page.evaluate((q) => document.querySelector(q).getBoundingClientRect().top + window.scrollY, s);
    const extra = s === "#dia" ? 0.45 : s === "#camadas" ? 0.6 : 0;
    const h = await page.evaluate((q) => document.querySelector(q).offsetHeight, s);
    await page.evaluate((yy) => window.scrollTo(0, yy), y + h * extra);
    await page.waitForTimeout(s === "#onde-doi" ? 2500 : 900);
    await page.screenshot({ path: `${out}/page-${name}-${s.replace(/[#]/g, "")}.png` });
  }
  console.log(name, errors);
  await ctx.close();
}
await browser.close();
