# Convention de versionage — CS2 Life Sim

Ce projet utilise le **Semantic Versioning (`MAJOR.MINOR.PATCH`)** à partir de la **V20.0.0**.
La **Patch Note** (`src/data/patchNotes.ts`) est la **source unique de vérité** : le badge de version dans le jeu et la modale **📝 Patch Notes** lisent directement ce fichier.

---

## 1. Format des versions

| Chiffre | Quand l'incrémenter | Exemples |
| :--- | :--- | :--- |
| **`MAJOR`** (`20` → `21`) | Refonte d'architecture ou changement cassant | Migration HTML/JS → React + TypeScript (`V20.0.0`) |
| **`MINOR`** (`20.0` → `20.1`) | Nouvelle feature rétro-compatible | Nouvel onglet, nouveaux tournois, nouveau mode |
| **`PATCH`** (`20.0.0` → `20.0.1`) | Correctif de bug, équilibrage ou polish UI | Fix contraste Mode Clair, fix tri HLTV, typo |

---

## 2. Catégories obligatoires dans chaque Patch Note

Chaque entrée dans `src/data/patchNotes.ts` utilise des tags stricts (`type`):

- **`new`** → Nouvelle feature visible par le joueur
- **`fix`** → Bug corrigé
- **`balance`** → Équilibrage (économie, Elo, taux de drop, quotas)
- **`ui`** → Amélioration visuelle / ergonomie / accessibilité

---

## 3. Checklist obligatoire avant chaque release

1. Mettre à jour **`APP_VERSION`** et ajouter la nouvelle entrée **en haut** de **`PATCH_NOTES`** dans `src/data/patchNotes.ts`.
2. Synchroniser **`version`** dans `package.json`.
3. Ajouter la même entrée en haut de **`CHANGELOG.md`**.
4. Vérifier `npm test` (**Vitest**) et `npm run build` (**`tsc --noEmit && vite build`**).
5. Passer le **Bot QA** sur les écrans modifiés (`0` erreur console).
6. Ne publier sur **GitHub Pages** qu'après validation explicite.

> **Règle d'or :** Si une modification n'est pas écrite dans `src/data/patchNotes.ts`, elle n'est pas considérée comme publiée.
