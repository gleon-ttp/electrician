// Logo in 3D: parte da logo-marchio.svg (tubi per i contorni, estrusioni per i riempimenti).
// Caricato solo in lazy da Hero.astro. Se qualcosa fallisce resta l'SVG statico.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Color, Vector3, Box3,
  MeshStandardMaterial, Mesh, AmbientLight, DirectionalLight, PointLight,
  ExtrudeGeometry, TubeGeometry, Shape, Vector2, CurvePath, LineCurve3, LatheGeometry, Curve, DoubleSide, MeshBasicMaterial, SRGBColorSpace, PMREMGenerator, NoToneMapping,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

const GIALLO = new Color('#E5B04F');

function infittisci(punti, passo = 2) {
  const out = [];
  for (let i = 0; i < punti.length - 1; i++) {
    const a = punti[i], b = punti[i + 1];
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / passo));
    for (let k = 0; k < n; k++) out.push(a.clone().lerp(b, k / n));
  }
  out.push(punti[punti.length - 1].clone());
  return out;
}

function tubo(subPath, raggio, z) {
  const pts = infittisci(subPath.getPoints(24).map((p) => new Vector3(p.x, p.y, z)));
  const percorso = new CurvePath();
  for (let i = 0; i < pts.length - 1; i++) {
    if (pts[i].distanceToSquared(pts[i + 1]) > 1e-6) percorso.add(new LineCurve3(pts[i], pts[i + 1]));
  }
  return new TubeGeometry(percorso, Math.min(420, percorso.curves.length), raggio, 10, false);
}

