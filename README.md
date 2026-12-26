**English** · [Français](./README.fr.md) · [Español](./README.es.md) · [Português](./README.pt.md) · [Deutsch](./README.de.md) · [Русский](./README.ru.md)

# CS2 Life Sim — Road to Tier 1

A browser-based Counter-Strike esports career simulator (`CS:GO → CS2`, 2013–2027+) for players and fans of the pro scene.

<p>
  <a href="https://paria-hub.github.io/cs2-life-sim/">
    <img src="https://img.shields.io/badge/%E2%96%B6_PLAY_NOW-paria--hub.github.io%2Fcs2--life--sim-f97316?style=for-the-badge" alt="Play CS2 Life Sim online" />
  </a>
  <a href="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml">
    <img src="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev" alt="CI status" />
  </a>
</p>

**[Play now →](https://paria-hub.github.io/cs2-life-sim/)**

## Screenshots

| Player Creator | Live 5v5 Match Room | HLTV Rankings & Calendar |
| :---: | :---: | :---: |
| ![Player creator screen](./docs/images/creator.png) | ![Live 5v5 Match Room](./docs/images/match-room.png) | ![HLTV rankings and calendar](./docs/images/hltv.png) |

## Key Features

- **15 years of Counter-Strike (2013–2027+):** 8 starting eras mapped to historical rosters, maps, rules (`MR15`/`MR12`), and tournaments.
- **Playable 5v5 Match Room:** Map veto, knife round, pistol rounds, tactical calls (`CT`/`T`), overtime (`MR3`), live scoreboard, and post-match interview.
- **Transfers & contracts:** Buyouts, loans, loan buy options, 2- and 3-team trades, free agents, salary caps, and autonomous AI roster moves.
- **Competitive ladder:** `FACEIT` (Elo up to `5000`), `ESEA` (14 ranks + Top 4 playoffs), academies, online cups, LANs, and Major brackets.
- **Offline-first & multilingual:** 4 local save slots with atomic backup, optional Supabase cloud sync, PWA install support, and 6 languages (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`).

## How to Play

- **Goal:** Create a player (aged 14–30), climb from local queues to Tier 1 teams and Majors, and retire into the Hall of Fame.
- **One month:** Each turn represents a month. Work or train in the morning when unsigned, spend your action points, and click **Next Month** to trigger salaries, aging, world rankings, and transfers.
- **The 6 AP:** You start each month with `6` Action Points (`AP`) shared across matches, training, scrims, streaming, scouting, and social interactions. Burnout or injury can temporarily reduce available AP.

## Local Setup

Requires **Node.js 22** (matching `.github/workflows/ci.yml` and `.github/workflows/deploy.yml`).

```bash
git clone https://github.com/Paria-hub/cs2-life-sim.git
cd cs2-life-sim
npm install
npm run dev
```

Open `http://localhost:5173/cs2-life-sim/`.

## Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite dev server with hot reload |
| `npm run typecheck` | Run strict TypeScript type-checking (`tsc --noEmit`) |
| `npm run build` | Type-check and build the production bundle into `dist/` |
| `npm test` | Run the Vitest unit and regression test suite |
| `npm run test:e2e` | Run Playwright end-to-end tests (`360px`, `390px`, `430px`, `1280px`) |
| `npm run preview` | Serve the production build locally |

## Project Structure

```text
src/
  types/game.ts       # Core TypeScript state contracts
  data/               # Teams, era rosters, events, maps, sponsors, patch notes
  engine/             # Pure game rules, saves, auth, telemetry, and tests
  i18n/               # 6-language translation dictionaries and helpers
  components/         # Screens, tabs, modals, and reusable UI widgets
public/               # Static icons, backdrops, team pixel logos, Service Worker
supabase/             # SQL schemas, RLS policies, and RPC definitions
tests/e2e/            # Playwright mobile and desktop test specs
docs/                 # Architecture guide and translated specifications
```

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for how the code fits together.

## Project Status

**Pre-alpha (`v0.0.1`).** Playable in the browser and continuously deployed from `main`.

Known limits:
- **Hard / Realism+**, **Head Coach**, and all **5 Career Challenges** are intentionally locked on the start screen until finished.
- Game logic (cash, Elo, progression, local saves) runs client-side in the browser; Supabase protects accounts, cloud saves, and server-side access rules.
- Online Hall of Fame reads the live `hof_scores` table (`legacy` column); in-game retirement currently archives locally only.

## Contributing, Security, License & Credits

- Contributing guide: [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- Security policy: [`SECURITY.md`](./SECURITY.md)
- Code license: **GNU AGPL-3.0** — [`LICENSE`](./LICENSE) (covers source code only)
- Asset credits & origin notes: [`CREDITS.md`](./CREDITS.md)
- Contributors: [`CONTRIBUTORS.md`](./CONTRIBUTORS.md)
- Changelog: [`CHANGELOG.md`](./CHANGELOG.md) · Specs: [`TECHNICAL_SPECIFICATIONS.md`](./TECHNICAL_SPECIFICATIONS.md) ([EN](./docs/specs/TECHNICAL_SPECIFICATIONS.en.md))

## Disclaimer

This is an unofficial fan project. It is not affiliated with, endorsed by, or connected to Valve Corporation, HLTV, FACEIT, ESEA, or any esports organization or player referenced in the game.
