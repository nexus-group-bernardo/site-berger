// Rola pela seção "Mostre onde dói" e tira fotos para conferir o sticky do visualizador.
import { chromium } from "playwright";
const out = process.argv[2] ?? ".";
const b = await chromium.launch({ args: ["--use-angle=metal"] });
for (const [w, h] of [[1440, 900], [1280, 720]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("http://localhost:3210/#onde-doi", { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  const top = await p.evaluate(() => document.getElementById("onde-doi").getBoundingClientRect().top + scrollY);
  const sheet = await p.evaluate(() => document.querySelector('[aria-label="Resumo em formato de ordem de serviço"]').getBoundingClientRect().top + scrollY);
  let i = 0;
  for (const y of [top + 200, sheet - h * 0.6, sheet - 150]) {
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${out}/scroll-${w}-${i++}.png` });
  }
  await p.close();
}
await b.close();
console.log("done");
