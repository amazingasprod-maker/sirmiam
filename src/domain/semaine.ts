import { ajouterJours, ecartJours, jourSemaine } from './dates';
import { contientExclusion, macrosPortion } from './nutrition';
import { MOMENTS, type Ingredient, type Moment, type Plat, type Reglages, type Repas, type SeanceCuisine, type Semaine } from './types';

/** Dates de séance de cuisine de la semaine d'avant et de cette semaine, triées. */
export function seancesAutour(lundi: string, joursSeance: number[]): string[] {
  const dates: string[] = [];
  for (let i = -7; i <= 6; i++) {
    const d = ajouterJours(lundi, i);
    if (joursSeance.includes(jourSemaine(d))) dates.push(d);
  }
  return dates;
}

/**
 * La séance qui nourrit `jour` : la dernière strictement avant lui (on cuisine
 * le soir, on mange à partir du lendemain). `null` si la boîte serait trop vieille.
 */
export function lotPour(jour: string, seances: string[], frigoJours: number): string | null {
  let dernier: string | null = null;
  for (const s of seances) if (s < jour && (dernier === null || s > dernier)) dernier = s;
  if (dernier === null || ecartJours(dernier, jour) > frigoJours) return null;
  return dernier;
}

/** Les séances qui servent au moins un jour de la semaine, triées. */
export function lotsDeLaSemaine(lundi: string, joursSeance: number[]): string[] {
  const seances = seancesAutour(lundi, joursSeance);
  const lots = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const lot = lotPour(ajouterJours(lundi, i), seances, 7);
    if (lot) lots.add(lot);
  }
  return [...lots].sort();
}

/**
 * Remplit une semaine. Par lot : un plat du matin, un du midi, un du soir.
 * Rotation : le plat utilisé il y a le plus longtemps passe d'abord. Ce que le
 * catalogue ne peut pas remplir devient « repas libre » (`platId: null`).
 */
export function genererSemaine(a: {
  lundi: string;
  plats: Plat[];
  ing: Map<string, Ingredient>;
  reglages: Reglages;
  dernierUsage: Map<string, string>;
  maintenant: number;
}): Semaine {
  const { lundi, plats, ing, reglages, dernierUsage } = a;
  const permis = plats.filter((p) => !p.retire && !contientExclusion(p, ing, reglages.exclusions));
  const parAnciennete = (type: Plat['type']) =>
    permis
      .filter((p) => p.type === type)
      .map((p, i) => ({ p, i }))
      .sort((x, y) => (dernierUsage.get(x.p.id) ?? '').localeCompare(dernierUsage.get(y.p.id) ?? '') || x.i - y.i)
      .map((x) => x.p);
  const matins = parAnciennete('matin');
  const principaux = parAnciennete('repas');
  const collations = parAnciennete('collation');

  const seances = seancesAutour(lundi, reglages.joursSeance);
  const jours = Array.from({ length: 7 }, (_, i) => ajouterJours(lundi, i));
  const lotDe = new Map(jours.map((j) => [j, lotPour(j, seances, reglages.frigoJours)]));
  const lots = [...new Set([...lotDe.values()].filter((l): l is string => l !== null))].sort();

  // un plat déjà pris cette semaine n'est repris que si le catalogue est trop petit
  const prisCetteSemaine = new Set<string>();
  const choisir = (liste: Plat[], duLot: Set<string>): Plat | null => {
    const p = liste.find((x) => !prisCetteSemaine.has(x.id) && !duLot.has(x.id)) ?? liste.find((x) => !duLot.has(x.id)) ?? null;
    if (p) {
      prisCetteSemaine.add(p.id);
      duLot.add(p.id);
    }
    return p;
  };
  const menus = new Map<string, Record<Moment, Plat | null>>();
  for (const lot of lots) {
    const duLot = new Set<string>();
    const matin = choisir(matins, duLot);
    const midi = choisir(principaux, duLot);
    // variété : le soir évite la base du midi (deux plats de poulet dans le même lot) quand c'est possible
    const base = midi?.ingredients[0]?.id;
    const soir = choisir(principaux.filter((p) => p.ingredients[0]?.id !== base), duLot) ?? choisir(principaux, duLot);
    menus.set(lot, { matin, midi, soir });
  }
  // jour sans boîte : un petit déjeuner minute s'il y en a un, le reste est libre
  const sansLot: Record<Moment, Plat | null> = { matin: matins.find((p) => p.prep === 'minute') ?? null, midi: null, soir: null };

  const repas: Repas[] = jours.flatMap((jour) => {
    const lot = lotDe.get(jour) ?? null;
    const menu = lot ? (menus.get(lot) as Record<Moment, Plat | null>) : sansLot;
    return MOMENTS.map((moment) => {
      const p = menu[moment];
      return { jour, moment, platId: p?.id ?? null, lot: p && p.prep === 'lot' ? lot : null, mange: false };
    });
  });

  const collation = reglages.seancesSport > 0 ? (collations[0] ?? null) : null;
  return {
    id: lundi,
    repas,
    collation: { platId: collation?.id ?? null, prevues: collation ? reglages.seancesSport : 0, prises: [] },
    facteur: facteurDePortion(repas, new Map(plats.map((p) => [p.id, p])), ing, reglages),
    creeLe: a.maintenant,
  };
}

