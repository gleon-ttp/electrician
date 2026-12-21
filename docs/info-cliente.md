# Info cliente – Galdiolo Ivano & C. Sas

Dati estratti da `raw-assets/screenshot/` il 21/12/2026.
Fonte principale: biglietto da visita (`IMG_8025.jpeg`). Foto dei lavori: `IMG_8026`–`IMG_8033`.

Regola: qui c'è solo quello che si legge nelle immagini. Tutto il resto è marcato **[DA CONFERMARE]** e non va pubblicato come fatto finché il cliente non lo conferma.

---

## 1. Dati dal biglietto da visita (letti chiaramente)

| Campo | Valore letto | Note |
|---|---|---|
| Ragione sociale | **Galdiolo Ivano & C. Sas** | Sul biglietto: "GALDIOLO IVANO / & C. SAS". Forma estesa per il footer: "Galdiolo Ivano & C. S.a.s." |
| Titolare | Ivano Galdiolo | Dedotto dalla ragione sociale (società in accomandita semplice). |
| Servizi indicati | Impianti elettrici civili ed industriali · Automazioni · Allarmi | Testo esatto: "IMPIANTI ELETTRICI CIVILI ED INDUSTRIALI – AUTOMAZIONI – ALLARMI". |
| Telefono | **348 1520865** | Cellulare. Formato link: `tel:+393481520865`. Visualizzazione: `348 152 0865`. |
| Email | **galdioloivano@gmail.com** | |
| Indirizzo | **Via C. Battisti 79, 36010 Zanè** | Scritto così sul biglietto ("C." = Cesare, non abbreviare diversamente). Provincia VI ricavata dal CAP 36010. |
| P.IVA | **02750390243** | Leggibile con certezza. 11 cifre. |

### Dati NON presenti sul biglietto

| Campo | Stato |
|---|---|
| WhatsApp | [DA CONFERMARE] Probabilmente lo stesso 348 1520865 → `https://wa.me/393481520865`. Chiedere se WhatsApp è attivo su quel numero. |
| Instagram | [DA CONFERMARE] Le foto vengono da Instagram ma il nome del profilo non compare. Serve l'handle esatto. |
| Facebook / altri social | [DA CONFERMARE] Non indicati. |
| Sito web attuale / dominio | [DA CONFERMARE] Nessuno indicato. |
| Telefono fisso | Nessuno indicato. |
| PEC, codice fiscale, REA, capitale | [DA CONFERMARE] Non indicati. Per una Sas il footer dovrebbe riportare almeno ragione sociale, sede e P.IVA (già presenti). |
| Orari / reperibilità | [DA CONFERMARE] Non indicati. Non scrivere "24/7" né "pronto intervento" senza conferma. |
| Zone servite | [DA CONFERMARE] Solo Zanè è certo (sede). Serve elenco comuni o raggio in km. |
| Abilitazioni / certificazioni (DM 37/08, ecc.) | [DA CONFERMARE] Non indicate. Non citarle. |
| Anni di attività, numero di lavori, recensioni | [DA CONFERMARE] Non indicati. Non inventare numeri. |
| Tariffe, sopralluogo gratuito, preventivo gratuito | [DA CONFERMARE] Non indicati. Usare "Richiedi un preventivo" senza aggettivi. |
| Privacy policy / cookie policy | [DA CONFERMARE] Da redigere (es. con generatore o consulente). Segnaposto nel footer. |

### Domanda aperta sull'indirizzo
L'attività è **mobile** (nessuna sede aperta al pubblico), ma il biglietto riporta un indirizzo.
[DA CONFERMARE] È la sede legale/abitazione? Proposta di default:
- footer: mostrare "Sede legale: Via C. Battisti 79, 36010 Zanè (VI)" insieme alla P.IVA (dati aziendali obbligatori);
- sito e Schema.org: **non** presentarlo come luogo da visitare; nello Schema usare `areaServed` e un `address` con solo `addressLocality: Zanè`, `postalCode: 36010`, `addressRegion: VI`, `addressCountry: IT` (senza via), finché il cliente non decide.

