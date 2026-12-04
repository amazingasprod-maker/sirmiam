import { describe, expect, test } from 'vitest';
import { equivalents, genererSemaine, lotPour, lotsDeLaSemaine, prochaineAction, stock } from '../src/domain/semaine';
import type { Plat, SeanceCuisine } from '../src/domain/types';
import { catalogue, ingredient, plat, reglages } from './fabrique';

const LUNDI = '2026-12-07';
const LOTS = ['2026-12-06', '2026-12-09'];

function generer(c: ReturnType<typeof catalogue>, patch = {}, dernierUsage = new Map<string, string>()) {
  return genererSemaine({ lundi: LUNDI, plats: c.plats, ing: c.ing, reglages: reglages(patch), dernierUsage, maintenant: 1 });
}

describe('lots', () => {
  test('dimanche et mercredi servent la semaine', () => {
    expect(lotsDeLaSemaine(LUNDI, [6, 2])).toEqual(LOTS);
  });
  test('lotPour : la dernière séance strictement avant le jour', () => {
    expect(lotPour('2026-12-07', LOTS, 4)).toBe('2026-12-06');
    expect(lotPour('2026-12-09', LOTS, 4)).toBe('2026-12-06');
    expect(lotPour('2026-12-10', LOTS, 4)).toBe('2026-12-09');
    expect(lotPour('2026-12-13', LOTS, 4)).toBe('2026-12-09');
  });
  test('lotPour : une boîte trop vieille ne sert pas', () => {
    expect(lotPour('2026-12-13', LOTS, 3)).toBeNull();
  });
});

describe('genererSemaine', () => {
  const c = catalogue({ matin: 3, repas: 6, collation: 2 });

  test('21 repas, 3 par jour', () => {
    const s = generer(c);
    expect(s.id).toBe(LUNDI);
    expect(s.repas).toHaveLength(21);
    expect(s.repas.filter((r) => r.jour === '2026-12-09').map((r) => r.moment)).toEqual(['matin', 'midi', 'soir']);
  });

  test('par lot : un plat du matin, un du midi, un du soir, tous différents entre lots', () => {
    const s = generer(c);
    const lot1 = s.repas.filter((r) => r.lot === LOTS[0]);
    const lot2 = s.repas.filter((r) => r.lot === LOTS[1]);
    expect(new Set(lot1.map((r) => r.platId)).size).toBe(3);
    expect(new Set(lot2.map((r) => r.platId)).size).toBe(3);
    const communs = lot1.filter((r) => lot2.some((x) => x.platId === r.platId));
    expect(communs).toHaveLength(0);
    expect(lot1.filter((r) => r.moment === 'midi').every((r) => r.platId === lot1.find((x) => x.moment === 'midi')!.platId)).toBe(true);
  });

  test('aucun plat retiré ni exclu', () => {
    const plats: Plat[] = [...c.plats, { ...plat('porc1', 'repas'), ingredients: [{ id: 'lard', q: 100 }] }];
    const ing = new Map(c.ing).set('lard', ingredient('lard', 15, 300, ['porc']));
    plats[3] = { ...plats[3], retire: true };
    const s = genererSemaine({ lundi: LUNDI, plats, ing, reglages: reglages(), dernierUsage: new Map(), maintenant: 1 });
    const ids = s.repas.map((r) => r.platId);
    expect(ids).not.toContain('porc1');
    expect(ids).not.toContain(plats[3].id);
  });

  test('rotation : le plat le plus ancien passe d\'abord', () => {
    const s1 = generer(c);
    const usage = new Map(s1.repas.filter((r) => r.platId).map((r) => [r.platId!, r.jour]));
    const s2 = genererSemaine({ lundi: '2026-12-14', plats: c.plats, ing: c.ing, reglages: reglages(), dernierUsage: usage, maintenant: 2 });
    const midi1 = s1.repas.find((r) => r.moment === 'midi')!.platId;
    const midi2 = s2.repas.find((r) => r.moment === 'midi')!.platId;
    expect(midi2).not.toBe(midi1);
    const utilises1 = new Set(s1.repas.filter((r) => r.moment !== 'matin').map((r) => r.platId));
    expect(utilises1.has(midi2)).toBe(false);
  });

  test('catalogue trop petit : le reste devient repas libre, sans planter', () => {
    const petit = catalogue({ matin: 0, repas: 1 });
    const s = generer(petit);
    const lundi = s.repas.filter((r) => r.jour === LUNDI);
    expect(lundi.find((r) => r.moment === 'midi')!.platId).toBe('p1');
    expect(lundi.find((r) => r.moment === 'soir')!.platId).toBeNull();
    expect(lundi.find((r) => r.moment === 'matin')!.platId).toBeNull();
  });

  test('frigo à 3 jours : le dimanche devient repas libre, le matin prend un plat minute', () => {
    const cm = catalogue({ matin: 2, minute: 1, repas: 6 });
    const s = generer(cm, { frigoJours: 3 });
    const dim = s.repas.filter((r) => r.jour === '2026-12-13');
    expect(dim.find((r) => r.moment === 'midi')!.platId).toBeNull();
    expect(dim.find((r) => r.moment === 'soir')!.platId).toBeNull();
    expect(dim.find((r) => r.moment === 'matin')!.platId).toBe('mm1');
    expect(dim.find((r) => r.moment === 'matin')!.lot).toBeNull();
  });

  test('un plat minute du matin n\'appartient à aucun lot', () => {
    const cm = catalogue({ matin: 0, minute: 2, repas: 6 });
    const s = generer(cm);
    expect(s.repas.filter((r) => r.moment === 'matin').every((r) => r.lot === null && r.platId !== null)).toBe(true);
  });

  test('facteur de portion : réglé sur les calories, borné', () => {
    // chaque plat fait 400 kcal : 3 repas = 1 200 kcal par jour
    expect(generer(c, { cibleKcal: 1800 }).facteur).toBe(1.5);
    expect(generer(c, { cibleKcal: 6000 }).facteur).toBe(1.75);
    expect(generer(c, { cibleKcal: 300 }).facteur).toBe(0.75);
    expect(generer(c).facteur).toBe(1);
  });

  test('collations : autant que de séances de sport, par rotation', () => {
    const s = generer(c, { seancesSport: 5 });
    expect(s.collation).toEqual({ platId: 'c1', prevues: 5, prises: [] });
    expect(generer(c, { seancesSport: 0 }).collation).toEqual({ platId: null, prevues: 0, prises: [] });
    expect(generer(c, { seancesSport: 5 }, new Map([['c1', '2026-12-01']])).collation.platId).toBe('c2');
  });
});