/** Facteur unique qui rapproche un jour moyen de la cible : calories d'abord, sinon protéines. */
function facteurDePortion(repas: Repas[], plats: Map<string, Plat>, ing: Map<string, Ingredient>, reglages: Reglages): number {
  let kcal = 0;
  let prot = 0;
  let jours = 0;
  const parJour = new Map<string, Repas[]>();
  for (const r of repas) if (r.platId) parJour.set(r.jour, [...(parJour.get(r.jour) ?? []), r]);
  for (const liste of parJour.values()) {
    if (liste.length < MOMENTS.length) continue; // un jour avec un repas libre fausserait la moyenne
    for (const r of liste) {
      const m = macrosPortion(plats.get(r.platId as string) as Plat, ing);
      if (!m.complet) return 1;
      kcal += m.macros.kcal;
      prot += m.macros.prot;
    }
    jours++;
  }
  if (jours === 0) return 1;
  const borne = (x: number) => Math.min(1.75, Math.max(0.75, Math.round(x * 20) / 20));
  if (reglages.cibleKcal && kcal > 0) return borne(reglages.cibleKcal / (kcal / jours));
  if (reglages.cibleProt && prot > 0) return borne(reglages.cibleProt / (prot / jours));
  return 1;
}

/** Plats qui peuvent remplacer celui d'un repas : même type, pas déjà dans la semaine, le plus proche en protéines d'abord. */
export function equivalents(repas: Repas, semaine: Semaine, plats: Plat[], reglages: Reglages, ing: Map<string, Ingredient>): Plat[] {
  const courant = plats.find((p) => p.id === repas.platId);
  const type = courant?.type ?? (repas.moment === 'matin' ? 'matin' : 'repas');
  const dansLaSemaine = new Set(semaine.repas.map((r) => r.platId));
  const prot = (p: Plat) => macrosPortion(p, ing).macros.prot;
  const cible = courant ? prot(courant) : 0;
  return plats
    .filter((p) => p.type === type && !p.retire && !dansLaSemaine.has(p.id) && !contientExclusion(p, ing, reglages.exclusions))
    .sort((x, y) => Math.abs(prot(x) - cible) - Math.abs(prot(y) - cible));
}

/**
 * Remplace un plat par un autre dans tout son lot (les boîtes d'un lot sont
 * identiques). Les repas déjà mangés ne bougent pas. Un jour sans séance ne peut
 * pas recevoir un plat à cuisiner : il garde ce qu'il avait.
 */
export function remplacerPlat(semaine: Semaine, repas: Repas, nouveau: Plat): Semaine {
  const lotDuJour = (jour: string) => semaine.repas.find((r) => r.jour === jour && r.lot !== null)?.lot ?? null;
  return {
    ...semaine,
    repas: semaine.repas.map((r) => {
      const memeBloc = r.platId === repas.platId && r.moment === repas.moment && r.lot === repas.lot && (r.lot !== null || r.jour === repas.jour);
      if (!memeBloc || r.mange) return r;
      const lot = nouveau.prep === 'lot' ? (r.lot ?? lotDuJour(r.jour)) : null;
      if (nouveau.prep === 'lot' && lot === null) return r;
      return { ...r, platId: nouveau.id, lot };
    }),
  };
}

