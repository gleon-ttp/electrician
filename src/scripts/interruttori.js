// Interruttori da parete in 3D (leva meccanica, ghiera in alluminio, anello luminoso), caricati in lazy.
// Un solo renderer WebGL fuori schermo disegna il modello; ogni interruttore ha il suo stato (leva, anello, inclinazione)
// e riceve il risultato su un canvas 2D dentro il suo <button>. Si ridisegna solo mentre qualcosa si muove.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Color, Mesh, Shape, ExtrudeGeometry, CylinderGeometry, TorusGeometry, BoxGeometry,
  SphereGeometry, CapsuleGeometry, LatheGeometry, Vector2,
  MeshStandardMaterial, MeshPhysicalMaterial, ShadowMaterial, PlaneGeometry, DirectionalLight, AmbientLight, PointLight,
  PMREMGenerator, SRGBColorSpace, NoToneMapping, PCFSoftShadowMap,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(pointer: coarse)').matches;
const INCL = 0.62; // inclinazione della leva (radianti)

function rettangoloArrotondato(w, h, r) {
  const f = new Shape(), x = -w / 2, y = -h / 2;
  f.moveTo(x + r, y);
  f.lineTo(x + w - r, y); f.quadraticCurveTo(x + w, y, x + w, y + r);
  f.lineTo(x + w, y + h - r); f.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  f.lineTo(x + r, y + h); f.quadraticCurveTo(x, y + h, x, y + h - r);
  f.lineTo(x, y + r); f.quadraticCurveTo(x, y, x + r, y);
  return f;
}

