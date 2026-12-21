// Effetti "a luce elettrica".
//
// INTRO: la pagina parte tutta spenta. Una miccia scende lungo il filo a sinistra, attraversa lo schermo,
// gira attorno alla base della lampadina e la accende (sfarfallio). Poi torna al filo e da lì in avanti
// segue lo scroll: lascia dietro di sé il filo acceso e lancia scintille. Quando la testa arriva a una
// sezione (o foto, o onda) quella si accende, una volta sola.
//
// Con prefers-reduced-motion niente intro né scintille: filo giallo fermo, tutto acceso.
import './interruttori-stato.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const html = document.documentElement;
const main = document.querySelector('main');
const bersagli = [...document.querySelectorAll('[data-accendi], [data-accendi-cavo]')];
let svegliaCiclo = () => {}; // sostituita da avviaMiccia: riprende il ciclo di disegno se era in pausa
const accendi = (el) => {
  el.classList.add('acceso');
  if (el.hasAttribute('data-accendi')) {
    el.dispatchEvent(new CustomEvent('sezione-accesa')); // l'interruttore della sezione si porta su ON
    accendiLettere(el, true);
    el.classList.add('fiamma');
    clearTimeout(el.__fineFiamma);
    el.__fineFiamma = setTimeout(() => el.classList.remove('fiamma'), 6000);
  }
  svegliaCiclo();
};
// All'inizio è tutto spento: solo la prima sezione si accende da sola. Le altre aspettano che l'utente prema l'interruttore.
const accendiAuto = (el) => {
  if (!el.hasAttribute('data-accendi')) { accendi(el); return; }
  setTimeout(() => { if (!el.classList.contains('acceso') && !el.__manuale) accendi(el); }, 550); // arrivando è spenta, poi si accende da sola
};

function accendiHero() {
  if (window.__lampadaAccesa) return;
  window.__lampadaAccesa = true;
  dispatchEvent(new Event('lampada-accendi'));
  html.classList.add('hero-acceso');
}


// ---- Parole: ogni parola del testo di una sezione diventa uno <span>, così si possono accendere una a una ----
const ESCLUDI = 'script, style, button, canvas, svg, textarea, input, select, .contatore, .modulo, .interruttore-riga, [aria-hidden="true"]';
function preparaParole(sezione) {
  const radice = sezione.querySelector(':scope > .dentro');
  const tutte = [];
  for (const dentro of sezione.querySelectorAll(':scope > .dentro')) {
    const camminatore = document.createTreeWalker(dentro, NodeFilter.SHOW_TEXT);
    const nodi = [];
    while (camminatore.nextNode()) {
      const n = camminatore.currentNode;
      if (n.nodeValue.trim() && !n.parentElement.closest(ESCLUDI)) nodi.push(n);
    }
    for (const n of nodi) {
      const frammento = document.createDocumentFragment();
      for (const pezzo of n.nodeValue.split(/(\s+)/)) {
        if (!pezzo) continue;
        if (/^\s+$/.test(pezzo)) { frammento.appendChild(document.createTextNode(pezzo)); continue; }
        const sp = document.createElement('span');
        sp.className = 'p';
        sp.textContent = pezzo;
        frammento.appendChild(sp);
      }
      n.parentNode.replaceChild(frammento, n);
    }
  }
  sezione.__parole = [...sezione.querySelectorAll('.p')];
  return radice;
}
if (!reduce) document.querySelectorAll('[data-accendi]').forEach(preparaParole);

