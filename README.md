# Sir Miam

Repas, courses et cuisine de la semaine, en application web installable (PWA).
L'app choisit les plats, calcule la liste de courses et donne le plan de la
séance de cuisine. Les données restent sur l'appareil (aucun compte, aucun
serveur) et l'app fonctionne hors ligne.

Les valeurs nutritionnelles sont des estimations, pas un avis médical.

## Développement

```
npm install
npm run dev        serveur de développement
npm test           tests (Vitest)
npm run typecheck  vérification des types
npm run build      construction dans dist/
```

La publication sur GitHub Pages est automatique à chaque push sur `main`
(`.github/workflows/pages.yml`).

## Sources

- Valeurs nutritionnelles : table CIQUAL 2020 de l'ANSES, sous Licence Ouverte.
  Les calories absentes de la table sont calculées avec les facteurs du
  règlement (UE) n° 1169/2011, annexe XIV. Détail : `scripts/ciqual.py`.
- Polices : Big Shoulders Display et Manrope, sous SIL Open Font License 1.1.
  Détail : `public/fonts/LICENCE.md`.
- Photos d'exemple : Pexels. Détail : `public/plats/SOURCES.md`.
