import Dexie, { type Table } from 'dexie';
import { REGLAGES_DEFAUT, type EtatCourses, type Ingredient, type Plat, type Prix, type Reglages, type SeanceCuisine, type Semaine } from '../domain/types';
import { INGREDIENTS } from './ingredients';
import { PLATS } from './plats';

/** Photo prise par l'utilisateur. En octets et non en Blob : la copie est fiable sur tous les navigateurs. */
export interface Photo {
  id: string;
  type: string;
  octets: ArrayBuffer;
}

export class MiamDB extends Dexie {
  plats!: Table<Plat, string>;
  ingredients!: Table<Ingredient, string>;
  semaines!: Table<Semaine, string>;
  courses!: Table<EtatCourses, string>;
  prix!: Table<Prix, string>;
  seances!: Table<SeanceCuisine, string>;
  photos!: Table<Photo, string>;
  reglages!: Table<Reglages, string>;

  constructor(nom = 'sir-miam') {
    super(nom);
    this.version(1).stores({
      plats: 'id',
      ingredients: 'id',
      semaines: 'id',
      courses: 'semaineId',
      prix: 'ingredientId',
      seances: 'lot',
      photos: 'id',
      reglages: 'id',
    });
    // première ouverture : catalogue de départ et réglages
    this.on('populate', (tx) => {
      tx.table('ingredients').bulkAdd(INGREDIENTS);
      tx.table('plats').bulkAdd(PLATS);
      tx.table('reglages').add(REGLAGES_DEFAUT);
    });
  }
}

export const db = new MiamDB();

/**
 * Met le catalogue de départ à jour après une nouvelle version de l'app :
 * ajoute les plats et ingrédients nouveaux, rafraîchit ceux de départ, sans
 * toucher aux plats de l'utilisateur ni à ses plats retirés. Renvoie le nombre d'ajouts.
 */
export async function completerCatalogue(base: MiamDB = db): Promise<number> {
  let ajouts = 0;
  await base.transaction('rw', base.plats, base.ingredients, async () => {
    const plats = new Map((await base.plats.toArray()).map((p) => [p.id, p]));
    const ingredients = new Map((await base.ingredients.toArray()).map((i) => [i.id, i]));
    for (const i of INGREDIENTS) {
      const existant = ingredients.get(i.id);
      if (!existant) ajouts++;
      if (!existant || existant.source !== 'perso') await base.ingredients.put(i);
    }
    for (const p of PLATS) {
      const existant = plats.get(p.id);
      if (!existant) ajouts++;
      if (!existant) await base.plats.put(p);
      else if (!existant.perso) await base.plats.put({ ...p, retire: existant.retire });
    }
  });
  return ajouts;
}

export async function lireReglages(base: MiamDB = db): Promise<Reglages> {
  return { ...REGLAGES_DEFAUT, ...((await base.reglages.get('app')) ?? {}) };
}

export async function majReglages(patch: Partial<Reglages>, base: MiamDB = db): Promise<void> {
  await base.reglages.put({ ...(await lireReglages(base)), ...patch, id: 'app' });
}
