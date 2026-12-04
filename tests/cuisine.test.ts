import { expect, test } from 'vitest';
import { planSeance } from '../src/domain/cuisine';
import type { Plat, Semaine } from '../src/domain/types';

const base: Omit<Plat, 'id' | 'nom' | 'etapes'> = { court: '', suite: '', ingredients: [], photo: null, perso: false, retire: false, type: 'repas', prep: 'lot' };
const plats = new Map<string, Plat>([
  ['four', { ...base, id: 'four', nom: 'four', etapes: [{ texte: 'Patates au four', minutes: 35, appareil: 'four', passif: true }, { texte: 'Poêler le poulet', minutes: 12, appareil: 'plaque', passif: false }] }],
  ['pates', { ...base, id: 'pates', nom: 'pates', etapes: [{ texte: 'Cuire les penne', minutes: 11, appareil: 'plaque', passif: false }] }],
  ['minute', { ...base, id: 'minute', nom: 'minute', type: 'matin', prep: 'minute', etapes: [] }],
]);
const LOT = '2026-12-09';
const semaine: Semaine = {
  id: '2026-12-07',
  facteur: 1,
  creeLe: 1,
  collation: { platId: null, prevues: 0, prises: [] },
  repas: [
    ...['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'].flatMap((jour) => [
      { jour, moment: 'matin' as const, platId: 'minute', lot: null, mange: false },
      { jour, moment: 'midi' as const, platId: 'four', lot: LOT, mange: false },
      { jour, moment: 'soir' as const, platId: 'pates', lot: LOT, mange: false },
    ]),
    { jour: '2026-12-07', moment: 'midi', platId: 'pates', lot: '2026-12-06', mange: false },
  ],
};

test('planSeance : le passif le plus long d\'abord, puis les étapes actives', () => {
  const p = planSeance(LOT, semaine, plats);
  expect(p.etapes.map((e) => e.texte)).toEqual(['Patates au four', 'Poêler le poulet', 'Cuire les penne']);
  expect(p.etapes[0].platId).toBe('four');
});

test('planSeance : boîtes par plat, seulement pour ce lot', () => {
  expect(planSeance(LOT, semaine, plats).boites).toEqual([
    { platId: 'four', n: 4 },
    { platId: 'pates', n: 4 },
  ]);
});

test('planSeance : la durée est la cuisson la plus longue plus le travail actif', () => {
  expect(planSeance(LOT, semaine, plats).minutes).toBe(58);
  const longs = new Map(plats).set('pates', { ...plats.get('pates')!, etapes: [{ texte: 'Mijoter', minutes: 40, appareil: 'plaque', passif: false }] });
  expect(planSeance(LOT, semaine, longs).minutes).toBe(87);
});

test('planSeance : une séance sans plat ne plante pas', () => {
  expect(planSeance('2026-01-01', semaine, plats)).toEqual({ etapes: [], boites: [], minutes: 0 });
});

test('planSeance : une étape partagée par deux plats ne se fait qu\'une fois', () => {
  const riz = { texte: 'Riz : cuire', minutes: 15, appareil: 'plaque' as const, passif: true };
  const partages = new Map<string, Plat>([
    ['four', { ...base, id: 'four', nom: 'four', etapes: [riz, { texte: 'Poulet', minutes: 12, appareil: 'airfryer', passif: true }] }],
    ['pates', { ...base, id: 'pates', nom: 'pates', etapes: [riz, { texte: 'Sauce', minutes: 5, appareil: 'plaque', passif: false }] }],
  ]);
  const p = planSeance(LOT, semaine, partages);
  expect(p.etapes.map((e) => e.texte)).toEqual(['Riz : cuire', 'Poulet', 'Sauce']);
  expect(p.minutes).toBe(20);
});
