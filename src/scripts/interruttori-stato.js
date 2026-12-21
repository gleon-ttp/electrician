// Manopole dimmer (senza 3D): ogni [data-interruttore] è uno slider 0-100.
// - si ruota trascinando (pointer capture, rotazione relativa, limite ±135°), con le frecce, PagSu/PagGiù, Home e Fine;
// - un tocco senza trascinamento (o Invio/Spazio) alterna 0 e 100;
// - il valore è uno solo: angolo della manopola, tacche accese e luce di TUTTA la sezione (--luce, 0-1: fondo, testo,
//   lampada dall'alto, bordi blu, onda di raccordo) dipendono da lui;
// - quando la miccia arriva a una sezione, la manopola si porta da sola a 100 (evento 'sezione-accesa').
// Eventi: 'cambio-interruttore' sul pulsante (valore da raggiungere con animazione), 'valore-interruttore' (valore diretto,
// mentre si trascina), 'interruttore' su window solo quando si passa da spento ad acceso o viceversa (lo ascolta effetti.js).
const bottoni = [...document.querySelectorAll('[data-interruttore]')];
const LIM = 1.5 * Math.PI; // 270° in radianti: corsa completa della manopola
const limita = (v) => Math.max(0, Math.min(1, v));

function imposta(btn, v, { auto = false, anima = false } = {}) {
  v = limita(v);
  const prima = btn.__v ?? 0;
  btn.__v = v;
  const n = Math.round(v * 100);
  const testoValore = n === 100 ? btn.dataset.tAcceso : n === 0 ? btn.dataset.tSpento : btn.dataset.tValore.replace('{n}', n);
  btn.setAttribute('aria-valuenow', String(n));
  btn.setAttribute('aria-valuetext', testoValore);
  btn.classList.toggle('acceso', v > 0);
  const riga = btn.closest('.interruttore-riga');
  if (riga) {
    riga.querySelector('[data-stato]').textContent = testoValore;
    riga.querySelector('[data-suggerimento]').textContent = v > 0 ? btn.dataset.tSpegni : btn.dataset.tAccendi;
    riga.classList.toggle('acceso', v > 0);
  }
  const sezione = btn.closest('[data-accendi]');
  if (sezione) {
    // col click la luce cambia morbida (transizione CSS); ruotando o con i tasti segue subito la manopola
    sezione.classList.toggle('regola', !anima);
    sezione.style.setProperty('--luce', v.toFixed(3));
  }
  btn.dispatchEvent(new CustomEvent(anima ? 'cambio-interruttore' : 'valore-interruttore', { detail: { v, auto } }));
  window.dispatchEvent(new CustomEvent('luce-valore', { detail: { el: btn, v } }));
  if (!auto && (prima > 0) !== (v > 0)) window.dispatchEvent(new CustomEvent('interruttore', { detail: { sezione, acceso: v > 0, el: btn } }));
}

// angolo del puntatore attorno al centro del pulsante: 0 = in alto, positivo in senso orario
function angolo(btn, e) {
  const r = btn.getBoundingClientRect();
  return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2)));
}

for (const btn of bottoni) {
  const sezione = btn.closest('[data-accendi]');
  let drag = null, trascinato = false;
  imposta(btn, 0, { auto: true });

  btn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ang: angolo(btn, e), mosso: false };
    trascinato = false;
    try { btn.setPointerCapture(e.pointerId); } catch { /* ok */ }
  });
  btn.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.mosso && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    drag.mosso = true; trascinato = true; btn.__trascina = true;
    const a = angolo(btn, e);
    let da = a - drag.ang;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    drag.ang = a;
    imposta(btn, (btn.__v ?? 0) + da / LIM);
  });
  const fine = (e) => { if (drag && e.pointerId === drag.id) { drag = null; btn.__trascina = false; } };
  btn.addEventListener('pointerup', fine);
  btn.addEventListener('pointercancel', (e) => { fine(e); trascinato = false; });
  btn.addEventListener('click', () => {
    if (trascinato) { trascinato = false; return; }
    imposta(btn, (btn.__v ?? 0) > 0 ? 0 : 1, { anima: true });
  });
  btn.addEventListener('keydown', (e) => {
    const passi = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05, PageUp: 0.2, PageDown: -0.2 };
    let v = null;
    if (e.key in passi) v = (btn.__v ?? 0) + passi[e.key];
    else if (e.key === 'Home') v = 0;
    else if (e.key === 'End') v = 1;
    if (v === null) return;
    e.preventDefault();
    imposta(btn, v);
  });
  if (sezione) {
    sezione.addEventListener('sezione-accesa', () => {
      imposta(btn, 1, { auto: true, anima: true });
      // tutta la sezione si accende come una lampada: sfarfallio su --luce (keyframes in effetti.css)
      sezione.classList.add('accensione');
      clearTimeout(sezione.__fineAccensione);
      sezione.__fineAccensione = setTimeout(() => sezione.classList.remove('accensione'), 1400);
    });
    if (sezione.classList.contains('acceso')) imposta(btn, 1, { auto: true });
  }
}

// Evidenziazione di passaggio: ogni volta che una sezione diventa quella al centro dello schermo,
// le sue due onde (quella in cima, dentro la sezione, e quella in cima alla sezione successiva o al footer)
// si illuminano per un attimo. Solo un segnale di dove sei: poi resta solo il filo a sinistra.
const sezioni = [...document.querySelectorAll('[data-accendi]')];
const ondeDi = (s) => {
  const sopra = s.querySelector(':scope > .onda');
  const i = sezioni.indexOf(s);
  const dopo = sezioni[i + 1] || document.querySelector('.piede');
  const sotto = dopo ? dopo.querySelector(':scope > .onda') : null;
  return [sopra, sotto].filter(Boolean);
};
let corrente = null;
const evidenzia = (voci) => {
  for (const v of voci) {
    if (!v.isIntersecting || v.target === corrente) continue;
    corrente = v.target;
    for (const o of ondeDi(v.target)) {
      o.classList.remove('evidenzia');
      void o.getBoundingClientRect(); // riparte l'animazione anche se era appena finita
      o.classList.add('evidenzia');
      clearTimeout(o.__fineEvidenzia);
      o.__fineEvidenzia = setTimeout(() => o.classList.remove('evidenzia'), 2300);
    }
  }
};
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const oss = new IntersectionObserver(evidenzia, { rootMargin: '-45% 0px -45% 0px' });
  sezioni.forEach((s) => oss.observe(s));
}
