# Revisione "SWITCH ON" – audit e istruzioni operative

Revisione del sito sul branch `claude/festive-ramanujan-s5mszw` al commit `797c6e2` (21/12/2026).
Metodo: lettura completa del codice, build di produzione, test con Playwright su 390×844 (touch), 820×1180 (touch) e 1440×900, con reduced-motion, navigazione da tastiera e misura dei frame a riposo.

> **Stato:** in attesa di approvazione. Gli interventi marcati **[APPROVAZIONE]** cambiano struttura, testi o palette e non vanno eseguiti senza l'ok del cliente.

---

## A. Cosa c'è davvero (per allineare le aspettative)

Il prompt di revisione parla di React, React Three Fiber e componenti React. **Il sito non usa React**:

| Ambito | Tecnologia reale |
|---|---|
| Framework | Astro 7 statico, nessun framework UI |
| 3D | three.js 0.188: `src/scripts/lampadina3d.js` (logo) e `src/scripts/interruttore-premium.js` (interruttori) |
| Animazioni | GSAP 3 solo negli interruttori; CSS + un ciclo `requestAnimationFrame` su canvas 2D in `src/scripts/effetti.js` (filo, scintille, luce sulle righe) |
| Stato interruttori | `src/scripts/interruttori-stato.js` (button reale con `role="switch"` e `aria-checked`) |

**Non conviene passare a React Three Fiber.** Aggiungerebbe React (~45 kB gzip) e un'idratazione completa solo per 6 piccoli oggetti. L'architettura attuale va bene: un solo renderer WebGL fuori schermo condiviso, il cui risultato viene copiato nel `<canvas>` 2D di ogni pulsante. Va solo rifinita.

Anche "domotica" e "manutenzione" compaiono nel prompt ma **non** risultano dal biglietto da visita: vanno confermate dal cliente prima di comparire nei testi (regola anti-invenzione di `CLAUDE.md`).

---

## B. Diagnosi

### CRITICO

**C1. Ciclo di animazione sempre attivo (batteria e CPU).**
`effetti.js` → `ciclo()` (riga 568) richiama `requestAnimationFrame` a ogni frame per sempre, anche a pagina ferma. Su telefono si aggiunge il ciclo di `lampadina3d.js` (righe 227–254), che a 30 fps salta i frame ma chiama comunque `requestAnimationFrame` a ogni frame.
- Misurato a pagina ferma: **120 callback/s su telefono, 64 su desktop**.
- Effetti: consumo di batteria, telefono che scalda, scroll meno fluido sui dispositivi economici.

**C2. "Spegnere" una sezione rende il testo illeggibile.**
Premendo l'interruttore il contenuto va a `opacity: 0.3` (`effetti.css` righe 51–52). Il contrasto scende a circa 1,6:1 (WCAG AA chiede 4,5:1). Le etichette invitano a farlo ("Tocca per spegnere").
- Su un sito che deve vendere, l'utente può nascondersi da solo i servizi e i contatti.
- Il pattern è controproducente e non è accessibile.

**C3. Galleria su desktop: le foto si sovrappongono.**
A 1440 px la slide successiva copre circa 130 px della foto attiva, mentre a sinistra restano ~370 px vuoti (screenshot `a-desktop-full`). Su telefono il problema non c'è.

**C4. Dati di contatto di prova nella build.**
Telefono `333 000 0000`, `wa.me/393330000000` e `info@example.com` sono in `azienda.json` per scelta del cliente (vedi `CLAUDE.md`). Non è un bug, ma **blocca la pubblicazione**: i pulsanti "Chiama" e "WhatsApp", lo Schema.org e il footer puntano a numeri finti.

### IMPORTANTE

**I1. I cinque interruttori sono tutti uguali.**
In `interruttore-premium.js` riga 180 c'è `const nome = 'manopola';` fisso: ogni sezione disegna lo stesso dimmer. Il commento in testa al file promette 5 modelli diversi, ma esistono solo `manopola` e `toggle`, e `toggle` è codice mai usato.
- Ripetuto 5 volte, lo stesso oggetto smette di essere un dettaglio e diventa rumore.

**I2. Il dimmer non si usa come un dimmer.**
Sembra una manopola da ruotare, ma risponde solo al click e fa sempre lo stesso giro di 270° in 1,5 s. Forma e comportamento non coincidono: l'utente prova a trascinarlo e non succede nulla.

