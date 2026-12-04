import { describe, expect, test } from 'vitest';
import { estimation, listeCourses, type Article } from '../src/domain/courses';
import type { EtatCourses, Ingredient, Plat, Prix, Semaine } from '../src/domain/types';

const ing = new Map<string, Ingredient>([
  ['riz', { id: 'riz', nom: 'Riz', rayon: 'epicerie', unite: 'g', pour100: null, source: 'test', contient: [] }],
  ['oeuf', { id: 'oeuf', nom: 'Œufs', rayon: 'cremerie-oeufs', unite: 'piece', gParPiece: 50, pour100: null, source: 'test', contient: [] }],
  ['banane', { id: 'banane', nom: 'Bananes', rayon: 'fruits-legumes', unite: 'piece', gParPiece: 120, pour100: null, source: 'test', contient: [] }],
]);
const base: Pick<Plat, 'court' | 'suite' | 'etapes' | 'photo' | 'perso' | 'retire'> = { court: '', suite: '', etapes: [], photo: null, perso: false, retire: false };
const plats = new Map<string, Plat>([
  ['p', { ...base, id: 'p', nom: 'p', type: 'repas', prep: 'lot', ingredients: [{ id: 'riz', q: 150 }, { id: 'oeuf', q: 1.5 }] }],
  ['c', { ...base, id: 'c', nom: 'c', type: 'collation', prep: 'minute', ingredients: [{ id: 'banane', q: 1 }] }],
]);
const semaine: Semaine = {
  id: '2026-12-07',
  facteur: 1.1,
  creeLe: 1,
  collation: { platId: 'c', prevues: 5, prises: [] },
  repas: [
    { jour: '2026-12-07', moment: 'midi', platId: 'p', lot: '2026-12-06', mange: false },
    { jour: '2026-12-10', moment: 'midi', platId: 'p', lot: '2026-12-09', mange: false },
    { jour: '2026-12-10', moment: 'soir', platId: null, lot: null, mange: false },
  ],
};
const etat: EtatCourses = { semaineId: '2026-12-07', pris: [], dejaLa: [], libres: [] };

describe('listeCourses', () => {
  const liste = listeCourses(semaine, plats, ing);
  const par = (id: string) => liste.find((a) => a.ingredientId === id) as Article;

  test('additionne avec le facteur, arrondit à la dizaine de grammes au-dessus', () => {
    expect(par('riz').q).toBe(330);
    expect(par('riz').parLot).toEqual({ '2026-12-06': 165, '2026-12-09': 165 });
  });
  test('arrondit les pièces à l\'entier au-dessus', () => {
    expect(par('oeuf').q).toBe(4);
  });
  test('les collations entrent dans la liste, sans facteur', () => {
    expect(par('banane').q).toBe(5);
    expect(par('banane').parLot).toEqual({ minute: 5 });
  });
  test('trie par rayon puis par nom', () => {
    expect(liste.map((a) => a.ingredientId)).toEqual(['banane', 'oeuf', 'riz']);
  });
});

describe('estimation', () => {
  const liste = listeCourses(semaine, plats, ing);
  const prix = new Map<string, Prix>([['riz', { ingredientId: 'riz', prix: 1.99, quantite: 250, date: 1 }]]);

  test('compte des paquets entiers', () => {
    const e = estimation(liste, prix, etat);
    expect(e.total).toBe(3.98);
    expect(e.sansPrix).toBe(2);
    expect(e.nb).toBe(3);
    expect(e.pris).toBe(0);
  });
  test('un article déjà à la maison sort du total et du compte', () => {
    const e = estimation(liste, prix, { ...etat, dejaLa: ['riz'], pris: ['oeuf'] });
    expect(e.total).toBe(0);
    expect(e.nb).toBe(2);
    expect(e.pris).toBe(1);
    expect(e.sansPrix).toBe(2);
  });
});
