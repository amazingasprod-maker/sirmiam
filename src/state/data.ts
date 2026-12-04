import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { aujourdhui } from '../domain/dates';
import { REGLAGES_DEFAUT, type EtatCourses, type Ingredient, type Moment, type Plat, type Prix, type Reglages, type SeanceCuisine, type Semaine } from '../domain/types';

// Lectures réactives : l'écran se met à jour tout seul quand la base change.
// `undefined` = pas encore lu (quelques millisecondes au démarrage).

export function usePlats(): Plat[] | undefined {
  return useLiveQuery(() => db.plats.toArray(), []);
}

export function useIngredients(): Map<string, Ingredient> | undefined {
  const liste = useLiveQuery(() => db.ingredients.toArray(), []);
  return useMemo(() => (liste ? new Map(liste.map((i) => [i.id, i])) : undefined), [liste]);
}

export function useSemaines(): Semaine[] | undefined {
  return useLiveQuery(() => db.semaines.toArray(), []);
}

export function useReglages(): Reglages {
  return useLiveQuery(async () => ({ ...REGLAGES_DEFAUT, ...((await db.reglages.get('app')) ?? {}) }), []) ?? REGLAGES_DEFAUT;
}

export const ETAT_VIDE = (semaineId: string): EtatCourses => ({ semaineId, pris: [], dejaLa: [], libres: [] });

export function useEtatCourses(semaineId: string | undefined): EtatCourses | undefined {
  return useLiveQuery(async () => (semaineId ? ((await db.courses.get(semaineId)) ?? ETAT_VIDE(semaineId)) : undefined), [semaineId]);
}

export function usePrix(): Map<string, Prix> | undefined {
  const liste = useLiveQuery(() => db.prix.toArray(), []);
  return useMemo(() => (liste ? new Map(liste.map((p) => [p.ingredientId, p])) : undefined), [liste]);
}

export function useSeances(): SeanceCuisine[] | undefined {
  return useLiveQuery(() => db.seances.toArray(), []);
}

/** Adresse d'une photo : fichier livré avec l'app, ou photo prise par l'utilisateur (`photo:<id>`). */
export function usePhotoUrl(photo: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photo) {
      setUrl(null);
      return;
    }
    if (!photo.startsWith('photo:')) {
      setUrl(`${import.meta.env.BASE_URL}${photo}`);
      return;
    }
    let annule = false;
    let cree: string | null = null;
    void db.photos.get(photo.slice(6)).then((p) => {
      if (annule || !p) return;
      cree = URL.createObjectURL(new Blob([p.octets], { type: p.type }));
      setUrl(cree);
    });
    return () => {
      annule = true;
      if (cree) URL.revokeObjectURL(cree);
    };
  }, [photo]);
  return url;
}

/** Date du jour, remise à jour quand l'app revient au premier plan et chaque minute. */
export function useAujourdhui(): string {
  const [jour, setJour] = useState(() => aujourdhui());
  useEffect(() => {
    const maj = () => setJour(aujourdhui());
    const id = window.setInterval(maj, 60_000);
    document.addEventListener('visibilitychange', maj);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', maj);
    };
  }, []);
  return jour;
}

/** Le moment de la journée selon l'heure : matin avant 11 h, midi avant 16 h, soir ensuite. */
export function momentDuJour(d: Date = new Date()): Moment {
  const h = d.getHours();
  return h < 11 ? 'matin' : h < 16 ? 'midi' : 'soir';
}
