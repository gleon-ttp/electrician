import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const MARCATORE = '[DA CONFERMARE]';

// Dominio [DA CONFERMARE]: finché non c'è, si imposta con SITE_URL al momento della build.
const site = process.env.SITE_URL || 'https://dominio-da-confermare.example';

/** Elenca in console i campi [DA CONFERMARE] rimasti nei JSON e controlla che non finiscano nell'HTML. */
function controlloDaConfermare() {
  return {
    name: 'controllo-da-confermare',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const cartella = fileURLToPath(new URL('./src/content/', import.meta.url));
        const trovati = [];
        const cerca = (valore, percorso) => {
          if (typeof valore === 'string') {
            if (valore.includes(MARCATORE)) trovati.push(`${percorso} → ${valore}`);
          } else if (Array.isArray(valore)) {
            valore.forEach((v, i) => cerca(v, `${percorso}[${i}]`));
          } else if (valore && typeof valore === 'object') {
            for (const [k, v] of Object.entries(valore)) cerca(v, `${percorso}.${k}`);
          }
        };
        for (const f of readdirSync(cartella).filter((n) => n.endsWith('.json'))) {
          cerca(JSON.parse(readFileSync(join(cartella, f), 'utf8')), f);
        }
        console.log(`\n[DA CONFERMARE] ancora nei contenuti: ${trovati.length}`);
        trovati.forEach((t) => console.log(`  - ${t}`));

        // Nell'HTML pubblicato non deve comparire come testo visibile.
        const radice = fileURLToPath(dir);
        const visibili = [];
        const scorri = (d) => {
          for (const e of readdirSync(d, { withFileTypes: true })) {
            const p = join(d, e.name);
            if (e.isDirectory()) scorri(p);
            else if (e.name.endsWith('.html')) {
              const html = readFileSync(p, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
              if (html.includes(MARCATORE)) visibili.push(p.replace(radice, ''));
            }
          }
        };
        scorri(radice);
        if (visibili.length) console.log(`ATTENZIONE: "${MARCATORE}" visibile in: ${visibili.join(', ')}`);
        else console.log('Nessun [DA CONFERMARE] nelle pagine pubblicate.');
      },
    },
  };
}

export default defineConfig({
  site,
  base: process.env.BASE_PATH || '/',
  output: 'static',
  // three.js è un chunk separato caricato in lazy (solo logo 3D), quindi il limite di 500 kB non si applica.
  vite: { build: { chunkSizeWarningLimit: 700 } },
  integrations: [sitemap({ filter: (p) => !p.includes('/privacy') }), controlloDaConfermare()],
});
