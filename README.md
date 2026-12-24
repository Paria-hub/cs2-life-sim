# CS2 Life Sim — Road to Tier 1 (`v0.0.1` Pré-Alpha)

<p align="center">
  <a href="https://paria-hub.github.io/cs2-life-sim/">
    <img src="https://img.shields.io/badge/%E2%96%B6_JOUER_EN_LIGNE-paria--hub.github.io%2Fcs2--life--sim-f97316?style=for-the-badge&logo=counterstrike&logoColor=white" alt="Jouer en ligne à CS2 Life Sim" />
  </a>
</p>

Simulation de carrière esport **Counter-Strike (CS:GO → CS2, 2013–2027+)** jouable directement dans le navigateur.

> **Jouer maintenant :** [https://paria-hub.github.io/cs2-life-sim/](https://paria-hub.github.io/cs2-life-sim/)
>
> **Statut :** Pré-alpha **`v0.0.1`** (Vite + React 18 + TypeScript strict).
> La documentation détaillée se trouve dans [`TECHNICAL_SPECIFICATIONS.md`](./TECHNICAL_SPECIFICATIONS.md), la convention de versionage dans [`VERSIONING.md`](./VERSIONING.md) et l'historique dans [`CHANGELOG.md`](./CHANGELOG.md).

## Stack technique

- **Frontend** : React 18 + TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames`)
- **Bundler** : Vite 6
- **Tests** : Vitest
- **Backend / Classement** : Supabase (RLS public en lecture/insertion, aucune clé privée côté client)
- **Hébergement** : GitHub Pages ([paria-hub.github.io/cs2-life-sim](https://paria-hub.github.io/cs2-life-sim/)) via GitHub Actions

## Démarrage local

```bash
npm install
npm run dev
```

Puis ouvrir `http://localhost:5173/cs2-life-sim/`.

## Scripts disponibles

| Commande | Description |
| :--- | :--- |
| `npm run dev` | Lance le serveur de développement local (HMR) |
| `npm run build` | Vérifie le typage TypeScript (`tsc --noEmit`) puis compile la build de production |
| `npm test` | Exécute la suite de tests unitaires Vitest |

## Architecture (`src/`)

```text
src/
  types/game.ts          # Contrats TypeScript stricts (Single Source of Truth)
  data/                  # Équipes HLTV, pros, académies, sponsors, événements, patch notes
  i18n/                  # Détection auto langue Windows + FR/EN/ES/PT/RU
  engine/                # Elo FACEIT, étoiles, hype, chimie, sauvegardes 4 slots, audio, stats
  components/
    tabs/                # Onglets de jeu (FACEIT, ESEA, Comps, Académies, Contrats, HLTV, etc.)
    modals/              # Modales (Drops, Pick'Em, Awards, Events, Feedback, Admin ?admin=1)
```

## Contributeurs / Contributors

- **Paria** ([@Paria-hub](https://github.com/Paria-hub)) — Creator, Game Design & Product Owner
- **Antigravity** (*Google DeepMind*) — AI Co-Developer, TypeScript Architecture, QA & Assets
- Liste complète : [`CONTRIBUTORS.md`](./CONTRIBUTORS.md)

## Contribuer & Sécurité

- Workflow Git et conventions de commits : [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- Politique de sécurité et signalement : [`SECURITY.md`](./SECURITY.md)