// Accensione (o spegnimento) di una sezione: una sola linea di luce parte dal filo, entra nella prima frase e la segue
// riga per riga, parola per parola, passando poi alla frase successiva. Le parole si accendono (o si spengono)
// al passaggio. `filamenti` contiene i percorsi da disegnare sul canvas.
const filamenti = [];
function accendiLettere(sezione, acceso) {
  if (reduce || !sezione.__parole || !sezione.__parole.length) return;
  const sw = sezione.querySelector('[data-interruttore]');
  const rs = sw ? sw.getBoundingClientRect() : sezione.getBoundingClientRect();
  const origine = [cxPagina(), (sw ? rs.top + rs.height / 2 : rs.top + 40) + scrollY];
  // righe di testo in ordine di lettura
  const righe = [];
  const perBlocco = new Map();
  for (const sp of sezione.__parole) {
    const r = sp.getBoundingClientRect();
    const blocco = sp.parentElement.closest('.p') ? sp.parentElement.closest('.p').parentElement : sp.parentElement;
    const lista = perBlocco.get(blocco) || [];
    perBlocco.set(blocco, lista);
    let riga = lista[lista.length - 1];
    if (!riga || Math.abs(r.top - riga.top) > 6) { riga = { top: r.top, parole: [] }; lista.push(riga); righe.push(riga); }
    riga.parole.push({ sp, r });
  }
  const vh = innerHeight;
  const v = 1500; // px al secondo lungo le righe
  const segmenti = [];
  let t = 0, px = origine[0], py = origine[1];
  const aggiungi = (x1, y1, velocita, vis = true) => {
    const d = Math.hypot(x1 - px, y1 - py); if (d < 1) return;
    const dt = d / velocita;
    segmenti.push({ x0: px, y0: py, x1, y1, t0: t, t1: t + dt, vis });
    t += dt; px = x1; py = y1;
  };
  const ritardi = [];
  const fuori = [];
  for (const riga of righe) {
    const w0 = riga.parole[0].r, w1 = riga.parole[riga.parole.length - 1].r;
    const y = w0.bottom + scrollY - 1;
    if (w0.bottom < 0 || w0.top > vh) { fuori.push(riga); continue; }
    if (!segmenti.length) { aggiungi(px, y, v * 2.2); aggiungi(w0.left + scrollX - 5, y, v * 2.2); } // la prima volta: dal filo, giù e poi dritto sulla riga
    else aggiungi(w0.left + scrollX - 5, y, v * 6, false); // tra una riga e l'altra la luce salta, senza tracciare linee sopra il testo
    const tInizio = t;
    aggiungi(w1.right + scrollX + 3, y, v);              // percorre la riga
    const dur = Math.max(1e-3, t - tInizio), L = (w1.right - w0.left) + 8;
    for (const { sp, r } of riga.parole) ritardi.push([sp, tInizio + dur * (((r.left + r.right) / 2 - w0.left) / L)]);
  }
  const tFine = t;
  for (const riga of fuori) for (const { sp } of riga.parole) ritardi.push([sp, tFine + 0.2]);
  if (!acceso) { sezione.classList.add('spegnendo'); clearTimeout(sezione.__fineSpegni); sezione.__fineSpegni = setTimeout(() => sezione.classList.remove('spegnendo'), (tFine + 1.4) * 1000); }
  for (const [sp, tw] of ritardi) sp.style.setProperty('--d', `${Math.round(tw * 1000)}ms`);
  if (segmenti.length) { filamenti.push({ segmenti, t0: performance.now(), tot: tFine, acceso }); svegliaCiclo(); }
  return tFine;
}
function cxPagina() { return Math.min(22, Math.max(5, innerWidth * 0.016)) + 1; }

if (reduce || !main) {
  bersagli.forEach(accendi);
  accendiHero();
  addEventListener('interruttore', (e) => { const { sezione, acceso } = e.detail; if (sezione) sezione.classList.toggle('acceso', acceso); });
} else {
  avviaMiccia();
}

