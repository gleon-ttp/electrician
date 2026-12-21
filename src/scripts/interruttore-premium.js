// Interruttore "toggle" premium in 3D: placca in acciaio spazzolato, viti, incisioni ON/OFF,
// ghiera, leva cromata a specchio, anello luminoso ambra. Movimenti meccanici con GSAP.
// Un renderer WebGL fuori schermo disegna il modello; il risultato finisce in un canvas 2D dentro il <button>.
import { gsap } from 'gsap';
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Color, Mesh, Shape, ExtrudeGeometry, CylinderGeometry, TorusGeometry, BoxGeometry,
  LatheGeometry, PlaneGeometry, Vector2, CanvasTexture, RepeatWrapping, SRGBColorSpace, NoToneMapping, PCFSoftShadowMap, PMREMGenerator,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, DirectionalLight, AmbientLight, PointLight,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(pointer: coarse)').matches;
const INCL = 0.68; // corsa della leva (radianti, circa 39 gradi)
const PW = 88, PH = 132; // placca

function rettangoloArrotondato(w, h, r) {
  const f = new Shape(), x = -w / 2, y = -h / 2;
  f.moveTo(x + r, y);
  f.lineTo(x + w - r, y); f.quadraticCurveTo(x + w, y, x + w, y + r);
  f.lineTo(x + w, y + h - r); f.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  f.lineTo(x + r, y + h); f.quadraticCurveTo(x, y + h, x, y + h - r);
  f.lineTo(x, y + r); f.quadraticCurveTo(x, y, x + r, y);
  return f;
}

// acciaio spazzolato: tante righe sottili orizzontali usate come rugosità e rilievo
function texSpazzolato() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const v = 90 + Math.random() * 120;
    x.strokeStyle = `rgba(${v},${v},${v},${0.05 + Math.random() * 0.16})`;
    x.lineWidth = 0.4 + Math.random() * 0.9;
    const y = Math.random() * 512, l = 80 + Math.random() * 420, x0 = Math.random() * 512;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + l, y + (Math.random() - 0.5) * 1.5); x.stroke();
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(0.014, 0.014);
  return t;
}

