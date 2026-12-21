// Manopola dimmer 3D, la stessa in tutte e cinque le sezioni: placca nera avvitata al muro, manopola zigrinata,
// scala di tacche luminose e anello blu. È un vero dimmer: angolo, tacche accese e intensità della luce sono lo stesso valore (S.v).
// Il valore cambia con GSAP quando si preme (0 ↔ 100) e direttamente, senza tween, mentre si trascina o si usano le frecce.
// Un solo renderer WebGL fuori schermo; il risultato finisce nel canvas 2D del <button>.
import { gsap } from 'gsap';
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Color, Mesh, InstancedMesh, Object3D, CylinderGeometry, TorusGeometry, BoxGeometry,
  PlaneGeometry, CircleGeometry, CanvasTexture, RepeatWrapping, SRGBColorSpace, NoToneMapping, PCFShadowMap, PMREMGenerator,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, AdditiveBlending, DirectionalLight, AmbientLight, PointLight,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(pointer: coarse)').matches;
const BLU = 0x2f9bff;
const lerp = (a, b, t) => a + (b - a) * t;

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
export async function avvia(bottoni) {
  try { await document.fonts.load('700 40px "Manrope Variable"'); } catch { /* font di sistema */ }

  const glCanvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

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
  const emissivo = (colore = BLU) => new MeshStandardMaterial({ color: 0x06182b, roughness: 0.3, emissive: new Color(colore), emissiveIntensity: 0 });

  // ---- modelli: ognuno restituisce { gruppo, w, h, durata, ease, applica(S) } ----
  const modelli = {};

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
    return { gruppo: g, w: L, h: L, durata: 1.5, ease: 'power2.inOut',
      applica(S) {
        const forza = 0.3 + 0.7 * S.v; // l'anello e l'alone seguono il valore del dimmer
        manopola.rotation.z = (1 - 2 * S.v) * 2.356; manopola.scale.setScalar(1 - 0.03 * S.press); manopola.position.z = z0 - S.press * 1.4;
        for (let i = 0; i < N; i++) tacche.setColorAt(i, (i / (N - 1)) <= S.v + 1e-3 ? acceso.clone().multiplyScalar(0.6 + S.glow * 0.9) : spento);
        tacche.instanceColor.needsUpdate = true;
        anelloMat.emissiveIntensity = S.glow * forza * 2.4; aloMat.opacity = S.glow * forza * 0.9; luce.intensity = S.glow * forza * 900;
      } };
  };

  const parete = new Mesh(new PlaneGeometry(900, 900), new ShadowMaterial({ opacity: 0.22 }));
  parete.position.z = -8.05; parete.receiveShadow = true;
  scena.add(parete);
  // ombra di contatto: una macchia sfumata subito sotto la placca, al posto dell'ombra staccata a lato
  const ccv = document.createElement('canvas'); ccv.width = ccv.height = 128;
  const cc = ccv.getContext('2d'), cg = cc.createRadialGradient(64, 64, 30, 64, 64, 64);
  cg.addColorStop(0, 'rgba(0,0,0,0.9)'); cg.addColorStop(0.6, 'rgba(0,0,0,0.45)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
  cc.fillStyle = cg; cc.fillRect(0, 0, 128, 128);
  const contatto = new Mesh(new PlaneGeometry(112 * 1.18, 112 * 1.18), new MeshBasicMaterial({ map: new CanvasTexture(ccv), transparent: true, opacity: 0.35, depthWrite: false }));
  contatto.position.set(2, -5, -7.9); scena.add(contatto);
  const chiave = new DirectionalLight(0xffffff, 1.7);
  chiave.position.set(-60, 110, 220); chiave.castShadow = true;
  chiave.shadow.mapSize.set(tocco ? 512 : 1024, tocco ? 512 : 1024);
  Object.assign(chiave.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 60, far: 520 });
  chiave.shadow.radius = 6; chiave.shadow.bias = -0.0006;
  scena.add(chiave);
  const taglio = new DirectionalLight(0xb9d6ff, 0.8); taglio.position.set(150, -30, 70); scena.add(taglio);
  scena.add(new AmbientLight(0xffffff, 0.1));

  // ---- uno stato per interruttore, animato con GSAP ----
  const costruiti = {};
  const modello = new Group(); scena.add(modello);
  const stati = bottoni.map((btn) => {
    const nome = 'manopola';
    if (!costruiti[nome]) { const m = modelli[nome](); m.gruppo.visible = false; modello.add(m.gruppo); costruiti[nome] = m; }
    const on = (btn.__v ?? 0) > 0;
    const c2 = btn.querySelector('canvas');
    return { btn, c2, ctx: c2.getContext('2d'), m: costruiti[nome], on, S: { v: btn.__v ?? 0, press: 0, glow: on ? 1 : 0, tx: 0, ty: 0, shake: 0 }, visibile: false, sporco: true, w: 0, h: 0 };
  });

  function misura(st) {
    const r = st.btn.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2), margine = 14;
    st.w = Math.round(r.width + margine * 2); st.h = Math.round(r.height + margine * 2);
    st.c2.width = Math.round(st.w * dpr); st.c2.height = Math.round(st.h * dpr);
    st.dpr = dpr; st.margine = margine; st.sporco = true;
  }
  function disegna(st) {
    const S = st.S;
    Object.values(costruiti).forEach((m) => { m.gruppo.visible = m === st.m; });
    st.m.applica(S);
        const ar = st.w / st.h, fov = (camera.fov * Math.PI) / 180;
    camera.aspect = ar;
    // la placca occupa circa l'80% del riquadro del pulsante: la tela è più grande solo del margine per le ombre
    const riquadro = st.h - st.margine * 2, hV = st.m.h * (st.h / (riquadro * 0.8)), wV = st.m.w * (st.w / (riquadro * 0.8));
    const dist = Math.max((hV / 2) / Math.tan(fov / 2), (wV / 2) / (Math.tan(fov / 2) * ar));
    const yaw = 0.28 - S.tx, pit = 0.22 + S.ty, bersaglio = 14; // il punto guardato è a metà altezza della manopola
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

  // valore diretto (trascinamento, frecce): nessun tween, la manopola segue il dito
  function valoreDiretto(st, v) {
    const S = st.S, up = sporca(st);
    gsap.killTweensOf(S, 'v');
    S.v = v; st.sporco = true;
    const g = v > 0 ? 1 : 0;
    if (st.gt !== g) { st.gt = g; gsap.killTweensOf(S, 'glow'); if (reduce) S.glow = g; else gsap.to(S, { glow: g, duration: 0.25, onUpdate: up }); }
    sveglia();
  }

  function scatta(st, v) {
    const S = st.S, up = sporca(st), cfg = st.m, acceso = v > 0;
    st.gt = acceso ? 1 : 0;
    gsap.killTweensOf(S, 'v,press,shake,glow');
    if (reduce) { S.v = v; S.press = 0; S.glow = acceso ? 1 : 0; st.sporco = true; sveglia(); return; }
    // la leva si sposta piano e con decisione, senza contraccolpi
    gsap.to(S, { press: 0, duration: 0.3, ease: 'power2.out', onUpdate: up });
    gsap.to(S, { v, duration: cfg.durata * Math.max(0.35, Math.abs(v - S.v)), ease: cfg.ease, onUpdate: up });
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
    b.addEventListener('cambio-interruttore', (e) => scatta(st, e.detail.v));
    b.addEventListener('valore-interruttore', (e) => valoreDiretto(st, e.detail.v));
    b.addEventListener('pointerdown', () => { if (!reduce) { gsap.to(S, { press: 1, duration: 0.25, ease: 'power2.out', onUpdate: up }); sveglia(); } });
    const rilascia = () => { if (S.press) { gsap.to(S, { press: 0, duration: 0.3, ease: 'power2.out', onUpdate: up }); sveglia(); } };
    b.addEventListener('pointerup', rilascia);
    b.addEventListener('pointercancel', rilascia);
    const rx = gsap.quickTo(S, 'tx', { duration: 0.6, ease: 'power3.out', onUpdate: up });
    const ry = gsap.quickTo(S, 'ty', { duration: 0.6, ease: 'power3.out', onUpdate: up });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduce || b.__trascina) return;
      const r = b.getBoundingClientRect();
      rx(((e.clientX - r.left) / r.width - 0.5) * 0.32); ry(((e.clientY - r.top) / r.height - 0.5) * 0.24); sveglia();
    });
    b.addEventListener('pointerleave', () => { if (!reduce) { rx(0); ry(0); rilascia(); sveglia(); } });
  }
  addEventListener('resize', () => { stati.forEach((s) => { if (s.visibile) misura(s); }); sveglia(); }, { passive: true });
}
