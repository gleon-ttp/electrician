// Rigenera public/images/brand/lampadina-spenta.webp: il fermo immagine della lampadina 3D spenta che si vede
// mentre three.js si carica. Va rilanciato ogni volta che cambia l'aspetto in src/scripts/lampadina3d.js.
// Uso: npx astro dev --port 4400   (in un altro terminale)
//      node scripts/fermo-lampadina.mjs http://localhost:4400      (serve Playwright, installato anche globalmente)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright')); }

const base = process.argv[2] ?? 'http://localhost:4400';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 760 }, deviceScaleFactor: 2 });
await page.goto(`${base}/privacy`);
await page.waitForTimeout(1500);
const png = await page.evaluate(async () => {
  const d = document.createElement('div');
  d.dataset.tNome = 'x'; d.dataset.tGradi = '{n}';
  d.style.cssText = 'position:fixed;left:200px;top:40px;width:393px;height:650px';
  d.innerHTML = '<canvas></canvas>';
  document.body.append(d);
  window.__introAttiva = true; // ferma e spenta
  window.__qualitaPiena = true; // niente riduzione automatica della risoluzione
  const m = await import(/* @vite-ignore */ '/src/scripts/lampadina3d.js');
  await m.avvia(d);
  await new Promise((r) => setTimeout(r, 2500));
  return d.querySelector('canvas').toDataURL('image/png').split(',')[1];
});
await browser.close();
const { data, info } = await sharp(Buffer.from(png, 'base64')).resize({ width: 720 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) { // via la grana quasi trasparente: pesa e non si vede
  const a = Math.max(0, Math.min(255, Math.round(((data[i + 3] - 6) / 249) * 255)));
  data[i + 3] = a; if (!a) data[i] = data[i + 1] = data[i + 2] = 0;
}
const esito = await sharp(data, { raw: info }).webp({ quality: 76, alphaQuality: 55, effort: 6 }).toFile('public/images/brand/lampadina-spenta.webp');
console.log(`lampadina-spenta.webp ${esito.width}×${esito.height}, ${Math.round(esito.size / 1024)} kB`);
