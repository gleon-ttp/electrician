// Effetti "a luce elettrica".
// Il cavo a sinistra è una miccia: una testa incandescente scende con lo scroll, lancia scintille
// e archi elettrici, e dietro di sé lascia il filo acceso. Quando la testa arriva a una sezione,
// quella sezione (o foto, o onda) si accende. Una volta sola.
// Con prefers-reduced-motion resta un filo giallo fermo e tutto è già acceso.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const main = document.querySelector('main');
const bersagli = [...document.querySelectorAll('[data-accendi], [data-accendi-foto], [data-accendi-cavo]')];
const accendi = (el) => el.classList.add('acceso');

if (reduce || !main) {
  bersagli.forEach(accendi);
} else {
  avviaMiccia();
}

function avviaMiccia() {
  const tela = document.createElement('canvas');
  const ctx = tela.getContext('2d');
  if (!ctx) { bersagli.forEach(accendi); return; }
  tela.className = 'cavo-tela';
  tela.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tela);
  document.documentElement.classList.add('cavo-vivo');

  let W = 110, H = innerHeight, dpr = 1, cx = 20;
  let cima = 0, fondo = 0, docH = 0; // limiti del cavo (coordinate documento)
  let restanti = bersagli.map((el) => ({ el, y: 0 }));

  const misura = () => {
    W = Math.round(innerWidth < 600 ? Math.min(innerWidth * 0.62, 240) : Math.min(innerWidth * 0.42, 560)); // le scintille arrivano a metà pagina
    tela.style.width = `${W}px`;
    H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    tela.width = Math.round(W * dpr);
    tela.height = Math.round(H * dpr);
    cx = Math.min(22, Math.max(5, innerWidth * 0.016)) + 1; // stessa posizione del filo statico
    const r = main.getBoundingClientRect();
    cima = r.top + scrollY;
    fondo = cima + main.offsetHeight;
    docH = document.documentElement.scrollHeight;
    restanti.forEach((o) => { o.y = o.el.getBoundingClientRect().top + scrollY; });
  };
  misura();
  addEventListener('resize', misura, { passive: true });
  addEventListener('load', misura);
  if ('ResizeObserver' in window) new ResizeObserver(misura).observe(main);

  // stato
  let testa = Math.max(cima, scrollY + H * 0.62);
  const scintille = [];
  const archi = [];
  const impulsi = [];
  let ultimo = performance.now(), prossimoArco = 0, prossimoImpulso = 0, ultimoScroll = scrollY, velScroll = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  const arco = (x, y) => {
    const ang = rnd(-1.0, 1.0); // verso destra
    const lung = rnd(40, Math.min(160, W * 0.4));
    const pts = [[x, y]];
    const n = 5;
    for (let i = 1; i <= n; i++) {
      const t = (i / n) * lung;
      pts.push([x + Math.cos(ang) * t + rnd(-6, 6), y + Math.sin(ang) * t + rnd(-6, 6)]);
    }
    archi.push({ pts, vita: rnd(0.07, 0.14) });
  };

  const ciclo = (ora) => {
    const dt = Math.min(0.05, (ora - ultimo) / 1000);
    ultimo = ora;
    const sy = scrollY;
    velScroll += (Math.abs(sy - ultimoScroll) / Math.max(dt, 0.001) - velScroll) * 0.15;
    ultimoScroll = sy;

    // bersaglio: 62% dello schermo; in fondo alla pagina, fine del cavo
    let bersaglio = sy + H * 0.62;
    if (sy + H >= docH - 4) bersaglio = fondo;
    bersaglio = Math.max(cima, Math.min(fondo, bersaglio));
    testa += (bersaglio - testa) * (1 - Math.exp(-dt * 12)); // inseguimento morbido: niente scatti

    // accensione sezioni
    if (restanti.length) {
      let n = 0;
      restanti = restanti.filter((o) => {
        if (o.y > testa) return true;
        if (o.el.hasAttribute('data-accendi-foto')) o.el.style.setProperty('--ritardo', `${n++ * 140}ms`);
        accendi(o.el);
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
      // tratto ancora spento: cordino sottile
      ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(138, 132, 125, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 2]);
      ctx.beginPath(); ctx.moveTo(cx, Math.max(yCima, yTesta)); ctx.lineTo(cx, yFondo); ctx.stroke();
      ctx.setLineDash([]);
      // tratto acceso
      const fine = Math.min(yTesta, yFondo);
      if (fine > yCima) {
        ctx.globalCompositeOperation = 'lighter';
        const strati = [[7, 0.1, '#e5b04f'], [3.4, 0.28, '#e5a13d'], [1.5, 0.95, '#ffd98a']];
        for (const [w, a, c] of strati) {
          ctx.strokeStyle = c; ctx.globalAlpha = a; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(cx, yCima); ctx.lineTo(cx, fine); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(cx, yCima); ctx.lineTo(cx, fine); ctx.stroke();

        // impulsi di corrente che corrono verso la testa
        prossimoImpulso -= dt;
        if (prossimoImpulso <= 0) { impulsi.push({ y: yCima }); prossimoImpulso = rnd(0.35, 0.9); }
        for (let i = impulsi.length - 1; i >= 0; i--) {
          const p = impulsi[i];
          p.y += (520 + velScroll * 0.2) * dt;
          if (p.y >= fine || p.y > H) { impulsi.splice(i, 1); continue; }
          const g = ctx.createLinearGradient(0, p.y - 34, 0, p.y);
          g.addColorStop(0, 'rgba(255,230,160,0)'); g.addColorStop(1, 'rgba(255,246,224,0.95)');
          ctx.strokeStyle = g; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(cx, p.y - 34); ctx.lineTo(cx, p.y); ctx.stroke();
        }
      }
    }

    // testa incandescente + scintille + archi
    if (yTesta > -30 && yTesta < H + 30 && testa < fondo - 0.5) {
      const sfarfalla = rnd(0.8, 1.25);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(cx, yTesta, 0, cx, yTesta, 26 * sfarfalla);
      g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.18, 'rgba(255,214,120,0.85)');
      g.addColorStop(0.5, 'rgba(229,150,40,0.25)'); g.addColorStop(1, 'rgba(229,150,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, yTesta, 26 * sfarfalla, 0, 6.2832); ctx.fill();

      // scintille: più fitte quando si scorre veloce
      const n = (18 + Math.min(velScroll, 3000) * 0.012) * dt; // poche scintille
      for (let k = 0, m = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); k < m && scintille.length < 220; k++) {
        const a = rnd(-1.5, 1.2); // verso destra, un po' in alto
        const v = rnd(120, W < 300 ? 380 : 620);
        scintille.push({ x: cx, y: yTesta, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, vita: rnd(0.6, 1.5), t: 0, s: rnd(1, 2.4) });
      }
      prossimoArco -= dt;
      if (prossimoArco <= 0) { arco(cx, yTesta); prossimoArco = rnd(0.25, 0.7); }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = scintille.length - 1; i >= 0; i--) {
      const p = scintille[i];
      p.t += dt;
      if (p.t >= p.vita) { scintille.splice(i, 1); continue; }
      const px = p.x, py = p.y;
      p.vy += 240 * dt; p.vx *= 0.993;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.t / p.vita;
      ctx.strokeStyle = k < 0.35 ? '#fff0c0' : k < 0.7 ? '#ffb43d' : '#d0641a';
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = p.s * (1 - k * 0.5);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    for (let i = archi.length - 1; i >= 0; i--) {
      const a = archi[i];
      a.vita -= dt;
      if (a.vita <= 0) { archi.splice(i, 1); continue; }
      for (const [w, c, al] of [[4, '#e5b04f', 0.25], [1.2, '#fff6e0', 0.95]]) {
        ctx.strokeStyle = c; ctx.globalAlpha = al; ctx.lineWidth = w; ctx.lineJoin = 'round';
        ctx.beginPath();
        a.pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(ciclo);
  };
  requestAnimationFrame(ciclo);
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
