// Catalogue de départ : 16 plats validés par l'utilisateur le 04/12/2026 (M1 retiré)
// et 4 collations d'avant séance de sport. Aucun plat ne contient de porc.
// Quantités : pour UNE portion, poids crus. Matériel de l'utilisateur : four, airfryer,
// micro-ondes, plaque. Durées de cuisson : indicatives, à vérifier à la cuisson.
import type { Etape, Plat } from '../domain/types';

const plaque = (texte: string, minutes: number, passif = false): Etape => ({ texte, minutes, appareil: 'plaque', passif });
const four = (texte: string, minutes: number): Etape => ({ texte, minutes, appareil: 'four', passif: true });
const airfryer = (texte: string, minutes: number): Etape => ({ texte, minutes, appareil: 'airfryer', passif: true });
const main = (texte: string, minutes: number): Etape => ({ texte, minutes, appareil: 'aucun', passif: false });

// Étapes partagées : le même texte dans deux plats ne se fait qu'une fois par séance.
const RIZ = plaque('Riz : cuire à la casserole, à couvert', 15, true);
const OEUFS_DURS = plaque("Œufs durs : 10 min dans l'eau bouillante, puis eau froide", 12, true);
const HARICOTS_VERTS = plaque("Haricots verts : cuire à l'eau bouillante", 8);
const EPINARDS = plaque('Épinards : faire tomber à la poêle', 6);

type Graine = Omit<Plat, 'perso' | 'retire' | 'photo'> & { photo?: string };
const plat = (g: Graine): Plat => ({ photo: null, ...g, perso: false, retire: false });

