// Il marchio come lampadina vera, da girare con mouse, dito o frecce. Misure in millimetri (bulbo A60, attacco E27).
// - vetro fisico (trasmissione, ior 1,5) che rifrange quello che c'è dentro e riflette lo studio;
// - attacco in ottone con filettatura a elica vera, isolante nero e contatto in cima;
// - dentro, "G i" come nel marchio, fatto con un filamento LED sagomato: ocra da spento, bianco caldo da acceso.
// Caricato in lazy da Hero.astro. Se qualcosa fallisce resta l'SVG. Il ciclo di disegno si ferma quando niente si muove.
import {
  Scene, PerspectiveCamera, Group, Color, Vector3, Vector2, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial,
  PointLight, TubeGeometry, CapsuleGeometry, SphereGeometry, CircleGeometry, Curve, CatmullRomCurve3,
  CubicBezierCurve, CanvasTexture, SRGBColorSpace, AdditiveBlending, NoBlending, DoubleSide,
} from 'three';
import { studio, superficie, tornito } from './studio3d.js';

const CIMA = 31;        // punto a cui è appesa (contatto in alto): è anche il perno
const FONDO = -80;      // punto più basso del vetro
const ALTEZZA = 118;    // millimetri coperti dall'altezza del riquadro #lampadina
const SBORDO_X = 0.42, SBORDO_Y = 0.06; // quanto la tela esce dal riquadro, in frazione: la lampadina può oscillare senza tagli

// dal disegno del marchio (unità SVG) ai millimetri del bulbo
const S = 60 / 168;
const X = (x) => (x - 96) * S, Y = (y) => -50 - (y - 226) * S;

// ---- geometrie ----
function profiloVetro() {
  const a = 0.62, R = 30, c = -50;
  const p3 = new Vector2(R * Math.cos(a), c + R * Math.sin(a));
  const collo = new CubicBezierCurve(new Vector2(13.1, 0.5), new Vector2(13.6, -13), new Vector2(p3.x - Math.sin(a) * 11, p3.y + Math.cos(a) * 11), p3).getPoints(34);
  const punti = collo.map((p) => [p.x, p.y]);
  for (let k = 1; k <= 54; k++) { const t = a + ((-Math.PI / 2 - a) * k) / 54; punti.push([Math.max(0.001, R * Math.cos(t)), c + R * Math.sin(t)]); }
  return punti;
}

const PASSO = 3.6, F0 = 3.2, F1 = 22.6, GIRI = (F1 - F0) / PASSO; // filettatura E27: passo 3,6 mm
const liscio = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const inviluppo = (y) => liscio(F0, F0 + 2.4, y) * (1 - liscio(F1 - 2.4, F1, y));
const RF = 12.5, AF = 0.82;
function filettatura() {
  return superficie(128, 190, (u, v) => {
    const y = F1 + (F0 - F1) * v, th = u * Math.PI * 2;
    const c = Math.cos(th - ((y - F0) / PASSO) * Math.PI * 2);
    const r = RF + AF * inviluppo(y) * c;
    return [Math.cos(th) * r, y, -Math.sin(th) * r];
  });
}
/** Il fondo della filettatura, dall'alto in basso: ci corre la luce durante l'accensione. */
class Gola extends Curve {
  getPoint(v, out = new Vector3()) {
    const y = F1 - 1.6 + (F0 + 1.6 - (F1 - 1.6)) * v;
    const th = ((y - F0) / PASSO) * Math.PI * 2 + Math.PI, r = RF - AF * inviluppo(y) * 0.75 + 0.25;
    return out.set(Math.cos(th) * r, y, -Math.sin(th) * r);
  }
}
/** L'arco della G, come nel marchio: cerchio di centro (56, 231) e raggio 24, aperto in alto a destra. */
class ArcoG extends Curve {
  getPoint(t, out = new Vector3()) {
    const a = Math.PI / 4 + t * (Math.PI * 1.75 - 0.04);
    return out.set(X(56) + 24 * S * Math.cos(a), Y(231) + 24 * S * Math.sin(a), 0);
  }
}

