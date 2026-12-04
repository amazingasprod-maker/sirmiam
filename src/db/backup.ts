import { REGLAGES_DEFAUT, type EtatCourses, type Ingredient, type Plat, type Prix, type Reglages, type SeanceCuisine, type Semaine } from '../domain/types';
import { INGREDIENTS } from './ingredients';
import { PLATS } from './plats';
import { db, type MiamDB } from './schema';

export const FORMAT = 'sir-miam';
export const VERSION_SAUVEGARDE = 1;

export interface Sauvegarde {
  format: typeof FORMAT;
  version: number;
  exporteLe: number;
  plats: Plat[];
  ingredients: Ingredient[];
  semaines: Semaine[];
  courses: EtatCourses[];
  prix: Prix[];
  seances: SeanceCuisine[];
  /** photos en base64, pour tenir dans un fichier texte */
  photos: { id: string; type: string; base64: string }[];
  reglages: Reglages;
}

function versBase64(octets: ArrayBuffer): string {
  const vue = new Uint8Array(octets);
  let binaire = '';
  for (let i = 0; i < vue.length; i += 0x8000) binaire += String.fromCharCode(...vue.subarray(i, i + 0x8000));
  return btoa(binaire);
}

function depuisBase64(texte: string): ArrayBuffer {
  const binaire = atob(texte);
  const vue = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) vue[i] = binaire.charCodeAt(i);
  return vue.buffer;
}

export async function exporter(base: MiamDB = db, now: number = Date.now()): Promise<Sauvegarde> {
  const [plats, ingredients, semaines, courses, prix, seances, photos, reglages] = await Promise.all([
    base.plats.toArray(),
    base.ingredients.toArray(),
    base.semaines.toArray(),
    base.courses.toArray(),
    base.prix.toArray(),
    base.seances.toArray(),
    base.photos.toArray(),
    base.reglages.get('app'),
  ]);
  return {
    format: FORMAT,
    version: VERSION_SAUVEGARDE,
    exporteLe: now,
    plats,
    ingredients,
    semaines,
    courses,
    prix,
    seances,
    photos: photos.map((p) => ({ id: p.id, type: p.type, base64: versBase64(p.octets) })),
    reglages: { ...REGLAGES_DEFAUT, ...(reglages ?? {}) },
  };
}

export class SauvegardeInvalide extends Error {}

function estObjet(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

const liste = (x: unknown, ok: (e: Record<string, unknown>) => boolean): boolean => Array.isArray(x) && x.every((e) => estObjet(e) && ok(e));

/** Vérifie la forme d'un fichier avant d'écraser quoi que ce soit. */
export function valider(brut: unknown): Sauvegarde {
  if (!estObjet(brut) || brut.format !== FORMAT) {
    throw new SauvegardeInvalide("Ce fichier n'est pas une sauvegarde Sir Miam.");
  }
  if (typeof brut.version !== 'number' || brut.version > VERSION_SAUVEGARDE) {
    throw new SauvegardeInvalide("Cette sauvegarde vient d'une version plus récente de l'application. Mets l'app à jour puis réessaie.");
  }
  const formeOk =
    liste(brut.plats, (p) => typeof p.id === 'string' && typeof p.nom === 'string' && Array.isArray(p.ingredients) && Array.isArray(p.etapes)) &&
    liste(brut.ingredients, (i) => typeof i.id === 'string' && typeof i.nom === 'string' && typeof i.unite === 'string') &&
    liste(brut.semaines, (s) => typeof s.id === 'string' && Array.isArray(s.repas) && estObjet(s.collation) && typeof s.facteur === 'number') &&
    liste(brut.courses, (c) => typeof c.semaineId === 'string' && Array.isArray(c.pris) && Array.isArray(c.dejaLa) && Array.isArray(c.libres)) &&
    liste(brut.prix, (p) => typeof p.ingredientId === 'string' && typeof p.prix === 'number' && typeof p.quantite === 'number') &&
    liste(brut.seances, (s) => typeof s.lot === 'string' && Array.isArray(s.faites)) &&
    liste(brut.photos, (p) => typeof p.id === 'string' && typeof p.type === 'string' && typeof p.base64 === 'string');
  if (!formeOk) {
    throw new SauvegardeInvalide("Le fichier est abîmé ou incomplet : rien n'a été modifié.");
  }
  return {
    format: FORMAT,
    version: brut.version,
    exporteLe: typeof brut.exporteLe === 'number' ? brut.exporteLe : 0,
    plats: brut.plats as Plat[],
    ingredients: brut.ingredients as Ingredient[],
    semaines: brut.semaines as Semaine[],
    courses: brut.courses as EtatCourses[],
    prix: brut.prix as Prix[],
    seances: brut.seances as SeanceCuisine[],
    photos: brut.photos as Sauvegarde['photos'],
    reglages: { ...REGLAGES_DEFAUT, ...(estObjet(brut.reglages) ? (brut.reglages as Partial<Reglages>) : {}), id: 'app' },
  };
}

const tables = (base: MiamDB) => [base.plats, base.ingredients, base.semaines, base.courses, base.prix, base.seances, base.photos, base.reglages];

/** Remplace tout le contenu par celui de la sauvegarde, en une seule transaction. */
export async function importer(brut: unknown, base: MiamDB = db): Promise<Sauvegarde> {
  const s = valider(brut);
  const photos = s.photos.map((p) => ({ id: p.id, type: p.type, octets: depuisBase64(p.base64) }));
  await base.transaction('rw', tables(base), async () => {
    await Promise.all(tables(base).map((t) => t.clear()));
    await base.plats.bulkAdd(s.plats);
    await base.ingredients.bulkAdd(s.ingredients);
    await base.semaines.bulkAdd(s.semaines);
    await base.courses.bulkAdd(s.courses);
    await base.prix.bulkAdd(s.prix);
    await base.seances.bulkAdd(s.seances);
    await base.photos.bulkAdd(photos);
    await base.reglages.put(s.reglages);
  });
  return s;
}

export function nomDeFichier(now: number = Date.now()): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `sir-miam-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

/** Efface tout et remet le catalogue de départ. En transaction : les écrans ouverts se mettent à jour seuls. */
export async function toutEffacer(base: MiamDB = db): Promise<void> {
  await base.transaction('rw', tables(base), async () => {
    await Promise.all(tables(base).map((t) => t.clear()));
    await base.ingredients.bulkAdd(INGREDIENTS);
    await base.plats.bulkAdd(PLATS);
    await base.reglages.put(REGLAGES_DEFAUT);
  });
}
