import type { Etape, Plat, Semaine } from './types';

export interface PlanSeance {
  etapes: (Etape & { platId: string })[];
  boites: { platId: string; n: number }[];
  minutes: number;
}

/**
 * Le déroulé d'une séance : d'abord ce que le four ou l'airfryer fait seul, du
 * plus long au plus court, puis les étapes actives, plat par plat. La durée est
 * une estimation prudente : la cuisson la plus longue, plus tout le travail actif.
 */
export function planSeance(lot: string, semaine: Semaine, plats: Map<string, Plat>): PlanSeance {
  const ordre: string[] = [];
  const compte = new Map<string, number>();
  for (const r of semaine.repas) {
    if (r.lot !== lot || !r.platId) continue;
    if (!compte.has(r.platId)) ordre.push(r.platId);
    compte.set(r.platId, (compte.get(r.platId) ?? 0) + 1);
  }
  // une étape au même texte dans deux plats (le riz, les œufs durs) ne se fait qu'une fois
  const parTexte = new Map<string, Etape & { platId: string }>();
  for (const platId of ordre) {
    for (const e of plats.get(platId)?.etapes ?? []) {
      const deja = parTexte.get(e.texte);
      if (deja) deja.minutes = Math.max(deja.minutes, e.minutes);
      else parTexte.set(e.texte, { ...e, platId });
    }
  }
  const toutes = [...parTexte.values()];
  const passives = toutes.filter((e) => e.passif).sort((x, y) => y.minutes - x.minutes);
  const actives = toutes.filter((e) => !e.passif);
  const travail = actives.reduce((s, e) => s + e.minutes, 0);
  return {
    etapes: [...passives, ...actives],
    boites: ordre.map((platId) => ({ platId, n: compte.get(platId) as number })),
    minutes: (passives[0]?.minutes ?? 0) + travail,
  };
}
