// Manopola dimmer 3D, la stessa in tutte le sezioni. Misure in millimetri: placca italiana a 3 moduli (scatola 503),
// inserto grafite con i tre moduli, manopola in alluminio tornito con zigrinatura vera, anello LED che segue il valore.
// È un vero dimmer: angolo, anello e luce della sezione sono lo stesso valore (S.v). Lo stato lo tiene interruttori-stato.js:
// 'cambio-interruttore' = valore da raggiungere con animazione, 'valore-interruttore' = valore diretto (trascinamento, tasti).
// Il disegno passa dallo studio condiviso (un solo contesto WebGL) e avviene solo quando qualcosa cambia.
import {
  Scene, PerspectiveCamera, Group, Color, Mesh, Shape, Path, ExtrudeGeometry, ShapeGeometry, PlaneGeometry, CapsuleGeometry, CanvasTexture,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, AdditiveBlending, DirectionalLight, DoubleSide, RepeatWrapping, SRGBColorSpace,
} from 'three';
import { studio, superficie, tornito } from './studio3d.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(pointer: coarse)').matches;
const LP = 122, HP = 84;      // placca
const LARGO = 130;            // millimetri coperti dalla larghezza del pulsante
const SBORDO = 0.16;          // quanto la tela esce dal pulsante per far posto alle ombre
const CORSA = Math.PI * 1.5;  // 270 gradi

function rettangolo(F, l, h, r) {
  const f = new F(), x = -l / 2, y = -h / 2;
  f.moveTo(x + r, y); f.lineTo(x + l - r, y); f.absarc(x + l - r, y + r, r, -Math.PI / 2, 0); f.lineTo(x + l, y + h - r); f.absarc(x + l - r, y + h - r, r, 0, Math.PI / 2);
  f.lineTo(x + r, y + h); f.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); f.lineTo(x, y + r); f.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return f;
}
/** Texture disegnata; `fn(ctx, n)` riempie un quadrato n × n. */
function disegno(n, fn, colore = true) {
  const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n);
  const t = new CanvasTexture(c); if (colore) t.colorSpace = SRGBColorSpace; return t;
}

