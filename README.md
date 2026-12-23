# CS2 Life Sim — Road to Tier 1 (`v0.0.1` Pré-Alpha)

Simulation de carrière esport **Counter-Strike (CS:GO → CS2, 2013–2026)** jouable directement dans le navigateur.

> **Statut :** Pré-alpha **`v0.0.1`** (développement local sur **Vite + React 18 + TypeScript strict**).
> La documentation détaillée se trouve dans [`CAHIER_DES_CHARGES.md`](./CAHIER_DES_CHARGES.md), la convention de versionage dans [`VERSIONING.md`](./VERSIONING.md) et l'historique dans [`CHANGELOG.md`](./CHANGELOG.md).

## Stack technique

- **Frontend** : React 18 + TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames`)
- **Bundler** : Vite 6
- **Tests** : Vitest
- **Backend / Classement** : Supabase (RLS public en lecture/insertion, aucune clé privée côté client)
- **Hébergement prévu** : GitHub Pages via GitHub Actions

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

## Contribuer & Sécurité

- Workflow Git et conventions de commits : [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- Politique de sécurité et signalement : [`SECURITY.md`](./SECURITY.md)
