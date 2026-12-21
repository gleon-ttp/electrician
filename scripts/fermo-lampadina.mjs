// Rigenera public/images/brand/lampadina-spenta.webp: il fermo immagine della lampadina 3D spenta che si vede
// mentre three.js si carica. Va rilanciato ogni volta che cambia l'aspetto in src/scripts/lampadina3d.js.
// Uso: npx astro dev --port 4400   (in un altro terminale)
//      node scripts/fermo-lampadina.mjs http://localhost:4400      (serve Playwright, installato anche globalmente)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright')); }

const base = process.argv[2] ?? 'http://localhost:4400';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 760 }, deviceScaleFactor: 2 });
await page.goto(`${base}/privacy`);
await page.waitForTimeout(1500);
const webp = await page.evaluate(async () => {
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
  // rimpicciolita e compressa qui: è lo stesso browser che l'ha disegnata, quindi le tinte semitrasparenti restano giuste
  const tela = d.querySelector('canvas'), c = document.createElement('canvas');
  c.width = 720; c.height = Math.round((720 * tela.height) / tela.width);
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(tela, 0, 0, c.width, c.height);
  const im = x.getImageData(0, 0, c.width, c.height), q = im.data;
  for (let i = 3; i < q.length; i += 4) q[i] = Math.max(0, Math.round(((q[i] - 6) / 249) * 255)); // via la grana invisibile, che pesa
  x.putImageData(im, 0, 0);
  return c.toDataURL('image/webp', 0.72).split(',')[1];
});
await browser.close();
const byte = Buffer.from(webp, 'base64');
writeFileSync('public/images/brand/lampadina-spenta.webp', byte);
console.log(`lampadina-spenta.webp, ${Math.round(byte.length / 1024)} kB`);
