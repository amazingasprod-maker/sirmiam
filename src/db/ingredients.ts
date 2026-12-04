// Généré par scripts/ciqual.py. Ne pas éditer à la main : corriger le script et relancer.
// Source : Anses, table Ciqual 2020 (licence ouverte). Valeurs pour 100 g.
import type { Ingredient } from '../domain/types';

export const INGREDIENTS: Ingredient[] = [
  // 36017 Poulet, filet, sans peau, cru
  { id: 'poulet-filet', nom: 'Blanc de poulet', rayon: 'viandes-poissons', unite: 'g', pour100: { kcal: 110, prot: 23.4, gluc: 0, lip: 1.5 }, source: 'ciqual:36017', contient: [] },
  // 36019 Poulet, haut de cuisse, viande, cru
  { id: 'poulet-cuisse', nom: 'Hauts de cuisse de poulet', rayon: 'viandes-poissons', unite: 'g', pour100: { kcal: 116, prot: 19.7, gluc: 0, lip: 4.12 }, source: 'ciqual:36019', contient: [] },
  // 6250 Boeuf, steak haché 5% MG, cru
  { id: 'boeuf-hache', nom: 'Bœuf haché 5 %', rayon: 'viandes-poissons', unite: 'g', pour100: { kcal: 130, prot: 21.9, gluc: 0.3, lip: 4.59 }, source: 'ciqual:6250', contient: ['boeuf'] },
  // 6212 Boeuf, bavette d'aloyau, crue
  { id: 'bavette', nom: 'Bavette de bœuf', rayon: 'viandes-poissons', unite: 'g', pour100: { kcal: 133, prot: 20.4, gluc: 0, lip: 5.67 }, source: 'ciqual:6212', contient: ['boeuf'] },
  // 36304 Dinde, escalope, crue
  { id: 'dinde', nom: 'Escalopes de dinde', rayon: 'viandes-poissons', unite: 'g', pour100: { kcal: 109, prot: 24.1, gluc: 0.51, lip: 1.22 }, source: 'ciqual:36304', contient: [] },
  // 26036 Saumon, cru, élevage
  { id: 'saumon', nom: 'Pavés de saumon', rayon: 'viandes-poissons', unite: 'g', pour100: { kcal: 194, prot: 20.5, gluc: 0, lip: 12.4 }, source: 'ciqual:26036', contient: ['poisson'] },
  // 22000 Oeuf, cru
  { id: 'oeuf', nom: 'Œufs', rayon: 'cremerie-oeufs', unite: 'piece', gParPiece: 50, pour100: { kcal: 140, prot: 12.7, gluc: 0.27, lip: 9.83 }, source: 'ciqual:22000', contient: ['oeuf'] },
  // 19041 Lait demi-écrémé, UHT
  { id: 'lait', nom: 'Lait demi-écrémé', rayon: 'cremerie-oeufs', unite: 'ml', pour100: { kcal: 47, prot: 3.38, gluc: 4.83, lip: 1.55 }, source: 'ciqual:19041', contient: ['lait'] },
  // 19644 Fromage blanc nature, 0% MG
  { id: 'skyr', nom: 'Skyr ou fromage blanc 0 %', rayon: 'cremerie-oeufs', unite: 'g', pour100: { kcal: 49.4, prot: 7.95, gluc: 3.89, lip: 0.044 }, source: 'ciqual:19644', contient: ['lait'] },
  // 19593 Yaourt, lait fermenté ou spécialité laitière, nature
  { id: 'yaourt', nom: 'Yaourt nature', rayon: 'cremerie-oeufs', unite: 'g', pour100: { kcal: 45.5, prot: 3.96, gluc: 2.65, lip: 1.5 }, source: 'ciqual:19593', contient: ['lait'] },
  // 19590 Mozzarella au lait de vache
  { id: 'mozzarella', nom: 'Mozzarella', rayon: 'cremerie-oeufs', unite: 'g', pour100: { kcal: 227, prot: 16.5, gluc: 0.75, lip: 17.7 }, source: 'ciqual:19590', contient: ['lait'] },
  // 9100 Riz blanc, cru
  { id: 'riz', nom: 'Riz blanc', rayon: 'epicerie', unite: 'g', pour100: { kcal: 352, prot: 7.04, gluc: 78, lip: 0.91 }, source: 'ciqual:9100', contient: [] },
  // 9810 Pâtes sèches standard, crues
  { id: 'penne', nom: 'Penne', rayon: 'epicerie', unite: 'g', pour100: { kcal: 336, prot: 11.5, gluc: 65.8, lip: 1.79 }, source: 'ciqual:9810', contient: ['gluten'] },
  // 9870 Pâtes sèches, au blé complet, crues
  { id: 'pates-completes', nom: 'Pâtes complètes', rayon: 'epicerie', unite: 'g', pour100: { kcal: 353, prot: 11.8, gluc: 67.6, lip: 2.2 }, source: 'ciqual:9870', contient: ['gluten'] },
  // 9311 Flocon d'avoine
  { id: 'avoine', nom: 'Flocons d\'avoine', rayon: 'epicerie', unite: 'g', pour100: { kcal: 367, prot: 13.3, gluc: 57.9, lip: 6.51 }, source: 'ciqual:9311', contient: ['gluten'] },
  // 15047 Chia, graine, séchée
  { id: 'chia', nom: 'Graines de chia', rayon: 'epicerie', unite: 'g', pour100: { kcal: 442, prot: 16.5, gluc: 7.72, lip: 30.7 }, source: 'ciqual:15047+calc', contient: [] },
  // 20535 Lentille corail, sèche
  { id: 'lentilles-corail', nom: 'Lentilles corail', rayon: 'epicerie', unite: 'g', pour100: { kcal: 328.4, prot: 27.7, gluc: 44.9, lip: 0.8 }, source: 'ciqual:20535+calc', contient: [] },
  // 20532 Pois chiche, appertisé, égoutté
  { id: 'pois-chiches', nom: 'Pois chiches en conserve', rayon: 'epicerie', unite: 'g', pour100: { kcal: 122, prot: 6.74, gluc: 15, lip: 2.68 }, source: 'ciqual:20532+calc', contient: [] },
  // 20524 Haricot rouge, appertisé, égoutté
  { id: 'haricots-rouges', nom: 'Haricots rouges en conserve', rayon: 'epicerie', unite: 'g', pour100: { kcal: 108, prot: 8.31, gluc: 13, lip: 0.97 }, source: 'ciqual:20524+calc', contient: [] },
  // 20169 Tomate, pulpe, appertisée
  { id: 'tomates-concassees', nom: 'Tomates concassées en conserve', rayon: 'epicerie', unite: 'g', pour100: { kcal: 26.1, prot: 1.2, gluc: 3.63, lip: 0 }, source: 'ciqual:20169', contient: [] },
  // 26039 Thon, au naturel, appertisé, égoutté
  { id: 'thon', nom: 'Thon au naturel', rayon: 'epicerie', unite: 'g', pour100: { kcal: 111, prot: 26.8, gluc: 0, lip: 0.4 }, source: 'ciqual:26039', contient: ['poisson'] },
  // 18041 Lait de coco ou Crème de coco
  { id: 'lait-coco', nom: 'Lait de coco', rayon: 'epicerie', unite: 'ml', pour100: { kcal: 188, prot: 1.77, gluc: 3.4, lip: 18.4 }, source: 'ciqual:18041', contient: [] },
  // 17270 Huile d'olive vierge extra
  { id: 'huile-olive', nom: 'Huile d\'olive', rayon: 'epicerie', unite: 'g', pour100: { kcal: 900, prot: 0, gluc: 0, lip: 99.9 }, source: 'ciqual:17270', contient: [] },
  // 31008 Miel
  { id: 'miel', nom: 'Miel', rayon: 'epicerie', unite: 'g', pour100: { kcal: 329, prot: 0.56, gluc: 81.7, lip: 0 }, source: 'ciqual:31008+calc', contient: [] },
  // 15202 Beurre de cacahuète ou Pâte d'arachide
  { id: 'beurre-cacahuete', nom: 'Beurre de cacahuète', rayon: 'epicerie', unite: 'g', pour100: { kcal: 635.7, prot: 22.2, gluc: 16.1, lip: 52.5 }, source: 'ciqual:15202+calc', contient: [] },
  // 7352 Galette de riz soufflé complet
  { id: 'galettes-riz', nom: 'Galettes de riz soufflé', rayon: 'epicerie', unite: 'g', pour100: { kcal: 385, prot: 7.32, gluc: 80.5, lip: 3 }, source: 'ciqual:7352', contient: [] },
  // 15005 Noix, séchée, cerneaux
  { id: 'noix', nom: 'Cerneaux de noix', rayon: 'epicerie', unite: 'g', pour100: { kcal: 699.8, prot: 13.3, gluc: 6.88, lip: 67.3 }, source: 'ciqual:15005+calc', contient: [] },
  // 11049 Paprika
  { id: 'paprika', nom: 'Paprika', rayon: 'epicerie', unite: 'g', pour100: { kcal: 319, prot: 14.1, gluc: 19.1, lip: 12.9 }, source: 'ciqual:11049', contient: [] },
  // 11005 Curry, poudre
  { id: 'curry', nom: 'Curry en poudre', rayon: 'epicerie', unite: 'g', pour100: { kcal: 301, prot: 14.5, gluc: 2.63, lip: 14 }, source: 'ciqual:11005', contient: [] },
  // 7002 Pain, baguette ou boule, au levain
  { id: 'pain-levain', nom: 'Pain au levain', rayon: 'pain', unite: 'g', pour100: { kcal: 261, prot: 7.41, gluc: 53.1, lip: 1.3 }, source: 'ciqual:7002', contient: ['gluten'] },
  // 20041 Poivron, vert, jaune ou rouge, cru
  { id: 'poivron', nom: 'Poivrons', rayon: 'fruits-legumes', unite: 'piece', gParPiece: 150, pour100: { kcal: 26.8, prot: 0.8, gluc: 4.55, lip: 0.27 }, source: 'ciqual:20041+calc', contient: [] },
  // 20057 Brocoli, cru
  { id: 'brocoli', nom: 'Brocoli', rayon: 'fruits-legumes', unite: 'g', pour100: { kcal: 36, prot: 3.95, gluc: 1.7, lip: 0.48 }, source: 'ciqual:20057+calc', contient: [] },
  // 4101 Patate douce, crue
  { id: 'patate-douce', nom: 'Patates douces', rayon: 'fruits-legumes', unite: 'g', pour100: { kcal: 86.3, prot: 1.51, gluc: 18.3, lip: 0.15 }, source: 'ciqual:4101', contient: [] },
  // 4008 Pomme de terre, sans peau, crue
  { id: 'pomme-de-terre', nom: 'Pommes de terre', rayon: 'fruits-legumes', unite: 'g', pour100: { kcal: 80.5, prot: 2.16, gluc: 16.2, lip: 0.18 }, source: 'ciqual:4008', contient: [] },
  // 20009 Carotte, crue
  { id: 'carotte', nom: 'Carottes', rayon: 'fruits-legumes', unite: 'g', pour100: { kcal: 40.2, prot: 0.63, gluc: 7.59, lip: 0 }, source: 'ciqual:20009', contient: [] },
  // 20020 Courgette, pulpe et peau, crue
  { id: 'courgette', nom: 'Courgettes', rayon: 'fruits-legumes', unite: 'piece', gParPiece: 200, pour100: { kcal: 16.5, prot: 1.23, gluc: 1.8, lip: 0.26 }, source: 'ciqual:20020', contient: [] },
  // 20019 Concombre, pulpe et peau, cru
  { id: 'concombre', nom: 'Concombres', rayon: 'fruits-legumes', unite: 'piece', gParPiece: 300, pour100: { kcal: 15.6, prot: 0.64, gluc: 2.54, lip: 0.11 }, source: 'ciqual:20019', contient: [] },
  // 20047 Tomate, crue
  { id: 'tomate', nom: 'Tomates', rayon: 'fruits-legumes', unite: 'piece', gParPiece: 120, pour100: { kcal: 19.3, prot: 0.86, gluc: 2.49, lip: 0.26 }, source: 'ciqual:20047', contient: [] },
  // 20034 Oignon, cru
  { id: 'oignon', nom: 'Oignons', rayon: 'fruits-legumes', unite: 'piece', gParPiece: 100, pour100: { kcal: 39, prot: 1.1, gluc: 6.25, lip: 0.62 }, source: 'ciqual:20034+calc', contient: [] },
  // 13004 Avocat, pulpe, cru
  { id: 'avocat', nom: 'Avocats', rayon: 'fruits-legumes', unite: 'piece', gParPiece: 150, pour100: { kcal: 205, prot: 1.56, gluc: 0.83, lip: 20.6 }, source: 'ciqual:13004', contient: [] },
  // 13005 Banane, pulpe, crue
  { id: 'banane', nom: 'Bananes', rayon: 'fruits-legumes', unite: 'piece', gParPiece: 120, pour100: { kcal: 90.5, prot: 1.06, gluc: 19.7, lip: 0 }, source: 'ciqual:13005', contient: [] },
  // 20070 Haricot vert, surgelé, cru
  { id: 'haricots-verts', nom: 'Haricots verts surgelés', rayon: 'surgeles', unite: 'g', pour100: { kcal: 34, prot: 1.97, gluc: 4.35, lip: 0.17 }, source: 'ciqual:20070', contient: [] },
  // 20083 Épinard, surgelé, cru
  { id: 'epinards', nom: 'Épinards surgelés', rayon: 'surgeles', unite: 'g', pour100: { kcal: 24.9, prot: 2.87, gluc: 0.89, lip: 0.49 }, source: 'ciqual:20083+calc', contient: [] },
  // 13997 Fruits rouges, crus (framboises, fraises, groseilles, cassis)
  { id: 'fruits-rouges', nom: 'Fruits rouges surgelés', rayon: 'surgeles', unite: 'g', pour100: { kcal: 49.4, prot: 1.11, gluc: 7.88, lip: 0.31 }, source: 'ciqual:13997+calc', contient: [] },
];
