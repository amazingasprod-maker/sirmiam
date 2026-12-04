// Types du domaine. Les dates sont des chaînes `AAAA-MM-JJ`, la semaine va du
// lundi (0) au dimanche (6).

export type Moment = 'matin' | 'midi' | 'soir';
export const MOMENTS: Moment[] = ['matin', 'midi', 'soir'];

export type Exclusion = 'porc' | 'boeuf' | 'poisson' | 'lait' | 'oeuf' | 'gluten';
export const EXCLUSIONS: { id: Exclusion; nom: string }[] = [
  { id: 'porc', nom: 'Porc' },
  { id: 'boeuf', nom: 'Bœuf' },
  { id: 'poisson', nom: 'Poisson' },
  { id: 'lait', nom: 'Lait' },
  { id: 'oeuf', nom: 'Œufs' },
  { id: 'gluten', nom: 'Gluten' },
];

/** L'ordre de ce tableau est celui des rayons dans la liste de courses. */
export const RAYONS = [
  { id: 'fruits-legumes', nom: 'Fruits et légumes' },
  { id: 'viandes-poissons', nom: 'Viandes et poissons' },
  { id: 'cremerie-oeufs', nom: 'Crémerie et œufs' },
  { id: 'epicerie', nom: 'Épicerie' },
  { id: 'pain', nom: 'Pain' },
  { id: 'surgeles', nom: 'Surgelés' },
  { id: 'autre', nom: 'Autres' },
] as const;
export type Rayon = (typeof RAYONS)[number]['id'];

export interface Macros {
  kcal: number;
  prot: number;
  gluc: number;
  lip: number;
}

export interface Ingredient {
  id: string;
  nom: string;
  rayon: Rayon;
  /** unité des quantités de recette et de la liste de courses */
  unite: 'g' | 'ml' | 'piece';
  /** poids moyen d'une pièce, pour calculer les valeurs d'un ingrédient compté à la pièce */
  gParPiece?: number;
  /** valeurs pour 100 g (ou 100 ml) ; `null` = inconnu, jamais zéro par défaut */
  pour100: Macros | null;
  /** `ciqual:<code>` pour la table CIQUAL 2020 de l'ANSES, `perso` pour une saisie de l'utilisateur */
  source: string;
  contient: Exclusion[];
}

export type Appareil = 'four' | 'airfryer' | 'plaque' | 'aucun';

export interface Etape {
  texte: string;
  minutes: number;
  appareil: Appareil;
  /** l'appareil travaille seul : on passe à l'étape suivante pendant ce temps */
  passif: boolean;
}

export interface Plat {
  id: string;
  nom: string;
  /** titre court, en grand sur l'écran d'accueil (« Poulet épicé ») */
  court: string;
  /** la suite du titre (« Riz, poivrons ») */
  suite: string;
  type: 'matin' | 'repas' | 'collation';
  /** `lot` : cuisiné en séance et mis en boîtes ; `minute` : assemblé au moment de manger */
  prep: 'lot' | 'minute';
  /** quantités pour une portion, dans l'unité de l'ingrédient */
  ingredients: { id: string; q: number }[];
  etapes: Etape[];
  /** chemin d'une photo livrée avec l'app, ou `photo:<id>` pour une photo prise par l'utilisateur */
  photo: string | null;
  perso: boolean;
  retire: boolean;
}

export interface Repas {
  jour: string;
  moment: Moment;
  /** `null` = repas libre : rien de prévu */
  platId: string | null;
  /** date de la séance de cuisine qui le produit ; `null` pour un plat minute ou un repas libre */
  lot: string | null;
  mange: boolean;
}

export interface Semaine {
  /** date du lundi */
  id: string;
  repas: Repas[];
  /** collations d'avant séance de sport : non liées à un jour, `prises` garde les jours où l'utilisateur en a pris une */
  collation: { platId: string | null; prevues: number; prises: string[] };
  /** facteur de portion des repas, pour approcher la cible */
  facteur: number;
  creeLe: number;
}

export interface Reglages {
  id: 'app';
  /** séances de sport par semaine = collations prévues ; 0 = aucune */
  seancesSport: number;
  poidsKg: number | null;
  cibleProt: number | null;
  cibleKcal: number | null;
  exclusions: Exclusion[];
  /** jours de séance de cuisine, lundi = 0 */
  joursSeance: number[];
  /** durée maximale d'une boîte au frigo, en jours */
  frigoJours: 3 | 4;
  dernierExport: number | null;
}

export const REGLAGES_DEFAUT: Reglages = {
  id: 'app',
  seancesSport: 5,
  poidsKg: null,
  cibleProt: null,
  cibleKcal: null,
  exclusions: ['porc'],
  joursSeance: [6, 2],
  frigoJours: 4,
  dernierExport: null,
};

export interface EtatCourses {
  semaineId: string;
  pris: string[];
  dejaLa: string[];
  libres: { id: string; nom: string; pris: boolean }[];
}

export interface Prix {
  ingredientId: string;
  /** prix payé pour `quantite` (un paquet) */
  prix: number;
  quantite: number;
  date: number;
}

export interface SeanceCuisine {
  /** date de la séance */
  lot: string;
  /** index des étapes terminées dans le plan de séance */
  faites: number[];
  minuteur: { etape: number; fin: number } | null;
  terminee: number | null;
}