---

## 2. Brand

### Logo
Lampadina stilizzata con contorno giallo e ombra antracite sfalsata in basso a destra. In alto l'attacco/portalampada giallo con una finestrella rettangolare bordata di scuro. All'interno il monogramma **G + i**: una "i" con il punto giallo e l'asta antracite, una "G" a filo sottile e una linea di base orizzontale.

File:
- `public/images/brand/logo-marchio.svg` → ricostruzione vettoriale fatta a mano dal biglietto. Fedele nelle proporzioni ma **provvisoria**. [DA CONFERMARE] chiedere al cliente il file originale (AI/PDF/SVG) o al tipografo.
- `public/images/brand/logo-originale-da-biglietto.png` → ritaglio dalla foto del biglietto (250×395 px, bassa risoluzione). Solo riferimento, non usare nel sito.

Lettering del biglietto: sans-serif grotesk condensato e pesante, "GALDIOLO" antracite, "IVANO" giallo, "& C. SAS" antracite più piccolo. Font esatto non identificabile [DA CONFERMARE]; sul web usare un grotesk simile (vedi CLAUDE.md).

### Colori
Campionati dalla foto del biglietto (mediana dei pixel) e corretti per la dominante calda della foto (il bianco della carta risulta #F0E7E8).

| Ruolo | Misurato | Corretto | Token proposto |
|---|---|---|---|
| Giallo ocra (logo, "IVANO", banda) | #DAA655 | #E8B75D | **#E5B04F** `--giallo` |
| Antracite (testo, banda inferiore, ombra logo) | #403B38 | #44413D | **#3F3C39** `--antracite` |
| Grigio chiaro (onda sul biglietto) | #D4CACB | ≈#DCD8D6 | **#D9D6D2** `--grigio-chiaro` |
| Bianco carta | #F0E7E8 | #FFFFFF | **#FAF8F5** `--bianco` |

Contrasti (WCAG): antracite su giallo ≈ 5,1:1 ✅ · antracite su bianco ≈ 11:1 ✅ · **giallo su bianco ≈ 2,1:1 ❌** → il giallo non va mai usato per testo su fondo chiaro, solo per superfici, pulsanti (con testo antracite) e dettagli.

[DA CONFERMARE] codici colore ufficiali (Pantone/HEX) se il cliente o il tipografo li hanno.

---

## 3. Foto dei lavori

Tutte sono screenshot da Instagram, ~1180 px di larghezza, qualità discreta. In due c'erano elementi dell'interfaccia Instagram, rimossi col ritaglio.

| Sorgente | File in `public/images/lavori/` | Cosa si vede | Categoria |
|---|---|---|---|
| IMG_8026 | `sospensioni-sfere-vetro-sala-da-pranzo` | Grappolo di 5 lampade a sospensione con sfere in vetro lavorato sopra un tavolo rotondo bianco. | Illuminazione |
| IMG_8027 | `sospensioni-sfere-soggiorno-travi-a-vista` | 4 sospensioni a sfera con attacchi di colori diversi, soffitto con travi in legno chiaro, zona pranzo/soggiorno. | Illuminazione |
| IMG_8028 | `sospensione-led-lineare-tavolo` | Sospensione LED lineare sopra il tavolo, alimentata con cavo dal rosone a soffitto e appesa a due tiranti. | Illuminazione |
| IMG_8029 | `faretti-cilindrici-cucina-controsoffitto` | 3 faretti cilindrici neri a soffitto su ribassamento, sopra penisola della cucina; cappa a soffitto incassata. | Illuminazione |
| IMG_8030 | `impianto-fotovoltaico-tetto-coppi` | Pannelli fotovoltaici (circa 14 moduli) su tetto in coppi, zona collinare; lavori in corso (coppi rimossi, corrugato). | Fotovoltaico |
| IMG_8032 | `led-sottopensile-cucina-moderna` | Cucina con strip LED sottopensile e luce indiretta sopra i pensili; prese sul paraschizzi. | Illuminazione LED cucina |
| IMG_8033 | `led-sottopensile-e-veletta-cucina` | Cucina ad angolo con LED sottopensile e luce indiretta perimetrale a soffitto; prese sul paraschizzi. | Illuminazione LED cucina |

Ogni file esiste in tre versioni: `.webp` (max 1200 px), `-640.webp` e `.jpg` di riserva.

Cose da chiarire sulle foto:
- [DA CONFERMARE] Il **fotovoltaico** non è sul biglietto. Il cliente installa l'impianto completo o solo la parte elettrica (collegamenti, inverter, quadro)? Fino ad allora: servizio mostrato solo in galleria con didascalia neutra.
- [DA CONFERMARE] Nelle foto di illuminazione il lavoro del cliente è l'impianto e il montaggio dei corpi illuminanti. Non scrivere che ha anche progettato o fornito le lampade.
- In IMG_8027 si vede una telecamera a parete in fondo: non usarla come prova di lavori di videosorveglianza.
- Nessuna foto di quadri elettrici, impianti industriali, automazioni o allarmi. Questi servizi sono sul biglietto ma senza immagini: [DA CONFERMARE] chiedere foto (anche da smartphone) di quadri, cancelli automatici, centraline allarme.
- [DA CONFERMARE] Consenso dei clienti ritratti nelle foto (case private) a riusarle sul sito: le foto sono già pubbliche su Instagram, ma va confermato.
- [DA CONFERMARE] Località dei lavori: nessuna è indicata, quindi didascalie senza comune.

---

## 4. Servizi (base per il sito)

Dal biglietto (certi):
1. **Impianti elettrici civili** – case e appartamenti.
2. **Impianti elettrici industriali** – capannoni, laboratori, attività.
3. **Automazioni** – [DA CONFERMARE] di che tipo: cancelli, tapparelle, domotica?
4. **Allarmi** – [DA CONFERMARE] antintrusione? anche videosorveglianza?

Dalle foto (visibili, da confermare come servizio dichiarato):
5. **Illuminazione d'interni e LED** – sospensioni, faretti, strip LED in cucina, luce indiretta.
6. **Fotovoltaico** – [DA CONFERMARE] perimetro del servizio.

---

## 5. Modo di lavorare

Dato dal brief (non dal biglietto): elettricista **mobile**, nessuna sede aperta al pubblico, lavora dal cliente con il furgone attrezzato.
[DA CONFERMARE] Foto del furgone (sarebbe ottima per la sezione "Come lavoriamo"), tempi medi di risposta, se fa sopralluoghi prima del preventivo.

---

## 6. Checklist da girare all'elettricista

- [ ] WhatsApp attivo sul 348 1520865?
- [ ] Nome profilo Instagram (ed eventuale Facebook).
- [ ] Comuni / raggio in km serviti.
- [ ] Indirizzo di Zanè: va mostrato sul sito? (sede legale vs. solo zona).
- [ ] Orari o fasce di reperibilità; fa interventi urgenti?
- [ ] Automazioni e allarmi: quali tipi esattamente?
- [ ] Fotovoltaico: impianto completo o solo parte elettrica?
- [ ] File originale del logo e colori ufficiali.
- [ ] Foto del furgone e di quadri / automazioni / allarmi.
- [ ] Ok a usare le foto di Instagram sul sito.
- [ ] Eventuali abilitazioni da citare (solo se le conferma lui, con estremi).
- [ ] PEC / REA se vuole completarli nel footer.
- [ ] Dominio desiderato (es. galdioloivano.it) [DA CONFERMARE disponibilità].
