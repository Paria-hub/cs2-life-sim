# Convention de versionage — CS2 Life Sim

Ce projet utilise un **Semantic Versioning honnête de phase pré-alpha (`0.x.y`)**.
Tant que le jeu n'est pas considéré comme une version finale complète, la majeure reste à **`0`**.

La **Patch Note** (`src/data/patchNotes.ts`) est la **source unique de vérité** : le badge de version en jeu et la modale **📝 Patch Notes** lisent directement ce fichier.

---

## 1. Format des versions (`vMAJOR.MINOR.PATCH`)

| Palier | Signification | Exemples |
| :--- | :--- | :--- |
| **`v0.0.1`, `v0.0.2`, …** | **Pré-alpha / Proto** : correctifs, ajustements, portage en cours | Base TS actuelle **`v0.0.1`**, fix UI **`v0.0.2`** |
| **`v0.1.0`, `v0.2.0`, …** | **Alpha** : gros ajout jouable et stable pour les testeurs | Nouvel arc gameplay complet, multijoueur |
| **`v0.9.0`** | **Bêta / Release Candidate** : toutes features finies, derniers tests | Équilibrage final avant sortie |
| **`v1.0.0`** | **Sortie publique complète** | Version jugée « finie » |

---

## 2. Catégories obligatoires dans chaque Patch Note

Chaque entrée dans `src/data/patchNotes.ts` utilise un tag strict (`type`) :

- **`new`** → Nouvelle feature visible par le joueur
- **`fix`** → Bug corrigé
- **`balance`** → Équilibrage (économie, Elo, taux de drop, quotas)
- **`ui`** → Amélioration visuelle / ergonomie / contraste

---

## 3. Checklist obligatoire avant chaque release

1. Mettre à jour **`APP_VERSION`** et ajouter la nouvelle entrée **en haut** de **`PATCH_NOTES`** dans `src/data/patchNotes.ts`.
2. Synchroniser **`version`** dans `package.json`, `index.html` et le badge de `StartScreen.tsx`.
3. Ajouter la même entrée en haut de **`CHANGELOG.md`**.
4. Vérifier `npm test` (**Vitest**) et `npm run build` (**`tsc --noEmit && vite build`**).
5. Passer le **Bot QA** sur les écrans modifiés (`0` erreur console).
6. Ne publier sur **GitHub Pages** qu'après validation explicite.
