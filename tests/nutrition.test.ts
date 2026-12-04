import { describe, expect, test } from 'vitest';
import { bilanJour, macrosPortion, proteinesProposees } from '../src/domain/nutrition';
import type { Ingredient, Plat, Repas } from '../src/domain/types';
import { reglages } from './fabrique';

const ing = new Map<string, Ingredient>([
  ['riz', { id: 'riz', nom: 'Riz', rayon: 'epicerie', unite: 'g', pour100: { kcal: 350, prot: 7, gluc: 78, lip: 1 }, source: 'test', contient: [] }],
  ['oeuf', { id: 'oeuf', nom: 'Œuf', rayon: 'cremerie-oeufs', unite: 'piece', gParPiece: 50, pour100: { kcal: 140, prot: 12, gluc: 1, lip: 10 }, source: 'test', contient: ['oeuf'] }],
  ['mystere', { id: 'mystere', nom: 'Mystère', rayon: 'autre', unite: 'g', pour100: null, source: 'perso', contient: [] }],
]);

const base: Omit<Plat, 'id' | 'nom' | 'ingredients'> = { court: '', suite: '', type: 'repas', prep: 'lot', etapes: [], photo: null, perso: false, retire: false };
const A: Plat = { ...base, id: 'A', nom: 'A', ingredients: [{ id: 'riz', q: 100 }, { id: 'oeuf', q: 2 }] };
const B: Plat = { ...base, id: 'B', nom: 'B', ingredients: [{ id: 'riz', q: 100 }, { id: 'mystere', q: 50 }] };
const C: Plat = { ...base, id: 'C', nom: 'C', ingredients: [{ id: 'riz', q: 100 }, { id: 'absent', q: 50 }] };
const plats = new Map([A, B, C].map((p) => [p.id, p]));

describe('macrosPortion', () => {
  test('additionne grammes et pièces', () => {
    const r = macrosPortion(A, ing);
    expect(r.complet).toBe(true);
    expect(r.macros).toEqual({ kcal: 490, prot: 19, gluc: 79, lip: 11 });
  });
  test('applique le facteur de portion', () => {
    expect(macrosPortion(A, ing, 1.5).macros.kcal).toBe(735);
    expect(macrosPortion(A, ing, 1.5).macros.prot).toBe(28.5);
  });
  test('un ingrédient sans valeurs rend le plat incomplet, sans zéro silencieux', () => {
    const r = macrosPortion(B, ing);
    expect(r.complet).toBe(false);
    expect(r.macros.kcal).toBe(350);
  });
  test('un ingrédient inconnu rend le plat incomplet', () => {
    expect(macrosPortion(C, ing).complet).toBe(false);
  });
});

describe('bilanJour', () => {
  const jour = '2026-12-09';
  const repas: Repas[] = [
    { jour, moment: 'matin', platId: null, lot: null, mange: false },
    { jour, moment: 'midi', platId: 'A', lot: '2026-12-06', mange: false },
    { jour, moment: 'soir', platId: 'A', lot: '2026-12-06', mange: false },
  ];
  test('compte les repas qui ont un plat et annonce le manque', () => {
    const b = bilanJour({ repas, collations: [], plats, ing, facteur: 1, reglages: reglages({ cibleProt: 50, cibleKcal: 900 }) });
    expect(b.prot).toBe(38);
    expect(b.kcal).toBe(980);
    expect(b.manqueProt).toBe(12);
    expect(b.manqueKcal).toBe(0);
    expect(b.complet).toBe(true);
  });
  test('sans cible, pas de manque', () => {
    const b = bilanJour({ repas, collations: [], plats, ing, facteur: 1, reglages: reglages() });
    expect(b.manqueProt).toBeNull();
    expect(b.manqueKcal).toBeNull();
  });
  test('une collation prise compte, sans facteur de portion', () => {
    const b = bilanJour({ repas, collations: ['A'], plats, ing, facteur: 2, reglages: reglages() });
    expect(b.prot).toBe(19 * 2 * 2 + 19);
  });
  test('un plat incomplet rend le bilan incomplet', () => {
    const r2: Repas[] = [{ jour, moment: 'midi', platId: 'B', lot: null, mange: false }];
    expect(bilanJour({ repas: r2, collations: [], plats, ing, facteur: 1, reglages: reglages() }).complet).toBe(false);
  });
});

test('proteinesProposees : 1,8 g par kg', () => {
  expect(proteinesProposees(80)).toBe(144);
});