function costruisci(st) {
  const scena = new Scene();
  // stanza chiara: finestra morbida in alto a sinistra, parete di fronte, luce fredda di taglio a destra
  scena.environment = st.ambiente('#4b515c', [
    [22, 20, [-15, 17, 18], '#ffffff', 4.6], [40, 12, [0, 28, 6], '#eef3ff', 2.6], [8, 40, [28, 0, 8], '#cfe0ff', 2.2],
    [30, 10, [6, -24, 16], '#8a8f9a', 1], [12, 30, [-28, -2, 4], '#ffffff', 1.4],
  ]);
  const g = new Group(); scena.add(g);
  const metti = (geo, mat, z = 0, padre = g) => { const m = new Mesh(geo, mat); m.position.z = z; padre.add(m); return m; };

  // ombra morbida sulla parete: rettangolo sfocato, scostato verso il basso a destra (la luce viene da in alto a sinistra)
  const ombra = disegno(256, (x, n) => {
    const k = n / 170; x.shadowOffsetX = 1000; x.translate(-1000, 0);
    for (const [sf, a, dx, dy] of [[20, 0.34, 3, 6], [10, 0.4, 2, 3.6], [3.5, 0.5, 0.6, 1]]) {
      x.shadowBlur = sf * k; x.shadowColor = `rgba(4,8,18,${a})`; x.fillRect(n / 2 + (dx - LP / 2 + 2) * k, n / 2 + (dy - HP / 2 + 2) * k, (LP - 4) * k, (HP - 4) * k);
    }
  });
  const ombraMat = new MeshBasicMaterial({ map: ombra, transparent: true, depthWrite: false, toneMapped: false });
  metti(new PlaneGeometry(170, 170), ombraMat, 0);

  // placca bianca: tecnopolimero satinato, bordo stondato, finestra per i moduli
  const forma = rettangolo(Shape, LP - 5, HP - 5, 5.5); forma.holes.push(rettangolo(Path, 84, 65, 2.5));
  const bianca = new MeshPhysicalMaterial({ color: '#e9eaec', roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.8 });
  const placca = metti(new ExtrudeGeometry(forma, { depth: 4, bevelEnabled: true, bevelThickness: 2.6, bevelSize: 2.5, bevelSegments: 7, curveSegments: 14 }), bianca, 1.6);
  placca.receiveShadow = true; // l'ombra sulla parete è già disegnata: proietta solo la manopola

  // inserto grafite: supporto e tre moduli, separati da fughe sottili
  const grafite = new MeshPhysicalMaterial({ color: '#23272e', roughness: 0.48, clearcoat: 0.2, clearcoatRoughness: 0.5, envMapIntensity: 0.6 });
  const Z = 6.4; // superficie dei moduli, poco sotto la placca
  metti(new PlaneGeometry(92, 72), new MeshStandardMaterial({ color: '#07090c', roughness: 0.9 }), Z - 0.15);
  for (const [cx, l] of [[-37.4, 15], [0, 59.4], [37.4, 15]]) {
    const m = metti(new ShapeGeometry(rettangolo(Shape, l - 0.5, 70, 0.8), 5), grafite, Z - 0.02); // facce piane: i fianchi non si vedono e di taglio bucherebbero la placca
    m.position.x = cx; m.receiveShadow = true;
  }

  // anello: guida opaca e sopra il tratto acceso, da -135° a +135°
  const RA = 28.6, angolo = (t) => Math.PI * 1.25 - t * CORSA;
  const arco = (r0, r1, z, da, a) => superficie(160, 4, (u, v) => {
    const th = angolo(da + (a - da) * u), t = v * Math.PI, r = (r0 + r1) / 2 - Math.cos(t) * (r1 - r0) * 0.5;
    return [Math.cos(th) * r, Math.sin(th) * r, z + Math.sin(t) * 0.5];
  }, { chiusa: false });
  metti(arco(RA - 1.15, RA + 1.15, Z, -0.005, 1.005), new MeshStandardMaterial({ color: '#4a5464', roughness: 0.55, envMapIntensity: 0.7 }));
  const accesoMat = new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide });
  const NA = 160, geoAcceso = superficie(4, NA, (u, v) => {
    const th = angolo(v), t = u * Math.PI, r = RA - Math.cos(t) * 1.0;
    return [Math.cos(th) * r, Math.sin(th) * r, Z + 0.12 + Math.sin(t) * 0.62];
  }, { chiusa: false });
  const anello = metti(geoAcceso, accesoMat);
  // la luce dell'anello si posa sull'inserto, solo accanto al tratto acceso
  const spargi = metti(superficie(8, NA, (u, v) => { const th = angolo(v), r = RA - 5 + u * 10; return [Math.cos(th) * r, Math.sin(th) * r, Z + 0.06]; }, { chiusa: false }),
    new MeshBasicMaterial({ map: disegno(64, (x, n) => { const q = x.createLinearGradient(0, 0, n, 0); [[0, 0], [0.3, 0.22], [0.5, 1], [0.7, 0.22], [1, 0]].forEach(([p, a]) => q.addColorStop(p, `rgb(${a * 255},${a * 255},${a * 255})`)); x.fillStyle = q; x.fillRect(0, 0, n, n); }), color: 0, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));

  // manopola: alluminio. Fianco zigrinato (denti veri), smussi, faccia tornita appena concava con riflesso a ventaglio
  const manopola = new Group(); manopola.position.z = Z; g.add(manopola);
  const R = 25.4, A = 17.5, DENTI = 60;
  const alluminio = new MeshPhysicalMaterial({ color: '#c3c7cd', metalness: 1, roughness: 0.34, envMapIntensity: 0.95 });
  const fianco = metti(superficie(DENTI * 6, 14, (u, v) => {
    const z = v * A, th = u * Math.PI * 2, dente = Math.abs(((u * DENTI) % 1) * 2 - 1);
    const zona = Math.min(1, Math.max(0, (z - 2.4) / 0.7)) * Math.min(1, Math.max(0, (A - 2.2 - z) / 0.7));
    const smusso = z > A - 1.3 ? (z - (A - 1.3)) * 0.75 : 0;
    const r = R - smusso - zona * (0.25 + dente * 1);
    return [Math.cos(th) * r, Math.sin(th) * r, z];
  }), alluminio, 0, manopola);
  fianco.castShadow = true;
  const solchi = disegno(128, (x, n) => { let s = 5; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; const v = 150 + (s / 2147483647) * 80; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, i, n, 1); } }, false);
  solchi.wrapS = solchi.wrapT = RepeatWrapping;
  const tornita = new MeshPhysicalMaterial({ color: '#cdd1d7', metalness: 1, roughness: 0.4, roughnessMap: solchi, bumpMap: solchi, bumpScale: 0.25, anisotropy: 0.85, envMapIntensity: 0.95 });
  const RF = R - 0.98;
  metti(superficie(96, 12, (u, v) => { const th = u * Math.PI * 2, r = 0.02 + (1 - v) * (RF - 0.02), c = Math.min(1, (RF - r) / 1.4); return [Math.cos(th) * r, Math.sin(th) * r, A - 0.55 * c * c * (3 - 2 * c)]; }), tornita, 0, manopola);
  // tacca di riferimento: incisione smaltata bianca sulla faccia
  const tacca = metti(new CapsuleGeometry(0.95, 5.4, 4, 12), new MeshStandardMaterial({ color: '#12161d', roughness: 0.5 }), A - 0.5, manopola);
  tacca.position.y = R - 6.6; tacca.scale.z = 0.25;
  // ombra di contatto alla base della manopola
  metti(new PlaneGeometry(72, 72), new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: disegno(128, (x, n) => { const q = x.createRadialGradient(n / 2 + 2, n / 2 + 3, n * 0.3, n / 2 + 2, n / 2 + 3, n * 0.47); q.addColorStop(0, 'rgba(0,0,0,0.75)'); q.addColorStop(0.35, 'rgba(0,0,0,0.38)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, n, n); }) }), Z + 0.03);

  const chiave = new DirectionalLight('#ffffff', 1.9);
  chiave.position.set(-70, 95, 150); chiave.castShadow = true;
  chiave.shadow.mapSize.setScalar(tocco ? 512 : 1024);
  Object.assign(chiave.shadow.camera, { left: -70, right: 70, top: 60, bottom: -60, near: 60, far: 320 });
  chiave.shadow.radius = 5; chiave.shadow.bias = -0.0008; chiave.shadow.normalBias = 0.4;
  scena.add(chiave);

  const blu = new Color('#3d8bff'), chiaro = new Color('#8cc4ff');
  return { scena, applica(S) {
    manopola.rotation.z = CORSA / 2 - S.v * CORSA;
    manopola.position.z = Z - S.press * 0.9;
    const n = Math.max(6, Math.round(S.v * NA)) * 4 * 6; // a zero resta accesa solo la spia: serve a trovare il comando al buio
    geoAcceso.setDrawRange(0, n); spargi.geometry.setDrawRange(0, Math.max(6, Math.round(S.v * NA)) * 8 * 6);
    accesoMat.color.copy(blu).lerp(chiaro, 0.35 + 0.3 * S.glow).multiplyScalar(1.4 + 0.5 * S.glow);
    spargi.material.color.copy(blu).multiplyScalar(S.glow * 0.55);
    // la placca sta nella stanza: quando la sezione è al buio si scurisce anche lei
    const l = 0.42 + 0.58 * S.v * (0.4 + 0.6 * S.glow);
    scena.environmentIntensity = l; chiave.intensity = 1.9 * l; ombraMat.opacity = 0.45 + 0.55 * l;
  } };
}

export async function avvia(bottoni) {
  const st = studio(), { scena, applica } = costruisci(st);
  const camera = new PerspectiveCamera(24, 1, 20, 1500);
  const stati = bottoni.map((btn) => {
    const tela = btn.querySelector('canvas'), v = btn.__v ?? 0;
    return { btn, tela, ctx: tela.getContext('2d'), S: { v, press: 0, glow: v > 0 ? 1 : 0, tx: 0, ty: 0 }, meta: { v, press: 0, tx: 0, ty: 0 }, anim: null, tGlow: null, visibile: false, sporco: true, w: 0, h: 0 };
  });

  function misura(s) {
    const lw = s.btn.clientWidth, lh = s.btn.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), m = lw * SBORDO;
    s.w = Math.round((lw + 2 * m) * dpr); s.h = Math.round((lh + 2 * m) * dpr);
    s.tela.width = s.w; s.tela.height = s.h; s.sporco = true;
  }
  function disegna(s) {
    applica(s.S);
    camera.aspect = s.w / s.h;
    const dist = (LARGO * (1 + 2 * SBORDO)) / 2 / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    const yaw = -0.2 - s.S.tx, pit = 0.26 + s.S.ty, c = 6; // si guarda da poco più in alto e di lato: si vede il fianco zigrinato
    camera.position.set(Math.sin(yaw) * Math.cos(pit) * dist, Math.sin(pit) * dist, c + Math.cos(yaw) * Math.cos(pit) * dist);
    camera.lookAt(0, 0, c); camera.updateProjectionMatrix();
    st.disegna(scena, camera, s.ctx, s.w, s.h);
    s.sporco = false;
  }

  // ---- un solo ciclo per tutte: gira finché c'è qualcosa che si muove ----
  const morbido = (x) => x * x * (3 - 2 * x);
  const sfarfalla = (t) => (t < 0.12 ? (t / 0.12) * 0.75 : t < 0.24 ? 0.75 - ((t - 0.12) / 0.12) * 0.5 : Math.min(1, 0.25 + ((t - 0.24) / 0.4) * 0.75));
  let attivo = false, ultimo = 0;
  function ciclo(ora) {
    const dt = Math.min(0.05, (ora - (ultimo || ora)) / 1000); ultimo = ora;
    let vivo = false;
    for (const s of stati) {
      const { S, meta } = s;
      if (s.anim) {
        const k = Math.min(1, (ora - s.anim.t0) / s.anim.dur);
        S.v = s.anim.da + (s.anim.a - s.anim.da) * morbido(k); s.sporco = true;
        if (k >= 1) s.anim = null; else vivo = true;
      }
      if (s.tGlow) {
        const t = (ora - s.tGlow.t0) / 1000;
        S.glow = t < 0 ? S.glow : s.tGlow.su ? sfarfalla(t) : Math.max(0, S.glow - dt / 0.4);
        s.sporco = true;
        if (t > 0 && (s.tGlow.su ? S.glow >= 1 : S.glow <= 0)) s.tGlow = null; else vivo = true;
      }
      for (const q of ['press', 'tx', 'ty']) {
        const d = meta[q] - S[q]; if (!d) continue;
        S[q] = Math.abs(d) < 0.002 ? meta[q] : S[q] + d * (1 - Math.exp(-dt * (q === 'press' ? 22 : 7)));
        s.sporco = true; if (S[q] !== meta[q]) vivo = true;
      }
      if (s.sporco && s.visibile) disegna(s);
    }
    if (vivo && st.vivo) requestAnimationFrame(ciclo); else attivo = false;
  }
  const sveglia = () => { if (!attivo) { attivo = true; ultimo = 0; requestAnimationFrame(ciclo); } };

  function luceAnello(s, su, ritardo = 0) {
    if (s.su === su) return; s.su = su;
    if (reduce) { s.S.glow = su ? 1 : 0; s.sporco = true; } else s.tGlow = { su, t0: performance.now() + ritardo };
  }

  const io = new IntersectionObserver((voci) => {
    for (const v of voci) { const s = stati.find((q) => q.btn === v.target); s.visibile = v.isIntersecting; if (s.visibile) { misura(s); sveglia(); } }
  }, { rootMargin: '120px' });

  for (const s of stati) {
    const b = s.btn; s.su = s.S.v > 0;
    io.observe(b);
    b.classList.add('pronto');
    b.addEventListener('cambio-interruttore', (e) => {
      const { v } = e.detail; luceAnello(s, v > 0, v > 0 ? 250 : 0);
      if (reduce) { s.S.v = v; s.anim = null; s.sporco = true; } else s.anim = { da: s.S.v, a: v, t0: performance.now(), dur: 1100 * Math.max(0.35, Math.abs(v - s.S.v)) };
      sveglia();
    });
    b.addEventListener('valore-interruttore', (e) => { s.anim = null; s.S.v = e.detail.v; luceAnello(s, e.detail.v > 0); s.sporco = true; sveglia(); });
    const premi = (v) => () => { if (reduce) return; s.meta.press = v; sveglia(); };
    b.addEventListener('pointerdown', premi(1));
    b.addEventListener('pointerup', premi(0));
    b.addEventListener('pointercancel', premi(0));
    b.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduce || b.__trascina) return;
      const r = b.getBoundingClientRect();
      s.meta.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.3; s.meta.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.2; sveglia();
    });
    b.addEventListener('pointerleave', () => { s.meta.tx = s.meta.ty = s.meta.press = 0; sveglia(); });
  }
  addEventListener('resize', () => { stati.forEach((s) => { if (s.visibile) misura(s); }); sveglia(); }, { passive: true });
  st.allaPerdita.push(() => stati.forEach((s) => s.btn.classList.remove('pronto'))); // torna la manopola disegnata in CSS
}