**I3. Il rendering degli interruttori sembra un adesivo.**
- **Dimensioni:** su desktop la placca resta piccola (~60 px visibili in un riquadro di 104×135), sotto la soglia di "oggetto".
- **Ombra:** l'ombra della `DirectionalLight` (`chiave.position(-170, 90, 120)`) cade sul piano `parete` come una macchia grigia staccata a destra, invece di un'ombra di contatto sotto la placca.
- **Inquadratura:** il punto di vista `yaw 0.52` mostra soprattutto il fianco.

**I4. Titolo dell'hero generico.** **[APPROVAZIONE]**
"L'energia e la tecnologia, al servizio dei tuoi spazi." è uno slogan che potrebbe stare su qualunque sito, e `CLAUDE.md` vieta gli slogan vuoti. L'informazione utile ("Elettricista a Zanè. Impianti, automazioni, allarmi.") è declassata a riga piccola color ambra. Nei primi 3 secondi l'utente deve leggere *chi*, *dove* e *cosa*.

**I5. Una parola colorata in ogni titolo.**
Ogni `h2` ha l'ultima parola in blu (`accentoUltima()` in Servizi, ComeLavoriamo, Galleria, Contatti). È il segno più riconoscibile dei siti generati in automatico (unslop e taste-skill lo segnalano). Toglie forza all'accento del logo.

**I6. Palette dispersa e token con nomi sbagliati.** **[APPROVAZIONE per la direzione colore]**
- **Nomi:** `tokens.css` ha `--antracite: #0B1220` (in realtà blu notte) e `--giallo: #FFB52E` (ambra), più `--blu`, `--blu-intenso`, `--ciano`, `--acciaio` e altri usati qua e là.
- **Uso dei colori:** oggi convivono ambra (pulsanti, linee delle onde, sottotitolo hero, nodi dei passi, striscia LED), blu (parole accentate, filo, anelli) e ciano. Il giallo è più diffuso di quanto chieda la direzione creativa.
- **Documentazione:** `CLAUDE.md` dice "Saira", ma il sito usa Manrope.

**I7. Il cavo dell'hero non arriva alla lampadina.**
Il cavo si ferma circa 90 px sopra l'attacco su desktop e circa 30 px su telefono. La lampadina "appesa" in realtà galleggia.

**I8. Ricarica forzata tornando indietro.**
Riga 591 di `effetti.js`: tornando alla pagina con il tasto Indietro (bfcache) vicino alla cima, il sito fa `location.reload()`. L'utente perde lo stato (per esempio il modulo compilato) e attende un secondo caricamento.

### MIGLIORAMENTO

- **M1. Scintille.** Il filo laterale è già sottile e secondario: va bene così. Le scintille però sono arancio/ambra (`effetti.js` riga 561): portarle sul blu-bianco e dimezzarne la frequenza.
- **M2. Onde.** Le linee di raccordo hanno un tratto ambra. Passarle ad acciaio chiaro (`#C9D3E3`) sui fondi chiari e a blu tenue sui fondi scuri.
- **M3. Striscia LED tratteggiata.** In cima a "Lavori" sembra un bordo rotto. Va resa una linea continua di 2 px che si accende, oppure tolta.
- **M4. Parole in `<span>`.** Il testo viene spezzato in 221 `<span>` per la "luce che segue le righe", che a metà animazione traccia linee sopra il testo. Si può tenere un solo passaggio luminoso sui titoli, mai sui paragrafi.
- **M5. Avvisi in console.** Togliere `PCFSoftShadowMap` (deprecato in three 0.188: va usato `PCFShadowMap`).
- **M6. Dipendenze inutilizzate.** Rimuovere `@fontsource-variable/archivo` e `@fontsource-variable/saira` da `package.json`.
- **M7. GPU stall.** L'avviso "GPU stall due to ReadPixels" dipende dalla copia WebGL → canvas 2D. È accettabile perché succede solo durante le animazioni degli interruttori. Da non toccare, ma il rendering non va mai lasciato girare in continuo.

### GIÀ OTTIMO (non toccare)

