import { describe, expect, test } from 'vitest';
import { ajouterJours, ecartJours, jourSemaine, lundiDe } from '../src/domain/dates';
import { fmtChrono, fmtEuro, fmtNombre, fmtQuantite, lireDecimal, restant } from '../src/domain/format';

describe('dates', () => {
  test('lundiDe ramène au lundi de la semaine', () => {
    expect(lundiDe('2026-12-09')).toBe('2026-12-07');
    expect(lundiDe('2026-12-07')).toBe('2026-12-07');
    expect(lundiDe('2026-12-13')).toBe('2026-12-07');
  });
  test('ajouterJours passe les mois et les années', () => {
    expect(ajouterJours('2026-12-31', 1)).toBe('2027-01-01');
    expect(ajouterJours('2026-12-07', -1)).toBe('2026-12-06');
  });
  test('jourSemaine : lundi = 0, dimanche = 6', () => {
    expect(jourSemaine('2026-12-07')).toBe(0);
    expect(jourSemaine('2026-12-13')).toBe(6);
  });
  test('ecartJours', () => {
    expect(ecartJours('2026-12-09', '2026-12-13')).toBe(4);
  });
});

describe('format', () => {
  test('lireDecimal accepte la virgule et refuse le reste', () => {
    expect(lireDecimal('2,49')).toBe(2.49);
    expect(lireDecimal('2.49')).toBe(2.49);
    expect(lireDecimal(' 12 ')).toBe(12);
    expect(lireDecimal('')).toBeNull();
    expect(lireDecimal('-1')).toBeNull();
    expect(lireDecimal('abc')).toBeNull();
    expect(lireDecimal('1,2,3')).toBeNull();
  });
  test('fmtEuro', () => {
    expect(fmtEuro(43.2)).toBe('43,20 €');
    expect(fmtEuro(0.99)).toBe('0,99 €');
  });
  test('fmtNombre', () => {
    expect(fmtNombre(62.5)).toBe('62,5');
    expect(fmtNombre(80)).toBe('80');
  });
  test('fmtQuantite', () => {
    expect(fmtQuantite(1200, 'g')).toBe('1,2 kg');
    expect(fmtQuantite(1000, 'g')).toBe('1 kg');
    expect(fmtQuantite(900, 'g')).toBe('900 g');
    expect(fmtQuantite(6, 'piece')).toBe('6 pièces');
    expect(fmtQuantite(1, 'piece')).toBe('1 pièce');
    expect(fmtQuantite(1000, 'ml')).toBe('1 l');
    expect(fmtQuantite(250, 'ml')).toBe('250 ml');
  });
  test('fmtChrono', () => {
    expect(fmtChrono(760)).toBe('12:40');
    expect(fmtChrono(59)).toBe('0:59');
    expect(fmtChrono(3725)).toBe('1:02:05');
  });
  test('restant se cale sur une heure de fin', () => {
    expect(restant(10_000, 4_000)).toBe(6);
    expect(restant(10_000, 9_001)).toBe(1);
    expect(restant(10_000, 12_000)).toBe(0);
  });
});

describe('compléments', () => {
  test('numeroSemaine : semaine ISO', async () => {
    const { numeroSemaine, libelleSemaine, libelleJour } = await import('../src/domain/dates');
    expect(numeroSemaine('2026-12-09')).toBe(50);
    expect(numeroSemaine('2027-01-01')).toBe(53);
    expect(libelleSemaine('2026-12-07')).toBe('7 au 13 déc.');
    expect(libelleSemaine('2026-12-28')).toBe('28 déc. au 3 janv.');
    expect(libelleJour('2026-12-09')).toBe('mer 9 déc.');
  });
  test('fmtDuree', async () => {
    const { fmtDuree } = await import('../src/domain/format');
    expect(fmtDuree(35)).toBe('35 min');
    expect(fmtDuree(70)).toBe('1 h 10');
    expect(fmtDuree(120)).toBe('2 h');
  });
});
