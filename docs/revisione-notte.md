# Revisione notturna: lampadina e manopola 3D, review del sito

Branch `claude/revisione-3d-notte`, partito da `a9731e4`. Screenshot in [`screenshot-notte/`](screenshot-notte/): nei file `*-prima-dopo` il prima è a sinistra.

**In breve:** lampadina e manopola sono rifatte da zero. La review ha trovato un errore che disturbava chi usava il modulo, ora corretto. Il sito **non è pubblicabile** finché telefono ed email restano quelli di prova.

Per vederlo dal vivo: `npm install`, `npm run build`, `npm run preview`. L'anteprima su GitHub Pages non parte da questo branch.

## 1. Cosa ho trovato, dal più grave

| | Problema | Stato |
|---|---|---|
| Grave | **Il modulo apriva WhatsApp e subito dopo anche l'app email.** Succedeva a ogni invio, per via di `window.open(..., 'noopener')`, che restituisce sempre `null`. | Corretto e provato |
| Grave | **Telefono, WhatsApp ed email sono di prova.** I pulsanti e i dati per Google puntano a numeri finti. | Lasciato così, come deciso. Blocca la pubblicazione |
| Importante | Il titolo dell'hero era illeggibile (blu scuro su blu scuro) finché non finiva l'animazione. | Ora si legge da subito, poi si illumina |
| Importante | Su telefono il pulsante WhatsApp dell'hero finiva sotto la barra fissa, che ripeteva gli stessi due pulsanti. | Corretto |
| Importante | La lampadina era un disco bianco piatto; la manopola occupava circa metà del suo riquadro e sembrava di plastica. | Rifatte |
| Importante | Su telefono lento l'elemento principale compariva dopo 8 secondi, a centro schermo vuoto. | Ora circa 1 secondo |
| Importante | Le onde avevano un'animazione CSS infinita: a pagina ferma continuavano a ridisegnarsi. Il test sui `requestAnimationFrame` non la vedeva. | La luce passa una volta, quando entri nella sezione |
| Importante | "Dove lavoriamo" mostrava solo l'etichetta "Zanè": chi abita altrove poteva pensare di essere escluso. | Etichetta nascosta finché c'è un solo comune, aggiunto un pulsante WhatsApp |
| Medio | Trascinare il dito sulla placca bloccava lo scorrimento della pagina. | Si ruota solo sulla manopola, il resto scorre |
| Medio | Alone caldo attorno alla foto attiva e luce blu che seguiva il cursore: effetti decorativi. | Tolti |
| Medio | Anteprima social verticale, che WhatsApp e Facebook avrebbero tagliato; icona per iPhone mancante; descrizione troppo lunga per Google. | Corretto |
| Minore | Due contesti WebGL attivi, più quelli creati per il test di supporto. | Ora uno solo |

## 2. Cosa ho cambiato

### Lampadina
- Bulbo di forma e misure reali, in vetro che rifrange l'interno e riflette una finestra. Attacco in ottone con filettatura a elica, isolante nero, contatto in cima.
- **"G i" è il filamento**, con le proporzioni prese dall'SVG del marchio: ocra da spento, bianco caldo da acceso.
- Si gira con mouse, dito e frecce (Home la rimette dritta). Ha inerzia, dondola poco sul cavo e dopo 3,5 secondi torna di fronte, perché il marchio si deve leggere.
- Ho tolto il giroscopio: con il telefono in mano il sensore si muove sempre e il disegno non si fermava mai.
- Se il telefono non tiene il ritmo, la risoluzione cala durante il movimento e torna piena da ferma.
- Senza WebGL resta l'SVG. Con movimento ridotto è già accesa, ferma, e si gira solo se la giri tu.

### Manopola
- Un solo modello, come chiesto: placca bianca italiana a 3 moduli, manopola in alluminio tornito con zigrinatura vera, anello LED che segue il valore, ombra morbida sul muro. Con la luce a 0 si scurisce anche la placca e resta accesa una piccola spia.
- Il comportamento è lo stesso: slider 0-100, trascinamento circolare, tastiera, legame con `--luce`.
- Anche la versione senza WebGL ha ora la stessa forma.