- Lampadina 3D dell'hero e la sua intro di accensione: è l'elemento più riuscito e va preservata.
- Architettura statica, three.js in lazy load, un solo renderer per tutti gli interruttori.
- `button` reale con `role="switch"`, `aria-checked` ed etichetta: l'accessibilità di base dell'interruttore è corretta.
- Reduced-motion: niente intro, tutto acceso, nessuna scintilla.
- Prestazioni di base: CLS 0–0,001, LCP sotto 150 ms in locale, nessun overflow orizzontale.
- Ordine di tabulazione logico e link "Vai al contenuto".
- Modulo che compone il messaggio WhatsApp senza backend; controllo `[DA CONFERMARE]` in build; Schema.org senza via.
- Filo laterale sottile, nel complesso già secondario.

---

## C. Proposte (cosa, perché, come, risultato)

### P1 – Ciclo di animazione che si ferma da solo (C1)
- **Cosa:** `ciclo()` in `effetti.js` e il ciclo di `lampadina3d.js`.
- **Come, in `effetti.js`:**
  - estrarre `function sveglia(){ if(!inCorso){ inCorso=true; ultimo=performance.now(); requestAnimationFrame(ciclo);} }`;
  - alla fine di `ciclo`, richiamare `requestAnimationFrame` **solo** se `fase!=='normale' || giro || scintille.length || filamenti.length || pulsiSw.length || Math.abs(bersaglio-testa)>0.5`; altrimenti `inCorso=false` e un ultimo disegno statico;
  - chiamare `sveglia()` su `scroll` (passivo), `resize`, `interruttore`, `lavoro-attivo` e `sezione-accesa`;
  - le scintille "occasionali" a pagina ferma vanno eliminate.
- **Come, in `lampadina3d.js`:**
  - su telefono usare `renderer.setAnimationLoop` con un controllo del tempo, oppure fermare l'oscillazione idle dopo 6 s dall'accensione e riprenderla su `pointermove` o `deviceorientation`;
  - lasciare il ciclo attivo solo con l'hero visibile (è già così) e la pagina non nascosta.
- **Verifica:** con lo script di audit, a pagina ferma da più di 3 s, meno di 5 callback/s su desktop e su telefono. Nessuna differenza visibile durante lo scroll.

### P2 – Interruttori che accendono, non che nascondono (C2, I2) **[APPROVAZIONE]**
- **Principio:** il contenuto è **sempre leggibile**. L'interruttore aggiunge luce, non la toglie.
- **Comportamento:**
  - stato spento: testo in AA pieno, solo un tono più freddo e nessun accento luminoso;
  - stato acceso: si accendono l'anello blu, l'impulso sul filo e un leggero alone sul bordo della sezione (`box-shadow inset` blu al 6%);
  - all'arrivo con lo scroll la sezione si accende da sola, come oggi.
- **Codice:**
  - in `effetti.css` sostituire le regole delle righe 51–52 con `.js [data-accendi]:not(.acceso) .p { opacity: 1; }`, eliminando ogni riduzione di opacità sui contenuti;
  - spostare l'effetto "spento" su `[data-accendi]:not(.acceso)::before` (un velo decorativo sul bordo, `pointer-events: none`);
  - nel JSON `testi.interruttori`: le etichette "Tocca per spegnere"/"Tocca per accendere" diventano "Luce accesa"/"Accendi la luce" (proposta da confermare).
- **Verifica:** con tutte le sezioni spente, contrasto del testo ≥ 4,5:1 (axe o calcolo manuale).

### P3 – Un interruttore diverso per sezione, stessa famiglia (I1, I3) **[APPROVAZIONE]**
**Famiglia:** placca 86×86 (quadrata) o 86×120 (verticale), bordi raggiati di 10, alluminio spazzolato chiaro `#C9CED6` con `roughness` 0,45 (si legge sul fondo chiaro). Anello o spia blu `#4DA3FF`. Viti nascoste. Ombra di contatto.

| Sezione | Modello | Movimento | Durata |
|---|---|---|---|
| Servizi | **Magnetotermico** (corpo DIN bianco, levetta nera che sale) | rotazione della levetta 0 → −35°, scatto finale con `back.out(3)` | 0,35 s |
| Come lavoriamo | **Levetta (toggle)**, il modello già scritto in `modelli.toggle` | ±0,8 rad, `power3.inOut` + piccolo rimbalzo | 0,45 s |
| Lavori | **Dimmer rotativo vero** (vedi P4) | trascinabile | in tempo reale |
| Zone | **Placca a bilanciere** (tasto largo basculante, stile civile moderno) | inclinazione ±6° + spia blu | 0,25 s |
| Contatti | **Pulsante a pressione** con anello luminoso (campanello) | corsa in profondità di 3 unità e ritorno | 0,18 s |

