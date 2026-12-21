// Stato degli interruttori (senza 3D): quale è acceso, click, tastiera.
// - quando la miccia del filo arriva a una sezione, il suo interruttore si accende da solo (evento 'sezione-accesa');
// - l'utente può spegnerlo e riaccenderlo: la sezione si spegne/accende (evento 'interruttore', gestito da effetti.js).
// Il disegno 3D ascolta 'cambio-interruttore' sul pulsante (vedi interruttori.js).
const bottoni = [...document.querySelectorAll('[data-interruttore]')];

function imposta(btn, acceso, auto) {
  const era = btn.getAttribute('aria-checked') === 'true';
  if (era === acceso && !auto) return;
  btn.setAttribute('aria-checked', acceso ? 'true' : 'false');
  btn.classList.toggle('acceso', acceso);
  const riga = btn.closest('.interruttore-riga');
  if (riga) {
    riga.querySelector('[data-stato]').textContent = acceso ? btn.dataset.tAcceso : btn.dataset.tSpento;
    riga.querySelector('[data-suggerimento]').textContent = acceso ? btn.dataset.tSpegni : btn.dataset.tAccendi;
    riga.classList.toggle('acceso', acceso);
  }
  btn.dispatchEvent(new CustomEvent('cambio-interruttore', { detail: { acceso, auto } }));
  const sezione = btn.closest('[data-accendi]');
  if (sezione) sezione.style.setProperty('--luce', acceso ? '1' : '0');
  if (!auto) window.dispatchEvent(new CustomEvent('interruttore', { detail: { sezione, acceso, el: btn } }));
}

for (const btn of bottoni) {
  const sezione = btn.closest('[data-accendi]');
  btn.addEventListener('click', () => imposta(btn, btn.getAttribute('aria-checked') !== 'true', false));
  if (sezione) {
    sezione.addEventListener('sezione-accesa', () => imposta(btn, true, true));
    if (sezione.classList.contains('acceso')) imposta(btn, true, true);
  }
}
