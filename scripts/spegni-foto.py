"""Crea la versione "luci spente" di una foto di lavoro, per l'effetto manopola.

Idea (fisica della luce, non un filtro): in luce lineare la foto è
    foto = riflettanza x illuminazione_delle_lampade (+ un po' di luce ambiente).
Stimo l'illuminazione con un filtro guidato (morbido ma che rispetta i bordi),
la divido via e tengo solo la riflettanza dei materiali, poi la "illumino"
con una luce ambiente debole e fredda (sera, lampade spente).
Le parti che emettono luce (vetri, strip, faretti) si spengono: diventano
del colore del materiale, non più bianche.

Per ogni foto crea in public/images/lavori/:
  <slug>-spenta.webp / -spenta-640.webp    la stanza a luci spente
  <slug>-lampade.webp / -lampade-640.webp  solo le lampade (alfa), si accendono prima della stanza

Uso: python3 scripts/spegni-foto.py <slug> [<slug> ...]
"""
import sys, cv2, numpy as np

def srgb_a_lin(x): return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def lin_a_srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)

def filtro_guidato(I, p, r, eps):
    m = lambda x: cv2.boxFilter(x, -1, (r, r))
    mI, mp = m(I), m(p)
    a = (m(I * p) - mI * mp) / (m(I * I) - mI * mI + eps)
    b = mp - a * mI
    return m(a) * I + m(b)

def spegni(src, ambiente=0.05, tinta=(0.82, 0.92, 1.12), raggio=0.09, emettitori=0.9):
    img = cv2.imread(src, cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32) / 255
    lin = srgb_a_lin(img)
    L = lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    logL = np.log(L + 1e-3)
    r = max(9, int(raggio * max(L.shape)) | 1)
    illum = np.exp(filtro_guidato(logL, logL, r, 0.6)) # illuminazione stimata
    illum = cv2.GaussianBlur(illum, (0, 0), r / 6)
    R = L / np.maximum(illum, 1e-3) * 0.5            # riflettanza relativa (0.5 = "media")
    # emettitori: molto più chiari di ciò che li circonda (non solo chiari: un tavolo bianco
    # sotto la lampada è chiaro ma è una superficie). Diventano vetro/alluminio spento.
    em = np.clip((R - 1.0) / 0.8, 0, 1) * np.clip((L - 0.35) / 0.3, 0, 1)
    em = cv2.GaussianBlur(cv2.dilate(em, np.ones((3, 3), np.uint8)), (0, 0), 1.5)
    R = R / (1 + R / 0.9)                            # comprime i riflessi
    R = R * (1 - em) + emettitori * 0.25 * em
    # nuova luce: debole, fredda, con un leggero gradiente dall'alto (resti di luce dalla stanza)
    h = L.shape[0]
    grad = (0.85 + 0.3 * (1 - np.linspace(0, 1, h)))[:, None]
    off_L = R * ambiente * grad
    sat = 0.55                                        # al buio i colori si spengono
    crom = lin / np.maximum(L, 1e-4)[..., None]
    crom = 1 + (crom - 1) * sat
    off = off_L[..., None] * crom * np.array(tinta, np.float32)
    # maschera delle lampade: gli emettitori più un piccolo alone attorno (la luce sul vetro, sul soffitto vicino)
    lamp = np.maximum(em, cv2.GaussianBlur(em, (0, 0), max(3, r / 14)) * 1.6)
    return lin_a_srgb(off), np.clip(lamp, 0, 1), img

def salva(slug):
    off, lamp, on = spegni(f'public/images/lavori/{slug}.jpg')
    bgr = lambda x: (np.clip(x[:, :, ::-1], 0, 1) * 255 + 0.5).astype(np.uint8)
    lampade = np.dstack([bgr(on), (lamp * 255 + 0.5).astype(np.uint8)])
    for suff, imm in (('spenta', bgr(off)), ('lampade', lampade)):
        for w, nome in ((None, f'{slug}-{suff}.webp'), (640, f'{slug}-{suff}-640.webp')):
            x = imm if w is None else cv2.resize(imm, (w, round(imm.shape[0] * w / imm.shape[1])), interpolation=cv2.INTER_AREA)
            cv2.imwrite(f'public/images/lavori/{nome}', x, [cv2.IMWRITE_WEBP_QUALITY, 80])
            print(nome)

if __name__ == '__main__':
    for slug in sys.argv[1:]:
        salva(slug)
