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
- Font self-hosted via `@fontsource-variable/manrope`. Licenza OFL. Nessun Google Fonts esterno.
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
5. **Zone servite** – da `zone.json` (oggi solo Zanè certo: l'elenco compare da due comuni in su) e pulsante WhatsApp "Chiedi se arriviamo da te".
6. **Contatti / preventivo** – telefono, WhatsApp, email, Instagram (solo se confermato). Form di 3 campi che **non** invia dati a server: compone il messaggio e apre WhatsApp (fallback `mailto:`). Nessun cookie, nessun tracking.
7. **Footer** – logo, ragione sociale, "Sede legale: Via C. Battisti 79, 36010 Zanè (VI)", P.IVA 02750390243, link privacy/cookie (segnaposto).

Su mobile: **barra fissa in basso** con "Chiama" e "WhatsApp" sempre visibile, tranne finché sono in vista gli stessi due pulsanti grandi dell'hero (`.cta-in-vista`) (con `padding-bottom` sul body per non coprire il footer).

## Design

> **Aggiornamento (revisione SWITCH ON, approvata dal cliente):** palette chiara e sobria con blu elettrico; font **Manrope** (variabile, `@fontsource-variable/manrope`, self-hosted). Il vecchio "Saira" e le vecchie variabili (`--antracite-fondo`, `--grigio-chiaro`...) non esistono più.

Modalità *Persuade* (impeccable): il visitatore deve decidere e chiamare. Mobile-first, prima vista leggibile in 3 secondi.

Token in `src/styles/tokens.css`:
```css
--bianco: #F7F9FC;   --perla: #E9EDF3;   --acciaio: #C9D3E3;
--antracite: #2A2F37;  /* testo */      --notte: #0E1626;  /* fondi scuri */
--blu: #3D8BFF;      /* focus, anelli, filo, pulsanti */
--blu-luce: #9CC8FF; /* impulsi, scintille, alone, accenti su fondo scuro */
--blu-testo: #1f5fd6; /* blu leggibile su fondo chiaro */
--giallo: #F2B23A;   /* SOLO: pulsante "Chiama ora", punto della "i" del logo, indicatore del carosello */
```
- Il giallo resta su tre elementi: così "Chiama ora" è l'unico punto caldo della pagina. Non usarlo altrove.
- Titoli `h2` tutti di un solo colore (niente parola colorata). L'accento blu chiaro resta solo nell'`h1` dell'hero.
- Onde: tratto `--acciaio` tra sezioni chiare, `--blu` al 40% se c'è un fondo scuro. Scintille e nodi dei passi in blu.
- **Sezioni alternate** scura / chiara: Hero (scura) → Servizi (chiara) → Come lavoriamo (scura) → Lavori (chiara) → Zone (scura) → Contatti (chiara) → Footer (scuro). Solo due temi: `.sezione.scuro` e `.sezione.chiaro`.
- **La manopola regola la luce di TUTTA la sezione** (`--luce` 0-1, registrata con `@property` in `base.css`): fondo (`--sfondo-sezione`), tono del testo, onda di raccordo e, in Lavori, la foto attiva. A 0 la sezione è "al buio" (chiara → grigio-blu `#B8C1CF`, scura → quasi nero `#04070D`) ma il testo resta **≥ 4,5:1**. Arrivando con lo scroll la sezione si accende tutta con uno sfarfallio (`.accensione`, 1,3 s).
- **Niente bordi o strisce dritte fisse** (le sezioni sono delimitate da onde). Quando entri in una sezione, le sue due onde (sopra e sotto) si illuminano di blu per ~2 s (`.onda.evidenzia`, `interruttori-stato.js`) e poi si spengono. Resta acceso solo il filo a sinistra.
- **Foto che si accendono** (`FotoLuce.astro`): in Servizi (sospensioni in vetro), Come lavoriamo (faretti) e Zone (cucina LED). **Le foto si vedono sempre intere** (richiesta del cliente): niente ritagli, niente testo o riquadri sopra; il testo sta accanto da 700 px in su, sotto o sopra su telefono, e la foto non supera mai l'altezza dello schermo. Tre livelli: stanza spenta ricostruita, foto vera con `opacity: var(--luce)`, solo lampade con `sqrt(--luce)` (si accendono prima della stanza, come un dimmer). Le versioni spente si rigenerano con `python3 scripts/spegni-foto.py <slug>` (serve `numpy` e `opencv-python-headless`) e vanno segnate con `"luce": true` in `galleria.json`. Non usarlo per foto di giorno o senza lampade (fotovoltaico, soggiorno con travi). Le foto usate nelle sezioni non si ripetono nel carosello "Altri lavori".
- Le onde stanno **dentro** la sezione sotto (slot `onda`), sporgono verso l'alto e usano `--sfondo-sezione`: così seguono la manopola.
- **3D (revisione notturna, `docs/revisione-notte.md`):** un solo contesto WebGL per tutta la pagina, in `src/scripts/studio3d.js`; lampadina e manopole si fanno disegnare lì e copiano il risultato nel loro canvas 2D. Modelli procedurali in millimetri, nessun file 3D da scaricare. Niente GSAP.
  - `lampadina3d.js`: bulbo A60 in vetro fisico, attacco E27 con filettatura vera, "G i" come filamento. `role="slider"`, frecce e Home; lasciata girata torna di fronte dopo 3,5 s. Se cambi l'aspetto rigenera il fermo immagine: `node scripts/fermo-lampadina.mjs`.
  - `interruttore-premium.js`: placca italiana a 3 moduli con manopola zigrinata e anello LED. È **un solo modello** per tutte le sezioni (scelta del cliente). La riserva CSS in `sezioni.css` ha la stessa forma.
  - A pagina ferma: 0 `requestAnimationFrame` e 0 animazioni CSS in corso. La corrente sulle onde passa una volta, quando entri nella sezione.
  - Il chiarore caldo del filamento resta **dentro** il vetro. Nessun alone fuori dagli oggetti, nemmeno sulle foto.
- Mai testo giallo su fondo chiaro. Testo sul giallo e sul blu: `--notte`.
- Le foto sono interni caldi illuminati di sera: lasciale respirare, niente filtri o overlay colorati pesanti.
- Da evitare (skill taste/unslop): gradienti viola, glow decorativi, testo sfumato, badge "Nuovo", trio di card identiche, eyebrow in maiuscolo spaziato, numeri 01/02/03 decorativi, icone a colori/emoji, finte statistiche.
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

Installate in `~/.claude/skills/` (non versionate). In una nuova sessione: `bash scripts/install-skills.sh` (attiva anche il controllo automatico di impeccable sulle modifiche a `.astro`/`.css`; config in `.impeccable/`, non versionata). Controllo manuale: `~/.claude/skills/impeccable/scripts/impeccable detect --json dist/index.html` dopo la build. Unica segnalazione accettata: `cramped-padding` sulla hero (la lampadina pende dal filo dal bordo in alto, è voluto).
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