### Pagina
- Barra mobile nascosta solo finché i due pulsanti dell'hero sono in vista: chiamare e scrivere sono sempre a portata di dito.
- "Dove lavoriamo": su telefono prima il titolo e poi la foto.
- Titolo per Google: "Elettricista a Zanè (VI), impianti elettrici – Galdiolo Ivano". Nei dati strutturati ci sono i quattro servizi del biglietto.
- Tolta la libreria GSAP.

## 3. Verifiche

Fatte con Chromium su 320, 375, 820 e 1280 px:

| | Prima | Dopo |
|---|---|---|
| Spostamenti di layout (CLS) | 0 – 0,0008 | 0 |
| `requestAnimationFrame` a pagina ferma | 0 | 0 |
| Animazioni CSS in corso a pagina ferma | infinite sulle onde | 0 |
| Contesti WebGL della pagina | 2 | 1 |
| Primo contenuto grande (telefono simulato: CPU 4 volte più lenta, 1,6 Mbit/s) | 8,1 s | 1,1 s |
| Script del 3D (non compressi) | 705 kB | 597 kB |
| Contrasto minimo con le luci a 0 | non misurato | 5,39:1 |

- Nessun errore in console, build senza avvisi. `impeccable detect` segnala solo il `cramped-padding` già accettato sulla hero.
- Unico messaggio in console: "GPU stall due to ReadPixels", un avviso di prestazioni del driver che c'era già prima.

## 4. Cosa non ho fatto, o non ho potuto verificare

- **Non ho provato su telefoni veri.** Qui c'è solo Chromium con grafica calcolata dal processore: fluidità reale, batteria e Safari su iPhone sono da controllare. È la prima cosa da fare.
- **three.js resta pesante:** circa 143 kB compressi. Si carica dopo il primo disegno e non blocca testo né pulsanti. Per toglierlo servirebbe rinunciare al 3D.
- **Il 3D completo arriva tardi su rete lenta:** circa 12 secondi nella simulazione (senza compressione, grafica calcolata dal processore), contro i 10 di prima: il vetro costa di più da preparare. Nel frattempo si vede un fermo immagine identico e i pulsanti funzionano già.
- **Nell'intestazione e nel footer resta il marchio piatto**, a misura piccola il 3D non si leggerebbe.
- **Lighthouse non eseguito:** non è installato; ho misurato gli stessi valori principali con Playwright.
- **Critica di impeccable fatta senza revisori separati**, quindi nessun punteggio ufficiale.
- **`npm audit`** segnala 4 avvisi moderati nella catena di `css-what`, usata in fase di build. La correzione automatica forza cambi di versione: da valutare a parte.

## 5. Da decidere con il cliente

1. **Numero e email veri**: sostituire in `azienda.json`. WhatsApp è attivo su quel numero?
2. **La lampadina va bene in vetro trasparente?** Il marchio del biglietto ha il contorno giallo e l'interno bianco. Ho scelto il realismo; il giallo resta nell'ottone e nel filamento.
3. **Barra mobile** nascosta sull'hero: se la vuole sempre fissa basta togliere la regola `.cta-in-vista .barra` in `sezioni.css`.
4. **Comuni serviti**: con almeno due in `zone.json` l'elenco compare da solo.
5. **Automazioni, allarmi, fotovoltaico** hanno solo il titolo: serve una riga vera per ciascuno.
6. **"Veniamo a vedere"**: fa un sopralluogo prima del preventivo? Oggi il passo è senza testo.
7. **Privacy** (testo definitivo) e **dominio**: necessari per pubblicare.

## 6. Aggiornamento del 22 dicembre: foto intere

Su iPad il riquadro di "Dove lavoriamo" copriva un quarto della foto e quella di "Come lavoriamo" era ritagliata. Ora tutte le foto si vedono intere, con il testo accanto (sopra o sotto su telefono). Controllate tutte e 7 a 9 formati, da 375 a 1920 px, iPad verticale e orizzontale compresi: nessun ritaglio, nessun testo sopra, sempre dentro lo schermo. Gli screenshot in `screenshot-notte/` sono precedenti a questa modifica, tranne `foto-intere-ipad.jpg`.