**Codice:**
- nel componente `Interruttore.astro` aggiungere la prop `modello` e passarla come `data-modello`;
- in `index.astro` / nelle sezioni: `<Interruttore nome=... modello="magnetotermico" />` e così via;
- in `interruttore-premium.js` sostituire `const nome = 'manopola'` con `const nome = btn.dataset.modello || 'toggle'`; ogni modello è una funzione in `modelli` che restituisce `{gruppo,w,h,durata,ease,applica(S)}`, come già previsto.

**Luci e ombre:**
- `chiave.position.set(-60, 110, 220)`, `PCFShadowMap`, `shadow.radius = 6`, `mapSize` 1024 (512 su touch);
- `parete.position.z` esattamente sotto la placca, opacità 0,22;
- aggiungere un'ombra di contatto (un piano con gradiente radiale, `opacity` 0,35, scala 1,15× la placca) per togliere la macchia staccata.

**Inquadratura e dimensioni:**
- telecamera con `yaw` 0,28 e `pitch` 0,22: frontale ma con profondità visibile;
- riquadro del pulsante 120×120 su desktop, 96×96 su telefono, con l'oggetto che riempie circa l'80%.

**Verifica:** screenshot a 1440 e 390 di ogni sezione: 5 oggetti distinti, ombra sotto e non di lato, nessun oggetto oltre i 140 px.

### P4 – Dimmer rotativo che funziona davvero (I2)
**Controllo:**
- nella sezione Lavori il pulsante diventa `role="slider"` con `aria-valuemin=0`, `aria-valuemax=100`, `aria-valuenow` e `aria-valuetext="Luce al 70%"`;
- **trascinamento:** `pointerdown` + `setPointerCapture`; l'angolo si calcola con `atan2` attorno al centro, limitato a −135°…+135°, con `touch-action: none` sul solo pulsante;
- **tastiera:** frecce ±5, Pagina su/giù ±20, Home 0, Fine 100;
- un click senza trascinamento passa tra 0 e 100%.

**Mappatura:**
- l'angolo della manopola, le tacche accese (già presenti, `N=28`) e l'intensità della luce sono **lo stesso valore** `S.v`, senza tween quando si trascina;
- questo valore controlla anche `--luce-lavori` (0–1) sulla sezione;
- la foto attiva del carosello va da `brightness(.75)` a `brightness(1.05)`, con un alone caldo dietro la foto che cresce con il valore. È l'unico punto del sito in cui la luce è calda: le foto sono interni serali.

**Verifica:** a ogni angolo corrispondono le tacche giuste e la stessa luminosità. Funziona con dito, mouse e frecce. Lo scroll della pagina non si blocca toccando fuori dalla manopola.

### P5 – Galleria senza sovrapposizioni (C3)
- **Codice:**
  - `.slide` con `transform: scale(0.93)` e `transform-origin: center`, ma con `gap` ≥ `(1 − 0.93) × larghezza slide / 2 + 24px`;
  - più semplice: togliere lo `scale` e usare solo `opacity` e `filter` sulle slide non attive;
  - `scroll-padding-inline` e `padding-inline: calc((100vw - var(--mw)) / 2)` sulla pista, così la prima slide parte centrata e non lascia il vuoto a sinistra.
- **Verifica:** a 1440, 1024, 820 e 390 nessuna slide si sovrappone a un'altra e la slide attiva è centrata.

### P6 – Titolo dell'hero concreto (I4) **[APPROVAZIONE]**
Proposta: `"titolo": "Elettricista a Zanè. Veniamo noi da te."`.
- La riga piccola diventa `"sottotitolo": "Impianti elettrici civili e industriali, automazioni e allarmi."`, in bianco e non in ambra.
- La disposizione ai lati della lampadina resta (la divisione alla virgola o al punto si gestisce già in `Hero.astro`).

### P7 – Direzione colore (I5, I6, M1–M3) **[APPROVAZIONE]**
Direzione chiesta dal cliente: bianco, grigio perla, antracite con moderazione, blu notte, blu elettrico, giallo solo nei dettagli.

