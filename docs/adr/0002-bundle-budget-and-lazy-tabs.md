# 0002 · Budget de bundle strict (`index < 400 KB`) et onglets `lazy()`
Date : 2026-12-31 · État : acceptée

## Contexte
L'application est un jeu web joué sur desktop et mobile (GitHub Pages). Le chargement initial doit rester rapide même sur réseau mobile.

## Décision
Charger les onglets lourds via `React.lazy()`, séparer les gros chunks (`career-engines`, `rosters-data`, `patch-notes`, `i18n-pack`) dans `vite.config.ts`, et bloquer tout dépassement via `scripts/check-bundle-budget.mjs` (`index-*.js < 400 KB`, zéro warning circulaire).

## Conséquences
- Mieux : premier affichage rapide, contrôle automatique à chaque build.
- Moins bien : nécessite de garder les imports croisés propres entre moteurs et UI.
