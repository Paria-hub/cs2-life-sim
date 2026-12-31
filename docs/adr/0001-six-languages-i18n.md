# 0001 · Support natif de 6 langues via `pickLang`
Date : 2026-12-31 · État : acceptée

## Contexte
Le jeu vise un public CS2 international (FR, EN, ES, PT, RU, DE) sans ajouter de dépendance i18n lourde au bundle.

## Décision
Centraliser les libellés multi-langues avec `pickLang(lang, { fr, en, es, pt, ru, de })` dans `src/i18n/uiText.ts` et garder le chunk `i18n-pack` séparé dans Vite.

## Conséquences
- Mieux : typage TypeScript strict sur les 6 langues, 0 kB de librairie i18n externe.
- Moins bien : risque de chaînes en dur FR/EN si un composant oublie `pickLang` (surveillé par tests/QA).