export function avvia(bottoni) {
  const glCanvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scena = new Scene();
  scena.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scena.environmentIntensity = 1.0;
  const camera = new PerspectiveCamera(22, 1, 10, 2000);

  const modello = new Group();
  scena.add(modello);

  // ---- placca: vetro nero con bordo in alluminio ----
  const alluminio = new MeshPhysicalMaterial({ color: 0xb9c3d4, roughness: 0.3, metalness: 1, anisotropy: 0.7, envMapIntensity: 1.3 });
  const cornicePlacca = new Mesh(new ExtrudeGeometry(rettangoloArrotondato(104, 134, 16), { depth: 5, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.4, bevelSegments: 4, curveSegments: 14 }), alluminio);
  cornicePlacca.position.z = -1;
  cornicePlacca.castShadow = true; cornicePlacca.receiveShadow = true;
  modello.add(cornicePlacca);

  const vetro = new MeshPhysicalMaterial({ color: 0x080d18, roughness: 0.22, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.95 });
  const placca = new Mesh(new ExtrudeGeometry(rettangoloArrotondato(98, 128, 13), { depth: 3, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 4, curveSegments: 14 }), vetro);
  placca.position.z = 5.3;
  placca.castShadow = true; placca.receiveShadow = true;
  modello.add(placca);

  // striscia luminosa verticale sul lato (si accende con l'interruttore)
  const strisciaMat = new MeshStandardMaterial({ color: 0x0b3340, roughness: 0.3, emissive: new Color(0x3be3ff), emissiveIntensity: 0.5 });
  const striscia = new Mesh(new BoxGeometry(2.4, 80, 0.8), strisciaMat);
  striscia.position.set(39, 0, 9.7);
  modello.add(striscia);

  // ---- ghiera centrale ----
  const CY = 12; // centro verticale della ghiera
  const profiloGhiera = [[17, 0], [19, 0.6], [26, 0.6], [27.5, 1.6], [27.5, 5.5], [26, 7], [20.5, 7], [18.6, 5.6], [18, 3]].map(([r, y]) => new Vector2(r, y));
  const ghiera = new Mesh(new LatheGeometry(profiloGhiera, 64), alluminio);
  ghiera.rotation.x = Math.PI / 2; ghiera.position.set(0, CY, 8.3);
  ghiera.castShadow = true; ghiera.receiveShadow = true;
  modello.add(ghiera);
  const pozzo = new Mesh(new CylinderGeometry(17.4, 17.4, 2, 48), new MeshStandardMaterial({ color: 0x02040a, roughness: 0.7 }));
  pozzo.rotation.x = Math.PI / 2; pozzo.position.set(0, CY, 9.2);
  modello.add(pozzo);

  // anello luminoso attorno alla ghiera: ciano in attesa, ambra acceso
  const anelloMat = new MeshStandardMaterial({ color: 0x0b2a33, roughness: 0.3, emissive: new Color(0x3be3ff), emissiveIntensity: 0.6 });
  const anello = new Mesh(new TorusGeometry(31, 1.3, 14, 80), anelloMat);
  anello.position.set(0, CY, 8.9);
  modello.add(anello);
  const lucePunto = new PointLight(0xffb52e, 0, 160, 1.5);
  lucePunto.position.set(0, CY, 26);
  modello.add(lucePunto);

  // ---- leva meccanica: base, stelo cromato, punta in ceramica ----
  const perno = new Group();
  perno.position.set(0, CY, 10);
  modello.add(perno);
  const cromo = new MeshStandardMaterial({ color: 0xeef2f9, roughness: 0.08, metalness: 1, envMapIntensity: 1.5 });
  const stelo = new Mesh(new CylinderGeometry(3.2, 4.2, 30, 32), cromo);
  stelo.rotation.x = Math.PI / 2; stelo.position.z = 15;
  const colletto = new Mesh(new CylinderGeometry(7.5, 9.5, 5, 40), new MeshStandardMaterial({ color: 0x1b2438, roughness: 0.35, metalness: 0.9 }));
  colletto.rotation.x = Math.PI / 2; colletto.position.z = 2;
  const punta = new Mesh(new CapsuleGeometry(6.4, 5, 12, 28), new MeshPhysicalMaterial({ color: 0xf3f6fb, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }));
  punta.rotation.x = Math.PI / 2; punta.position.z = 33;
  [stelo, colletto, punta].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  perno.add(stelo, colletto, punta);

  // parete invisibile che riceve solo l'ombra
  const parete = new Mesh(new PlaneGeometry(700, 700), new ShadowMaterial({ opacity: 0.5 }));
  parete.position.z = -1.6; parete.receiveShadow = true;
  scena.add(parete);

  const chiave = new DirectionalLight(0xffffff, 1.6);
  chiave.position.set(-100, 130, 130);
  chiave.castShadow = true;
  chiave.shadow.mapSize.set(tocco ? 384 : 768, tocco ? 384 : 768);
  chiave.shadow.camera.left = -100; chiave.shadow.camera.right = 100; chiave.shadow.camera.top = 100; chiave.shadow.camera.bottom = -100;
  chiave.shadow.camera.near = 60; chiave.shadow.camera.far = 480;
  chiave.shadow.radius = 5; chiave.shadow.bias = -0.0008;
  scena.add(chiave);
  const taglio = new DirectionalLight(0x9fd8ff, 0.9);
  taglio.position.set(120, -30, 80);
  scena.add(taglio);
  scena.add(new AmbientLight(0xffffff, 0.12));

  // ---- stato per interruttore ----
  const stati = bottoni.map((btn) => {
    const c2 = btn.querySelector('canvas');
    const on = btn.getAttribute('aria-checked') === 'true';
    return { btn, c2, ctx: c2.getContext('2d'), on, ang: on ? -INCL : INCL, vel: 0, premuto: 0, tx: 0, ty: 0, ix: 0, iy: 0, vx: 0, vy: 0, led: on ? 1 : 0, tLed: -1e9, visibile: false, sporco: true, w: 0, h: 0 };
  });

  const picco = (t) => { // l'anello si accende con un breve sfarfallio
    const pt = [[0, 0], [0.05, 0.9], [0.12, 0.2], [0.2, 1], [0.28, 0.5], [0.4, 1]];
    for (let k = 1; k < pt.length; k++) if (t < pt[k][0]) { const [t0, v0] = pt[k - 1], [t1, v1] = pt[k]; return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0); }
    return 1;
  };
  const ambra = new Color(0xffb52e), ciano = new Color(0x3be3ff), mix = new Color();

  function misura(st) {
    const r = st.btn.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, tocco ? 2 : 2);
    const margine = 18; // spazio attorno alla placca per l'ombra
    st.w = Math.round(r.width + margine * 2); st.h = Math.round(r.height + margine * 2);
    st.c2.width = Math.round(st.w * dpr); st.c2.height = Math.round(st.h * dpr);
    st.dpr = dpr; st.margine = margine; st.sporco = true;
  }

  function disegna(st, ora) {
    if (!st.w) return;
    perno.rotation.x = st.ang;
    modello.rotation.set(0.1 + st.iy, -0.16 + st.ix, 0);
    // anello: ciano tenue in attesa, ambra intenso quando è acceso
    const tl = (ora - st.tLed) / 1000;
    const v = st.on ? (tl < 0.45 ? picco(tl) : 1) : Math.max(0, 1 - tl / 0.25);
    st.led = v;
    mix.copy(ciano).lerp(ambra, Math.min(1, st.on ? v * 1.2 : v));
    anelloMat.emissive.copy(mix);
    anelloMat.emissiveIntensity = 0.55 + v * 2.4;
    strisciaMat.emissive.copy(mix);
    strisciaMat.emissiveIntensity = 0.45 + v * 1.9;
    lucePunto.intensity = v * 2200;

    const ar = st.w / st.h, fov = (camera.fov * Math.PI) / 180;
    camera.aspect = ar;
    const hVista = 134 * (st.h / (st.h - st.margine * 2)) * 1.05;
    const wVista = 104 * (st.w / (st.w - st.margine * 2)) * 1.05;
    camera.position.set(0, 0, Math.max((hVista / 2) / Math.tan(fov / 2), (wVista / 2) / (Math.tan(fov / 2) * ar)));
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(st.w * st.dpr), Math.round(st.h * st.dpr), false);
    renderer.render(scena, camera);
    st.ctx.clearRect(0, 0, st.c2.width, st.c2.height);
    st.ctx.drawImage(glCanvas, 0, 0);
    st.sporco = false;
  }

  let attivo = false, ultimo = 0;
  const ciclo = (ora) => {
    const dt = Math.min(0.04, (ora - ultimo) / 1000 || 0.016);
    ultimo = ora;
    let serve = false;
    for (const st of stati) {
      if (!st.visibile) continue;
      const bers = st.on ? -INCL : INCL;
      const t = st.premuto ? bers * 0.45 : bers; // mentre si preme la leva si sposta un poco verso il centro, poi scatta
      if (reduce) { st.ang = bers; st.vel = 0; st.ix = st.iy = 0; }
      else {
        st.vel += ((t - st.ang) * 230 - st.vel * 14) * dt; // molla con un piccolo rimbalzo meccanico
        st.ang += st.vel * dt;
        st.vx += ((st.tx - st.ix) * 90 - st.vx * 12) * dt; st.ix += st.vx * dt;
        st.vy += ((st.ty - st.iy) * 90 - st.vy * 12) * dt; st.iy += st.vy * dt;
      }
      const fermo = Math.abs(t - st.ang) < 0.002 && Math.abs(st.vel) < 0.01 && Math.abs(st.tx - st.ix) < 0.002 && Math.abs(st.ty - st.iy) < 0.002 && Math.abs(st.vx) < 0.01 && Math.abs(st.vy) < 0.01;
      const ledAnim = (ora - st.tLed) / 1000 < 0.5;
      if (!fermo || ledAnim || st.sporco) { disegna(st, ora); serve = true; }
    }
    if (serve) requestAnimationFrame(ciclo); else attivo = false;
  };
  const sveglia = () => { if (!attivo) { attivo = true; ultimo = performance.now(); requestAnimationFrame(ciclo); } };

  const io = new IntersectionObserver((voci) => {
    for (const v of voci) {
      const st = stati.find((s) => s.btn === v.target);
      st.visibile = v.isIntersecting;
      if (st.visibile) { misura(st); sveglia(); }
    }
  }, { rootMargin: '120px' });

  for (const st of stati) {
    const b = st.btn;
    b.classList.add('pronto');
    io.observe(b);
    b.addEventListener('cambio-interruttore', (e) => { st.on = e.detail.acceso; st.tLed = performance.now(); st.premuto = 0; sveglia(); });
    b.addEventListener('pointerdown', () => { st.premuto = 1; sveglia(); });
    const rilascia = () => { st.premuto = 0; sveglia(); };
    b.addEventListener('pointerup', rilascia);
    b.addEventListener('pointercancel', rilascia);
    b.addEventListener('pointerleave', () => { st.premuto = 0; st.tx = 0; st.ty = 0; sveglia(); });
    b.addEventListener('pointermove', (e) => { // solo mouse: la placca segue appena il cursore
      if (e.pointerType !== 'mouse') return;
      const r = b.getBoundingClientRect();
      st.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.34;
      st.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.26;
      sveglia();
    });
  }
  addEventListener('resize', () => { stati.forEach((s) => { if (s.visibile) misura(s); }); sveglia(); }, { passive: true });
}
