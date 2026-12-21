# CLAUDE.md – Sito Galdiolo Ivano & C. Sas (elettricista)

Sito vetrina e lead generation per un elettricista **mobile** con base a Zanè (VI): nessun negozio, lavora dal cliente con il furgone attrezzato.
Obiettivo unico: far arrivare **telefonate**, **messaggi WhatsApp** e richieste di preventivo.

Fonte di verità sui dati del cliente: `docs/info-cliente.md`. Leggila prima di scrivere qualsiasi testo.

> **Provvisorio:** telefono (`333 000 0000`) e email (`info@example.com`) in `azienda.json` sono di prova per decisione del cliente. I dati veri sono in `docs/info-cliente.md`: sostituirli prima della pubblicazione definitiva (anche `wa.me` e `telephone` dello Schema, che leggono da `azienda.json`).

## Regole non negoziabili

1. **Niente dati inventati.** Mai inventare P.IVA, certificazioni (es. DM 37/08), abilitazioni, tariffe, orari, "24/7", "pronto intervento", anni di esperienza, numero di clienti, recensioni, comuni serviti, "preventivo gratuito". Se un dato serve e non c'è: `[DA CONFERMARE]`.
2. I valori `[DA CONFERMARE]` nei JSON **non** si mostrano come fatti. In build di produzione:
   - se un campo contiene `[DA CONFERMARE]`, il componente lo omette (o mostra un segnaposto neutro solo nel footer legale: P.IVA è già confermata, privacy/cookie no);
   - aggiungi un controllo in build che elenca in console i campi `[DA CONFERMARE]` rimasti.
3. Tutti i testi, servizi, zone, foto e contatti vivono in `src/content/*.json`. I componenti **non** contengono copy hardcoded, solo struttura.
4. Testi in italiano semplice, frasi brevi, tono diretto ("ti", "da te"). Niente slogan vuoti, niente punti esclamativi, niente emoji.
5. Commit in italiano, chiari (`feat: sezione galleria lavori`, `fix: contrasto pulsanti`).

## Stack (Fase 2)

- **Astro** (ultima versione stabile), output statico (`output: 'static'`), zero JS di framework.
- CSS puro con custom properties in `src/styles/` (niente Tailwind: il sito è piccolo).
- Font self-hosted via `@fontsource-variable/saira` (grotesk con asse di larghezza, simile al lettering del biglietto). Licenza OFL. Nessun Google Fonts esterno.
- JS solo per: menu mobile (se serve), lightbox galleria leggera, form → WhatsApp. Tutto vanilla, `defer`.
- Node 22.

Comandi previsti:
```sh
npm install
npm run dev       # sviluppo
npm run build     # build statica in dist/
npm run preview   # anteprima della build
```

## Struttura

```
CLAUDE.md
docs/info-cliente.md          dati estratti + checklist [DA CONFERMARE]
raw-assets/screenshot/        sorgenti originali (non pubblicate)
public/images/lavori/         foto ottimizzate: <slug>.webp (≤1200px), <slug>-640.webp, <slug>.jpg
public/images/brand/          logo-marchio.svg (ricostruzione), logo-originale-da-biglietto.png (solo riferimento)
src/content/
  azienda.json                contatti, ragione sociale, P.IVA, sede legale, social
  servizi.json                servizi (fonte: biglietto | foto)
  galleria.json               foto, didascalie, alt, dimensioni
  zone.json                   zone servite
  testi.json                  SEO, hero, come lavoriamo, contatti
src/components/               Header, Hero, Servizi, ComeLavoriamo, Galleria, Zone, Contatti, Footer, BarraContattiMobile, SchemaOrg
src/layouts/Base.astro
src/pages/index.astro         one-page
src/pages/privacy.astro       segnaposto [DA CONFERMARE]
scripts/install-skills.sh     reinstalla le skill di design
```

## Sezioni della home (in ordine)

1. **Hero** – marchio + nome, titolo su "veniamo noi da te", due CTA grandi: **Chiama ora** (`tel:`) e **Scrivici su WhatsApp** (`wa.me` con testo precompilato). Una foto reale forte (es. faretti in cucina o sfere in vetro).
2. **Servizi** – da `servizi.json`. Quelli con `confermato: false` restano visibili solo se il testo non contiene `[DA CONFERMARE]`; altrimenti mostra solo il titolo.
3. **Come lavoriamo** – il furgone attrezzato, niente sede aperta al pubblico, 3 passi.
4. **Galleria lavori** – 7 foto da `galleria.json`, `<picture>` con webp 640/1200 + jpg, `width`/`height` sempre, `loading="lazy"` tranne la prima, didascalia breve, filtro per categoria opzionale.
5. **Zone servite** – da `zone.json` (oggi solo Zanè certo).
6. **Contatti / preventivo** – telefono, WhatsApp, email, Instagram (solo se confermato). Form di 3 campi che **non** invia dati a server: compone il messaggio e apre WhatsApp (fallback `mailto:`). Nessun cookie, nessun tracking.
7. **Footer** – logo, ragione sociale, "Sede legale: Via C. Battisti 79, 36010 Zanè (VI)", P.IVA 02750390243, link privacy/cookie (segnaposto).

