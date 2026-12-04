# Sir Miam : système visuel « Plein cadre »

Écrit après la construction, depuis le code livré (`src/styles/tokens.css`,
`src/styles/app.css`). Choisi par l'utilisateur le 04/12/2026 parmi trois styles.

## Principe

Le prochain repas est l'écran. Noir, blanc, et une seule couleur qui veut
toujours dire la même chose : **il manque quelque chose**.

## Couleurs

| Jeton | Valeur | Rôle |
|---|---|---|
| `--fond` | `#050505` | Fond de l'app, texte posé sur le blanc et sur la braise |
| `--panneau` | `#141414` | Panneaux, tuiles prises, vignettes sans photo |
| `--blanc` | `#ffffff` | Texte, bouton principal, étape suivante, jour d'aujourd'hui |
| `--gris` | `#b9b9b9` | Libellés, texte secondaire (10:1 sur le fond) |
| `--sourd` | `#8d8d8d` | Passé, fait, onglets inactifs (6:1 sur le fond) |
| `--eteint` | `#7d7d7d` | Texte d'une tuile prise (4,6:1 sur le panneau) |
| `--trait`, `--trait-fin` | `#2a2a2a`, `#1c1c1c` | Filets |
| `--braise` | `#ff4a1c` | Ce qui manque : à acheter, protéines manquantes, sans prix, à cuisiner, minuteur fini |

La braise ne sert jamais de décor. Le vert et le rouge d'état n'existent pas :
« fait » se dit en gris barré, « manque » en braise.

## Typographie

- **Big Shoulders Display** (700 à 900), toujours en capitales, interligne 0,88 :
  noms de plats, chiffres, titres, bouton principal, minuteur.
- **Manrope** (500 à 800) : texte courant en bas de casse ; libellés en petites
  capitales de 11 px, graisse 700, interlettrage 0,14 em (classe `.cap`).
- Les deux polices sont servies par l'app (`public/fonts/`), jamais par un
  serveur tiers : l'app marche hors ligne.
- Champs de saisie à 16 px au minimum (iOS zoome en dessous).

## Formes

- Angles droits partout. Aucun arrondi, aucune ombre, aucun dégradé décoratif.
- Un seul dégradé, fonctionnel : le voile sombre qui rend le texte lisible sur
  une photo (`.photo::after`, `.scene::after`). Jamais de texte sur l'image nue.
- Filets de 1 px. Marge latérale de 16 px. Cibles tactiles de 44 px au moins.

## Images

- De vraies photos de plats, plein cadre sur l'accueil, en vignettes carrées
  ailleurs. Grisées quand le plat est mangé ou pas encore cuisiné.
- Un plat sans photo affiche son nom en capitales sur un panneau (`.sans-photo`).
  Jamais d'image d'emprunt, jamais d'émoji.
- Icônes : un seul jeu dessiné, grille 24, trait 1,6 (`src/ui/Icon.tsx`).

## Composants

| Composant | Classe | Règle |
|---|---|---|
| Héros | `.photo`, `.barres`, `.titre` | Photo sur 61 % de la hauteur, trois barres matin, midi, soir, nom en capitales de 48 à 76 px |
| Bilan | `.bilan`, `.seg` | Chiffre du jour en grand, barre segmentée : blanc = mangé, gris = prévu, contour braise = manque |
| Bouton principal | `.cta` | Blanc, texte noir en capitales, pleine largeur, 58 px. Un seul par écran |
| Bouton secondaire | `.ligne-btn` | Contour blanc de 1 px, petites capitales |
| Tuile de courses | `.tuile` | Braise = à acheter, panneau barré = pris, contour = déjà à la maison |
| Ligne de repas | `.ligne` | Vignette 56 px, moment, nom, protéines et calories à droite |
| Minuteur | `.chrono` | Chiffres de 88 à 128 px, lisibles de loin ; braise à zéro |
| Étape | `.etape` | L'étape suivante est en blanc sur toute la largeur |
| Panneau | `.sheet` | Monte du bas, fond panneau, se ferme au bouton retour |
| Onglets | `.tabbar` | Trois onglets fixes : Semaine, Courses, Cuisine |

## Mouvement

Court et utile : le panneau monte en 220 ms, le bouton principal s'enfonce
légèrement, la barre de progression glisse. Tout s'arrête avec « réduire les
animations ».

## À ne pas faire

Cartes blanches arrondies sur fond gris, bouton bleu, émojis, deuxième couleur
d'accent, anneaux de progression, texte sur photo sans voile. C'est le look que
l'utilisateur a refusé le 04/12/2026 (« ça fait trop IA »).
