// Effetti "a luce elettrica": accensione delle sezioni, cavo, foto, luce che segue il cursore.
// Tutto vanilla. Con prefers-reduced-motion il CSS mostra già lo stato finale.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const accendi = (el) => el.classList.add('acceso');
const bersagli = document.querySelectorAll('[data-accendi], [data-accendi-foto], [data-accendi-cavo]');

if (reduce || !('IntersectionObserver' in window)) {
  bersagli.forEach(accendi);
} else {
  const io = new IntersectionObserver(
    (voci) => {
      for (const v of voci) {
        if (!v.isIntersecting) continue;
        const el = v.target;
        io.unobserve(el);
        if (el.hasAttribute('data-accendi-foto')) {
          const n = [...document.querySelectorAll('[data-accendi-foto]')].indexOf(el);
          el.style.setProperty('--ritardo', `${(n % 3) * 140}ms`);
        }
        accendi(el);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  );
  bersagli.forEach((el) => io.observe(el));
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
