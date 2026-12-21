// Effetti "a luce elettrica".
// Il cavo a sinistra si illumina man mano che si scorre: quando la testa della corrente
// arriva a una sezione, quella sezione (o foto, o onda) si accende. Una volta sola.
// Con prefers-reduced-motion è tutto già acceso e fermo.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const main = document.querySelector('main');
const cavo = main?.querySelector('.cavo');
const bersagli = [...document.querySelectorAll('[data-accendi], [data-accendi-foto], [data-accendi-cavo]')];

if (reduce || !main || !cavo) {
  bersagli.forEach((el) => el.classList.add('acceso'));
} else {
  let restanti = bersagli;
  let attesa = false;

  const aggiorna = () => {
    attesa = false;
    const r = main.getBoundingClientRect();
    const alto = main.offsetHeight;
    let testa = innerHeight * 0.62 - r.top; // la corrente sta al 62% dell'altezza dello schermo
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) testa = alto; // in fondo è tutto acceso
    testa = Math.max(0, Math.min(alto, testa));
    cavo.style.setProperty('--testa', `${testa.toFixed(1)}px`);
    cavo.style.setProperty('--p', (testa / alto).toFixed(4));

    let n = 0;
    restanti = restanti.filter((el) => {
      if (el.getBoundingClientRect().top - r.top > testa) return true;
      if (el.hasAttribute('data-accendi-foto')) el.style.setProperty('--ritardo', `${n++ * 140}ms`);
      el.classList.add('acceso');
      return false;
    });
  };
  const chiedi = () => { if (!attesa) { attesa = true; requestAnimationFrame(aggiorna); } };
  addEventListener('scroll', chiedi, { passive: true });
  addEventListener('resize', chiedi, { passive: true });
  aggiorna();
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