export interface LigneStock {
  platId: string;
  lot: string;
  reste: number;
  total: number;
  /** la séance de ce lot est terminée : les boîtes existent */
  cuisine: boolean;
}

/** Boîtes par plat et par lot. Rien n'est stocké : tout vient de la semaine et des séances. */
export function stock(semaine: Semaine, seances: SeanceCuisine[]): LigneStock[] {
  const finies = new Set(seances.filter((s) => s.terminee !== null).map((s) => s.lot));
  const lignes = new Map<string, LigneStock>();
  for (const r of semaine.repas) {
    if (!r.platId || !r.lot) continue;
    const cle = `${r.lot}|${r.platId}`;
    const l = lignes.get(cle) ?? { platId: r.platId, lot: r.lot, reste: 0, total: 0, cuisine: finies.has(r.lot) };
    l.total++;
    if (!r.mange) l.reste++;
    lignes.set(cle, l);
  }
  return [...lignes.values()].sort((x, y) => x.lot.localeCompare(y.lot));
}

export type Action = { type: 'cuisiner'; lot: string } | { type: 'manger'; repas: Repas } | { type: 'rien' };

/** Ce qu'il y a à faire maintenant : cuisiner si c'est jour de séance, sinon le prochain repas. */
export function prochaineAction(a: { semaine: Semaine; suivante?: Semaine | null; seances: SeanceCuisine[]; aujourdhui: string; moment: Moment }): Action {
  const finies = new Set(a.seances.filter((s) => s.terminee !== null).map((s) => s.lot));
  for (const s of [a.semaine, a.suivante]) {
    if (s?.repas.some((r) => r.lot === a.aujourdhui) && !finies.has(a.aujourdhui)) return { type: 'cuisiner', lot: a.aujourdhui };
  }
  const depuis = MOMENTS.indexOf(a.moment);
  const repas = a.semaine.repas.find((r) => r.jour === a.aujourdhui && r.platId !== null && !r.mange && MOMENTS.indexOf(r.moment) >= depuis);
  return repas ? { type: 'manger', repas } : { type: 'rien' };
}

/** La semaine à montrer : celle d'aujourd'hui si elle existe, sinon la prochaine générée. */
export function semaineAffichee(semaines: Semaine[], lundiCourant: string): Semaine | null {
  return semaines.find((s) => s.id === lundiCourant) ?? semaines.filter((s) => s.id > lundiCourant).sort((x, y) => x.id.localeCompare(y.id))[0] ?? null;
}

/** Dernier jour où chaque plat a été au menu, pour la rotation. */
export function dernierUsage(semaines: Semaine[]): Map<string, string> {
  const usage = new Map<string, string>();
  const noter = (id: string | null, jour: string) => {
    if (id && (usage.get(id) ?? '') < jour) usage.set(id, jour);
  };
  for (const s of semaines) {
    for (const r of s.repas) noter(r.platId, r.jour);
    noter(s.collation.platId, s.id);
  }
  return usage;
}

/**
 * Le lundi de la semaine à générer : la semaine en cours si une de ses séances
 * est encore à venir (ou aujourd'hui), sinon la suivante. Un vendredi, on
 * prépare donc la semaine d'après, dont la première séance est le dimanche.
 */
export function lundiAGenerer(aujourdhui: string, lundiCourant: string, joursSeance: number[]): string {
  const encoreUtile = lotsDeLaSemaine(lundiCourant, joursSeance).some((lot) => lot >= aujourdhui);
  return encoreUtile ? lundiCourant : ajouterJours(lundiCourant, 7);
}

/**
 * Une séance passée et jamais cuisinée ne produit aucune boîte : ses repas
 * redeviennent libres, pour ne pas annoncer un plat qui n'existe pas.
 */
export function oublierLotsManques(semaine: Semaine, aujourdhui: string, seances: SeanceCuisine[]): Semaine {
  const finies = new Set(seances.filter((s) => s.terminee !== null).map((s) => s.lot));
  return {
    ...semaine,
    repas: semaine.repas.map((r) => (r.lot !== null && r.lot < aujourdhui && !finies.has(r.lot) && !r.mange ? { ...r, platId: null, lot: null } : r)),
  };
}
