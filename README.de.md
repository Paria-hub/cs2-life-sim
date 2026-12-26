[English](./README.md) · [Français](./README.fr.md) · [Español](./README.es.md) · [Português](./README.pt.md) · **Deutsch** · [Русский](./README.ru.md)

# CS2 Life Sim — Road to Tier 1

Ein browserbasierter Counter-Strike-Esports-Karrieresimulator (`CS:GO → CS2`, 2013–2027+) für Spieler und Fans der Pro-Szene.

<p>
  <a href="https://paria-hub.github.io/cs2-life-sim/">
    <img src="https://img.shields.io/badge/%E2%96%B6_JETZT_SPIELEN-paria--hub.github.io%2Fcs2--life--sim-f97316?style=for-the-badge" alt="CS2 Life Sim online spielen" />
  </a>
  <a href="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml">
    <img src="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev" alt="CI-Status" />
  </a>
</p>

**[Jetzt spielen →](https://paria-hub.github.io/cs2-life-sim/)**

## Screenshots

| Spieler-Erstellung | Live-5v5 Match Room | HLTV-Rankings & Kalender |
| :---: | :---: | :---: |
| ![Spieler-Erstellung](./docs/images/creator.png) | ![Live-5v5 Match Room](./docs/images/match-room.png) | ![HLTV-Rankings und Kalender](./docs/images/hltv.png) |

## Hauptfunktionen

- **15 Jahre Counter-Strike (2013–2027+):** 8 Start-Ären mit historischen Rosters, Maps, Regeln (`MR15`/`MR12`) und Turnieren.
- **Spielbarer 5v5 Match Room:** Veto, Knife Round, Pistol Rounds, taktische Calls (`CT`/`T`), Overtime (`MR3`), Live-Scoreboard und Interview.
- **Transfers & Verträge:** Buyouts, Leihen, Kaufoptionen, 2- & 3-Team-Trades, Free Agents, Salary Cap und autonome KI-Transfers.
- **Wettbewerbs-Szene:** `FACEIT` (Elo bis `5000`), `ESEA` (14 Ränge + Top-4-Playoffs), Academies, Cups, LANs und Majors.
- **Offline & mehrsprachig:** 4 lokale Slots mit atomarem Backup, optionaler Supabase-Cloud, PWA-Installation und 6 Sprachen (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`).

## Spielprinzip

- **Ziel:** Erstelle einen Spieler (14–30 J.), arbeite dich von lokalen Queues bis in Tier-1-Teams und Majors hoch und gehe in die Hall of Fame.
- **Ein Monat:** Jede Runde ist ein Monat. Arbeite oder trainiere morgens ohne Vertrag, nutze deine Aktionspunkte und klicke **Nächster Monat** (Gehälter, Alterung, Rankings, Transfers).
- **Die 6 AP:** Du startest jeden Monat mit `6` Aktionspunkten (`AP`) für Matches, Training, Scrims, Streams, Scouting und Kontakte. Burnout oder Verletzungen können sie vorübergehend senken.

## Lokale Installation

Benötigt **Node.js 22** (wie `.github/workflows/ci.yml` und `.github/workflows/deploy.yml`).

```bash
git clone https://github.com/Paria-hub/cs2-life-sim.git
cd cs2-life-sim
npm install
npm run dev
```

Öffne `http://localhost:5173/cs2-life-sim/`.

## Befehle

| Befehl | Beschreibung |
| :--- | :--- |
| `npm run dev` | Startet den lokalen Vite-Entwicklungsserver mit Hot Reload |
| `npm run typecheck` | Führt strikte TypeScript-Prüfung aus (`tsc --noEmit`) |
| `npm run build` | Prüft Typen und baut das Produktions-Bundle in `dist/` |
| `npm test` | Startet die Vitest-Unit- und Regressionstests |
| `npm run test:e2e` | Startet Playwright E2E (`360px`, `390px`, `430px`, `1280px`) |
| `npm run preview` | Stellt den Produktions-Build lokal bereit |

## Projektstruktur

```text
src/
  types/game.ts       # TypeScript-Verträge für den Spielzustand
  data/               # Teams, Ära-Rosters, Events, Maps, Sponsoren, Patch Notes
  engine/             # Reine Spiellogik, Saves, Auth, Telemetrie und Tests
  i18n/               # Wörterbücher und Helfer für alle 6 Sprachen
  components/         # Screens, Tabs, Modals und UI-Bausteine
public/               # Icons, Hintergründe, Pixel-Logos und Service Worker
supabase/             # SQL-Schemas, RLS-Regeln und RPC-Funktionen
tests/e2e/            # Playwright-End-to-End-Tests
docs/                 # Architekturleitfaden und übersetzte Spezifikationen
```

Siehe [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) (auf Englisch) für Details zur Architektur.

## Projektstatus

**Pre-Alpha (`v0.0.1`).** Im Browser spielbar und automatisch aus `main` bereitgestellt.

Bekannte Grenzen: **Schwer / Realism+**, **Head Coach** und alle **5 Karriere-Challenges** sind im Startscreen gesperrt. Die Solo-Logik läuft im Browser; Supabase schützt Konten, Cloud-Saves und Serverregeln. `HofTab` liest `hof_scores` (`legacy`), während der Ruhestand lokal archiviert.

## Mitwirken, Sicherheit, Lizenz & Credits

- [`CONTRIBUTING.md`](./CONTRIBUTING.md) · [`SECURITY.md`](./SECURITY.md) · [`LICENSE`](./LICENSE) (**GNU AGPL-3.0**, nur Code) · [`CREDITS.md`](./CREDITS.md) · [`CONTRIBUTORS.md`](./CONTRIBUTORS.md) · [`CHANGELOG.md`](./CHANGELOG.md) · [`TECHNICAL_SPECIFICATIONS.md`](./TECHNICAL_SPECIFICATIONS.md) ([DE](./docs/specs/TECHNICAL_SPECIFICATIONS.de.md))

## Hinweis

Inoffizielles Fanprojekt ohne Verbindung zu Valve Corporation, HLTV, FACEIT, ESEA oder den genannten Teams und Spielern.
