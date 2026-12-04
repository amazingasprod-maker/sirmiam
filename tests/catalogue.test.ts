import { describe, expect, test } from 'vitest';
import { INGREDIENTS } from '../src/db/ingredients';
import { PLATS } from '../src/db/plats';
import { planSeance } from '../src/domain/cuisine';
import { listeCourses } from '../src/domain/courses';
import { bilanJour, contientExclusion, macrosPortion } from '../src/domain/nutrition';
import { genererSemaine } from '../src/domain/semaine';
import { REGLAGES_DEFAUT } from '../src/domain/types';

const ing = new Map(INGREDIENTS.map((i) => [i.id, i]));
const plats = new Map(PLATS.map((p) => [p.id, p]));

describe('catalogue de départ', () => {
  test('16 plats et 4 collations, ids uniques', () => {
    expect(PLATS.filter((p) => p.type === 'matin')).toHaveLength(4);
    expect(PLATS.filter((p) => p.type === 'repas')).toHaveLength(12);
    expect(PLATS.filter((p) => p.type === 'collation')).toHaveLength(4);
    expect(new Set(PLATS.map((p) => p.id)).size).toBe(PLATS.length);
    expect(new Set(INGREDIENTS.map((i) => i.id)).size).toBe(INGREDIENTS.length);
  });

  test('chaque ingrédient de recette existe, avec des valeurs CIQUAL', () => {
    for (const p of PLATS) for (const x of p.ingredients) expect(ing.has(x.id), `${p.id} → ${x.id}`).toBe(true);
    for (const i of INGREDIENTS) {
      expect(i.pour100, i.id).not.toBeNull();
      expect(i.source.startsWith('ciqual:'), i.id).toBe(true);
    }
  });

  test('jamais de porc', () => {
    for (const p of PLATS) expect(contientExclusion(p, ing, ['porc']), p.id).toBe(false);
    for (const i of INGREDIENTS) expect(/porc|lard|jambon|bacon|saucisse/i.test(i.nom), i.nom).toBe(false);
  });

  test('un plat de lot a des étapes, un plat minute n\'en a pas', () => {
    for (const p of PLATS) expect(p.etapes.length > 0, p.id).toBe(p.prep === 'lot');
  });

  test('chaque plat a des valeurs complètes et des protéines', () => {
    for (const p of PLATS) {
      const m = macrosPortion(p, ing);
      expect(m.complet, p.id).toBe(true);
      expect(m.macros.prot, p.id).toBeGreaterThan(5);
      expect(m.macros.kcal, p.id).toBeGreaterThan(150);
    }
  });
});

describe('une vraie semaine', () => {
  const reglages = { ...REGLAGES_DEFAUT, cibleProt: 144 };
  const s = genererSemaine({ lundi: '2026-12-07', plats: PLATS, ing, reglages, dernierUsage: new Map(), maintenant: 1 });

  test('aucun repas libre, facteur borné, collation prévue', () => {
    expect(s.repas.every((r) => r.platId !== null)).toBe(true);
    expect(s.facteur).toBeGreaterThanOrEqual(0.75);
    expect(s.facteur).toBeLessThanOrEqual(1.75);
    expect(s.collation).toMatchObject({ platId: 'c1', prevues: 5 });
  });

  test('le bilan du lundi approche la cible de protéines', () => {
    const b = bilanJour({ repas: s.repas.filter((r) => r.jour === '2026-12-07'), collations: [], plats, ing, facteur: s.facteur, reglages });
    expect(b.complet).toBe(true);
    expect(b.prot).toBeGreaterThan(100);
  });

  test('la liste de courses et les deux séances se calculent', () => {
    const liste = listeCourses(s, plats, ing);
    expect(liste.length).toBeGreaterThan(10);
    expect(liste.every((a) => a.q > 0)).toBe(true);
    for (const lot of ['2026-12-06', '2026-12-09']) {
      const plan = planSeance(lot, s, plats);
      expect(plan.etapes.length).toBeGreaterThan(2);
      expect(plan.minutes).toBeGreaterThan(10);
      expect(new Set(plan.etapes.map((e) => e.texte)).size).toBe(plan.etapes.length);
    }
  });
});