Su mobile: **barra fissa in basso** con "Chiama" e "WhatsApp" sempre visibile (con `padding-bottom` sul body per non coprire il footer).

## Design

> **Aggiornamento (richiesta del cliente):** palette e font sono stati cambiati per un look più elettrico/tecnologico: blu notte `#0A0F1A`, ambra elettrico `#FFB52E`, ciano plasma `#3BE3FF`, ghiaccio `#DCE4F0`/`#F2F6FC`; font **Saira** (variabile, asse larghezza). Le variabili CSS hanno ancora i vecchi nomi (`--antracite`, `--giallo`...) ma i valori sono quelli nuovi, in `src/styles/tokens.css`. Il logo resta con i colori del biglietto.

Modalità *Persuade* (impeccable): il visitatore deve decidere e chiamare. Mobile-first, prima vista leggibile in 3 secondi.

Token colore (dal biglietto, vedi `docs/info-cliente.md` §2):
```css
--giallo:        #E5B04F;  /* superfici, pulsante principale, dettagli */
--antracite:     #3F3C39;  /* testo, fondo sezioni scure, ombra */
--grigio-chiaro: #D9D6D2;  /* bordi, superfici secondarie */
--bianco:        #FAF8F5;  /* fondo pagina */
```
- **Mai testo giallo su fondo chiaro** (contrasto 2,1:1). Testo sul giallo sempre antracite (5,1:1). Su fondo antracite il giallo va bene anche per testo grande.
- Il biglietto ha una banda antracite in basso con un'onda gialla/grigia: si può riprendere come elemento di raccordo tra sezioni, senza esagerare.
- Le foto sono interni caldi illuminati di sera: lasciale respirare, niente filtri o overlay colorati pesanti.
- Da evitare (skill taste/unslop): gradienti viola, glow, testo sfumato, badge "Nuovo", trio di card identiche, eyebrow in maiuscolo spaziato, numeri 01/02/03 decorativi, icone a colori/emoji, finte statistiche.
- Icone: monocromatiche, SVG inline (telefono, WhatsApp, email, Instagram).
- Accessibilità: contrasto AA, focus visibile, target touch ≥ 44px, `prefers-reduced-motion`, `lang="it"`.

## SEO e Schema.org

- `<title>`, meta description, Open Graph, canonical (dominio `[DA CONFERMARE]`, usa variabile `site` in `astro.config`).
- JSON-LD `Electrician` (sottotipo di `LocalBusiness`):
  - `name`, `legalName`, `telephone: "+39 348 152 0865"`, `email`, `vatID: "IT02750390243"`, `image`, `logo`, `url`;
  - `areaServed`: dai comuni in `zone.json` (oggi `{"@type":"City","name":"Zanè"}`);
  - `address`: **solo** `addressLocality`, `postalCode`, `addressRegion`, `addressCountry` finché `sedeLegale.mostraViaSulSito` è `false` (attività mobile);
  - niente `openingHours`, `priceRange`, `aggregateRating` finché non confermati;
  - `sameAs` solo con Instagram confermato.
- `sitemap` con `@astrojs/sitemap`, `robots.txt`.

## Verifiche prima di ogni push

- `npm run build` senza errori né warning.
- Lighthouse mobile (o Playwright: Chromium è preinstallato, non reinstallarlo) su 375px e 1280px; screenshot e controllo visivo.
- Link `tel:` e `wa.me` corretti, numero `393481520865`.
- Nessun `[DA CONFERMARE]` visibile nella pagina tranne i segnaposto legali voluti.

## Skill di design

Installate in `~/.claude/skills/` (non versionate). In una nuova sessione: `bash scripts/install-skills.sh`.
- **impeccable** – `shape` prima di costruire, `audit` e `polish` alla fine.
- **taste-skill** (design-taste-frontend) + **taste-copywriting** – direzione visiva e testi.
- **unslop** – passata finale contro l'aspetto "generato da AI".

## Fasi e modello

- Fase 1 (analisi, dati, struttura, questo file): completata.
- Fase 2 (codice Astro, CSS, galleria, Schema.org, rifiniture): Sonnet.
- Tornare a un modello più forte solo per problemi di architettura o build non banali.

## Deploy

Sito statico, qualsiasi host va bene. Consigliato **Cloudflare Pages** o **Netlify** (gratis, HTTPS, dominio personalizzato):
- build command `npm run build`, output `dist/`, Node 22.
- Vercel funziona uguale (preset Astro).
