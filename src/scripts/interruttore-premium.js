// Interruttori premium in 3D, uno diverso per ogni sezione (data-modello):
//   magnetotermico (Servizi), toggle (Come lavoriamo), manopola dimmer (Lavori), doppio tasto (Zone), pulsante (Contatti).
// Metallo spazzolato, plastica, vetro nero, riflessi, ombre morbide, anelli luminosi blu elettrico.
// Movimenti meccanici con GSAP. Un solo renderer WebGL fuori schermo; il risultato finisce nel canvas 2D del <button>.
import { gsap } from 'gsap';
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Color, Mesh, InstancedMesh, Object3D, Shape, ExtrudeGeometry, CylinderGeometry, TorusGeometry, BoxGeometry,
  LatheGeometry, PlaneGeometry, CircleGeometry, Vector2, CanvasTexture, RepeatWrapping, SRGBColorSpace, NoToneMapping, PCFSoftShadowMap, PMREMGenerator,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, AdditiveBlending, DirectionalLight, AmbientLight, PointLight,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(pointer: coarse)').matches;
const BLU = 0x2f9bff;
const lerp = (a, b, t) => a + (b - a) * t;

function rettangoloArrotondato(w, h, r) {
  const f = new Shape(), x = -w / 2, y = -h / 2;
  f.moveTo(x + r, y);
  f.lineTo(x + w - r, y); f.quadraticCurveTo(x + w, y, x + w, y + r);
  f.lineTo(x + w, y + h - r); f.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  f.lineTo(x + r, y + h); f.quadraticCurveTo(x, y + h, x, y + h - r);
  f.lineTo(x, y + r); f.quadraticCurveTo(x, y, x + r, y);
  return f;
}
function texSpazzolato(ripeti = 0.014) {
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
  t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(ripeti, ripeti);
  return t;
}
function texTesto(testo, colore = 'rgba(214,224,240,0.92)', w = 160, h = 72, px = 40) {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  const x = c.getContext('2d');
  x.scale(2, 2);
  x.font = `700 ${px}px "Manrope Variable", "Manrope", system-ui, sans-serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillText(testo, w / 2, h / 2 + 1.6);
  x.fillStyle = colore; x.fillText(testo, w / 2, h / 2);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export async function avvia(bottoni) {
  try { await document.fonts.load('700 40px "Manrope Variable"'); } catch { /* font di sistema */ }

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
  const camera = new PerspectiveCamera(30, 1, 10, 2500);

  // ---- materiali comuni ----
  const spazz = texSpazzolato();
  const acciaio = new MeshPhysicalMaterial({ color: 0x8b9099, metalness: 1, roughness: 0.42, roughnessMap: spazz, bumpMap: spazz, bumpScale: 0.35, anisotropy: 0.85, envMapIntensity: 1.15 });
  const acciaioScuro = new MeshPhysicalMaterial({ color: 0x3a3e46, metalness: 1, roughness: 0.38, roughnessMap: spazz, envMapIntensity: 1.0 });
  const nero = new MeshStandardMaterial({ color: 0x07090c, roughness: 0.82, metalness: 0.1 });
  const neroOpaco = new MeshPhysicalMaterial({ color: 0x0c0f14, roughness: 0.7, metalness: 0.15, clearcoat: 0.15, clearcoatRoughness: 0.6, envMapIntensity: 0.6 });
  const cromo = new MeshStandardMaterial({ color: 0xf1f4fa, metalness: 1, roughness: 0.05, envMapIntensity: 1.9 });
  const emissivo = (colore = BLU) => new MeshStandardMaterial({ color: 0x06182b, roughness: 0.3, emissive: new Color(colore), emissiveIntensity: 0 });

  // ---- modelli: ognuno restituisce { gruppo, w, h, durata, ease, applica(S) } ----
  const modelli = {};

  // TOGGLE (come lavoriamo): placca in acciaio con viti, incisioni ON/OFF, leva cromata
  modelli.toggle = () => {
    const g = new Group(), PW = 88, PH = 132, zTop = 15.2, INCL = 0.8;
    const placca = new Mesh(new ExtrudeGeometry(rettangoloArrotondato(PW, PH, 9), { depth: 12, bevelEnabled: true, bevelThickness: 3.2, bevelSize: 3.2, bevelSegments: 6, curveSegments: 16 }), acciaio);
    placca.castShadow = placca.receiveShadow = true; g.add(placca);
    const incavo = new Mesh(new ExtrudeGeometry(rettangoloArrotondato(PW - 14, PH - 14, 5), { depth: 0.5, bevelEnabled: false, curveSegments: 12 }), new MeshPhysicalMaterial({ color: 0x2b3038, metalness: 0.9, roughness: 0.5, roughnessMap: spazz, envMapIntensity: 0.9 }));
    incavo.position.z = zTop - 0.1; g.add(incavo);
    const vite = (y, rot) => {
      const v = new Group();
      const t = new Mesh(new CylinderGeometry(4.6, 4.6, 1.6, 28), acciaioScuro); t.rotation.x = Math.PI / 2;
      const a = new Mesh(new BoxGeometry(6.4, 1.1, 0.5), nero), b = new Mesh(new BoxGeometry(1.1, 6.4, 0.5), nero); a.position.z = b.position.z = 0.85;
      v.add(t, a, b); v.position.set(0, y, zTop + 0.7); v.rotation.z = rot; return v;
    };
    g.add(vite(PH / 2 - 11, 0.5), vite(-PH / 2 + 11, -0.3));
    const et = (testo, y) => { const m = new Mesh(new PlaneGeometry(34, 15.3), new MeshBasicMaterial({ map: texTesto(testo), transparent: true, depthWrite: false })); m.position.set(0, y, zTop + 0.45); return m; };
    g.add(et(bottoni[0].dataset.tOn || 'ON', 40), et(bottoni[0].dataset.tOff || 'OFF', -40));
    const profilo = [[16, 0], [17.4, 0.5], [24, 0.5], [25.6, 1.6], [25.6, 5.2], [24.2, 6.6], [19.5, 6.6], [17.6, 5.2], [17, 2.5]].map(([r, y]) => new Vector2(r, y));
    const ghiera = new Mesh(new LatheGeometry(profilo, 72), acciaioScuro); ghiera.rotation.x = Math.PI / 2; ghiera.position.z = zTop; ghiera.castShadow = ghiera.receiveShadow = true; g.add(ghiera);
    const pozzo = new Mesh(new CylinderGeometry(16.6, 16.6, 2.4, 48), nero); pozzo.rotation.x = Math.PI / 2; pozzo.position.z = zTop + 1.4; g.add(pozzo);
    const anelloMat = emissivo();
    const anello = new Mesh(new TorusGeometry(28.2, 1.3, 16, 96), anelloMat); anello.position.z = zTop + 1.1; g.add(anello);
    const luce = new PointLight(BLU, 0, 150, 1.6); luce.position.z = zTop + 22; g.add(luce);
    const perno = new Group(); perno.position.z = zTop + 4; g.add(perno);
    const pl = [[6.2, 0], [5.2, 2], [3.5, 9], [2.9, 22], [2.8, 30], [3.6, 33.5], [5.0, 36.2], [5.3, 39], [4.5, 42], [2.6, 43.8], [0, 44.3]].map(([r, y]) => new Vector2(r, y * 1.3));
    const leva = new Mesh(new LatheGeometry(pl, 56), cromo); leva.rotation.x = Math.PI / 2; leva.position.z = 2; leva.castShadow = true;
    const colletto = new Mesh(new CylinderGeometry(7.2, 10.5, 7, 40), nero); colletto.rotation.x = Math.PI / 2; colletto.position.z = -1.2; colletto.castShadow = true;
    perno.add(leva, colletto);
    return { gruppo: g, w: PW + 34, h: PH + 40, durata: 1.05, ease: 'power2.inOut',
      applica(S) { perno.rotation.x = INCL * (1 - 2 * S.v) * (1 - 0.42 * S.press); perno.position.z = zTop + 4 - S.press * 1.6; anelloMat.emissiveIntensity = S.glow * 1.8; luce.intensity = S.glow * 1400; } };
  };

  // MANOPOLA / DIMMER: placca nera spessa montata sul muro, manopola zigrinata alta, scala luminosa, anello blu che illumina la placca
  modelli.manopola = () => {
    const g = new Group(), L = 112, z0 = 8;
    const placca = new Mesh(new RoundedBoxGeometry(L, L, 16, 6, 10), neroOpaco); placca.castShadow = placca.receiveShadow = true; g.add(placca);
    // viti di fissaggio ai quattro angoli (la placca è avvitata al muro)
    for (const [x, y] of [[-48, 48], [48, 48], [-48, -48], [48, -48]]) {
      const v = new Mesh(new CylinderGeometry(3.4, 3.4, 1.6, 24), acciaioScuro); v.rotation.x = Math.PI / 2; v.position.set(x, y, z0 + 0.7); v.castShadow = true;
      const f = new Mesh(new BoxGeometry(4.6, 0.9, 0.4), nero); f.position.set(x, y, z0 + 1.6); f.rotation.z = (x * y > 0 ? 0.6 : -0.4); g.add(v, f);
    }
    // alone luminoso sulla placca (luce dell'anello che si posa sulla superficie)
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const cx2 = cv.getContext('2d'); const gr = cx2.createRadialGradient(128, 128, 20, 128, 128, 128);
    gr.addColorStop(0, 'rgba(70,160,255,0.55)'); gr.addColorStop(0.55, 'rgba(47,123,255,0.18)'); gr.addColorStop(1, 'rgba(47,123,255,0)');
    cx2.fillStyle = gr; cx2.fillRect(0, 0, 256, 256);
    const aloMat = new MeshBasicMaterial({ map: new CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending });
    const alo = new Mesh(new PlaneGeometry(112, 112), aloMat); alo.position.z = z0 + 0.15; g.add(alo);
    // scala di indicatori luminosi lungo 270 gradi
    const N = 28, tacche = new InstancedMesh(new BoxGeometry(2.2, 6.4, 1.6), new MeshBasicMaterial({ color: 0xffffff }), N);
    const o = new Object3D();
    for (let i = 0; i < N; i++) {
      const th = ((225 - (270 * i) / (N - 1)) * Math.PI) / 180;
      o.position.set(Math.cos(th) * 47, Math.sin(th) * 47, z0 + 0.5); o.rotation.set(0, 0, th - Math.PI / 2); o.updateMatrix(); tacche.setMatrixAt(i, o.matrix);
    }
    g.add(tacche);
    const spento = new Color(0x2a3850), acceso = new Color(0x4db0ff);
    // manopola alta e zigrinata
    const manopola = new Group(); manopola.position.z = z0; g.add(manopola);
    const H = 32;
    const corpo = new Mesh(new CylinderGeometry(34, 35.4, H, 112), new MeshPhysicalMaterial({ color: 0x23272e, metalness: 1, roughness: 0.32, roughnessMap: spazz, envMapIntensity: 1.2 }));
    corpo.rotation.x = Math.PI / 2; corpo.position.z = H / 2; corpo.castShadow = corpo.receiveShadow = true; manopola.add(corpo);
    const zig = new InstancedMesh(new BoxGeometry(2.8, 1.9, H - 1), new MeshStandardMaterial({ color: 0x14171c, metalness: 1, roughness: 0.4 }), 108);
    for (let i = 0; i < 108; i++) { const th = (i / 108) * Math.PI * 2; o.position.set(Math.cos(th) * 35.2, Math.sin(th) * 35.2, H / 2); o.rotation.set(0, 0, th); o.updateMatrix(); zig.setMatrixAt(i, o.matrix); }
    manopola.add(zig);
    const faccia = new Mesh(new CircleGeometry(31, 96), new MeshPhysicalMaterial({ color: 0x737984, metalness: 1, roughness: 0.46, roughnessMap: spazz, bumpMap: spazz, bumpScale: 0.3, anisotropy: 0.9, envMapIntensity: 0.55 }));
    faccia.position.z = H + 0.05; manopola.add(faccia);
    const bordo = new Mesh(new TorusGeometry(31, 1.5, 14, 112), acciaioScuro); bordo.position.z = H; bordo.castShadow = true; manopola.add(bordo);
    const indicatore = new Mesh(new CylinderGeometry(1.9, 1.9, 1.2, 20), new MeshStandardMaterial({ color: 0xffffff, emissive: new Color(0x9ad0ff), emissiveIntensity: 0.9 }));
    indicatore.rotation.x = Math.PI / 2; indicatore.position.set(0, 24, H + 0.4); manopola.add(indicatore);
    const anelloMat = emissivo();
    const anello = new Mesh(new TorusGeometry(40, 1.5, 14, 112), anelloMat); anello.position.z = z0 + 0.8; g.add(anello);
    const luce = new PointLight(BLU, 0, 200, 1.5); luce.position.z = z0 + 14; g.add(luce);
    return { gruppo: g, w: L + 34, h: L + 40, muro: -8.05, durata: 1.5, ease: 'power2.inOut',
      applica(S) {
        manopola.rotation.z = (1 - 2 * S.v) * 2.356; manopola.scale.setScalar(1 - 0.03 * S.press); manopola.position.z = z0 - S.press * 1.4;
        for (let i = 0; i < N; i++) tacche.setColorAt(i, (i / (N - 1)) <= S.v + 1e-3 ? acceso.clone().multiplyScalar(0.6 + S.glow * 0.9) : spento);
        tacche.instanceColor.needsUpdate = true;
        anelloMat.emissiveIntensity = S.glow * 2.4; aloMat.opacity = S.glow * 0.9; luce.intensity = S.glow * 900;
      } };
  };

  const parete = new Mesh(new PlaneGeometry(900, 900), new ShadowMaterial({ opacity: 0.38 }));
  parete.position.z = -2.4; parete.receiveShadow = true;
  scena.add(parete);
  const chiave = new DirectionalLight(0xffffff, 1.7);
  chiave.position.set(-170, 90, 120); chiave.castShadow = true;
  chiave.shadow.mapSize.set(tocco ? 512 : 1024, tocco ? 512 : 1024);
  Object.assign(chiave.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 60, far: 520 });
  chiave.shadow.radius = 4; chiave.shadow.bias = -0.0006;
  scena.add(chiave);
  const taglio = new DirectionalLight(0xb9d6ff, 0.8); taglio.position.set(150, -30, 70); scena.add(taglio);
  scena.add(new AmbientLight(0xffffff, 0.1));

  // ---- uno stato per interruttore, animato con GSAP ----
  const costruiti = {};
  const modello = new Group(); scena.add(modello);
  const stati = bottoni.map((btn) => {
    const nome = 'manopola';
    if (!costruiti[nome]) { const m = (modelli[nome] || modelli.toggle)(); m.gruppo.visible = false; modello.add(m.gruppo); costruiti[nome] = m; }
    const on = btn.getAttribute('aria-checked') === 'true';
    const c2 = btn.querySelector('canvas');
    return { btn, c2, ctx: c2.getContext('2d'), m: costruiti[nome], on, S: { v: on ? 1 : 0, press: 0, glow: on ? 1 : 0, tx: 0, ty: 0, shake: 0 }, visibile: false, sporco: true, w: 0, h: 0 };
  });

  function misura(st) {
    const r = st.btn.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2), margine = 22;
    st.w = Math.round(r.width + margine * 2); st.h = Math.round(r.height + margine * 2);
    st.c2.width = Math.round(st.w * dpr); st.c2.height = Math.round(st.h * dpr);
    st.dpr = dpr; st.margine = margine; st.sporco = true;
  }
  function disegna(st) {
    const S = st.S;
    Object.values(costruiti).forEach((m) => { m.gruppo.visible = m === st.m; });
    st.m.applica(S);
    parete.position.z = st.m.muro ?? -2.4; // il muro aderisce alla placca: l'ombra è a contatto, come su una parete vera
    const ar = st.w / st.h, fov = (camera.fov * Math.PI) / 180;
    camera.aspect = ar;
    const hV = st.m.h * (st.h / (st.h - st.margine * 2)) * 1.04, wV = st.m.w * (st.w / (st.w - st.margine * 2)) * 1.04;
    const dist = Math.max((hV / 2) / Math.tan(fov / 2), (wV / 2) / (Math.tan(fov / 2) * ar)) * 1.04;
    const yaw = 0.52 - S.tx, pit = 0.34 + S.ty, bersaglio = 14; // il punto guardato è a metà altezza della manopola
    camera.position.set(Math.sin(yaw) * Math.cos(pit) * dist, Math.sin(pit) * dist, bersaglio + Math.cos(yaw) * Math.cos(pit) * dist);
    camera.lookAt(0, 0, bersaglio);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(st.w * st.dpr), Math.round(st.h * st.dpr), false);
    renderer.render(scena, camera);
    st.ctx.clearRect(0, 0, st.c2.width, st.c2.height);
    st.ctx.drawImage(glCanvas, 0, 0);
    st.sporco = false;
  }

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
    const S = st.S, up = sporca(st), cfg = st.m;
    gsap.killTweensOf(S, 'v,press,shake,glow');
    if (reduce) { S.v = acceso ? 1 : 0; S.press = 0; S.glow = acceso ? 1 : 0; st.sporco = true; sveglia(); return; }
    // la leva si sposta piano e con decisione, senza contraccolpi
    gsap.to(S, { press: 0, duration: 0.3, ease: 'power2.out', onUpdate: up });
    gsap.to(S, { v: acceso ? 1 : 0, duration: cfg.durata, ease: cfg.ease, onUpdate: up });
    if (acceso) {
      gsap.timeline({ onUpdate: up, delay: cfg.durata * 0.55 })
        .to(S, { glow: 0.7, duration: 0.12 }).to(S, { glow: 0.2, duration: 0.14 }).to(S, { glow: 1, duration: 0.5, ease: 'power2.out' });
    } else gsap.to(S, { glow: 0, duration: 0.5, ease: 'power2.in', onUpdate: up });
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
    b.addEventListener('pointerdown', () => { if (!reduce) { gsap.to(S, { press: 1, duration: 0.25, ease: 'power2.out', onUpdate: up }); sveglia(); } });
    const rilascia = () => { if (S.press) { gsap.to(S, { press: 0, duration: 0.3, ease: 'power2.out', onUpdate: up }); sveglia(); } };
    b.addEventListener('pointerup', rilascia);
    b.addEventListener('pointercancel', rilascia);
    const rx = gsap.quickTo(S, 'tx', { duration: 0.6, ease: 'power3.out', onUpdate: up });
    const ry = gsap.quickTo(S, 'ty', { duration: 0.6, ease: 'power3.out', onUpdate: up });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduce) return;
      const r = b.getBoundingClientRect();
      rx(((e.clientX - r.left) / r.width - 0.5) * 0.32); ry(((e.clientY - r.top) / r.height - 0.5) * 0.24); sveglia();
    });
    b.addEventListener('pointerleave', () => { if (!reduce) { rx(0); ry(0); rilascia(); sveglia(); } });
  }
  addEventListener('resize', () => { stati.forEach((s) => { if (s.visibile) misura(s); }); sveglia(); }, { passive: true });
}