function avviaMiccia() {
  const tela = document.createElement('canvas');
  const ctx = tela.getContext('2d');
  if (!ctx) { bersagli.forEach(accendi); accendiHero(); return; }
  tela.className = 'cavo-tela';
  tela.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tela);
  html.classList.add('cavo-vivo');

  const lamp = document.getElementById('lampadina');
  let giro = null; // giro sulla foto: { el, t0, stato: 'vai' | 'sosta' | 'torna', traccia }
  let fase = 'attesa'; // attesa → giu → filo → giro → accendi → ritorno → normale
  let t0 = 0;
  let W = 110, H = innerHeight, dpr = 1, cx = 20;
  let cima = 0, fondo = 0, docH = 0;
  let scarto = 0, inCorso = true; // inCorso parte vero: il primo requestAnimationFrame è in fondo
  let restanti = bersagli.map((el) => ({ el, y: 0 }));
  const interruttori = [...document.querySelectorAll('[data-interruttore]')];
  const pulsiSw = []; // impulsi lungo il filo quando si usa un interruttore
  // l'utente usa un interruttore: la sezione si accende/spegne e parte un impulso lungo il filo
  addEventListener('interruttore', (e) => {
    const { sezione, acceso, el } = e.detail;
    if (sezione) {
      restanti = restanti.filter((o) => o.el !== sezione);
      sezione.__manuale = true;
      accendiLettere(sezione, acceso); // prima si calcolano i ritardi, poi si cambia lo stato
      if (acceso) {
        sezione.classList.remove('fiamma'); void sezione.offsetWidth;
        sezione.classList.add('acceso', 'fiamma');
        clearTimeout(sezione.__fineFiamma);
        sezione.__fineFiamma = setTimeout(() => sezione.classList.remove('fiamma'), 6000);
        if (sezione === elLavori) setTimeout(() => avviaGiro(elLavori.querySelector('.slide.attiva .slide__apri')), 2400);
      } else {
        sezione.classList.remove('acceso', 'fiamma');
      }
    }
    const r = el.getBoundingClientRect();
    pulsiSw.push({ y: r.top + r.height / 2 + scrollY, t: 0, su: !acceso });
    sveglia();
  });

  const misura = () => {
    let stretta = Math.round(innerWidth < 600 ? Math.min(innerWidth * 0.45, 170) : Math.min(innerWidth * 0.3, 380));
    for (const b of interruttori) stretta = Math.max(stretta, Math.ceil(b.getBoundingClientRect().left) + 12); // il collegamento al filo deve starci
    W = fase === 'normale' && !giro && !filamenti.length ? stretta : innerWidth; // durante un giro sulla foto la tela è larga come lo schermo
    H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 2);
    tela.style.width = `${W}px`;
    tela.width = Math.round(W * dpr);
    tela.height = Math.round(H * dpr);
    cx = Math.min(22, Math.max(5, innerWidth * 0.016)) + 1; // stessa posizione del filo statico
    const r = main.getBoundingClientRect();
    cima = r.top + scrollY;
    fondo = cima + main.offsetHeight;
    docH = html.scrollHeight;
    restanti.forEach((o) => { o.y = o.el.getBoundingClientRect().top + scrollY; });
    sveglia(); // ridimensionare la tela la cancella: va ridisegnata
  };
  misura();
  addEventListener('resize', misura, { passive: true });
  addEventListener('load', misura);
  if ('ResizeObserver' in window) new ResizeObserver(misura).observe(main);

  let testa = cima; // posizione della testa lungo il filo (coordinate documento)
  const scintille = [];
  const impulsi = [];
  let percorsoVisibile = [];
  let hx = cx, hy = 0; // testa in coordinate schermo, per scintille e bagliore
  let ultimo = performance.now(), prossimoImpulso = 0, ultimoScroll = scrollY, velScroll = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // Percorso dell'intro (coordinate schermo, a pagina ferma in cima): dal filo a sinistra lungo il bordo alto,
  // giù lungo il cavo da cui pende la lampadina, poi avvolto a spirale attorno all'attacco giallo (la base).
  let pc = []; // punti
  let lun = []; // lunghezze cumulate
  let sy0 = 0;
  const api3d = () => window.__lampada3d;
  let quota2D = 1; // quanta parte del tempo spetta al tratto 2D (il resto riempie la scanalatura 3D)
  const costruisci = () => {
    const r = lamp.getBoundingClientRect();
    sy0 = scrollY;
    const lx = r.left + r.width / 2, h = r.height;
    const ty = Math.max(70, cima - sy0 + 6);
    const rx = h * 0.108, ry = h * 0.028, giri = 3.2;
    const a3 = api3d();
    if (a3) {
      // il cavo arriva all'inizio della scanalatura a elica scolpita sull'attacco giallo
      const p0 = a3.punta(0);
      pc = [[cx, ty], [p0.x, ty], [p0.x, p0.y]];
    } else {
      // senza 3D resta la spirale disegnata sopra l'SVG
      const capSu = r.top + h * 0.15, capGiu = r.top + h * 0.355;
      pc = [[cx, ty], [lx, ty], [lx, capSu]];
      const n = 90;
      for (let k = 0; k <= n; k++) {
        const v = k / n, th = Math.PI + v * giri * 2 * Math.PI;
        pc.push([lx + rx * Math.cos(th), capSu + (capGiu - capSu) * v + ry * Math.sin(th)]);
      }
    }
    lun = [0];
    for (let k = 1; k < pc.length; k++) lun.push(lun[k - 1] + Math.hypot(pc[k][0] - pc[k - 1][0], pc[k][1] - pc[k - 1][1]));
    const L2 = lun[lun.length - 1];
    quota2D = a3 ? L2 / (L2 + 4.2 * 2 * Math.PI * rx * 0.9) : 1;
  };
  const finoA = (s) => { // punti del percorso fino alla distanza s, con l'ultimo punto interpolato
    const out = [pc[0]];
    for (let k = 1; k < pc.length; k++) {
      if (lun[k] <= s) out.push(pc[k]);
      else { const f = (s - lun[k - 1]) / Math.max(1e-6, lun[k] - lun[k - 1]); out.push([pc[k - 1][0] + (pc[k][0] - pc[k - 1][0]) * f, pc[k - 1][1] + (pc[k][1] - pc[k - 1][1]) * f]); break; }
    }
    return out;
  };
  const durate = { giu: 2.2, accendi: 1.1, ritorno: 1.0 };
  const prossima = { giu: 'accendi', accendi: 'ritorno', ritorno: 'normale' };
  const vai = (f, ora) => {
    fase = f; t0 = ora;
    if (f === 'giu') { costruisci(); durate.giu = Math.min(2.8, Math.max(1.6, lun[lun.length - 1] / 1000)); }
    if (f === 'accendi') accendiHero();
    if (f === 'normale') { window.__introAttiva = false; const a3 = api3d(); if (a3) a3.riempi(0); misura(); }
  };

  const finisciIntro = (ora) => { accendiHero(); vai('normale', ora); };

  // l'intro parte quando il 3D è pronto (o dopo un'attesa massima) e solo se siamo in cima alla pagina
  const SOGLIA = innerHeight * 0.4; // se la pagina riparte in cima (o quasi) rifà l'intro
  const parteIntro = () => { if (fase === 'attesa') vai(scrollY < SOGLIA && lamp ? 'giu' : 'normale', performance.now()); if (fase === 'normale') accendiHero(); };
  if (!lamp || scrollY > SOGLIA) { fase = 'normale'; accendiHero(); misura(); }
  else window.__introAttiva = true;
  if (fase === 'normale') { /* niente intro */ }
  else if (!html.classList.contains('lamp-attesa')) setTimeout(parteIntro, 500);
  else { addEventListener('lampada-pronta', () => setTimeout(parteIntro, 450), { once: true }); setTimeout(parteIntro, 4500); }

  const strati = [[7, 0.1, '#e5b04f'], [3.4, 0.28, '#e5a13d'], [1.5, 0.95, '#ffd98a'], [0.7, 1, '#fff6e0']];
  const stratiBlu = [[5, 0.08, '#2f7bff'], [3, 0.2, '#2f7bff'], [1.5, 0.95, '#3d8bff'], [0.6, 0.9, '#eaf4ff']];
  const traccia = (pts, alfa = 1, blu = false) => {
    ctx.globalCompositeOperation = blu ? 'source-over' : 'lighter';
    ctx.lineJoin = 'round';
    for (const [w, a, c] of (blu ? stratiBlu : strati)) {
      ctx.strokeStyle = c; ctx.globalAlpha = a * alfa; ctx.lineWidth = w;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  // GIRO SULLA FOTO: a ogni cambio di foto nel carosello (avanti o indietro) la miccia lascia il filo a sinistra,
  // fa un giro veloce attorno al riquadro della foto attiva e poi torna dov'era.
  const elLavori = document.getElementById('lavori');
  let giroInAttesa = null;
  const lunghezzaPunti = (pts) => { let l = 0; for (let k = 1; k < pts.length; k++) l += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); return l; };
  const tronca = (pts, d) => {
    const out = [pts[0]];
    let acc = 0;
    for (let k = 1; k < pts.length; k++) {
      const seg = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      if (acc + seg <= d) { out.push(pts[k]); acc += seg; continue; }
      const f = (d - acc) / Math.max(1e-6, seg);
      out.push([pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f]);
      break;
    }
    return out;
  };
  // dal filo (all'altezza della testa) su fino al bordo alto del riquadro, poi il perimetro in senso orario
  const percorsoGiro = (el, yh) => {
    const r = el.getBoundingClientRect(), m = 5;
    // il giro resta sempre dentro la parte visibile: sotto l'intestazione e sopra la barra dei contatti
    const testata = document.querySelector('header.testata');
    const barra = document.querySelector('.barra');
    const sopra = (testata ? testata.getBoundingClientRect().bottom : 0) + 4;
    const sotto = (barra && getComputedStyle(barra).display !== 'none' ? barra.getBoundingClientRect().top : H) - 6;
    const L = Math.max(cx + 4, r.left - m), R = Math.min(innerWidth - 4, r.right + m);
    const T = Math.max(sopra, r.top - m), B = Math.min(sotto, r.bottom + m);
    return [[cx, yh], [cx, T], [L, T], [R, T], [R, B], [L, B], [L, T]];
  };
  const avviaGiro = (el) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) return; // il riquadro non si vede: niente giro
    if (fase !== 'normale' || giro) { giroInAttesa = el; return; }
    giro = { el, t0: performance.now(), stato: 'vai', traccia: null };
    misura(); // tela larga quanto lo schermo, altrimenti il giro verrebbe tagliato a metà foto
  };
  addEventListener('lavoro-attivo', (e) => { if (elLavori && elLavori.classList.contains('acceso')) avviaGiro(e.detail && e.detail.el); });

  // filo laterale: un conduttore LED premium, sottile. Blu-bianco, più chiaro verso la testa, alone discretissimo.
  const tracciaCavo = (y0, y1) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'butt';
    const g = ctx.createLinearGradient(0, y1 - Math.min(180, y1 - y0), 0, y1);
    g.addColorStop(0, 'rgba(47,123,255,0.95)'); g.addColorStop(1, 'rgba(120,184,255,1)');
    const livelli = [[2.8, 0.3, '#0b1220'], [5, 0.06, '#2f7bff'], [1.6, 1, g], [0.6, 0.85, '#f4faff']];
    for (const [w, a, c] of livelli) {
      ctx.strokeStyle = c; ctx.globalAlpha = a; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  // guaina in acciaio spazzolato sotto al conduttore, con piccole fascette di fissaggio
  const guaina = (y0, y1, sy) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(70, 82, 104, 0.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y1); ctx.stroke();
    ctx.strokeStyle = 'rgba(176, 192, 220, 0.5)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(cx - 0.6, y0); ctx.lineTo(cx - 0.6, y1); ctx.stroke();
    const passo = 260, inizio = Math.ceil((sy + y0 - cima) / passo) * passo + cima;
    for (let d = inizio; d - sy < y1; d += passo) {
      const y = d - sy;
      ctx.fillStyle = 'rgba(126, 140, 166, 0.95)'; ctx.fillRect(cx - 3.4, y - 1.6, 6.8, 3.2);
      ctx.fillStyle = 'rgba(214, 226, 246, 0.55)'; ctx.fillRect(cx - 3.4, y - 1.6, 6.8, 0.8);
    }
  };

  let filamentiAttivi = false;
  // Il ciclo gira solo quando c'è qualcosa che si muove; a pagina ferma si ferma (batteria, CPU).
  function sveglia() {
    if (inCorso) return;
    inCorso = true; ultimo = performance.now();
    requestAnimationFrame(ciclo);
  }
  svegliaCiclo = sveglia;
  const ancoraInMoto = () => {
    if (fase !== 'normale') return true;
    if (giro || giroInAttesa || filamenti.length || pulsiSw.length || scintille.length || impulsi.length) return true;
    if (scarto > 0.5 || velScroll > 5) return true;
    if (restanti.length && restanti.some((o) => o.y <= testa)) return true;
    for (const b of interruttori) { const rr = b.getBoundingClientRect(); if (rr.bottom < 0 || rr.top > H) continue; if (Math.abs((b.__lum || 0) - (b.__bers ?? (b.getAttribute('aria-checked') === 'true' ? 1 : 0))) > 0.01) return true; }
    return false;
  };
  const ciclo = (ora) => {
    if ((filamenti.length > 0) !== filamentiAttivi) { filamentiAttivi = filamenti.length > 0; misura(); } // tela larga solo mentre ci sono filamenti
    const dt = Math.min(0.05, (ora - ultimo) / 1000);
    ultimo = ora;
    const sy = scrollY;
    velScroll += (Math.abs(sy - ultimoScroll) / Math.max(dt, 0.001) - velScroll) * 0.15;
    ultimoScroll = sy;

    // scorrere durante l'intro lo salta
    if (fase !== 'attesa' && fase !== 'normale' && Math.abs(sy - sy0) > 80) finisciIntro(ora);

    let ritmo = 18; // scintille al secondo
    if (fase === 'normale') {
      let bersaglio = sy + H * 0.62;
      if (sy + H >= docH - 4) bersaglio = fondo;
      bersaglio = Math.max(cima, Math.min(fondo, bersaglio));
      testa += (bersaglio - testa) * (1 - Math.exp(-dt * 12)); // inseguimento morbido: niente scatti
      scarto = Math.abs(bersaglio - testa);
      hx = cx; hy = testa - sy;
      ritmo = velScroll > 30 ? 0.5 * (3.5 + Math.min(velScroll, 3000) * 0.004) : 0; // scintille solo mentre si scorre, dimezzate; a pagina ferma niente
      if (giro) {
        const yh = Math.max(80, Math.min(H - 20, hy));
        const pts = percorsoGiro(giro.el, yh);
        const tot = lunghezzaPunti(pts);
        const dtG = (ora - giro.t0) / 1000;
        const dVai = Math.min(2.0, Math.max(1.2, tot / 800)), dSosta = 0.4, dTorna = dVai * 0.5; // più lento: si vede bene anche su telefono
        let q; // frazione del percorso percorsa
        if (dtG < dVai) { q = ease(dtG / dVai); giro.stato = 'vai'; }
        else if (dtG < dVai + dSosta) { q = 1; giro.stato = 'sosta'; }
        else if (dtG < dVai + dSosta + dTorna) { q = 1 - ease((dtG - dVai - dSosta) / dTorna); giro.stato = 'torna'; }
        else { giro = null; misura(); }
        if (giro) {
          giro.traccia = tronca(pts, tot * q);
          const ult = giro.traccia[giro.traccia.length - 1];
          hx = ult[0]; hy = ult[1];
          ritmo = giro.stato === 'sosta' ? 20 : 70;
        } else if (giroInAttesa) { const el = giroInAttesa; giroInAttesa = null; setTimeout(() => avviaGiro(el), 120); }
      }
    } else if (fase !== 'attesa') {
      const u = Math.min(1, (ora - t0) / 1000 / durate[fase]);
      const L = lun[lun.length - 1];
      let q = 1; // avanzamento totale 0..1 lungo cavo + scanalatura
      if (fase === 'giu') { q = ease(u); ritmo = 70; }
      else if (fase === 'accendi') { ritmo = 80 * Math.max(0, 1 - u * 1.3); }
      else if (fase === 'ritorno') { q = 1 - ease(u); ritmo = 40; }
      const s = L * Math.min(1, q / quota2D);
      const v = quota2D >= 1 ? 0 : Math.max(0, (q - quota2D) / (1 - quota2D));
      const ptsT = finoA(s);
      const ult = ptsT[ptsT.length - 1];
      hx = ult[0]; hy = ult[1] + (sy0 - sy);
      const a3 = api3d();
      if (a3) {
        a3.riempi(v);
        if (v > 0) { const p = a3.punta(v); hx = p.x; hy = p.y; }
      }
      testa = cima; // il filo di sinistra si accende solo a intro finita
      percorsoVisibile = ptsT;
      if (u >= 1) vai(prossima[fase], ora);
    }

    // accensione sezioni
    if (restanti.length && fase === 'normale') {
      restanti = restanti.filter((o) => {
        if (o.y > testa) return true;
        accendiAuto(o.el);
        return false;
      });
    }

    // disegno
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const yCima = Math.max(0, cima - sy);
    const yFondo = Math.min(H, fondo - sy);
    const yTesta = testa - sy;
    if (yFondo > yCima) {
      guaina(yCima, yFondo, sy); // conduttore in acciaio, sempre presente sotto la luce
      // tratto acceso
      const fine = Math.min(yTesta, yFondo);
      if (fine > yCima) {
        tracciaCavo(yCima, fine);
        // impulsi di corrente che corrono verso la testa
        prossimoImpulso -= dt;
        if (prossimoImpulso <= 0 && (scarto > 0.5 || velScroll > 5 || fase !== 'normale')) { impulsi.push({ y: yCima, a: rnd(0.45, 1) }); prossimoImpulso = rnd(0.7, 1.6); }
        for (let i = impulsi.length - 1; i >= 0; i--) {
          const p = impulsi[i];
          p.y += (470 + velScroll * 0.2) * dt;
          if (p.y >= fine || p.y > H) { impulsi.splice(i, 1); continue; }
          const g = ctx.createLinearGradient(0, p.y - 34, 0, p.y);
          g.addColorStop(0, 'rgba(47,123,255,0)'); g.addColorStop(1, `rgba(90,160,255,${(0.9 * p.a).toFixed(2)})`);
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = g; ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.moveTo(cx, p.y - 34); ctx.lineTo(cx, p.y); ctx.stroke();
        }
      }
    }
    // collegamento di ogni interruttore al filo (un conduttore sottile) e impulsi quando lo si usa
    for (const b of interruttori) {
      const r = b.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || r.left <= cx + 3) continue;
      const y = r.top + r.height / 2, acceso = b.getAttribute('aria-checked') === 'true';
      b.__lum = (b.__lum || 0) + ((acceso ? 1 : 0) - (b.__lum || 0)) * (1 - Math.exp(-dt * 6)); // si accende progressivamente
      const lum = b.__lum;
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(70, 82, 104, 0.95)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(r.left, y); ctx.stroke();
      if (lum > 0.02) {
        ctx.globalCompositeOperation = 'source-over';
        const x1 = cx + (r.left - cx) * Math.min(1, lum * 1.25);
        for (const [w, a, c] of [[4, 0.08, '#2f7bff'], [1.6, 0.95, '#3d8bff'], [0.6, 0.9, '#eaf4ff']]) {
          ctx.strokeStyle = c; ctx.globalAlpha = a * lum; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(x1, y); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = lum > 0.3 ? '#3d8bff' : '#7d8aa3';
      ctx.beginPath(); ctx.arc(cx, y, 2.1, 0, 6.2832); ctx.fill(); // nodo di collegamento sul filo
    }
    for (let i = pulsiSw.length - 1; i >= 0; i--) {
      const p = pulsiSw[i];
      p.t += dt;
      const dur = 0.85;
      if (p.t >= dur) { pulsiSw.splice(i, 1); continue; }
      const k = p.t / dur, d = (p.su ? -1 : 1) * 360 * (1 - Math.pow(1 - k, 2));
      const y = p.y - sy + d, dir = p.su ? 1 : -1;
      const g = ctx.createLinearGradient(0, y + dir * 60, 0, y);
      g.addColorStop(0, 'rgba(47,123,255,0)'); g.addColorStop(1, `rgba(70,146,255,${((p.su ? 0.5 : 0.95) * (1 - k)).toFixed(2)})`);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = g; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx, y + dir * 60); ctx.lineTo(cx, y); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';

    // linea di luce che segue le frasi: una testa luminosa con una breve coda
    if (filamenti.length) {
      const adesso = performance.now();
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const tratto = (f, ta, tb) => { // restituisce polilinee: i salti tra le righe non si disegnano
        const linee = []; let cur = null;
        for (const sg of f.segmenti) {
          if (sg.t1 <= ta || sg.t0 >= tb) continue;
          if (!sg.vis) { cur = null; continue; }
          const a = Math.max(ta, sg.t0), b = Math.min(tb, sg.t1), d = sg.t1 - sg.t0;
          const pt = (t) => [sg.x0 + (sg.x1 - sg.x0) * ((t - sg.t0) / d) - scrollX, sg.y0 + (sg.y1 - sg.y0) * ((t - sg.t0) / d) - sy];
          if (!cur) { cur = [pt(a)]; linee.push(cur); }
          cur.push(pt(b));
        }
        return linee;
      };
      for (let i = filamenti.length - 1; i >= 0; i--) {
        const f = filamenti[i], tt = (adesso - f.t0) / 1000;
        if (tt > f.tot + 0.6) { filamenti.splice(i, 1); continue; }
        const cur = Math.min(tt, f.tot), alfaFine = tt > f.tot ? Math.max(0, 1 - (tt - f.tot) / 0.6) : 1;
        const fine = f.acceso ? 1 : 0.6;
        for (const [da, a, k] of [[0.34, 0.24, 0.25], [0.24, 0.12, 0.55], [0.12, 0, 1]]) {
          const linee = tratto(f, Math.max(0, cur - da), Math.max(0, cur - a));
          for (const pts of linee) {
            if (pts.length < 2) continue;
            for (const [w, al, c] of [[2.6, 0.12, '#2f7bff'], [1.1, 0.95, '#3d8bff'], [0.5, 0.9, '#eaf4ff']]) {
              ctx.strokeStyle = c; ctx.globalAlpha = al * k * alfaFine * fine; ctx.lineWidth = w;
              ctx.beginPath(); pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
            }
          }
        }
        if (tt <= f.tot) {
          const p = tratto(f, Math.max(0, cur - 0.01), cur); const ul = p[p.length - 1]; const h = ul && ul[ul.length - 1];
          if (h) {
            const g = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], 5);
            g.addColorStop(0, 'rgba(244,250,255,1)'); g.addColorStop(0.35, 'rgba(70,146,255,0.8)'); g.addColorStop(1, 'rgba(47,123,255,0)');
            ctx.globalAlpha = fine; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h[0], h[1], 5, 0, 6.2832); ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // miccia dell'intro: bordo alto, cavo, spirale attorno alla base
    if (fase !== 'normale' && fase !== 'attesa' && percorsoVisibile.length > 1) traccia(percorsoVisibile.map(([x, y]) => [x, y + (sy0 - sy)]));

    if (giro && giro.traccia && giro.traccia.length > 1) traccia(giro.traccia, 1, true);

    // testa incandescente + scintille (niente archi: solo scintille)
    const visibileTesta = fase !== 'attesa' && hy > -30 && hy < H + 30 && !(fase === 'normale' && testa >= fondo - 0.5);
    if (visibileTesta) {
      const discreta = fase === 'normale' && !giro; // sul filo l'effetto è sobrio; intro e giri restano come prima
      const sfarfalla = rnd(0.85, 1.2), R = (discreta ? 19 : 26) * sfarfalla;
      ctx.globalCompositeOperation = fase === 'normale' ? 'source-over' : 'lighter';
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, R);
      if (fase === 'normale') { // sul filo la luce è blu-bianca; l'intro intorno al logo resta ambra
        g.addColorStop(0, 'rgba(244,250,255,1)'); g.addColorStop(0.2, `rgba(70,146,255,${discreta ? 0.8 : 0.9})`);
        g.addColorStop(0.55, `rgba(47,123,255,${discreta ? 0.12 : 0.2})`); g.addColorStop(1, 'rgba(47,123,255,0)');
      } else {
        g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.18, `rgba(255,214,120,${discreta ? 0.7 : 0.85})`);
        g.addColorStop(0.5, `rgba(229,150,40,${discreta ? 0.15 : 0.25})`); g.addColorStop(1, 'rgba(229,150,40,0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(hx, hy, R, 0, 6.2832); ctx.fill();

      const n = ritmo * dt;
      const vmax = fase === 'normale' && !giro ? 170 : 360;
      for (let k = 0, m = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); k < m && scintille.length < 200; k++) {
        const a = fase === 'normale' ? rnd(-1.5, 1.2) : rnd(0, 6.283); // sul filo: verso destra; in intro: tutte le direzioni
        const v = rnd(fase === 'normale' && !giro ? 40 : 70, vmax);
        const dis = fase === 'normale' && !giro;
        scintille.push({ x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, vita: dis ? rnd(0.3, 0.7) : rnd(0.45, 1.0), t: 0, s: dis ? rnd(0.8, 1.6) : rnd(1, 2.3), blu: fase === 'normale' });
      }
    }
    for (let i = scintille.length - 1; i >= 0; i--) {
      const p = scintille[i];
      ctx.globalCompositeOperation = p.blu ? 'source-over' : 'lighter';
      p.t += dt;
      if (p.t >= p.vita) { scintille.splice(i, 1); continue; }
      const px = p.x, py = p.y;
      p.vy += 260 * dt; p.vx *= 0.99;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.t / p.vita;
      ctx.strokeStyle = p.blu ? (k < 0.35 ? '#8cc4ff' : k < 0.7 ? '#4d9aff' : '#2f6fd0') : (k < 0.35 ? '#fff0c0' : k < 0.7 ? '#ffb43d' : '#d0641a');
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = p.s * (1 - k * 0.5);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (ancoraInMoto()) requestAnimationFrame(ciclo);
    else inCorso = false;
  };
  requestAnimationFrame(ciclo);
  addEventListener('scroll', sveglia, { passive: true });
  addEventListener('resize', sveglia, { passive: true });
  addEventListener('lavoro-attivo', sveglia);
}

// Luce calda che segue il cursore sulle superfici scure (solo mouse, non reduced-motion).
if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('[data-luce]').forEach((el) => {
    el.addEventListener(
      'pointermove',
      (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
        el.classList.add('luce-attiva');
      },
      { passive: true },
    );
    el.addEventListener('pointerleave', () => el.classList.remove('luce-attiva'));
  });
}

// Tornando alla pagina dalla cache del browser (indietro/avanti) in cima, si rifà l'intro ricaricando.
addEventListener('pageshow', (e) => { if (e.persisted && !reduce && scrollY < innerHeight * 0.4) location.reload(); });