export async function avvia(contenitore) {
  const canvas = contenitore.querySelector('canvas');
  const tocco = matchMedia('(pointer: coarse)').matches;
  const testo = await (await fetch(contenitore.dataset.logo)).text();
  const dati = new SVGLoader().parse(testo);

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NoToneMapping; // niente tone mapping: l'ocra resta #E5B04F

  const scena = new Scene();
  // luce d'ambiente semplice (stanza) per dare volume ai materiali; resta lazy come il resto
  const pmrem = new PMREMGenerator(renderer);
  scena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scena.environmentIntensity = 0.3;
  const camera = new PerspectiveCamera(26, 1, 10, 3000);

  const logo = new Group();
  const materialiLuce = [];
  let profondita = 0;

  // Attacco (cap) a rivoluzione, come un portalampada a vite, con una scanalatura a elica: la miccia ci scorre dentro.
  const PROFILO = [[0, 12], [24, 12], [31, 22], [33, 30], [36, 46], [40, 64], [40, 104], [0, 104]]; // [raggio, y] nello spazio del logo
  const raggioA = (yy) => {
    for (let k = 1; k < PROFILO.length - 2; k++) {
      const [r0, y0] = PROFILO[k], [r1, y1] = PROFILO[k + 1];
      if (yy <= y1) return r0 + ((r1 - r0) * (yy - y0)) / Math.max(1e-6, y1 - y0);
    }
    return 40;
  };
  const GIRI = 4.2, Y0 = 20, Y1 = 98;
  class Elica extends Curve {
    constructor(fuori = 0) { super(); this.fuori = fuori; }
    getPoint(v, out = new Vector3()) {
      const yy = Y0 + (Y1 - Y0) * v, th = Math.PI / 2 + v * GIRI * 2 * Math.PI, R = raggioA(yy) - 0.3 + this.fuori;
      return out.set(98 + R * Math.cos(th), yy, R * Math.sin(th));
    }
  }
  const elica = new Elica();
  const NSEG = 260;
  const scanalatura = new Mesh(new TubeGeometry(elica, NSEG, 3.1, 10, false), new MeshStandardMaterial({ color: 0x22201e, roughness: 0.75, metalness: 0 }));
  const filoGeo = new TubeGeometry(new Elica(1.1), NSEG, 2.2, 8, false); // un filo luminoso che sporge dalla scanalatura
  filoGeo.setDrawRange(0, 0);
  const filoDentro = new Mesh(filoGeo, new MeshBasicMaterial({ color: 0xffd47a }));

  dati.paths.forEach((path, i) => {
    const st = path.userData.style;
    if (i === 3) return; // finestrella: nella versione 3D l'attacco ha la scanalatura al suo posto
    if (i === 2) {
      const g = new LatheGeometry(PROFILO.map(([r, yy]) => new Vector2(r, yy)), 56);
      g.translate(98, 0, 0);
      logo.add(new Mesh(g, new MeshStandardMaterial({ color: GIALLO, roughness: 0.36, metalness: 0.25, side: DoubleSide })));
      logo.add(scanalatura, filoDentro);
      return;
    }
    const ombra = i === 0; // primo tracciato: ombra antracite dietro il contorno giallo
    if (st.fill && st.fill !== 'none' && i !== 1) { // i === 1: contorno giallo, il suo riempimento è il vetro creato sotto
      const colore = new Color(st.fill);
      const mat = new MeshStandardMaterial({ color: colore, roughness: 0.38, metalness: 0.2 });
      const eIlPunto = i === 4; // il punto della "i": è il cerchio giallo nel logo
      if (eIlPunto) { mat.emissive = GIALLO.clone(); mat.emissiveIntensity = 0; materialiLuce.push(mat); }
      for (const forma of path.toShapes()) {
        const alto = colore.getHex() === GIALLO.getHex();
        const spessore = eIlPunto ? 14 : alto ? 22 : 10;
        const g = new ExtrudeGeometry(forma, { depth: spessore, bevelEnabled: true, bevelThickness: 2.4, bevelSize: 2, bevelSegments: 4, curveSegments: 18 });
        const m = new Mesh(g, mat);
        m.position.z = -spessore / 2;
        logo.add(m);
        profondita = Math.max(profondita, spessore);
      }
    }
    if (st.stroke && st.stroke !== 'none') {
      const colore = new Color(st.stroke);
      const mat = new MeshStandardMaterial({ color: colore, roughness: 0.34, metalness: 0.25 });
      const r = Math.max(1.9, (st.strokeWidth ?? 2) / 2); // anche la G sottile resta leggibile
      for (const sp of path.subPaths) {
        const m = new Mesh(tubo(sp, r, ombra ? -9 : 0), mat);
        logo.add(m);
      }
    }
  });

  // vetro: corpo della lampadina opaco e crema, dietro a tutto. Copre le scritte dello sfondo
  // e fa leggere la G e la i antracite come sul biglietto. Si accende insieme al punto.
  const vetroMat = new MeshStandardMaterial({ color: 0xfaf8f5, roughness: 0.5, metalness: 0, emissive: new Color(0xfff0d0), emissiveIntensity: 0 });
  {
    const pts = dati.paths[1].subPaths[0].getPoints(24).map((p) => new Vector2(p.x, p.y));
    const vetro = new Mesh(new ExtrudeGeometry(new Shape(pts), { depth: 6, bevelEnabled: false, curveSegments: 12 }), vetroMat);
    vetro.position.z = -13;
    logo.add(vetro);
  }

  // centro e flip dell'asse y (SVG ha y verso il basso)
  const cassa = new Box3().setFromObject(logo);
  const centro = cassa.getCenter(new Vector3());
  const altezza = cassa.max.y - cassa.min.y;
  logo.position.set(-centro.x, -centro.y, 0);
  const asse = new Group();
  asse.add(logo);
  asse.scale.y = -1;
  const perno = new Group();
  perno.add(asse);
  scena.add(perno);

  const ambiente = new AmbientLight(0xfff3e0, 0.12);
  scena.add(ambiente);
  const chiave = new DirectionalLight(0xffffff, 0.55);
  chiave.position.set(-220, 260, 420);
  scena.add(chiave);
  const controluce = new DirectionalLight(0xffd9a0, 0.25);
  controluce.position.set(300, -80, -260);
  scena.add(controluce);
  const filamento = new PointLight(0xffc062, 0, 420, 1.4);
  filamento.position.set(0, 20, 40);
  scena.add(filamento);

  function misura() {
    const r = contenitore.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, tocco ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fov = (camera.fov * Math.PI) / 180;
    const perAltezza = (altezza * 0.56) / Math.tan(fov / 2);
    const perLarghezza = (altezza * 0.56 * 0.6 * 1.25) / (Math.tan(fov / 2) * camera.aspect);
    camera.position.set(0, 0, Math.max(perAltezza, perLarghezza));
    camera.updateProjectionMatrix();
  }
  misura();
  const ro = new ResizeObserver(misura);
  ro.observe(contenitore);

  // puntatore e giroscopio
  let bersaglioX = 0, bersaglioY = 0, x = 0, y = 0;
  let ultimaAttivita = performance.now(); // l'oscillazione a riposo dura pochi secondi, poi il ciclo si ferma (batteria)
  const attivita = (nx, ny) => {
    if (Math.abs(nx - bersaglioX) + Math.abs(ny - bersaglioY) < 0.004) return; // un sensore che trema non conta
    bersaglioX = nx; bersaglioY = ny;
    ultimaAttivita = performance.now(); parti();
  };
  addEventListener('pointermove', (e) => {
    attivita((e.clientY / innerHeight - 0.5) * 0.4, (e.clientX / innerWidth - 0.5) * 0.9);
  }, { passive: true });
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      attivita(Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 45)) * 0.25, Math.max(-1, Math.min(1, e.gamma / 45)) * 0.45);
    }, { passive: true });
  }

  // API per la miccia dell'intro (effetti.js): punto della scanalatura sullo schermo e riempimento del tubo
  const v3 = new Vector3();
  window.__lampada3d = {
    punta(v) {
      perno.updateMatrixWorld(true);
      elica.getPoint(Math.max(0, Math.min(1, v)), v3);
      logo.localToWorld(v3);
      v3.project(camera);
      const r = contenitore.getBoundingClientRect();
      return { x: r.left + ((v3.x + 1) / 2) * r.width, y: r.top + ((1 - v3.y) / 2) * r.height };
    },
    riempi(v) { filoGeo.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, v)) * NSEG) * 8 * 6); },
  };
  let fermo = 0; // durante l'intro la lampadina sta ferma, così il filo combacia con la scanalatura

  // trascinamento con dito o mouse: ruota e poi torna a posto con un po' di inerzia
  let trascina = false, ultimoX = 0, vel = 0, extra = 0;
  canvas.addEventListener('pointerdown', (e) => { trascina = true; ultimoX = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); ultimaAttivita = performance.now(); parti(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!trascina) return;
    vel = (e.clientX - ultimoX) * 0.012; extra += vel; ultimoX = e.clientX; ultimaAttivita = performance.now();
  });
  const fine = () => { trascina = false; ultimaAttivita = performance.now(); };
  canvas.addEventListener('pointerup', fine);
  canvas.addEventListener('pointercancel', fine);

  // accensione: qualche sfarfallio e poi stabile
  const sfarfallio = [[0, 0], [0.18, 0.9], [0.3, 0.1], [0.42, 1.0], [0.52, 0.25], [0.66, 1.0], [0.78, 0.7], [1.2, 1.2]];
  const intensita = (t) => {
    for (let k = 1; k < sfarfallio.length; k++) {
      if (t < sfarfallio[k][0]) {
        const [t0, v0] = sfarfallio[k - 1], [t1, v1] = sfarfallio[k];
        return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
      }
    }
    return 1.2;
  };

  // la lampadina resta spenta finché la miccia non la accende (evento 'lampada-accendi')
  let accesa = !!window.__lampadaAccesa, tAcc = performance.now();
  addEventListener('lampada-accendi', () => { accesa = true; tAcc = performance.now(); ultimaAttivita = tAcc; parti(); });
  setTimeout(() => { if (!accesa) { accesa = true; tAcc = performance.now(); ultimaAttivita = tAcc; parti(); } }, 9000);

  let visibile = true, attivo = false, inizio = 0, primo = true;
  let ultimo = 0, ultimoOsc = 0, osc = 1; // osc: ampiezza dell'oscillazione a riposo (1 = piena, 0 = ferma)
  const OSC_DURATA = 6000;
  const ciclo = (ora) => {
    if (!visibile || document.hidden) { attivo = false; return; }
    if (tocco && ora - ultimo < 32) { requestAnimationFrame(ciclo); return; } // ~30 fps su telefono
    ultimo = ora;
    if (!inizio) inizio = ora;
    if (window.__introAttiva || !accesa) ultimaAttivita = ora;
    osc += ((ora - ultimaAttivita < OSC_DURATA ? 1 : 0) - osc) * (1 - Math.exp(-Math.min(0.1, (ora - (ultimoOsc || ora)) / 1000) * 3)); ultimoOsc = ora; // a riposo l'oscillazione si smorza piano
    const t = (ora - inizio) / 1000;
    x += (bersaglioX - x) * 0.06;
    y += (bersaglioY - y) * 0.06;
    if (!trascina) { extra += vel; vel *= 0.94; extra *= 0.985; }
    fermo += ((window.__introAttiva ? 1 : 0) - fermo) * 0.12;
    perno.rotation.y = (y + extra + Math.sin(t * 0.55) * 0.32 * osc) * (1 - fermo);
    perno.rotation.x = (x + Math.sin(t * 0.4 + 1) * 0.06 * osc) * (1 - fermo);
    const e = accesa ? intensita((ora - tAcc) / 1000) : 0;
    const k = 0.3 + 0.7 * Math.min(1, e); // spenta: luci ridotte
    ambiente.intensity = 0.12 * k; chiave.intensity = 0.55 * k; controluce.intensity = 0.25 * k; scena.environmentIntensity = 0.3 * k;
    materialiLuce.forEach((m) => { m.emissiveIntensity = e * 0.35; });
    vetroMat.emissiveIntensity = Math.min(0.72, 0.05 + e * 0.6);
    filamento.intensity = e * 3500;
    renderer.render(scena, camera);
    if (primo) {
      primo = false;
      contenitore.dataset.acceso = 'si';
      document.documentElement.classList.remove('lamp-attesa');
      dispatchEvent(new Event('lampada-pronta'));
    }
    // tutto fermo e luce stabile: il ciclo si ferma finché non succede qualcosa (puntatore, sensore, scroll, accensione)
    const fermoDel = !trascina && osc < 0.003 && accesa && (ora - tAcc) > 1500 && !window.__introAttiva && fermo < 0.002
      && Math.abs(bersaglioX - x) + Math.abs(bersaglioY - y) < 2e-4 && Math.abs(vel) < 1e-4 && Math.abs(extra) < 1e-3;
    if (fermoDel) { attivo = false; return; }
    requestAnimationFrame(ciclo);
  };
  const parti = () => { if (!attivo && visibile && !document.hidden) { attivo = true; requestAnimationFrame(ciclo); } };
  new IntersectionObserver((v) => { visibile = v[0].isIntersecting; if (visibile) parti(); }).observe(contenitore);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) parti(); });
  parti();
}