// incisione: testo scuro con un filo di luce sotto, come inciso nel metallo
function texIncisione(testo, w = 160, h = 72) {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  const x = c.getContext('2d');
  x.scale(2, 2);
  x.font = '700 40px "Saira Variable", "Saira", system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillText(testo, w / 2, h / 2 + 1.6);
  x.fillStyle = 'rgba(214,224,240,0.9)'; x.fillText(testo, w / 2, h / 2);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export async function avvia(bottoni) {
  try { await document.fonts.load('700 40px "Saira Variable"'); } catch { /* il font di sistema va bene lo stesso */ }

  const glCanvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scena = new Scene();
  scena.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scena.environmentIntensity = 1.05;
  const camera = new PerspectiveCamera(20, 1, 10, 2500);
  const modello = new Group();
  scena.add(modello);

  const spazzolato = texSpazzolato();
  const acciaio = new MeshPhysicalMaterial({
    color: 0x8b9099, metalness: 1, roughness: 0.42, roughnessMap: spazzolato, bumpMap: spazzolato, bumpScale: 0.35,
    anisotropy: 0.85, anisotropyRotation: 0, envMapIntensity: 1.15,
  });
  const acciaioScuro = new MeshPhysicalMaterial({ color: 0x3a3e46, metalness: 1, roughness: 0.38, roughnessMap: spazzolato, envMapIntensity: 1.0 });
  const nero = new MeshStandardMaterial({ color: 0x07090c, roughness: 0.82, metalness: 0.1 });

  // placca in acciaio con smusso
  const placca = new Mesh(new ExtrudeGeometry(rettangoloArrotondato(PW, PH, 9), { depth: 5, bevelEnabled: true, bevelThickness: 2.2, bevelSize: 2.2, bevelSegments: 5, curveSegments: 16 }), acciaio);
  placca.castShadow = true; placca.receiveShadow = true;
  modello.add(placca);
  const zTop = 7.2;

  // cornice incassata scura attorno al campo centrale
  const incavo = new Mesh(new ExtrudeGeometry(rettangoloArrotondato(PW - 14, PH - 14, 5), { depth: 0.5, bevelEnabled: false, curveSegments: 12 }), new MeshPhysicalMaterial({ color: 0x2b3038, metalness: 0.9, roughness: 0.5, roughnessMap: spazzolato, envMapIntensity: 0.9 }));
  incavo.position.z = zTop - 0.1;
  modello.add(incavo);

  // viti a croce in alto e in basso
  const vite = (y, rot) => {
    const g = new Group();
    const testa = new Mesh(new CylinderGeometry(4.6, 4.6, 1.6, 28), acciaioScuro); testa.rotation.x = Math.PI / 2;
    const a = new Mesh(new BoxGeometry(6.4, 1.1, 0.5), nero), b = new Mesh(new BoxGeometry(1.1, 6.4, 0.5), nero);
    a.position.z = b.position.z = 0.85;
    g.add(testa, a, b); g.position.set(0, y, zTop + 0.7); g.rotation.z = rot; g.castShadow = true;
    return g;
  };
  modello.add(vite(PH / 2 - 11, 0.5), vite(-PH / 2 + 11, -0.3));

  // incisioni ON / OFF (testi da JSON tramite data-attributes)
  const bt = bottoni[0];
  const etOn = new Mesh(new PlaneGeometry(34, 15.3), new MeshBasicMaterial({ map: texIncisione(bt.dataset.tOn || 'ON'), transparent: true, depthWrite: false }));
  etOn.position.set(0, 40, zTop + 0.45);
  const etOff = new Mesh(new PlaneGeometry(34, 15.3), new MeshBasicMaterial({ map: texIncisione(bt.dataset.tOff || 'OFF'), transparent: true, depthWrite: false }));
  etOff.position.set(0, -40, zTop + 0.45);
  modello.add(etOn, etOff);

  // ghiera in acciaio con pozzetto nero
  const profilo = [[16, 0], [17.4, 0.5], [24, 0.5], [25.6, 1.6], [25.6, 5.2], [24.2, 6.6], [19.5, 6.6], [17.6, 5.2], [17, 2.5]].map(([r, y]) => new Vector2(r, y));
  const ghiera = new Mesh(new LatheGeometry(profilo, 72), acciaioScuro);
  ghiera.rotation.x = Math.PI / 2; ghiera.position.set(0, 0, zTop);
  ghiera.castShadow = true; ghiera.receiveShadow = true;
  modello.add(ghiera);
  const pozzo = new Mesh(new CylinderGeometry(16.6, 16.6, 2.4, 48), nero);
  pozzo.rotation.x = Math.PI / 2; pozzo.position.set(0, 0, zTop + 1.4);
  modello.add(pozzo);

  // anello luminoso ambra attorno alla ghiera (piccolo dettaglio caldo)
  const anelloMat = new MeshStandardMaterial({ color: 0x2a1a06, roughness: 0.3, emissive: new Color(0xff8a14), emissiveIntensity: 0 });
  const anello = new Mesh(new TorusGeometry(28.2, 1.15, 16, 96), anelloMat);
  anello.position.set(0, 0, zTop + 1.1);
  modello.add(anello);
  const luceAnello = new PointLight(0xffa31a, 0, 150, 1.6);
  luceAnello.position.set(0, 0, zTop + 22);
  modello.add(luceAnello);

  // leva cromata a specchio con colletto in gomma nera
  const perno = new Group();
  perno.position.set(0, 0, zTop + 4);
  modello.add(perno);
  const cromo = new MeshStandardMaterial({ color: 0xf1f4fa, metalness: 1, roughness: 0.05, envMapIntensity: 1.9 });
  const profiloLeva = [[6.2, 0], [5.2, 2], [3.5, 9], [2.9, 22], [2.8, 30], [3.6, 33.5], [5.0, 36.2], [5.3, 39], [4.5, 42], [2.6, 43.8], [0, 44.3]].map(([r, y]) => new Vector2(r, y));
  const leva = new Mesh(new LatheGeometry(profiloLeva, 56), cromo);
  leva.rotation.x = Math.PI / 2; leva.position.z = 2;
  const colletto = new Mesh(new CylinderGeometry(7.2, 10.5, 7, 40), nero);
  colletto.rotation.x = Math.PI / 2; colletto.position.z = -1.2;
  leva.castShadow = true; colletto.castShadow = true;
  perno.add(leva, colletto);

  const parete = new Mesh(new PlaneGeometry(900, 900), new ShadowMaterial({ opacity: 0.55 }));
  parete.position.z = -2.4; parete.receiveShadow = true;
  scena.add(parete);

  const chiave = new DirectionalLight(0xffffff, 1.7);
  chiave.position.set(-110, 140, 150);
  chiave.castShadow = true;
  chiave.shadow.mapSize.set(tocco ? 512 : 1024, tocco ? 512 : 1024);
  Object.assign(chiave.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 60, far: 520 });
  chiave.shadow.radius = 6; chiave.shadow.bias = -0.0006;
  scena.add(chiave);
  const taglio = new DirectionalLight(0x7fb8ff, 1.1); // bordo freddo blu elettrico
  taglio.position.set(130, -40, 90);
  scena.add(taglio);
  scena.add(new AmbientLight(0xffffff, 0.1));

  // ---- stato di ogni interruttore, animato con GSAP ----
  const stati = bottoni.map((btn) => {
    const c2 = btn.querySelector('canvas');
    const on = btn.getAttribute('aria-checked') === 'true';
    return { btn, c2, ctx: c2.getContext('2d'), on, S: { ang: on ? -INCL : INCL, press: 0, glow: on ? 1 : 0, tx: 0, ty: 0, shake: 0 }, visibile: false, sporco: true, w: 0, h: 0 };
  });

  function misura(st) {
    const r = st.btn.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const margine = 22;
    st.w = Math.round(r.width + margine * 2); st.h = Math.round(r.height + margine * 2);
    st.c2.width = Math.round(st.w * dpr); st.c2.height = Math.round(st.h * dpr);
    st.dpr = dpr; st.margine = margine; st.sporco = true;
  }

  function disegna(st) {
    const S = st.S;
    perno.rotation.x = S.ang * (1 - 0.42 * S.press);          // premendo, la leva si porta verso il centro
    perno.position.z = zTop + 4 - S.press * 1.6;
    modello.position.y = -S.shake * 1.4;                       // piccolo contraccolpo allo scatto
    modello.rotation.set(0.1 + S.ty, -0.15 + S.tx, 0);
    anelloMat.emissiveIntensity = S.glow * 1.9;
    luceAnello.intensity = S.glow * 3200;

    const ar = st.w / st.h, fov = (camera.fov * Math.PI) / 180;
    camera.aspect = ar;
    const hV = (PH + 10) * (st.h / (st.h - st.margine * 2)) * 1.04;
    const wV = (PW + 10) * (st.w / (st.w - st.margine * 2)) * 1.04;
    camera.position.set(0, 0, Math.max((hV / 2) / Math.tan(fov / 2), (wV / 2) / (Math.tan(fov / 2) * ar)));
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(st.w * st.dpr), Math.round(st.h * st.dpr), false);
    renderer.render(scena, camera);
    st.ctx.clearRect(0, 0, st.c2.width, st.c2.height);
    st.ctx.drawImage(glCanvas, 0, 0);
    st.sporco = false;
  }

  // il ticker di GSAP gira solo mentre c'è qualcosa che si muove
  const tick = () => {
    let vivo = false;
    for (const st of stati) {
      if (!st.visibile) continue;
      if (st.sporco) disegna(st);
      if (gsap.isTweening(st.S)) vivo = true;
    }
    if (!vivo) gsap.ticker.remove(tick);
  };
  const sveglia = () => { gsap.ticker.remove(tick); gsap.ticker.add(tick); };
  const sporca = (st) => () => { st.sporco = true; };

  function scatta(st, acceso) {
    const S = st.S, up = sporca(st);
    gsap.killTweensOf(S, 'ang,press,shake');
    if (reduce) { S.ang = acceso ? -INCL : INCL; S.press = 0; S.glow = acceso ? 1 : 0; st.sporco = true; sveglia(); return; }
    // la leva scatta con un rimbalzo meccanico, il colpo fa vibrare appena la placca
    gsap.to(S, { press: 0, duration: 0.1, ease: 'power2.out', onUpdate: up });
    gsap.to(S, { ang: acceso ? -INCL : INCL, duration: 0.5, ease: 'back.out(3.1)', onUpdate: up });
    gsap.timeline({ onUpdate: up }).to(S, { shake: 1, duration: 0.05, ease: 'power2.out', delay: 0.12 }).to(S, { shake: 0, duration: 0.35, ease: 'elastic.out(1, 0.35)' });
    gsap.killTweensOf(S, 'glow');
    if (acceso) {
      gsap.timeline({ onUpdate: up, delay: 0.1 })
        .to(S, { glow: 0.9, duration: 0.05 }).to(S, { glow: 0.12, duration: 0.07 }).to(S, { glow: 1, duration: 0.06 })
        .to(S, { glow: 0.45, duration: 0.05 }).to(S, { glow: 1, duration: 0.35, ease: 'power2.out' });
    } else {
      gsap.to(S, { glow: 0, duration: 0.3, ease: 'power2.in', onUpdate: up });
    }
    sveglia();
  }

  const io = new IntersectionObserver((voci) => {
    for (const v of voci) {
      const st = stati.find((s) => s.btn === v.target);
      st.visibile = v.isIntersecting;
      if (st.visibile) { misura(st); sveglia(); }
    }
  }, { rootMargin: '120px' });

  for (const st of stati) {
    const b = st.btn, S = st.S, up = sporca(st);
    b.classList.add('pronto');
    io.observe(b);
    b.addEventListener('cambio-interruttore', (e) => { st.on = e.detail.acceso; scatta(st, st.on); });
    b.addEventListener('pointerdown', () => { if (!reduce) { gsap.to(S, { press: 1, duration: 0.12, ease: 'power2.out', onUpdate: up }); sveglia(); } });
    const rilascia = () => { if (S.press) { gsap.to(S, { press: 0, duration: 0.18, ease: 'power2.out', onUpdate: up }); sveglia(); } };
    b.addEventListener('pointerup', rilascia);
    b.addEventListener('pointercancel', rilascia);
    const rx = gsap.quickTo(S, 'tx', { duration: 0.6, ease: 'power3.out', onUpdate: up });
    const ry = gsap.quickTo(S, 'ty', { duration: 0.6, ease: 'power3.out', onUpdate: up });
    b.addEventListener('pointermove', (e) => { // col mouse la placca segue appena il cursore
      if (e.pointerType !== 'mouse' || reduce) return;
      const r = b.getBoundingClientRect();
      rx(((e.clientX - r.left) / r.width - 0.5) * 0.32); ry(((e.clientY - r.top) / r.height - 0.5) * 0.24); sveglia();
    });
    b.addEventListener('pointerleave', () => { if (!reduce) { rx(0); ry(0); rilascia(); sveglia(); } });
  }
  addEventListener('resize', () => { stati.forEach((s) => { if (s.visibile) misura(s); }); sveglia(); }, { passive: true });
}
