// Petites fabriques pour les tests du domaine : un ingrédient par plat, des
// valeurs rondes, pour que les additions se vérifient de tête.
import type { Exclusion, Ingredient, Plat, Reglages } from '../src/domain/types';
import { REGLAGES_DEFAUT } from '../src/domain/types';

export function ingredient(id: string, prot: number, kcal: number, contient: Exclusion[] = []): Ingredient {
  return { id, nom: id, rayon: 'epicerie', unite: 'g', pour100: { kcal, prot, gluc: 0, lip: 0 }, source: 'test', contient };
}

/** Plat d'un seul ingrédient `i-<id>` de 100 g : ses macros sont celles de l'ingrédient. */
export function plat(id: string, type: Plat['type'], prep: Plat['prep'] = 'lot'): Plat {
  return {
    id,
    nom: id,
    court: id,
    suite: '',
    type,
    prep,
    ingredients: [{ id: `i-${id}`, q: 100 }],
    etapes: prep === 'lot' ? [{ texte: `cuire ${id}`, minutes: 10, appareil: 'plaque', passif: false }] : [],
    photo: null,
    perso: false,
    retire: false,
  };
}

export function catalogue(n: { matin: number; repas: number; collation?: number; minute?: number }) {
  const plats: Plat[] = [];
  for (let i = 1; i <= n.matin; i++) plats.push(plat(`m${i}`, 'matin'));
  for (let i = 1; i <= (n.minute ?? 0); i++) plats.push(plat(`mm${i}`, 'matin', 'minute'));
  for (let i = 1; i <= n.repas; i++) plats.push(plat(`p${i}`, 'repas'));
  for (let i = 1; i <= (n.collation ?? 0); i++) plats.push(plat(`c${i}`, 'collation', 'minute'));
  const ing = new Map<string, Ingredient>(plats.map((p, k) => [`i-${p.id}`, ingredient(`i-${p.id}`, 20 + k, 400)]));
  return { plats, ing };
}

export function reglages(patch: Partial<Reglages> = {}): Reglages {
  return { ...REGLAGES_DEFAUT, ...patch };
}