describe('stock et action', () => {
  const c = catalogue({ matin: 2, repas: 6 });
  const s = generer(c);
  const cuite: SeanceCuisine = { lot: LOTS[0], faites: [], minuteur: null, terminee: 5 };

  test('stock : boîtes restantes par plat et par lot', () => {
    const mange = { ...s, repas: s.repas.map((r) => (r.jour === LUNDI ? { ...r, mange: true } : r)) };
    const st = stock(mange, [cuite]);
    const midi = mange.repas.find((r) => r.moment === 'midi' && r.lot === LOTS[0])!.platId;
    const ligne = st.find((x) => x.platId === midi && x.lot === LOTS[0])!;
    expect(ligne).toMatchObject({ total: 3, reste: 2, cuisine: true });
    expect(st.find((x) => x.lot === LOTS[1])!.cuisine).toBe(false);
  });

  test('prochaineAction : cuisiner le jour de séance, sinon manger, sinon rien', () => {
    expect(prochaineAction({ semaine: s, seances: [cuite], aujourdhui: '2026-12-09', moment: 'midi' })).toEqual({ type: 'cuisiner', lot: LOTS[1] });
    const a = prochaineAction({ semaine: s, seances: [cuite], aujourdhui: '2026-12-08', moment: 'midi' });
    expect(a.type).toBe('manger');
    const tout = { ...s, repas: s.repas.map((r) => ({ ...r, mange: true })) };
    expect(prochaineAction({ semaine: tout, seances: [cuite], aujourdhui: '2026-12-08', moment: 'soir' })).toEqual({ type: 'rien' });
  });

  test('equivalents : même type, hors semaine, non exclus', () => {
    const repas = s.repas.find((r) => r.moment === 'midi')!;
    const eq = equivalents(repas, s, c.plats, reglages(), c.ing);
    const dansSemaine = new Set(s.repas.map((r) => r.platId));
    expect(eq.length).toBeGreaterThan(0);
    expect(eq.every((p) => p.type === 'repas' && !dansSemaine.has(p.id))).toBe(true);
  });
});

