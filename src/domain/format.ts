// Écriture et lecture des nombres à la française. Pas de `toLocaleString` :
// le résultat doit être le même sur le téléphone et dans les tests.

/** « 2,49 » ou « 2.49 » → 2.49. Vide, négatif ou autre chose qu'un nombre → `null`. */
export function lireDecimal(texte: string): number | null {
  const t = texte.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Deux décimales au plus, virgule française, sans zéros inutiles. */
export function fmtNombre(n: number): string {
  return String(Math.round(n * 100) / 100).replace('.', ',');
}

export function fmtEuro(n: number): string {
  return `${n.toFixed(2).replace('.', ',')} €`;
}

export function fmtQuantite(q: number, unite: 'g' | 'ml' | 'piece'): string {
  if (unite === 'piece') return `${fmtNombre(q)} ${q > 1 ? 'pièces' : 'pièce'}`;
  const [petit, grand] = unite === 'g' ? ['g', 'kg'] : ['ml', 'l'];
  if (q >= 1000) return `${fmtNombre(Math.round(q / 100) / 10)} ${grand}`;
  return `${Math.round(q)} ${petit}`;
}

/** Secondes → « 12:40 », ou « 1:02:05 » au-delà d'une heure. */
export function fmtChrono(secondes: number): string {
  const s = Math.max(0, Math.round(secondes));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Secondes restantes avant `fin`. Le minuteur se cale sur une heure de fin, il ne décompte pas. */
export function restant(fin: number, maintenant: number): number {
  return Math.max(0, Math.ceil((fin - maintenant) / 1000));
}

/** « 1 h 10 » ou « 35 min ». */
export function fmtDuree(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  const reste = m % 60;
  return reste === 0 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 60)} h ${String(reste).padStart(2, '0')}`;
}
