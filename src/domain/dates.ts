// Dates en chaînes `AAAA-MM-JJ`. Tout le calcul passe par l'UTC : pas de
// surprise au changement d'heure.

const JOUR_MS = 86_400_000;

function versUTC(iso: string): number {
  const [a, m, j] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, j);
}

function versISO(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function ajouterJours(iso: string, n: number): string {
  return versISO(versUTC(iso) + n * JOUR_MS);
}

/** Nombre de jours de `a` à `b` (positif si `b` est après). */
export function ecartJours(a: string, b: string): number {
  return Math.round((versUTC(b) - versUTC(a)) / JOUR_MS);
}

/** Lundi = 0, dimanche = 6. */
export function jourSemaine(iso: string): number {
  return (new Date(versUTC(iso)).getUTCDay() + 6) % 7;
}

export function lundiDe(iso: string): string {
  return ajouterJours(iso, -jourSemaine(iso));
}

/** Date du jour, à l'heure du téléphone. */
export function aujourdhui(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const j = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${j}`;
}

/** Numéro de semaine ISO (la semaine 1 contient le 4 janvier). */
export function numeroSemaine(iso: string): number {
  const jeudi = versUTC(ajouterJours(lundiDe(iso), 3));
  const an = new Date(jeudi).getUTCFullYear();
  const premierJeudi = versUTC(ajouterJours(lundiDe(`${an}-01-04`), 3));
  return 1 + Math.round((jeudi - premierJeudi) / (7 * JOUR_MS));
}

export const JOURS_COURTS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function numeroJour(iso: string): number {
  return Number(iso.slice(8, 10));
}

/** « mer 9 déc. » */
export function libelleJour(iso: string): string {
  return `${JOURS_COURTS[jourSemaine(iso)]} ${numeroJour(iso)} ${MOIS_COURTS[Number(iso.slice(5, 7)) - 1]}`;
}

/** « 7 au 13 déc. » */
export function libelleSemaine(lundi: string): string {
  const dim = ajouterJours(lundi, 6);
  const moisL = MOIS_COURTS[Number(lundi.slice(5, 7)) - 1];
  const moisD = MOIS_COURTS[Number(dim.slice(5, 7)) - 1];
  return moisL === moisD ? `${numeroJour(lundi)} au ${numeroJour(dim)} ${moisD}` : `${numeroJour(lundi)} ${moisL} au ${numeroJour(dim)} ${moisD}`;
}