describe('remplacer et afficher', () => {
  const c = catalogue({ matin: 2, repas: 6 });
  const s = generer(c);

  test('remplacerPlat change le plat dans tout son lot, sauf les repas mangés', async () => {
    const { remplacerPlat } = await import('../src/domain/semaine');
    const cible = s.repas.find((r) => r.moment === 'midi' && r.lot === LOTS[0])!;
    const mange = { ...s, repas: s.repas.map((r) => (r.jour === LUNDI && r.moment === 'midi' ? { ...r, mange: true } : r)) };
    const nouveau = c.plats.find((p) => p.id === 'p6')!;
    const apres = remplacerPlat(mange, cible, nouveau);
    const midis = apres.repas.filter((r) => r.moment === 'midi' && r.lot === LOTS[0]);
    expect(midis.map((r) => r.platId)).toEqual([cible.platId, 'p6', 'p6']);
    expect(apres.repas.filter((r) => r.lot === LOTS[1]).some((r) => r.platId === 'p6')).toBe(false);
  });

  test('semaineAffichee : celle du jour, sinon la prochaine, sinon rien', async () => {
    const { semaineAffichee } = await import('../src/domain/semaine');
    const suivante = { ...s, id: '2026-12-14' };
    expect(semaineAffichee([suivante, s], LUNDI)?.id).toBe(LUNDI);
    expect(semaineAffichee([suivante], LUNDI)?.id).toBe('2026-12-14');
    expect(semaineAffichee([s], '2026-12-14')).toBeNull();
  });

  test('dernierUsage garde le jour le plus récent de chaque plat', async () => {
    const { dernierUsage } = await import('../src/domain/semaine');
    const u = dernierUsage([s]);
    const midi2 = s.repas.find((r) => r.moment === 'midi' && r.lot === LOTS[1])!.platId!;
    expect(u.get(midi2)).toBe('2026-12-13');
  });
});

describe('quelle semaine générer', () => {
  test('lundiAGenerer : la semaine en cours si une séance reste à venir, sinon la suivante', async () => {
    const { lundiAGenerer } = await import('../src/domain/semaine');
    expect(lundiAGenerer('2026-12-04', '2026-11-30', [6, 2])).toBe('2026-12-07');
    expect(lundiAGenerer('2026-12-06', '2026-11-30', [6, 2])).toBe('2026-12-07');
    expect(lundiAGenerer('2026-12-07', '2026-12-07', [6, 2])).toBe('2026-12-07');
    expect(lundiAGenerer('2026-12-09', '2026-12-07', [6, 2])).toBe('2026-12-07');
    expect(lundiAGenerer('2026-12-10', '2026-12-07', [6, 2])).toBe('2026-12-14');
  });

  test('oublierLotsManques : une séance passée non cuisinée rend ses repas libres', async () => {
    const { oublierLotsManques } = await import('../src/domain/semaine');
    const s = generer(catalogue({ matin: 2, repas: 6 }));
    const apres = oublierLotsManques(s, '2026-12-08', []);
    expect(apres.repas.filter((r) => r.jour <= '2026-12-09').every((r) => r.platId === null && r.lot === null)).toBe(true);
    expect(apres.repas.filter((r) => r.jour >= '2026-12-10').every((r) => r.platId !== null)).toBe(true);
    const cuite: SeanceCuisine = { lot: LOTS[0], faites: [], minuteur: null, terminee: 1 };
    expect(oublierLotsManques(s, '2026-12-08', [cuite]).repas.every((r) => r.platId !== null)).toBe(true);
  });
});

describe('variété', () => {
  test('dans un lot, le midi et le soir n\'ont pas la même base quand le catalogue le permet', () => {
    // p1 et p2 partagent leur premier ingrédient (la même viande), p3 non
    const c = catalogue({ matin: 1, repas: 3 });
    const plats = c.plats.map((p) => (p.id === 'p2' ? { ...p, ingredients: [{ id: 'i-p1', q: 100 }] } : p));
    const s = genererSemaine({ lundi: LUNDI, plats, ing: c.ing, reglages: reglages(), dernierUsage: new Map(), maintenant: 1 });
    const lot1 = s.repas.filter((r) => r.lot === LOTS[0]);
    expect(lot1.find((r) => r.moment === 'midi')!.platId).toBe('p1');
    expect(lot1.find((r) => r.moment === 'soir')!.platId).toBe('p3');
  });
});
