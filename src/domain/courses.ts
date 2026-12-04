import { RAYONS, type EtatCourses, type Ingredient, type Plat, type Prix, type Rayon, type Semaine } from './types';

export interface Article {
  ingredientId: string;
  nom: string;
  rayon: Rayon;
  unite: Ingredient['unite'];
  /** quantité à acheter pour la semaine, arrondie au-dessus */
  q: number;
  /** besoin par séance de cuisine (date), ou `minute` pour ce qui ne se cuisine pas en séance */
  parLot: Record<string, number>;
}

const EPSILON = 1e-9; // 150 × 1,1 × 2 vaut 330,00000000000006 en machine

/**
 * La liste de la semaine. Elle n'est jamais stockée : elle se recalcule depuis
 * les repas (au facteur de portion) et les collations prévues (portion fixe).
 */
export function listeCourses(semaine: Semaine, plats: Map<string, Plat>, ing: Map<string, Ingredient>): Article[] {
  const besoins = new Map<string, Record<string, number>>();
  const ajouter = (id: string, q: number, lot: string) => {
    const parLot = besoins.get(id) ?? {};
    parLot[lot] = (parLot[lot] ?? 0) + q;
    besoins.set(id, parLot);
  };
  for (const r of semaine.repas) {
    const plat = r.platId ? plats.get(r.platId) : undefined;
    if (!plat) continue;
    for (const x of plat.ingredients) ajouter(x.id, x.q * semaine.facteur, r.lot ?? 'minute');
  }
  const collation = semaine.collation.platId ? plats.get(semaine.collation.platId) : undefined;
  if (collation) for (const x of collation.ingredients) ajouter(x.id, x.q * semaine.collation.prevues, 'minute');

  const ordre = new Map<string, number>(RAYONS.map((r, i) => [r.id, i]));
  const articles: Article[] = [];
  for (const [id, brut] of besoins) {
    const i = ing.get(id);
    if (!i) continue;
    const parLot = Object.fromEntries(Object.entries(brut).map(([lot, q]) => [lot, Math.round(q * 100) / 100]));
    const total = Object.values(brut).reduce((s, q) => s + q, 0);
    const q = i.unite === 'piece' ? Math.ceil(total - EPSILON) : Math.ceil(total / 10 - EPSILON) * 10;
    articles.push({ ingredientId: id, nom: i.nom, rayon: i.rayon, unite: i.unite, q, parLot });
  }
  return articles.sort((x, y) => (ordre.get(x.rayon) as number) - (ordre.get(y.rayon) as number) || x.nom.localeCompare(y.nom, 'fr'));
}

export interface Estimation {
  /** somme des articles qui ont un prix, en paquets entiers */
  total: number;
  /** articles à acheter dont le prix n'est pas connu : le total ne les compte pas */
  sansPrix: number;
  pris: number;
  nb: number;
}

/** Un article déjà à la maison sort du total et du compte. On paie le paquet entier. */
export function estimation(articles: Article[], prix: Map<string, Prix>, etat: EtatCourses): Estimation {
  const aAcheter = articles.filter((a) => !etat.dejaLa.includes(a.ingredientId));
  let total = 0;
  let sansPrix = 0;
  for (const a of aAcheter) {
    const p = prix.get(a.ingredientId);
    if (!p || p.quantite <= 0) {
      sansPrix++;
      continue;
    }
    total += p.prix * Math.ceil(a.q / p.quantite - EPSILON);
  }
  return {
    total: Math.round(total * 100) / 100,
    sansPrix,
    pris: aAcheter.filter((a) => etat.pris.includes(a.ingredientId)).length + etat.libres.filter((l) => l.pris).length,
    nb: aAcheter.length + etat.libres.length,
  };
}