```css
--bianco: #F7F9FC;  --perla: #E9EDF3;  --acciaio: #C9D3E3;
--antracite: #2A2F37; /* testo */      --notte: #0E1626; /* fondi scuri */
--blu: #3D8BFF;     /* focus, anelli, filo, link */
--blu-luce: #9CC8FF; /* impulsi, scintille, alone */
--giallo: #F2B23A;  /* SOLO: pulsante "Chiama", punto della "i" del logo, cursore attivo del carosello */
```

- **Token:** rinominare in `tokens.css` e sostituire gli usi (`grep -rn "var(--giallo)" src`). Il giallo resta su 3 elementi, in modo che "Chiama ora" sia l'unico punto caldo della pagina: ottimo per la conversione.
- **Accenti nei titoli:** togliere `accentoUltima()` dagli `h2`, con i titoli in un solo colore. La funzione può restare per l'hero.
- **Onde:** tratto in `--acciaio` sui fondi chiari, `--blu` al 40% sui fondi scuri.
- **Scintille:** solo blu-bianco, `ritmo` dimezzato.
- **Nodi dei passi:** `--blu` invece dell'ambra.
- **Documentazione:** aggiornare la sezione Design di `CLAUDE.md` (font Manrope, nuovi token).

### P8 – Rifiniture tecniche (I7, I8, M4–M6)
- **Cavo dell'hero:** misurarlo dalla cima dell'hero fino a `lampadina.getBoundingClientRect().top + 4` (CSS `height: calc(...)` o JS al `resize`).
- **Ricarica:** eliminare la riga 591 di `effetti.js` (`pageshow` → `reload`). Se l'intro va riproposta, va gestita senza ricaricare.
- **Luce sulle righe:** limitarla ai titoli `h2` (togliere i paragrafi da `preparaParole`, cambiando il selettore) e non tracciare mai linee sopra il testo.
- **Ombre:** `PCFSoftShadowMap` → `PCFShadowMap` in `interruttore-premium.js` (e in `lampadina3d.js` se presente).
- **Dipendenze:** `npm uninstall @fontsource-variable/archivo @fontsource-variable/saira`.

---

## D. Decisione

Il sito ha **fondamenta buone** (architettura, accessibilità di base, prestazioni di caricamento, logo 3D) e **non va rifatto**.

Gli interventi utili sono:
1. **Subito, senza cambiare l'aspetto:** P1, P5, P8. Sono correzioni tecniche.
2. **Con approvazione:** P2 + P3 + P4 (il concept SWITCH ON fatto bene), P6 (titolo), P7 (palette).
3. **Prima della messa online:** C4, cioè i dati veri in `azienda.json`.

Scartato:
- migrazione a React Three Fiber: nessun beneficio misurabile;
- filo laterale in 3D: il cliente lo vuole sottile, e il canvas 2D attuale è la scelta giusta.

---

## E. Istruzioni per Sonnet (handoff)

**Regole:**
- lavorare sul branch `claude/festive-ramanujan-s5mszw`;
- un commit per proposta, in italiano (es. `perf: ciclo luci in pausa a pagina ferma`);
- eseguire solo le proposte approvate.

**Da NON modificare:**
- la lampadina 3D dell'hero (geometria, materiali, intro di accensione);
- il logo SVG;
- le foto;
- i testi dei JSON, tranne quelli indicati in P2 e P6 (se approvati);
- la struttura delle sezioni e il loro ordine;
- il modulo WhatsApp;
- Schema.org;
- il controllo `[DA CONFERMARE]`.

**Verifiche obbligatorie dopo ogni proposta:**
1. `npm run build` senza errori né warning.
2. Playwright a 390×844 (`hasTouch`), 820×1180 e 1440×900, più reduced-motion: screenshot della pagina intera, nessun errore o warning in console, nessun overflow orizzontale.
3. Frame a pagina ferma: meno di 5 `requestAnimationFrame`/s dopo 3 s di inattività (contatore iniettato con `addInitScript`).
4. Tastiera: Tab raggiunge ogni interruttore; Spazio/Invio cambiano stato; il dimmer risponde alle frecce.
5. Con tutte le sezioni "spente", contrasto del testo ≥ 4,5:1.
6. CLS ≤ 0,01.
7. Resoconto finale con gli screenshot prima e dopo.
