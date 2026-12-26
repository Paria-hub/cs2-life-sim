[English](./README.md) · **Français** · [Español](./README.es.md) · [Português](./README.pt.md) · [Deutsch](./README.de.md) · [Русский](./README.ru.md)

# CS2 Life Sim — Road to Tier 1

Un simulateur web de carrière esport Counter-Strike (`CS:GO → CS2`, 2013–2027+) pensé pour les joueurs et les fans de la scène pro.

<p>
  <a href="https://paria-hub.github.io/cs2-life-sim/">
    <img src="https://img.shields.io/badge/%E2%96%B6_JOUER_MAINTENANT-paria--hub.github.io%2Fcs2--life--sim-f97316?style=for-the-badge" alt="Jouer à CS2 Life Sim en ligne" />
  </a>
  <a href="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml">
    <img src="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev" alt="Statut CI" />
  </a>
</p>

**[Jouer maintenant →](https://paria-hub.github.io/cs2-life-sim/)**

## Captures d'écran

| Création du joueur | Match Room 5v5 en direct | Classements HLTV & calendrier |
| :---: | :---: | :---: |
| ![Écran de création du joueur](./docs/images/creator.png) | ![Match Room 5v5 en direct](./docs/images/match-room.png) | ![Classements HLTV et calendrier](./docs/images/hltv.png) |

## Fonctionnalités clés

- **15 ans de Counter-Strike (2013–2027+) :** 8 ères de départ reliées aux rosters, maps, règles (`MR15`/`MR12`) et tournois historiques.
- **Match Room 5v5 jouable :** veto, knife round, pistol rounds, appels tactiques (`CT`/`T`), prolongation (`MR3`), scoreboard live et interview.
- **Mercato & contrats :** rachats, prêts, options d'achat, trades à 2 et 3 équipes, agents libres, salary cap et mouvements IA autonomes.
- **Scène compétitive :** `FACEIT` (Elo jusqu'à `5000`), `ESEA` (14 rangs + playoffs Top 4), académies, coupes, LANs et Majors.
- **Hors-ligne & multilingue :** 4 slots locaux avec backup atomique, sync cloud Supabase optionnelle, PWA installable et 6 langues (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`).

## Comment jouer

- **But :** créer un joueur (14–30 ans), monter des files locales jusqu'aux équipes Tier 1 et aux Majors, puis entrer au Hall of Fame à la retraite.
- **Un mois de jeu :** chaque tour vaut un mois. Sans contrat, fais un travail ou un entraînement le matin, dépense tes points d'action, puis clique sur **Mois suivant** (salaires, vieillissement, classements, mercato).
- **Les 6 AP :** tu disposes de `6` points d'action (`AP`) par mois pour les matchs, l'entraînement, les scrims, le stream, le scouting et les relations. Le burnout ou une blessure peut réduire ce total temporairement.

## Installation locale

Nécessite **Node.js 22** (version identique dans `.github/workflows/ci.yml` et `.github/workflows/deploy.yml`).

```bash
git clone https://github.com/Paria-hub/cs2-life-sim.git
cd cs2-life-sim
npm install
npm run dev
```

Ouvre ensuite `http://localhost:5173/cs2-life-sim/`.

## Commandes

| Commande | Description |
| :--- | :--- |
| `npm run dev` | Lance le serveur local Vite avec rechargement à chaud |
| `npm run typecheck` | Vérifie le typage TypeScript strict (`tsc --noEmit`) |
| `npm run build` | Vérifie le typage puis compile le build de production dans `dist/` |
| `npm test` | Exécute les tests unitaires et de régression Vitest |
| `npm run test:e2e` | Lance les tests Playwright (`360px`, `390px`, `430px`, `1280px`) |
| `npm run preview` | Sert le build de production en local |

## Structure du projet

```text
src/
  types/game.ts       # Contrats TypeScript de l'état du jeu
  data/               # Équipes, rosters par ère, événements, maps, sponsors, patch notes
  engine/             # Logique pure du jeu, sauvegardes, auth, télémétrie et tests
  i18n/               # Dictionnaires et helpers pour les 6 langues
  components/         # Écrans, onglets, modales et composants réutilisables
public/               # Icônes, fonds, logos pixel art, Service Worker
supabase/             # Schémas SQL, règles RLS et fonctions RPC
tests/e2e/            # Tests end-to-end Playwright mobile et desktop
docs/                 # Guide d'architecture et cahiers des charges traduits
```

Voir [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) (en anglais) pour comprendre l'organisation interne.

## État du projet

**Pré-alpha (`v0.0.1`).** Jouable en ligne et déployé automatiquement depuis `main`.

Limites connues :
- **Difficile / Realism+**, **Head Coach** et les **5 Défis Carrière** sont volontairement verrouillés sur l'écran de départ.
- La logique solo (argent, Elo, progression, sauvegardes locales) tourne dans le navigateur ; Supabase protège les comptes, les sauvegardes cloud et les règles serveur.
- Le Hall of Fame en ligne lit la table `hof_scores` (colonne `legacy`) ; la retraite archive actuellement la carrière en local uniquement.

## Contribuer, Sécurité, Licence & Crédits

- Guide de contribution : [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- Politique de sécurité : [`SECURITY.md`](./SECURITY.md)
- Licence du code : **GNU AGPL-3.0** — [`LICENSE`](./LICENSE) (code source uniquement)
- Crédits et origine des images : [`CREDITS.md`](./CREDITS.md)
- Contributeurs : [`CONTRIBUTORS.md`](./CONTRIBUTORS.md)
- Historique : [`CHANGELOG.md`](./CHANGELOG.md) · Specs : [`TECHNICAL_SPECIFICATIONS.md`](./TECHNICAL_SPECIFICATIONS.md) ([EN](./docs/specs/TECHNICAL_SPECIFICATIONS.en.md))

## Avertissement

Projet de fan non officiel, sans aucun lien avec Valve Corporation, HLTV, FACEIT, ESEA ni les équipes ou joueurs cités dans le jeu.