export const PLATS: Plat[] = [
  // ---------- le matin ----------
  plat({
    id: 'm2', nom: 'Pudding de chia, lait, fruits rouges', court: 'Pudding de chia', suite: 'Lait, fruits rouges', type: 'matin', prep: 'lot', photo: 'plats/chia.jpg',
    ingredients: [{ id: 'chia', q: 30 }, { id: 'lait', q: 200 }, { id: 'fruits-rouges', q: 80 }, { id: 'miel', q: 10 }],
    etapes: [main('Pudding de chia : graines, lait et miel dans les bocaux, fruits rouges dessus', 5)],
  }),
  plat({
    id: 'm3', nom: "Flocons d'avoine de la veille, banane, lait", court: 'Avoine de la veille', suite: 'Banane, lait', type: 'matin', prep: 'lot',
    ingredients: [{ id: 'avoine', q: 60 }, { id: 'lait', q: 200 }, { id: 'banane', q: 1 }],
    etapes: [main('Avoine de la veille : flocons et lait dans les bocaux, la banane se coupe le matin', 5)],
  }),
  plat({
    id: 'm4', nom: "Skyr, flocons d'avoine, fruits rouges, noix", court: 'Skyr', suite: 'Avoine, fruits rouges, noix', type: 'matin', prep: 'minute',
    ingredients: [{ id: 'skyr', q: 200 }, { id: 'avoine', q: 40 }, { id: 'fruits-rouges', q: 80 }, { id: 'noix', q: 15 }],
    etapes: [],
  }),
  plat({
    id: 'm5', nom: 'Œufs durs, pain au levain, avocat', court: 'Œufs durs', suite: 'Pain au levain, avocat', type: 'matin', prep: 'lot',
    ingredients: [{ id: 'oeuf', q: 3 }, { id: 'pain-levain', q: 80 }, { id: 'avocat', q: 0.5 }],
    etapes: [OEUFS_DURS],
  }),

  // ---------- midi et soir ----------
  plat({
    id: 'p1', nom: 'Poulet épicé, riz, poivrons', court: 'Poulet épicé', suite: 'Riz, poivrons', type: 'repas', prep: 'lot', photo: 'plats/poulet-riz.jpg',
    ingredients: [{ id: 'poulet-filet', q: 180 }, { id: 'riz', q: 80 }, { id: 'poivron', q: 1 }, { id: 'huile-olive', q: 8 }, { id: 'paprika', q: 2 }],
    etapes: [RIZ, airfryer("Poulet épicé : couper, assaisonner au paprika, cuire à l'airfryer à 190 °C", 15), plaque('Poivrons : couper en lanières, saisir à la poêle', 8)],
  }),
  plat({
    id: 'p2', nom: 'Boulettes de bœuf, riz, crudités', court: 'Boulettes de bœuf', suite: 'Riz, crudités', type: 'repas', prep: 'lot',
    ingredients: [{ id: 'boeuf-hache', q: 160 }, { id: 'riz', q: 80 }, { id: 'concombre', q: 0.5 }, { id: 'tomate', q: 1 }, { id: 'oignon', q: 0.25 }, { id: 'huile-olive', q: 5 }, { id: 'paprika', q: 1 }],
    etapes: [RIZ, four("Boulettes : façonner avec l'oignon haché, cuire au four à 200 °C", 20), main('Crudités : couper concombre et tomates, garder à part', 6)],
  }),
  plat({
    id: 'p3', nom: 'Poulet au paprika, patate douce, brocoli', court: 'Poulet au paprika', suite: 'Patate douce, brocoli', type: 'repas', prep: 'lot', photo: 'plats/poulet-brocoli.jpg',
    ingredients: [{ id: 'poulet-filet', q: 180 }, { id: 'patate-douce', q: 250 }, { id: 'brocoli', q: 150 }, { id: 'yaourt', q: 50 }, { id: 'huile-olive', q: 8 }, { id: 'paprika', q: 2 }],
    etapes: [
      four('Patates douces : couper, huiler, cuire au four à 200 °C', 35),
      airfryer("Poulet au paprika : assaisonner, cuire à l'airfryer à 190 °C", 15),
      plaque("Brocoli : cuire à l'eau bouillante", 6),
      main('Sauce : yaourt, sel, poivre, dans un petit pot à part', 2),
    ],
  }),
  plat({
    id: 'p4', nom: 'Penne à la bolognaise de bœuf', court: 'Penne bolognaise', suite: 'Bœuf, tomate, mozzarella', type: 'repas', prep: 'lot', photo: 'plats/penne.jpg',
    ingredients: [{ id: 'penne', q: 90 }, { id: 'boeuf-hache', q: 150 }, { id: 'tomates-concassees', q: 150 }, { id: 'oignon', q: 0.4 }, { id: 'mozzarella', q: 30 }, { id: 'huile-olive', q: 5 }],
    etapes: [plaque("Penne : cuire à l'eau bouillante", 11, true), plaque("Bolognaise : saisir l'oignon et le bœuf, ajouter la tomate, laisser réduire, mozzarella à la fin", 15)],
  }),
  plat({
    id: 'p5', nom: 'Hauts de cuisse de poulet, riz, haricots verts', court: 'Cuisses de poulet', suite: 'Riz, haricots verts', type: 'repas', prep: 'lot', photo: 'plats/boites.jpg',
    ingredients: [{ id: 'poulet-cuisse', q: 180 }, { id: 'riz', q: 80 }, { id: 'haricots-verts', q: 150 }, { id: 'huile-olive', q: 5 }, { id: 'paprika', q: 2 }],
    etapes: [RIZ, airfryer("Hauts de cuisse : assaisonner, cuire à l'airfryer à 190 °C", 20), HARICOTS_VERTS],
  }),
  plat({
    id: 'p6', nom: 'Bavette, pommes de terre au four, carottes', court: 'Bavette', suite: 'Pommes de terre, carottes', type: 'repas', prep: 'lot',
    ingredients: [{ id: 'bavette', q: 170 }, { id: 'pomme-de-terre', q: 250 }, { id: 'carotte', q: 150 }, { id: 'huile-olive', q: 8 }],
    etapes: [four('Pommes de terre et carottes : couper, huiler, cuire au four à 200 °C', 35), plaque('Bavette : saisir à la poêle, 2 à 3 min par face, laisser reposer', 8)],
  }),
  plat({
    id: 'p7', nom: 'Saumon au four, riz, épinards', court: 'Saumon au four', suite: 'Riz, épinards', type: 'repas', prep: 'lot',
    ingredients: [{ id: 'saumon', q: 150 }, { id: 'riz', q: 80 }, { id: 'epinards', q: 150 }, { id: 'huile-olive', q: 3 }],
    etapes: [RIZ, four('Saumon : cuire au four à 180 °C', 15), EPINARDS],
  }),
  plat({
    id: 'p8', nom: 'Chili de bœuf, haricots rouges, riz', court: 'Chili de bœuf', suite: 'Haricots rouges, riz', type: 'repas', prep: 'lot', photo: 'plats/chili.jpg',
    ingredients: [{ id: 'boeuf-hache', q: 130 }, { id: 'haricots-rouges', q: 100 }, { id: 'tomates-concassees', q: 150 }, { id: 'riz', q: 70 }, { id: 'oignon', q: 0.4 }, { id: 'huile-olive', q: 5 }, { id: 'paprika', q: 2 }],
    etapes: [RIZ, plaque("Chili : saisir l'oignon et le bœuf, ajouter tomate, haricots rouges et paprika", 8), plaque('Chili : laisser mijoter à feu doux', 20, true)],
  }),
  plat({
    id: 'p9', nom: 'Émincé de dinde, pâtes complètes, courgettes', court: 'Émincé de dinde', suite: 'Pâtes complètes, courgettes', type: 'repas', prep: 'lot',
    ingredients: [{ id: 'dinde', q: 170 }, { id: 'pates-completes', q: 90 }, { id: 'courgette', q: 1 }, { id: 'tomates-concassees', q: 100 }, { id: 'huile-olive', q: 5 }],
    etapes: [plaque("Pâtes complètes : cuire à l'eau bouillante", 11, true), plaque('Dinde et courgettes : émincer, saisir à la poêle, ajouter la tomate', 12)],
  }),
  plat({
    id: 'p10', nom: 'Curry de poulet aux pois chiches, riz', court: 'Curry de poulet', suite: 'Pois chiches, riz', type: 'repas', prep: 'lot',
    ingredients: [{ id: 'poulet-filet', q: 150 }, { id: 'pois-chiches', q: 100 }, { id: 'lait-coco', q: 60 }, { id: 'tomates-concassees', q: 80 }, { id: 'riz', q: 70 }, { id: 'oignon', q: 0.4 }, { id: 'curry', q: 3 }, { id: 'huile-olive', q: 3 }],
    etapes: [RIZ, plaque("Curry : saisir l'oignon et le poulet, ajouter curry, tomate, lait de coco et pois chiches", 10), plaque('Curry : laisser mijoter à feu doux', 15, true)],
  }),
  plat({
    id: 'p11', nom: 'Salade de thon, pommes de terre, haricots verts, œuf', court: 'Salade de thon', suite: 'Pommes de terre, haricots verts, œuf', type: 'repas', prep: 'lot',
    ingredients: [{ id: 'thon', q: 120 }, { id: 'pomme-de-terre', q: 250 }, { id: 'haricots-verts', q: 120 }, { id: 'oeuf', q: 1 }, { id: 'huile-olive', q: 10 }],
    etapes: [plaque("Pommes de terre : cuire à l'eau, en morceaux", 20, true), OEUFS_DURS, HARICOTS_VERTS, main("Salade de thon : assembler, huile d'olive, sel, poivre. Se mange froide", 5)],
  }),
  plat({
    id: 'p12', nom: 'Lentilles corail, riz, épinards, œuf dur', court: 'Lentilles corail', suite: 'Riz, épinards, œuf dur', type: 'repas', prep: 'lot',
    ingredients: [{ id: 'lentilles-corail', q: 80 }, { id: 'riz', q: 60 }, { id: 'epinards', q: 150 }, { id: 'oeuf', q: 2 }, { id: 'tomates-concassees', q: 100 }, { id: 'curry', q: 2 }, { id: 'huile-olive', q: 3 }],
    etapes: [RIZ, plaque("Lentilles corail : cuire avec la tomate, le curry et de l'eau", 15, true), OEUFS_DURS, EPINARDS],
  }),

  // ---------- collations d'avant séance de sport ----------
  plat({ id: 'c1', nom: 'Banane et skyr', court: 'Banane et skyr', suite: '', type: 'collation', prep: 'minute', ingredients: [{ id: 'banane', q: 1 }, { id: 'skyr', q: 150 }], etapes: [] }),
  plat({
    id: 'c2', nom: 'Pain au levain, beurre de cacahuète, banane', court: 'Tartine cacahuète', suite: 'Pain au levain, banane', type: 'collation', prep: 'minute',
    ingredients: [{ id: 'pain-levain', q: 60 }, { id: 'beurre-cacahuete', q: 20 }, { id: 'banane', q: 1 }],
    etapes: [],
  }),
  plat({
    id: 'c3', nom: "Flocons d'avoine, lait, miel", court: 'Avoine au lait', suite: 'Miel', type: 'collation', prep: 'minute',
    ingredients: [{ id: 'avoine', q: 50 }, { id: 'lait', q: 200 }, { id: 'miel', q: 10 }],
    etapes: [],
  }),
  plat({
    id: 'c4', nom: 'Galettes de riz, miel, skyr', court: 'Galettes de riz', suite: 'Miel, skyr', type: 'collation', prep: 'minute',
    ingredients: [{ id: 'galettes-riz', q: 30 }, { id: 'miel', q: 15 }, { id: 'skyr', q: 150 }],
    etapes: [],
  }),
];
