import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, test } from 'vitest';
import { exporter, importer, SauvegardeInvalide, toutEffacer, valider } from '../src/db/backup';
import { completerCatalogue, lireReglages, majReglages, MiamDB } from '../src/db/schema';
import { PLATS } from '../src/db/plats';
import { INGREDIENTS } from '../src/db/ingredients';
import type { Plat } from '../src/domain/types';

let n = 0;
let base: MiamDB;
beforeEach(async () => {
  base = new MiamDB(`test-${++n}`);
  await base.open();
});

describe('base', () => {
  test('première ouverture : catalogue de départ et réglages', async () => {
    expect(await base.plats.count()).toBe(PLATS.length);
    expect(await base.ingredients.count()).toBe(INGREDIENTS.length);
    expect((await lireReglages(base)).exclusions).toEqual(['porc']);
    expect((await lireReglages(base)).seancesSport).toBe(5);
  });

  test('majReglages ne change que ce qu\'on lui donne', async () => {
    await majReglages({ poidsKg: 80, cibleProt: 144 }, base);
    const r = await lireReglages(base);
    expect(r.poidsKg).toBe(80);
    expect(r.frigoJours).toBe(4);
  });

  test('completerCatalogue garde les plats personnels et les plats retirés', async () => {
    const perso: Plat = { ...PLATS[4], id: 'perso-1', nom: 'Mon plat', perso: true };
    await base.plats.put(perso);
    await base.plats.update('p1', { retire: true });
    await base.plats.delete('p2');
    expect(await completerCatalogue(base)).toBe(1);
    expect((await base.plats.get('perso-1'))?.nom).toBe('Mon plat');
    expect((await base.plats.get('p1'))?.retire).toBe(true);
    expect(await base.plats.get('p2')).toBeDefined();
  });
});

describe('sauvegarde', () => {
  test('aller-retour identique, photos comprises', async () => {
    await majReglages({ poidsKg: 82 }, base);
    await base.prix.put({ ingredientId: 'riz', prix: 1.99, quantite: 500, date: 1 });
    await base.photos.put({ id: 'ph1', type: 'image/jpeg', octets: new Uint8Array([1, 2, 3, 250]).buffer });
    const fichier = JSON.parse(JSON.stringify(await exporter(base, 42)));

    const autre = new MiamDB(`test-${++n}`);
    await autre.open();
    await importer(fichier, autre);
    expect((await lireReglages(autre)).poidsKg).toBe(82);
    expect(await autre.prix.get('riz')).toMatchObject({ prix: 1.99, quantite: 500 });
    expect([...new Uint8Array((await autre.photos.get('ph1'))!.octets)]).toEqual([1, 2, 3, 250]);
    expect(await autre.plats.count()).toBe(PLATS.length);
  });

  test('un fichier d\'une autre app est refusé, la base reste intacte', async () => {
    await base.prix.put({ ingredientId: 'riz', prix: 1.99, quantite: 500, date: 1 });
    await expect(importer({ format: 'sir-fit', version: 1 }, base)).rejects.toThrow("Ce fichier n'est pas une sauvegarde Sir Miam.");
    await expect(importer('du texte', base)).rejects.toBeInstanceOf(SauvegardeInvalide);
    expect(await base.prix.count()).toBe(1);
    expect(await base.plats.count()).toBe(PLATS.length);
  });

  test('un fichier abîmé est refusé, la base reste intacte', async () => {
    const fichier = JSON.parse(JSON.stringify(await exporter(base, 1)));
    fichier.semaines = [{ id: 12 }];
    expect(() => valider(fichier)).toThrow(/abîmé/);
    await expect(importer(fichier, base)).rejects.toBeInstanceOf(SauvegardeInvalide);
    expect(await base.plats.count()).toBe(PLATS.length);
  });

  test('une sauvegarde plus récente que l\'app est refusée', async () => {
    const fichier = JSON.parse(JSON.stringify(await exporter(base, 1)));
    fichier.version = 2;
    expect(() => valider(fichier)).toThrow(/plus récente/);
  });

  test('toutEffacer remet le catalogue de départ', async () => {
    await base.prix.put({ ingredientId: 'riz', prix: 1.99, quantite: 500, date: 1 });
    await base.plats.delete('p1');
    await toutEffacer(base);
    expect(await base.prix.count()).toBe(0);
    expect(await base.plats.count()).toBe(PLATS.length);
  });
});
