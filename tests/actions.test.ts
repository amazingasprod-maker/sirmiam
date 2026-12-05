import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, test } from 'vitest';
import { db, majReglages } from '../src/db/schema';
import { ajouterJours, aujourdhui, lundiDe } from '../src/domain/dates';
import { lundiAGenerer } from '../src/domain/semaine';
import { REGLAGES_DEFAUT } from '../src/domain/types';
import {
  ajouterLibre,
  ajouterLibres,
  basculerCollation,
  basculerDejaLa,
  basculerEtape,
  basculerLibre,
  basculerPris,
  changerPlat,
  creerSemaine,
  enregistrerPlat,
  enregistrerPrix,
  lancerMinuteur,
  marquerMange,
  retirerPlat,
  supprimerLibre,
  terminerSeance,
} from '../src/state/actions';

// la semaine que l'app générerait aujourd'hui
const jour = aujourdhui();
const lundi = lundiAGenerer(jour, lundiDe(jour), REGLAGES_DEFAUT.joursSeance);

beforeAll(async () => {
  await db.open();
  await majReglages({ cibleProt: 145 });
  await creerSemaine(lundi);
});

describe('semaine', () => {
  test('creerSemaine écrit 21 repas et les collations', async () => {
    const s = (await db.semaines.get(lundi))!;
    expect(s.repas).toHaveLength(21);
    expect(s.collation.prevues).toBe(5);
    expect(s.facteur).toBeGreaterThanOrEqual(0.75);
  });

  test('marquerMange ne touche qu\'un repas', async () => {
    await marquerMange(lundi, lundi, 'midi', true);
    const s = (await db.semaines.get(lundi))!;
    expect(s.repas.filter((r) => r.mange)).toHaveLength(1);
    expect(s.repas.find((r) => r.jour === lundi && r.moment === 'midi')!.mange).toBe(true);
    await marquerMange(lundi, lundi, 'midi', false);
    expect((await db.semaines.get(lundi))!.repas.some((r) => r.mange)).toBe(false);
  });

  test('basculerCollation : une par jour, un second toucher l\'annule', async () => {
    await basculerCollation(lundi, lundi);
    expect((await db.semaines.get(lundi))!.collation.prises).toEqual([lundi]);
    await basculerCollation(lundi, lundi);
    expect((await db.semaines.get(lundi))!.collation.prises).toEqual([]);
  });

  test('changerPlat remplace le plat dans tout le lot', async () => {
    const s = (await db.semaines.get(lundi))!;
    const cible = s.repas.find((r) => r.moment === 'soir' && r.lot !== null)!;
    const utilises = new Set(s.repas.map((r) => r.platId));
    const nouveau = (await db.plats.toArray()).find((p) => p.type === 'repas' && !utilises.has(p.id))!;
    await changerPlat(lundi, cible, nouveau);
    const apres = (await db.semaines.get(lundi))!;
    const duLot = apres.repas.filter((r) => r.moment === 'soir' && r.lot === cible.lot);
    expect(duLot.every((r) => r.platId === nouveau.id)).toBe(true);
    expect(apres.repas.some((r) => r.platId === cible.platId && r.lot === cible.lot && r.moment === 'soir')).toBe(false);
  });

  test('régénérer la même semaine change les plats du midi', async () => {
    const avant = (await db.semaines.get(lundi))!.repas.find((r) => r.moment === 'midi' && r.platId)!.platId;
    await creerSemaine(lundi);
    const apres = (await db.semaines.get(lundi))!.repas.find((r) => r.moment === 'midi' && r.platId)!.platId;
    expect(apres).not.toBe(avant);
  });
});

describe('courses', () => {
  test('pris, déjà là, ajouts libres et prix', async () => {
    await basculerPris(lundi, 'riz');
    await basculerDejaLa(lundi, 'huile-olive');
    await ajouterLibre(lundi, '  Papier cuisson  ');
    await ajouterLibre(lundi, '   ');
    let e = (await db.courses.get(lundi))!;
    expect(e.pris).toEqual(['riz']);
    expect(e.dejaLa).toEqual(['huile-olive']);
    expect(e.libres.map((l) => l.nom)).toEqual(['Papier cuisson']);
    await basculerLibre(lundi, e.libres[0].id);
    expect((await db.courses.get(lundi))!.libres[0].pris).toBe(true);
    await supprimerLibre(lundi, e.libres[0].id);
    await basculerPris(lundi, 'riz');
    e = (await db.courses.get(lundi))!;
    expect(e.libres).toEqual([]);
    await ajouterLibres(lundi, ['☐ Riz 1 kg', '', '- Avocats ×7', '• Lait 2 L']);
    e = (await db.courses.get(lundi))!;
    expect(e.libres.map((l) => l.nom)).toEqual(['Riz 1 kg', 'Avocats ×7', 'Lait 2 L']);
    expect(new Set(e.libres.map((l) => l.id)).size).toBe(3);
    for (const l of e.libres) await supprimerLibre(lundi, l.id);
    expect(e.pris).toEqual([]);
    await enregistrerPrix('riz', 1.99, 500);
    expect(await db.prix.get('riz')).toMatchObject({ prix: 1.99, quantite: 500 });
  });
});

describe('cuisine', () => {
  const lot = ajouterJours(lundi, -1);
  test('étapes, minuteur à heure de fin, séance terminée', async () => {
    const avant = Date.now();
    await lancerMinuteur(lot, 0, 35);
    let s = (await db.seances.get(lot))!;
    expect(s.minuteur!.etape).toBe(0);
    expect(s.minuteur!.fin).toBeGreaterThanOrEqual(avant + 35 * 60_000);
    await basculerEtape(lot, 0);
    s = (await db.seances.get(lot))!;
    expect(s.faites).toEqual([0]);
    expect(s.minuteur).toBeNull();
    await terminerSeance(lot, true);
    expect((await db.seances.get(lot))!.terminee).not.toBeNull();
  });
});

describe('plats', () => {
  test('un plat personnel avec sa photo, puis retiré', async () => {
    const modele = (await db.plats.get('p1'))!;
    await enregistrerPlat({ ...modele, id: 'perso-1', nom: 'Mon plat', perso: true }, { type: 'image/jpeg', octets: new Uint8Array([9, 8, 7]).buffer });
    expect((await db.plats.get('perso-1'))!.photo).toBe('photo:perso-1');
    expect((await db.photos.get('perso-1'))!.type).toBe('image/jpeg');
    await retirerPlat('perso-1', true);
    expect((await db.plats.get('perso-1'))!.retire).toBe(true);
  });
});
