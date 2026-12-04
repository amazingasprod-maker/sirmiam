import type { Exclusion, Ingredient, Macros, Plat, Reglages, Repas } from './types';

const arrondi1 = (x: number) => Math.round(x * 10) / 10;

/**
 * Valeurs d'une portion. Un ingrédient inconnu ou sans valeurs compte pour zéro
 * ET rend le résultat `complet: false` : l'écran doit le dire, jamais le cacher.
 */
export function macrosPortion(plat: Plat, ing: Map<string, Ingredient>, facteur = 1): { macros: Macros; complet: boolean } {
  const somme: Macros = { kcal: 0, prot: 0, gluc: 0, lip: 0 };
  let complet = true;
  for (const { id, q } of plat.ingredients) {
    const i = ing.get(id);
    if (!i || !i.pour100 || (i.unite === 'piece' && !i.gParPiece)) {
      complet = false;
      continue;
    }
    const grammes = i.unite === 'piece' ? q * (i.gParPiece as number) : q;
    somme.kcal += (i.pour100.kcal * grammes) / 100;
    somme.prot += (i.pour100.prot * grammes) / 100;
    somme.gluc += (i.pour100.gluc * grammes) / 100;
    somme.lip += (i.pour100.lip * grammes) / 100;
  }
  return {
    macros: { kcal: arrondi1(somme.kcal * facteur), prot: arrondi1(somme.prot * facteur), gluc: arrondi1(somme.gluc * facteur), lip: arrondi1(somme.lip * facteur) },
    complet,
  };
}

export function contientExclusion(plat: Plat, ing: Map<string, Ingredient>, exclusions: Exclusion[]): boolean {
  return plat.ingredients.some(({ id }) => ing.get(id)?.contient.some((e) => exclusions.includes(e)) ?? false);
}

export interface Bilan {
  prot: number;
  kcal: number;
  /** grammes de protéines manquants ; 0 si la cible est atteinte ; `null` sans cible */
  manqueProt: number | null;
  manqueKcal: number | null;
  complet: boolean;
}

/**
 * Total d'un jour : les repas prévus (mangés ou non) au facteur de portion,
 * plus les collations prises ce jour-là, à portion fixe.
 */
export function bilanJour(a: {
  repas: Repas[];
  collations: string[];
  plats: Map<string, Plat>;
  ing: Map<string, Ingredient>;
  facteur: number;
  reglages: Reglages;
}): Bilan {
  let prot = 0;
  let kcal = 0;
  let complet = true;
  const compter = (platId: string, facteur: number) => {
    const plat = a.plats.get(platId);
    if (!plat) {
      complet = false;
      return;
    }
    const m = macrosPortion(plat, a.ing, facteur);
    prot += m.macros.prot;
    kcal += m.macros.kcal;
    complet &&= m.complet;
  };
  for (const r of a.repas) if (r.platId) compter(r.platId, a.facteur);
  for (const id of a.collations) compter(id, 1);
  prot = Math.round(prot);
  kcal = Math.round(kcal);
  const manque = (cible: number | null, valeur: number) => (cible === null ? null : Math.max(0, Math.round(cible - valeur)));
  return { prot, kcal, manqueProt: manque(a.reglages.cibleProt, prot), manqueKcal: manque(a.reglages.cibleKcal, kcal), complet };
}

/**
 * Cible proposée : 1,8 g de protéines par kg et par jour, dans la fourchette
 * 1,4 à 2,0 g/kg de l'ISSN (Jäger et al., 2017, doi 10.1186/s12970-017-0177-8).
 * Une proposition, que l'utilisateur peut changer : pas un avis médical.
 */
export const PROT_PAR_KG = 1.8;
export function proteinesProposees(poidsKg: number): number {
  return Math.round(PROT_PAR_KG * poidsKg);
}