/** Bagliore del filamento dentro il bulbo: la stessa "G i" disegnata sfocata. Resta tutto dentro il vetro. */
function texBagliore() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), k = n / 58; // 58 mm di lato, centrato sul bulbo
  x.fillStyle = '#000'; x.fillRect(0, 0, n, n);
  const px = (v) => (X(v) + 29) * k, py = (v) => (-50 - Y(v) + 29) * k;
  x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round';
  // disegno fuori campo e tengo solo l'ombra sfocata (ctx.filter su Safari non c'è)
  const FUORI = 1000; x.shadowColor = '#fff'; x.shadowOffsetX = FUORI; x.translate(-FUORI, 0);
  for (const [sfoca, alfa, w] of [[9, 0.34, 1.6], [24, 0.3, 2.2], [52, 0.34, 3]]) {
    x.shadowBlur = sfoca; x.globalAlpha = alfa; x.lineWidth = w * k;
    x.beginPath(); x.arc(px(56), py(231), 24 * S * k, -Math.PI / 4, 0.03, true); x.stroke();
    x.beginPath(); x.moveTo(px(56), py(232)); x.lineTo(px(150), py(232)); x.stroke();
    x.lineWidth = w * k * 2.4; x.beginPath(); x.moveTo(px(98), py(190)); x.lineTo(px(98), py(230)); x.stroke();
    x.beginPath(); x.arc(px(98), py(166), 9 * S * k, 0, 7); x.fill();
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

function costruisci(st) {
  const scena = new Scene();
  // studio per il vetro: scuro, con una striscia morbida a sinistra, una finestra a quattro vetri a destra e luci di taglio dietro, che disegnano il contorno
  scena.environment = st.ambiente('#0a0f1a', [
    [6, 30, [-27, 9, 1.5], '#dfe9ff', 5],
    [6.4, 8.4, [17.2, 13.2, 17], '#fff4e2', 7], [6.4, 8.4, [23.2, 13.2, 10.2], '#fff4e2', 7],
    [6.4, 8.4, [17.2, 3.8, 17], '#fff4e2', 7], [6.4, 8.4, [23.2, 3.8, 10.2], '#fff4e2', 7],
    [5, 34, [20, 0, -20], '#b9d6ff', 2.1], [5, 34, [-20, 0, -20], '#b9d6ff', 2.5],
    [34, 5, [0, -20, -20], '#b9d6ff', 2],
  ]);
  // studio per i metalli: più luce diffusa, così l'ottone ha mezzitoni e non solo righe
  const perMetalli = st.ambiente('#3a4152', [
    [16, 44, [-24, 6, 14], '#ffffff', 3.4], [10, 40, [25, 2, 10], '#ffe9c8', 2.4], [50, 14, [0, 28, 6], '#dfe9ff', 2.2],
    [7, 40, [6, 0, 29], '#ffffff', 1.5], [50, 14, [0, -28, 6], '#5a4a34', 1.2],
  ]);

  const perno = new Group(); scena.add(perno);
  const corpo = new Group(); corpo.position.y = -CIMA; perno.add(corpo);
  const metti = (geo, mat) => { const m = new Mesh(geo, mat); corpo.add(m); return m; };

  // attacco: ottone satinato, con qualche irregolarità nella lucidatura
  const cr = document.createElement('canvas'); cr.width = 256; cr.height = 128;
  const xr = cr.getContext('2d'); xr.fillStyle = '#8f8f8f'; xr.fillRect(0, 0, 256, 128);
  let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) { const g = 90 + caso() * 150; xr.strokeStyle = `rgba(${g},${g},${g},0.22)`; xr.lineWidth = 0.5 + caso() * 1.4; const y = caso() * 128, x0 = caso() * 256; xr.beginPath(); xr.moveTo(x0, y); xr.lineTo(x0 + 10 + caso() * 70, y + caso() * 2 - 1); xr.stroke(); }
  const lucidatura = new CanvasTexture(cr);
  const ottone = new MeshStandardMaterial({ color: '#e0ac48', metalness: 1, roughness: 0.46, roughnessMap: lucidatura, envMap: perMetalli, envMapIntensity: 1 });
  metti(filettatura(), ottone);
  metti(tornito([[RF, F0 + 0.02], [RF + 0.5, F0 - 0.6], [13.3, F0 - 1.1], [13.55, F0 - 1.7], [13.6, -0.4], [13.75, -1.1], [13.6, -1.6], [13.1, -1.7]], 96), ottone);
  metti(tornito([[8.7, 25.6], [9.2, 25.5], [11.3, 23.8], [RF - 0.25, 23.1], [RF, F1 - 0.02]], 96), ottone);
  for (let i = 0; i < 8; i++) { // punzonature che fissano l'attacco al vetro
    const a = (i / 8) * Math.PI * 2 + 0.2, p = metti(new SphereGeometry(0.62, 12, 8), ottone);
    p.scale.set(1, 1, 0.35); p.position.set(Math.sin(a) * 13.58, 0.7, Math.cos(a) * 13.58); p.rotation.y = a;
  }
  // isolante nero e contatto
  const isolante = new MeshPhysicalMaterial({ color: '#0b0c0f', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, envMap: perMetalli });
  metti(tornito([[4.4, 29.0], [4.9, 28.9], [5.3, 28.5], [6.2, 28.1], [7.6, 27.2], [8.4, 26.3], [8.75, 25.5]], 64), isolante);
  metti(tornito([[0.02, 30.6], [1.4, 30.5], [2.9, 30.1], [4.0, 29.4], [4.3, 28.8]], 48), new MeshStandardMaterial({ color: '#b9b6ae', metalness: 1, roughness: 0.38, envMap: perMetalli }));
  metti(tornito([[0.02, 33.2], [0.62, 33.2], [0.62, 31.8], [1.7, 31.4], [1.9, 30.2]], 24), new MeshStandardMaterial({ color: '#6b7890', roughness: 0.7, envMap: perMetalli })); // attacco del cavo

  // luce che corre nella filettatura quando la miccia arriva dal cavo
  const NS = 220, gola = new Gola(), geoCorsa = new TubeGeometry(gola, NS, 0.42, 6, false);
  geoCorsa.setDrawRange(0, 0);
  metti(geoCorsa, new MeshBasicMaterial({ color: new Color('#bcdcff').multiplyScalar(2.6) }));

  // stelo di vetro e reofori. Additivi e nel gruppo opaco: così il bulbo li rifrange davvero.
  const vetroInterno = new MeshPhysicalMaterial({ color: '#000', roughness: 0.04, specularIntensity: 1, envMapIntensity: 1.1, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  metti(tornito([[11.8, -1.5], [8, -2.4], [4.6, -4.6], [3.3, -8], [2.9, -13], [2.9, -17], [2.4, -19.4], [1.5, -20.6], [0.02, -20.9]], 40), vetroInterno);
  const nichel = new MeshStandardMaterial({ color: '#aab0b8', metalness: 1, roughness: 0.3, envMap: perMetalli, envMapIntensity: 0.7 });
  const filo = (punti, r = 0.2) => metti(new TubeGeometry(new CatmullRomCurve3(punti.map((p) => new Vector3(...p))), 28, r, 6, false), nichel);
  filo([[-1.1, -4, 0], [-1.2, -18, 0], [-3, -23.5, -1], [-7.2, -34, -0.6], [X(73), Y(214), 0]]);
  filo([[1.1, -4, 0], [1.2, -18, 0], [4, -24, -1], [13.5, -40, -0.6], [X(150), Y(232), 0]]);
  filo([[0, -16, 0], [0.2, -22, -0.2], [X(98), Y(166) + 2.6, 0]], 0.26);
  filo([[X(98), Y(170), 0], [X(98), Y(190), 0]], 0.26);

  // il filamento a forma di "G i"
  const fosforo = new MeshPhysicalMaterial({ color: '#e0a23a', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: new Color('#ffb45a'), emissiveIntensity: 0, envMap: perMetalli, envMapIntensity: 0.5 });
  // il silicone attorno ai LED: cuore quasi bianco, bordo arancio, come un filamento acceso visto da vicino
  fosforo.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float centro = pow(clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 1.6);
      totalEmissiveRadiance *= mix(vec3(0.62, 0.26, 0.07), vec3(1.5, 1.42, 1.25), centro);`);
  };
  const r = 0.74;
  metti(new TubeGeometry(new ArcoG(), 90, r, 12, false), fosforo);
  const tappo = (x, y) => { metti(new SphereGeometry(r, 12, 10), fosforo).position.set(x, y, 0); };
  { const p = new ArcoG().getPoint(0); tappo(p.x, p.y); const q = new ArcoG().getPoint(1); tappo(q.x, q.y); }
  const base = metti(new CapsuleGeometry(r, X(150) - X(56), 6, 14), fosforo); base.rotation.z = Math.PI / 2; base.position.set((X(56) + X(150)) / 2, Y(232), 0);
  const ha = 24 * S, ra = 2.35, sm = 0.8, giro = (y0, seg) => Array.from({ length: 7 }, (_, k) => { const t = (k / 6) * (Math.PI / 2); return seg > 0 ? [ra - sm + sm * Math.sin(t), y0 - sm + sm * Math.cos(t)] : [ra - sm + sm * Math.cos(t), y0 + sm - sm * Math.sin(t)]; });
  metti(tornito([[0.01, ha], ...giro(ha, 1), ...giro(-ha, -1), [0.01, -ha]], 32), fosforo).position.set(X(98), Y(208), 0);
  metti(new SphereGeometry(9 * S, 32, 24), fosforo).position.set(X(98), Y(166), 0);

  // il chiarore attorno al filamento, solo dentro il bulbo
  const bagliore = new MeshBasicMaterial({ map: texBagliore(), color: 0x000000, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  metti(new CircleGeometry(29, 64), bagliore).position.set(0, -50, -0.4);

  // vetro
  const vetro = new MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0, metalness: 0, transmission: 1, ior: 1.5, thickness: 2.2, specularIntensity: 1,
    envMapIntensity: 1.35, side: DoubleSide, blending: NoBlending, // sostituisce quello che c'è dietro: l'interno si vede solo rifratto
  });
  vetro.onBeforeCompile = (sh) => { // trasparente dove non c'è luce: dietro si vede il fondo della pagina
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), 0.0, 1.0);');
  };
  metti(tornito(profiloVetro(), 96), vetro);

  const dentro = new PointLight('#ffb35c', 0, 0, 1); dentro.position.set(0, Y(200), 0); corpo.add(dentro);

  const luce = (e, v) => { // e: accensione del filamento 0-1; v: riempimento della filettatura 0-1
    fosforo.emissiveIntensity = e * 3.2;
    bagliore.color.setRGB(1, 0.56, 0.2).multiplyScalar(e * 1.1);
    dentro.intensity = e * 60;
    scena.environmentIntensity = 0.7 + 0.3 * e;
    geoCorsa.setDrawRange(0, Math.floor(v * NS) * 6 * 6);
  };
  return { scena, perno, corpo, gola, luce };
}

export async function avvia(contenitore) {
  const tela = contenitore.querySelector('canvas'), ctx = tela.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tocco = matchMedia('(pointer: coarse)').matches;
  const st = studio();
  const { scena, perno, corpo, gola, luce } = costruisci(st);
  const camera = new PerspectiveCamera(20, 1, 50, 2000);

  let w = 0, h = 0, qualita = 1; // qualita scende se il dispositivo non tiene il ritmo; da ferma si ridisegna sempre piena
  function misura() {
    const lw = contenitore.clientWidth, lh = contenitore.clientHeight;
    if (!lw || !lh) return;
    const cw = lw * (1 + 2 * SBORDO_X), ch = lh * (1 + 2 * SBORDO_Y);
    const dpr = Math.min(devicePixelRatio || 1, tocco ? 1.75 : 2, Math.sqrt(1.5e6 / (cw * ch))) * qualita; // mai oltre 1,5 milioni di pixel
    w = Math.round(cw * dpr); h = Math.round(ch * dpr);
    tela.width = w; tela.height = h;
    const mm = ALTEZZA * (1 + 2 * SBORDO_Y);
    camera.aspect = w / h;
    camera.position.set(0, 0, mm / 2 / Math.tan((camera.fov * Math.PI) / 360));
    camera.updateProjectionMatrix();
    // la cima (dove arriva il cavo) sta sempre allo stesso posto nel riquadro: vedi --cima in sezioni.css
    perno.position.y = ALTEZZA / 2 - 3;
  }

  // ---- movimento: appesa al cavo, gira su se stessa (torsione) e dondola poco avanti e indietro ----
  let yaw = 0, vy = 0, pit = 0, vp = 0;       // quello che decide l'utente
  let px = 0, py = 0, mx = 0, my = 0;         // il cursore la sposta appena, per far vivere i riflessi
  let trascina = null, tornaDa = Infinity, timerTorna = 0;
  const MAX_PIT = 0.42, limita = (v, a) => Math.max(-a, Math.min(a, v));

  // ---- luce ----
  const lampi = [[0, 0], [0.08, 0.7], [0.2, 0.08], [0.34, 0.9], [0.44, 0.3], [0.62, 1]];
  const intensita = (t) => {
    if (reduce) return 1;
    for (let k = 1; k < lampi.length; k++) if (t < lampi[k][0]) { const [a, va] = lampi[k - 1], [b, vb] = lampi[k]; return va + ((vb - va) * (t - a)) / (b - a); }
    return 1;
  };
  let accesa = reduce || !!window.__lampadaAccesa, tAcc = performance.now() - (accesa ? 5000 : 0), corsa = 0;

  function aggiornaAria() {
    if (!contenitore.hasAttribute('aria-valuenow')) return;
    const g = Math.round((((yaw * 180) / Math.PI + 180) % 360 + 360) % 360 - 180);
    contenitore.setAttribute('aria-valuenow', String(g));
    contenitore.setAttribute('aria-valuetext', contenitore.dataset.tGradi.replace('{n}', g));
  }
  function programmaRitorno() { // lasciata girata, dopo un po' torna di fronte: il marchio si deve leggere
    clearTimeout(timerTorna);
    if (reduce) return;
    timerTorna = setTimeout(() => { tornaDa = performance.now(); parti(); }, 3500);
  }

  function passo(dt, ora) {
    if (ora >= tornaDa) { // molla critica verso il fronte più vicino
      const meta = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI, k = 7;
      vy += ((meta - yaw) * k - vy * 2 * Math.sqrt(k)) * dt;
      if (Math.abs(meta - yaw) < 0.002 && Math.abs(vy) < 0.004) { yaw = 0; vy = 0; tornaDa = Infinity; }
    } else { vy *= Math.exp(-dt * 1.5); if (Math.abs(vy) < 0.01) vy = 0; }
    yaw += vy * dt;
    if (reduce) return;
    vp += (-pit * 22 - vp * 2.6) * dt; pit += vp * dt; // dondolio smorzato attorno al cavo
    if (Math.abs(pit) < 0.0015 && Math.abs(vp) < 0.004) { pit = 0; vp = 0; }
  }
  let visibile = true, attivo = false, ultimo = 0, primo = true, lento = 16;
  function ciclo(ora) {
    if (!visibile || document.hidden || !st.vivo) { attivo = false; return; }
    if (tocco && ora - ultimo < 30) { requestAnimationFrame(ciclo); return; } // circa 30 fotogrammi al secondo sul telefono
    const dt = Math.min(0.4, (ora - (ultimo || ora)) / 1000); ultimo = ora;
    lento += (dt * 1000 - lento) * 0.2;
    if (lento > 55 && qualita > 0.6 && !window.__qualitaPiena) { qualita = Math.max(0.6, qualita * 0.8); lento = 30; misura(); }
    let moto = false;
    if (!trascina) { // passi fissi da 1/60 s: il movimento dura lo stesso tempo anche su un telefono lento
      for (let n = Math.max(1, Math.round(dt * 60)); n > 0; n--) passo(1 / 60, ora);
      moto = vy !== 0 || vp !== 0 || (pit !== 0 && !reduce) || tornaDa !== Infinity;
      if (moto) aggiornaAria();
    }
    const f = 1 - Math.exp(-dt * 5), intro = !!window.__introAttiva;
    const bx = intro ? 0 : mx, by = intro ? 0 : my;
    px += (bx - px) * f; py += (by - py) * f;
    if (Math.abs(bx - px) + Math.abs(by - py) < 6e-4) { px = bx; py = by; } else moto = true;

    perno.rotation.set(limita(pit + py, 0.6), yaw + px, 0);
    const t = (ora - tAcc) / 1000;
    luce(accesa ? intensita(t) : 0, corsa);
    st.disegna(scena, camera, ctx, w, h);
    if (primo) {
      primo = false;
      contenitore.dataset.acceso = 'si';
      document.documentElement.classList.remove('lamp-attesa');
      dispatchEvent(new Event('lampada-pronta'));
    }
    if (moto || trascina || intro || !accesa || (accesa && t < 0.8)) requestAnimationFrame(ciclo);
    else if (qualita < 1) { qualita = 1; misura(); st.disegna(scena, camera, ctx, w, h); attivo = false; }
    else attivo = false;
  }
  function parti() { if (!attivo && visibile && !document.hidden) { attivo = true; ultimo = 0; requestAnimationFrame(ciclo); } }

  misura();
  new ResizeObserver(() => { misura(); parti(); }).observe(contenitore);
  new IntersectionObserver((v) => { visibile = v[0].isIntersecting; if (visibile) parti(); }).observe(contenitore);
  document.addEventListener('visibilitychange', parti);

  // ---- trascinamento e tastiera ----
  contenitore.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    trascina = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
    vy = 0; vp = 0; tornaDa = Infinity; clearTimeout(timerTorna);
    try { contenitore.setPointerCapture(e.pointerId); } catch { /* ok */ }
    parti();
  });
  contenitore.addEventListener('pointermove', (e) => {
    if (!trascina || e.pointerId !== trascina.id) return;
    const dx = e.clientX - trascina.x, dy = e.clientY - trascina.y, dt = Math.max(8, e.timeStamp - trascina.t) / 1000;
    const giro = (dx * 2.6) / contenitore.clientWidth; // circa mezzo giro per una larghezza abbondante
    yaw += giro; vy = limita(vy * 0.5 + (giro / dt) * 0.5, 9);
    if (e.pointerType === 'mouse') pit = limita(pit + (dy * 1.1) / contenitore.clientHeight, MAX_PIT); // col dito il verso verticale resta allo scorrimento
    trascina.x = e.clientX; trascina.y = e.clientY; trascina.t = e.timeStamp;
    aggiornaAria(); parti();
  });
  const rilascia = (e) => {
    if (!trascina || e.pointerId !== trascina.id) return;
    if (reduce || e.timeStamp - trascina.t > 120) vy = 0; // fermata prima di lasciare: niente inerzia
    trascina = null; programmaRitorno(); parti();
  };
  contenitore.addEventListener('pointerup', rilascia);
  contenitore.addEventListener('pointercancel', rilascia);
  contenitore.addEventListener('keydown', (e) => {
    const g = Math.PI / 12, tasti = { ArrowRight: g, ArrowLeft: -g, ArrowUp: 0, ArrowDown: 0, Home: 0 };
    if (!(e.key in tasti) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    vy = 0; tornaDa = Infinity;
    if (e.key === 'Home') { yaw = 0; pit = 0; }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') pit = limita(pit + (e.key === 'ArrowUp' ? -0.14 : 0.14), MAX_PIT);
    else yaw += tasti[e.key];
    aggiornaAria(); programmaRitorno(); parti();
  });
  // da qui è un comando vero: si raggiunge con Tab e ha un nome
  for (const [k, v] of Object.entries({ role: 'slider', tabindex: '0', 'aria-label': contenitore.dataset.tNome, 'aria-valuemin': '-180', 'aria-valuemax': '180', 'aria-valuenow': '0', 'aria-orientation': 'horizontal' })) contenitore.setAttribute(k, v);
  aggiornaAria();

  if (!reduce && !tocco) addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !visibile || trascina) return;
    mx = (e.clientX / innerWidth - 0.5) * 0.5; my = (e.clientY / innerHeight - 0.5) * 0.14; parti();
  }, { passive: true });

  // ---- accensione (effetti.js) ----
  addEventListener('lampada-accendi', () => {
    if (accesa) return;
    accesa = true; tAcc = performance.now();
    if (!reduce) { vy = 1.15; programmaRitorno(); } // un piccolo giro sul cavo: si capisce che è un oggetto e che si può girare
    parti();
  });
  setTimeout(() => { if (!accesa) dispatchEvent(new Event('lampada-accendi')); }, 9000);

  const p = new Vector3();
  window.__lampada3d = {
    /** punto della filettatura sullo schermo, per far combaciare la miccia */
    punta(v) {
      perno.updateMatrixWorld(true);
      gola.getPoint(Math.max(0, Math.min(1, v)), p); corpo.localToWorld(p); p.project(camera);
      const b = tela.getBoundingClientRect();
      return { x: b.left + ((p.x + 1) / 2) * b.width, y: b.top + ((1 - p.y) / 2) * b.height };
    },
    riempi(v) { corsa = Math.max(0, Math.min(1, v)); parti(); },
    /** punto in cui il cavo arriva sul contatto */
    cavo() { const b = contenitore.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + (b.height * 5) / ALTEZZA }; },
    giri: GIRI,
  };
  parti();
}
