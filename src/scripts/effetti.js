// Effetti "a luce elettrica".
//
// INTRO: la pagina parte tutta spenta. Una miccia scende lungo il filo a sinistra, attraversa lo schermo,
// gira attorno alla base della lampadina e la accende (sfarfallio). Poi torna al filo e da lì in avanti
// segue lo scroll: lascia dietro di sé il filo acceso e lancia scintille. Quando la testa arriva a una
// sezione (o foto, o onda) quella si accende, una volta sola.
//
// Con prefers-reduced-motion niente intro né scintille: filo giallo fermo, tutto acceso.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const html = document.documentElement;
const main = document.querySelector('main');
const bersagli = [...document.querySelectorAll('[data-accendi], [data-accendi-foto], [data-accendi-cavo]')];
const accendi = (el) => el.classList.add('acceso');

function accendiHero() {
  if (window.__lampadaAccesa) return;
  window.__lampadaAccesa = true;
  dispatchEvent(new Event('lampada-accendi'));
  html.classList.add('hero-acceso');
}

if (reduce || !main) {
  bersagli.forEach(accendi);
  accendiHero();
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
  let fase = 'attesa'; // attesa → giu → filo → giro → accendi → ritorno → normale
  let t0 = 0;
  let W = 110, H = innerHeight, dpr = 1, cx = 20;
  let cima = 0, fondo = 0, docH = 0;
  let restanti = bersagli.map((el) => ({ el, y: 0 }));

  const misura = () => {
    const stretta = Math.round(innerWidth < 600 ? Math.min(innerWidth * 0.45, 170) : Math.min(innerWidth * 0.3, 380));
    W = fase === 'normale' ? stretta : innerWidth;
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
  };
  misura();
  addEventListener('resize', misura, { passive: true });
  addEventListener('load', misura);
  if ('ResizeObserver' in window) new ResizeObserver(misura).observe(main);

  let testa = cima; // posizione della testa lungo il filo (coordinate documento)
  const scintille = [];
  const impulsi = [];
  const filo = []; // tratto orizzontale + giro attorno alla base (coordinate documento)
  let filoAlfa = 1;
  let hx = cx, hy = 0; // testa in coordinate schermo, per scintille e bagliore
  let ultimo = performance.now(), prossimoImpulso = 0, ultimoScroll = scrollY, velScroll = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  const durate = { giu: 0.9, filo: 0.6, giro: 1.15, accendi: 1.1, ritorno: 0.7 };
  const prossima = { giu: 'filo', filo: 'giro', giro: 'accendi', accendi: 'ritorno', ritorno: 'normale' };
  const vai = (f, ora) => {
    fase = f; t0 = ora;
    if (f === 'accendi') accendiHero();
    if (f === 'normale') { filo.length = 0; misura(); }
  };

  // geometria della base (attacco) della lampadina, in coordinate schermo
  const base = () => {
    const r = lamp.getBoundingClientRect();
    return { lx: r.left + r.width / 2, ny: r.top + r.height * 0.335, rx: r.height * 0.118, ry: r.height * 0.03 };
  };

  const finisciIntro = (ora) => { accendiHero(); vai('normale', ora); };

  // l'intro parte quando il 3D è pronto (o dopo un attesa massima) e solo se siamo in cima alla pagina
  const parteIntro = () => { if (fase === 'attesa') vai(scrollY < 80 && lamp ? 'giu' : 'normale', performance.now()); if (fase === 'normale') accendiHero(); };
  if (!lamp || scrollY > 80) { fase = 'normale'; accendiHero(); misura(); }
  else if (!html.classList.contains('lamp-attesa')) setTimeout(parteIntro, 500);
  else { addEventListener('lampada-pronta', () => setTimeout(parteIntro, 450), { once: true }); setTimeout(parteIntro, 4500); }

  const strati = [[7, 0.1, '#e5b04f'], [3.4, 0.28, '#e5a13d'], [1.5, 0.95, '#ffd98a'], [0.7, 1, '#fff6e0']];
  const traccia = (pts, alfa = 1) => {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';
    for (const [w, a, c] of strati) {
      ctx.strokeStyle = c; ctx.globalAlpha = a * alfa; ctx.lineWidth = w;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const ciclo = (ora) => {
    const dt = Math.min(0.05, (ora - ultimo) / 1000);
    ultimo = ora;
    const sy = scrollY;
    velScroll += (Math.abs(sy - ultimoScroll) / Math.max(dt, 0.001) - velScroll) * 0.15;
    ultimoScroll = sy;

    // scorrere durante l'intro lo salta
    if (fase !== 'attesa' && fase !== 'normale' && sy > 60) finisciIntro(ora);

    let ritmo = 18; // scintille al secondo
    if (fase === 'normale') {
      let bersaglio = sy + H * 0.62;
      if (sy + H >= docH - 4) bersaglio = fondo;
      bersaglio = Math.max(cima, Math.min(fondo, bersaglio));
      testa += (bersaglio - testa) * (1 - Math.exp(-dt * 12)); // inseguimento morbido: niente scatti
      hx = cx; hy = testa - sy;
      ritmo = 18 + Math.min(velScroll, 3000) * 0.012;
    } else if (fase !== 'attesa') {
      const b = base();
      const u = Math.min(1, (ora - t0) / 1000 / durate[fase]);
      const eu = ease(u);
      const yb = b.ny + sy;
      if (fase === 'giu') {
        testa = cima + (yb - cima) * eu; hx = cx; hy = testa - sy; ritmo = 40;
      } else if (fase === 'filo') {
        testa = yb; hx = cx + (b.lx - b.rx - cx) * eu; hy = b.ny; ritmo = 55;
        filo.length = 0; filo.push([cx, yb], [hx, yb]);
      } else if (fase === 'giro') {
        const ang = Math.PI - u * Math.PI * 2.1;
        hx = b.lx + b.rx * Math.cos(ang); hy = b.ny + b.ry * Math.sin(ang);
        const p = [hx, hy + sy];
        if (!filo.length || Math.hypot(p[0] - filo[filo.length - 1][0], p[1] - filo[filo.length - 1][1]) > 2) filo.push(p);
        ritmo = 90;
      } else if (fase === 'accendi') {
        hx = b.lx + b.rx * Math.cos(Math.PI - Math.PI * 2.1); hy = b.ny + b.ry * Math.sin(Math.PI - Math.PI * 2.1);
        ritmo = 70 * Math.max(0, 1 - u * 1.3);
      } else if (fase === 'ritorno') {
        hx = (b.lx - b.rx) + (cx - (b.lx - b.rx)) * eu; hy = b.ny; ritmo = 45;
        filoAlfa = 1 - eu;
      }
      if (u >= 1) vai(prossima[fase], ora);
    }

    // accensione sezioni
    if (restanti.length && fase === 'normale') {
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
        traccia([[cx, yCima], [cx, fine]]);
        // impulsi di corrente che corrono verso la testa
        prossimoImpulso -= dt;
        if (prossimoImpulso <= 0) { impulsi.push({ y: yCima }); prossimoImpulso = rnd(0.35, 0.9); }
        for (let i = impulsi.length - 1; i >= 0; i--) {
          const p = impulsi[i];
          p.y += (520 + velScroll * 0.2) * dt;
          if (p.y >= fine || p.y > H) { impulsi.splice(i, 1); continue; }
          const g = ctx.createLinearGradient(0, p.y - 34, 0, p.y);
          g.addColorStop(0, 'rgba(255,230,160,0)'); g.addColorStop(1, 'rgba(255,246,224,0.95)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = g; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(cx, p.y - 34); ctx.lineTo(cx, p.y); ctx.stroke();
        }
      }
    }
    // filo attorno alla base della lampadina (solo intro)
    if (filo.length > 1 && fase !== 'normale') traccia(filo.map(([x, y]) => [x, y - sy]), fase === 'ritorno' ? filoAlfa : 1);

    // testa incandescente + scintille (niente archi: solo scintille)
    const visibileTesta = fase !== 'attesa' && hy > -30 && hy < H + 30 && !(fase === 'normale' && testa >= fondo - 0.5);
    if (visibileTesta) {
      const sfarfalla = rnd(0.8, 1.25);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26 * sfarfalla);
      g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.18, 'rgba(255,214,120,0.85)');
      g.addColorStop(0.5, 'rgba(229,150,40,0.25)'); g.addColorStop(1, 'rgba(229,150,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(hx, hy, 26 * sfarfalla, 0, 6.2832); ctx.fill();

      const n = ritmo * dt;
      const vmax = fase === 'normale' ? (W < 300 ? 300 : 420) : 360;
      for (let k = 0, m = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); k < m && scintille.length < 200; k++) {
        const a = fase === 'normale' ? rnd(-1.5, 1.2) : rnd(0, 6.283); // sul filo: verso destra; in intro: tutte le direzioni
        const v = rnd(70, vmax);
        scintille.push({ x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, vita: rnd(0.45, 1.0), t: 0, s: rnd(1, 2.3) });
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = scintille.length - 1; i >= 0; i--) {
      const p = scintille[i];
      p.t += dt;
      if (p.t >= p.vita) { scintille.splice(i, 1); continue; }
      const px = p.x, py = p.y;
      p.vy += 260 * dt; p.vx *= 0.99;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.t / p.vita;
      ctx.strokeStyle = k < 0.35 ? '#fff0c0' : k < 0.7 ? '#ffb43d' : '#d0641a';
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = p.s * (1 - k * 0.5);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke();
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
