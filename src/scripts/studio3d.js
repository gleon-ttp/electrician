// Studio 3D condiviso da lampadina e manopole: UN SOLO contesto WebGL per tutta la pagina.
// Il renderer sta fuori schermo; ogni oggetto si fa disegnare e il risultato viene copiato nel suo canvas 2D.
// Così a contesto perso (telefono che libera memoria) resta comunque visibile l'ultima immagine.
import {
  WebGLRenderer, Scene, Mesh, MeshBasicMaterial, PlaneGeometry, BoxGeometry, BackSide, DoubleSide,
  PMREMGenerator, BufferGeometry, Float32BufferAttribute, SRGBColorSpace, ACESFilmicToneMapping, PCFShadowMap, Color,
} from 'three';

let condiviso = null;

export function studio() {
  if (condiviso) return condiviso;
  const tela = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setPixelRatio(1);
  renderer.setScissorTest(true);
  renderer.autoClear = false;
  let W = 0, H = 0;
  const s = { renderer, vivo: true, allaPerdita: [] };

  tela.addEventListener('webglcontextlost', () => { s.vivo = false; s.allaPerdita.forEach((f) => f()); });

  /** Disegna `scena` e copia il risultato in `ctx` (canvas 2D di w × h pixel reali). */
  s.disegna = (scena, camera, ctx, w, h) => {
    if (!s.vivo) return;
    if (w > W || h > H) { W = Math.max(W, w); H = Math.max(H, h); renderer.setSize(W, H, false); } // cresce e basta: niente riallocazioni a ogni passaggio
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.setClearColor(0x000000, 1); // vale solo per il passaggio di trasmissione del vetro (dietro al vetro: buio)
    renderer.render(scena, camera);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(tela, 0, H - h, w, h, 0, 0, w, h);
  };

  /** Mappa d'ambiente da pannelli luminosi: [larghezza, altezza, [x, y, z], colore, intensità]. */
  s.ambiente = (fondo, pannelli) => {
    const sc = new Scene();
    sc.add(new Mesh(new BoxGeometry(60, 60, 60), new MeshBasicMaterial({ color: fondo, side: BackSide })));
    for (const [w, h, pos, colore, forza] of pannelli) {
      const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colore).multiplyScalar(forza), side: DoubleSide }));
      m.position.set(...pos); m.lookAt(0, 0, 0); sc.add(m);
    }
    const gen = new PMREMGenerator(renderer);
    // il generatore disegna su bersagli suoi: qui servono la sua pulizia e nessun ritaglio
    renderer.setScissorTest(false); renderer.autoClear = true;
    const t = gen.fromScene(sc, 0.012, 0.1, 100).texture;
    renderer.autoClear = false; renderer.setScissorTest(true);
    gen.dispose();
    return t;
  };

  condiviso = s;
  return s;
}

/** Superficie parametrica chiusa in u: f(u, v) → [x, y, z], con u e v tra 0 e 1. Normali senza cucitura. */
export function superficie(nu, nv, f, { chiusa = true } = {}) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  const r = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * r + i; idx.push(a, a + 1, a + r, a + 1, a + r + 1, a + r); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (chiusa) {
    const n = g.attributes.normal;
    for (let j = 0; j <= nv; j++) {
      const a = j * r, b = a + nu;
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
  }
  return g;
}

/** Solido di rivoluzione attorno a Y da un profilo [[raggio, y], ...] percorso dall'alto verso il basso. */
export function tornito(profilo, nu = 72) {
  return superficie(nu, profilo.length - 1, (u, v) => {
    const [r, y] = profilo[Math.round(v * (profilo.length - 1))], a = -u * Math.PI * 2;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
}
