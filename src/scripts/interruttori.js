// Interruttori da parete in 3D, caricati in lazy quando il primo si avvicina allo schermo.
// Un solo renderer WebGL fuori schermo disegna il modello; ogni interruttore ha il suo stato (tasto, LED, inclinazione)
// e riceve il risultato su un piccolo canvas 2D dentro il suo <button>. Si ridisegna solo mentre si muove.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Color, Mesh, Shape, ExtrudeGeometry, CylinderGeometry, TorusGeometry, BoxGeometry,
  MeshStandardMaterial, MeshPhysicalMaterial, ShadowMaterial, PlaneGeometry, DirectionalLight, AmbientLight, PointLight,
  PMREMGenerator, SRGBColorSpace, NoToneMapping, PCFSoftShadowMap, Path,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(pointer: coarse)').matches;
const A = 0.26; // inclinazione del tasto basculante (radianti)

function rettangoloArrotondato(w, h, r, forma = new Shape()) {
  const x = -w / 2, y = -h / 2;
  forma.moveTo(x + r, y);
  forma.lineTo(x + w - r, y); forma.quadraticCurveTo(x + w, y, x + w, y + r);
  forma.lineTo(x + w, y + h - r); forma.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  forma.lineTo(x + r, y + h); forma.quadraticCurveTo(x, y + h, x, y + h - r);
  forma.lineTo(x, y + r); forma.quadraticCurveTo(x, y, x + r, y);
  return forma;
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
  scena.environmentIntensity = 0.85;
  const camera = new PerspectiveCamera(22, 1, 10, 2000);

  // ---- modello: placca, cornice metallica, vano, tasto basculante, LED ----
  const modello = new Group();
  scena.add(modello);

  const placcaMat = new MeshPhysicalMaterial({ color: 0x2d2b29, roughness: 0.42, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.55 });
  const placca = new Mesh(new ExtrudeGeometry(rettangoloArrotondato(80, 96, 10), { depth: 6, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.6, bevelSegments: 4, curveSegments: 10 }), placcaMat);
  placca.castShadow = true; placca.receiveShadow = true;
  modello.add(placca);

  const metallo = new MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.16, metalness: 1, envMapIntensity: 1.5 });
  const foro = rettangoloArrotondato(42, 62, 4, new Path());
  const sagomaCornice = rettangoloArrotondato(52, 72, 7);
  sagomaCornice.holes.push(foro);
  const cornice = new Mesh(new ExtrudeGeometry(sagomaCornice, { depth: 2, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.7, bevelSegments: 3, curveSegments: 10 }), metallo);
  cornice.position.set(0, 5, 7.4);
  cornice.castShadow = true; cornice.receiveShadow = true;
  modello.add(cornice);

  const vano = new Mesh(new ExtrudeGeometry(rettangoloArrotondato(42.5, 62.5, 4), { depth: 0.4, bevelEnabled: false }), new MeshStandardMaterial({ color: 0x141312, roughness: 0.9 }));
  vano.position.set(0, 5, 7.6);
  modello.add(vano);

  const perno = new Group(); // il tasto ruota attorno all'asse orizzontale
  perno.position.set(0, 5, 12);
  modello.add(perno);
  const tastoMat = new MeshPhysicalMaterial({ color: 0xf1ede6, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
  const tasto = new Mesh(new RoundedBoxGeometry(38, 58, 12, 5, 4.5), tastoMat);
  tasto.castShadow = true; tasto.receiveShadow = true;
  perno.add(tasto);
  // segni I / O sul tasto
  const segnoMat = new MeshStandardMaterial({ color: 0x3f3c39, roughness: 0.6 });
  const segnoI = new Mesh(new BoxGeometry(2.4, 11, 0.8), segnoMat); segnoI.position.set(0, 16, 6.1);
  const segnoO = new Mesh(new TorusGeometry(4.2, 1.1, 10, 28), segnoMat); segnoO.position.set(0, -16, 6.1);
  perno.add(segnoI, segnoO);

  const ledMat = new MeshStandardMaterial({ color: 0x4a3414, roughness: 0.25, emissive: new Color(0xffb43d), emissiveIntensity: 0 });
  const led = new Mesh(new CylinderGeometry(2.8, 2.8, 1.6, 24), ledMat);
  led.rotation.x = Math.PI / 2; led.position.set(0, -39, 8.2);
  modello.add(led);
  const lucePunto = new PointLight(0xffb43d, 0, 120, 1.6);
  lucePunto.position.set(0, -39, 16);
  modello.add(lucePunto);

  // parete invisibile che riceve solo l'ombra della placca
  const parete = new Mesh(new PlaneGeometry(600, 600), new ShadowMaterial({ opacity: 0.42 }));
  parete.position.z = -1.2; parete.receiveShadow = true;
  scena.add(parete);

  const chiave = new DirectionalLight(0xffffff, 1.5);
  chiave.position.set(-90, 120, 130);
  chiave.castShadow = true;
  chiave.shadow.mapSize.set(tocco ? 256 : 512, tocco ? 256 : 512);
  chiave.shadow.camera.left = -90; chiave.shadow.camera.right = 90; chiave.shadow.camera.top = 90; chiave.shadow.camera.bottom = -90;
  chiave.shadow.camera.near = 50; chiave.shadow.camera.far = 400;
  chiave.shadow.radius = 5; chiave.shadow.bias = -0.0008;
  scena.add(chiave);
  const riempimento = new DirectionalLight(0xffe9c8, 0.45);
  riempimento.position.set(110, -40, 90);
  scena.add(riempimento);
  scena.add(new AmbientLight(0xffffff, 0.18));

  // ---- stato per interruttore ----
  const stati = bottoni.map((btn) => {
    const c2 = btn.querySelector('canvas');
    const st = {
      btn, c2, ctx: c2.getContext('2d'),
      on: btn.getAttribute('aria-checked') === 'true',
      ang: 0, vel: 0, premuto: 0, tx: 0, ty: 0, ix: 0, iy: 0, vx: 0, vy: 0,
      led: 0, tLed: 0, visibile: false, sporco: true, w: 0, h: 0,
    };
    st.ang = st.on ? -A : A;
    return st;
  });

  const picco = (t) => { // LED che si accende con un breve sfarfallio
    const pt = [[0, 0], [0.05, 0.9], [0.12, 0.15], [0.2, 1], [0.27, 0.45], [0.36, 1]];
    for (let k = 1; k < pt.length; k++) if (t < pt[k][0]) { const [t0, v0] = pt[k - 1], [t1, v1] = pt[k]; return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0); }
    return 1;
  };

  function misura(st) {
    const r = st.btn.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, tocco ? 1.5 : 2);
    const margine = 14; // spazio attorno alla placca per l'ombra
    st.w = Math.round(r.width + margine * 2); st.h = Math.round(r.height + margine * 2);
    st.c2.width = Math.round(st.w * dpr); st.c2.height = Math.round(st.h * dpr);
    st.dpr = dpr; st.margine = margine; st.sporco = true;
  }

  function disegna(st, ora) {
    if (!st.w) return;
    // stato -> modello
    perno.rotation.x = st.ang - st.premuto * (st.on ? -A : A) * 0.0;
    perno.position.z = 12 - st.premuto * 2.4;
    modello.rotation.set(0.07 + st.iy, -0.13 + st.ix, 0);
    const tl = (ora - st.tLed) / 1000;
    const v = st.on ? (tl < 0.4 ? picco(tl) : 1) : Math.max(0, 1 - tl / 0.18);
    st.led = st.on ? v : Math.min(st.led, v);
    ledMat.emissiveIntensity = (st.on ? v : Math.max(0, st.led)) * 2.2;
    ledMat.color.setHex(st.on ? 0xffd27a : 0x4a3414);
    lucePunto.intensity = (st.on ? v : Math.max(0, st.led)) * 900;

    // inquadratura: la placca (con margine) deve entrare nel canvas
    const ar = st.w / st.h;
    camera.aspect = ar;
    const fov = (camera.fov * Math.PI) / 180;
    const altezzaVista = 96 * (st.h / (st.h - st.margine * 2)) * 1.04;
    const larghezzaVista = 80 * (st.w / (st.w - st.margine * 2)) * 1.04;
    const dist = Math.max((altezzaVista / 2) / Math.tan(fov / 2), (larghezzaVista / 2) / (Math.tan(fov / 2) * ar));
    camera.position.set(0, 0, dist);
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(st.w * st.dpr), Math.round(st.h * st.dpr), false);
    renderer.render(scena, camera);
    st.ctx.clearRect(0, 0, st.c2.width, st.c2.height);
    st.ctx.drawImage(glCanvas, 0, 0);
    st.sporco = false;
  }

  // ---- animazione: molle per tasto e inclinazione, solo mentre serve ----
  let attivo = false, ultimo = 0;
  const ciclo = (ora) => {
    const dt = Math.min(0.04, (ora - ultimo) / 1000 || 0.016);
    ultimo = ora;
    let serve = false;
    for (const st of stati) {
      if (!st.visibile) continue;
      const bers = st.on ? -A : A;
      const premi = st.premuto ? (st.on ? A : -A) * 0.38 : 0; // mentre si preme il tasto si abbassa un po' verso l'altro lato
      const t = st.premuto ? premi : bers;
      if (reduce) { st.ang = bers; st.vel = 0; st.ix = st.iy = 0; }
      else {
        st.vel += ((t - st.ang) * 260 - st.vel * 17) * dt; // molla con un piccolo rimbalzo meccanico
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

  // ---- eventi ----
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
      st.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.3;
      st.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.24;
      sveglia();
    });
  }
  addEventListener('resize', () => { stati.forEach((s) => { if (s.visibile) misura(s); }); sveglia(); }, { passive: true });
}
