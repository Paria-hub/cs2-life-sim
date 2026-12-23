# Guide de contribution — CS2 Life Sim

Merci de respecter strictement ce workflow Git/GitHub (standard industrie).

## 1. Architecture des branches

- **`main`** : branche de **production uniquement** (version stable et jouable). Aucun commit ni push direct.
- **`dev`** : branche d'**intégration principale**. Aucun commit ni push direct.
- **Sous-branches** : pour chaque tâche, correction ou amélioration, partir de `dev` à jour.

## 2. Convention de nommage

| Préfixe | Usage |
| :--- | :--- |
| `feat/<nom-court>` | Nouvelle fonctionnalité de jeu |
| `fix/<nom-court>` | Correction de bug |
| `refactor/<nom-court>` | Amélioration du code sans changement fonctionnel |
| `chore/<nom-court>` | Configuration, tooling, tests, maintenance |
| `docs/<nom-court>` | Documentation |
| `hotfix/<nom-court>` | Bug critique en prod (créée depuis `main`, mergée dans `main` puis réintégrée dans `dev`) |

## 3. Commits (Conventional Commits)

Utiliser des commits petits, atomiques et explicites :
- `feat: ...`
- `fix: ...`
- `refactor: ...`
- `chore: ...`
- `docs: ...`

## 4. Vérifications obligatoires avant merge

1. Une seule tâche cohérente par branche.
2. `npm run build` (`tsc --noEmit && vite build`) passe avec **0 erreur**.
3. `npm test` (Vitest) passe à **100 %**.
4. Indiquer dans la PR si un test manuel dans le navigateur est recommandé.

## 5. Stratégie de merge

- **Sous-branche → `dev`** : Pull Request en **Squash and merge**, puis suppression de la sous-branche.
- **`dev` → `main`** : uniquement lorsqu'une version jouable est validée, en **Merge commit** accompagné d'un tag SemVer (voir [`VERSIONING.md`](./VERSIONING.md)).
