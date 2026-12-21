export const MARCATORE = '[DA CONFERMARE]';

/** True se il valore è un testo utilizzabile (non vuoto, senza segnaposto). */
export function ok(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== '' && !v.includes(MARCATORE);
}

/** Toglie le frasi che contengono il segnaposto. Restituisce '' se non resta nulla. */
export function pulisci(v: string | undefined): string {
  if (!v) return '';
  return v
    .split(/(?<=[.!?])\s+/)
    .filter((f) => !f.includes(MARCATORE))
    .join(' ')
    .trim();
}

/** Numero senza spazi né simboli per wa.me */
export function soloCifre(tel: string): string {
  return tel.replace(/\D/g, '');
}

/** Percorso che rispetta `base` (es. GitHub Pages sotto /electrician/). Esempio: percorso('/images/x.jpg') */
export function percorso(p: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${p}`;
}

/** Divide un titolo in "inizio" e ultima parola, per dare l'accento di colore all'ultima. */
export function accentoUltima(t: string): { inizio: string; ultima: string } {
  const i = t.lastIndexOf(' ');
  return i < 0 ? { inizio: '', ultima: t } : { inizio: t.slice(0, i), ultima: t.slice(i + 1) };
}
