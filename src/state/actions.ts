// Toutes les écritures dans la base. Les écrans n'écrivent jamais directement.
import { db, lireReglages, type Photo } from '../db/schema';
import { aujourdhui } from '../domain/dates';
import { dernierUsage, genererSemaine, oublierLotsManques, remplacerPlat } from '../domain/semaine';
import type { EtatCourses, Moment, Plat, Repas, SeanceCuisine, Semaine } from '../domain/types';
import { ETAT_VIDE } from './data';

/** Génère (ou régénère) la semaine qui commence ce lundi. Les plats de la semaine remplacée passent en fin de rotation. */
export async function creerSemaine(lundi: string): Promise<void> {
  const [plats, ingredients, reglages, semaines, seances] = await Promise.all([db.plats.toArray(), db.ingredients.toArray(), lireReglages(), db.semaines.toArray(), db.seances.toArray()]);
  const semaine = genererSemaine({
    lundi,
    plats,
    ing: new Map(ingredients.map((i) => [i.id, i])),
    reglages,
    dernierUsage: dernierUsage(semaines),
    maintenant: Date.now(),
  });
  await db.semaines.put(oublierLotsManques(semaine, aujourdhui(), seances));
}

async function majSemaine(id: string, f: (s: Semaine) => Semaine): Promise<void> {
  await db.transaction('rw', db.semaines, async () => {
    const s = await db.semaines.get(id);
    if (s) await db.semaines.put(f(s));
  });
}

export function marquerMange(semaineId: string, jour: string, moment: Moment, mange: boolean): Promise<void> {
  return majSemaine(semaineId, (s) => ({ ...s, repas: s.repas.map((r) => (r.jour === jour && r.moment === moment ? { ...r, mange } : r)) }));
}

export function changerPlat(semaineId: string, repas: Repas, nouveau: Plat): Promise<void> {
  return majSemaine(semaineId, (s) => remplacerPlat(s, repas, nouveau));
}

/** Une collation par jour au plus : toucher une deuxième fois l'annule. */
export function basculerCollation(semaineId: string, jour: string): Promise<void> {
  return majSemaine(semaineId, (s) => {
    const prises = s.collation.prises.includes(jour) ? s.collation.prises.filter((j) => j !== jour) : [...s.collation.prises, jour];
    return { ...s, collation: { ...s.collation, prises } };
  });
}

async function majCourses(semaineId: string, f: (e: EtatCourses) => EtatCourses): Promise<void> {
  await db.transaction('rw', db.courses, async () => {
    await db.courses.put(f((await db.courses.get(semaineId)) ?? ETAT_VIDE(semaineId)));
  });
}

const basculer = (liste: string[], id: string) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id]);

export function basculerPris(semaineId: string, ingredientId: string): Promise<void> {
  return majCourses(semaineId, (e) => ({ ...e, pris: basculer(e.pris, ingredientId) }));
}

export function basculerDejaLa(semaineId: string, ingredientId: string): Promise<void> {
  return majCourses(semaineId, (e) => ({ ...e, dejaLa: basculer(e.dejaLa, ingredientId) }));
}

/** Ajoute un ou plusieurs articles libres d'un coup (liste collée : un article par ligne). */
export function ajouterLibres(semaineId: string, noms: string[]): Promise<void> {
  const propres = noms.map((n) => n.replace(/^[\s☐▢□•*·-]+/, '').trim().slice(0, 60)).filter(Boolean);
  if (!propres.length) return Promise.resolve();
  const t = Date.now();
  return majCourses(semaineId, (e) => ({ ...e, libres: [...e.libres, ...propres.map((nom, i) => ({ id: `l-${t}-${i}`, nom, pris: false }))] }));
}

export function ajouterLibre(semaineId: string, nom: string): Promise<void> {
  return ajouterLibres(semaineId, [nom]);
}

export function basculerLibre(semaineId: string, id: string): Promise<void> {
  return majCourses(semaineId, (e) => ({ ...e, libres: e.libres.map((l) => (l.id === id ? { ...l, pris: !l.pris } : l)) }));
}

export function supprimerLibre(semaineId: string, id: string): Promise<void> {
  return majCourses(semaineId, (e) => ({ ...e, libres: e.libres.filter((l) => l.id !== id) }));
}

export async function enregistrerPrix(ingredientId: string, prix: number, quantite: number): Promise<void> {
  await db.prix.put({ ingredientId, prix, quantite, date: Date.now() });
}

export async function supprimerPrix(ingredientId: string): Promise<void> {
  await db.prix.delete(ingredientId);
}

const SEANCE_VIDE = (lot: string): SeanceCuisine => ({ lot, faites: [], minuteur: null, terminee: null });

async function majSeance(lot: string, f: (s: SeanceCuisine) => SeanceCuisine): Promise<void> {
  await db.transaction('rw', db.seances, async () => {
    await db.seances.put(f((await db.seances.get(lot)) ?? SEANCE_VIDE(lot)));
  });
}

export function basculerEtape(lot: string, index: number): Promise<void> {
  return majSeance(lot, (s) => ({
    ...s,
    faites: s.faites.includes(index) ? s.faites.filter((i) => i !== index) : [...s.faites, index],
    minuteur: s.minuteur?.etape === index ? null : s.minuteur,
  }));
}

/** Le minuteur garde une heure de fin : il survit à la fermeture de l'app. */
export function lancerMinuteur(lot: string, etape: number, minutes: number): Promise<void> {
  return majSeance(lot, (s) => ({ ...s, minuteur: { etape, fin: Date.now() + minutes * 60_000 } }));
}

export function arreterMinuteur(lot: string): Promise<void> {
  return majSeance(lot, (s) => ({ ...s, minuteur: null }));
}

export function terminerSeance(lot: string, terminee: boolean): Promise<void> {
  return majSeance(lot, (s) => ({ ...s, minuteur: null, terminee: terminee ? Date.now() : null }));
}

export async function enregistrerPlat(plat: Plat, photo?: Omit<Photo, 'id'>): Promise<void> {
  await db.transaction('rw', db.plats, db.photos, async () => {
    if (photo) {
      await db.photos.put({ id: plat.id, ...photo });
      await db.plats.put({ ...plat, photo: `photo:${plat.id}` });
    } else {
      await db.plats.put(plat);
    }
  });
}

export async function retirerPlat(id: string, retire: boolean): Promise<void> {
  await db.plats.update(id, { retire });
}
