# Conventions — CS2 Life Sim

Base : TypeScript strict + React 19 + Vite 6 (web). Ici, seulement nos choix propres au projet.

- **Langue du code et des commentaires** : anglais pour les identifiants, types et fichiers ; français/6 langues uniquement dans les packs UI (`src/i18n/` et `pickLang`).
- **Dossiers `src/`** :
  - `src/types/` : types partagés (`game.ts`).
  - `src/data/` : données statiques (rosters, ères, événements, patch notes).
  - `src/engine/` : règles métier pures, sans dépendance React.
  - `src/i18n/` : utilitaires de traduction (`pickLang`, `tr`).
  - `src/components/` : UI React ; onglets majeurs dans `src/components/tabs/` (chargés en `lazy()`).
- **Noms de fichiers** : `camelCase.ts` pour moteurs/données, `PascalCase.tsx` pour composants React, `*.test.ts` côte à côte dans `src/engine/`, E2E dans `tests/e2e/`.
- **Lignes & taille** : viser ~120 caractères max par ligne ; les fichiers > 1 000 lignes sont suivis dans [docs/DETTE.md](docs/DETTE.md).
- **Réglages & équilibrage** : centraliser dans `src/engine/balanceEngine.ts` et `src/data/`, jamais en dur dans l'UI.
- **Chemins** : toujours relatifs au projet (aucun chemin local personnel dans Git).
- **Commits** : Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
- **Sécurité** : ne jamais publier de rapport de faille ou d'exploit dans les commits, PR ou issues GitHub.
