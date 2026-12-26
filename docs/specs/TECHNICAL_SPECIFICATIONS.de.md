[Français](../../TECHNICAL_SPECIFICATIONS.md) · [English](./TECHNICAL_SPECIFICATIONS.en.md) · [Español](./TECHNICAL_SPECIFICATIONS.es.md)
[Português](./TECHNICAL_SPECIFICATIONS.pt.md) · **Deutsch** · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

# Technisches & Funktionales Pflichtenheft — CS2 Life Sim (`v0.0.1` Pre-Alpha)

> **Eigentümer:** Paria (`Paria-hub`) · **Live:** `https://paria-hub.github.io/cs2-life-sim/`
> **CI-Status:** [![CI](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml)
> **Vollständige Historie:** [`CHANGELOG.md`](../../CHANGELOG.md) · **Architektur:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)

---

## 1. Karriere & Kern-Loop

- **Spieler-Erstellung:** Nickname (Schutz vor Pro-Namen & Homoglyphen), Geburtstag (14–30 J.), Herkunft und 2 Traits (Rerolls über `F5` gespeichert).
- **Ären:** `8` Start-Ären (`2013, 2015, 2017, 2019, 2021, 2023, 2025, 2027`) über `15` Kalenderjahre (`2013–2027+`).
- **Pre-Alpha-Sperren:** **Schwer / Realism+**, **Head Coach** und alle **5 Karriere-Challenges** bleiben im Startbildschirm gesperrt.
- **Monatszyklus:** `6 AP` pro Monat für Matches, Training, Scrims, Streams, Scouting und Beziehungen.
- **Alter & Gesundheit:** irreversible Stat-Deckel (`30–33` sanft, `34+` stark), Verletzungs-/Burnout-Risiko (`-1 AP`) und Sportpsychologe.
- **Jobs & Ausgaben:** altersgerechte Jobs (`< 18`, Teilzeit, Vollzeit), monatliche Kosten, bei hohen Pro-Verträgen deaktiviert.
- **Beziehungen & Verhalten:** Pros erst nach echtem Treffen, Affinität, Duo-Pakt, `Team Chemistry 2.0`, kritische Dialoge (Kapitän, Bank oder Kick).
- **Ruhestand & Hall of Fame:** Karriereziele, Trophäen, Zeitachse, Prestige-Perks, Wall of Shame und `.md`/`.json`-Zusammenfassungen.

## 2. Matches (`Match Room 5v5`)

- **Vorbereitung:** Map-Veto mit persönlicher Winrate, Server/IP, Knife Round (`!stay` / `!switch`), Pistol Rounds (`R1`/`R13`) und Timeout.
- **Ära-Regeln:** `MR15` (`≤ 2023`) und `MR12` (`2024+`), einmaliger `CT ↔ T`-Wechsel zur Halbzeit, `MR3`-Overtime (`$10,000`, Wechsel alle 3 Runden).
- **Scoreboard & Taktik:** Live-`5v5`-Scoreboard (`K/D/A`, `ADR`, `HS%`, Opening Duels, Clutches, `MVP`), getrennte `CT`/`T`-Ratings, 5 Calls je Seite.
- **Ökonomie & Steuerung:** `Full / Force / Eco / Save AWP` (auf Pistol gesperrt), Loss-Bonus, Tastenkürzel `[1–4]` und `[Leertaste]`.
- **Immersion & Integrität:** 48 Rolle × Map-Szenarien, Auto-Highlights, Pressekonferenz vorab, Interview in 6 Sprachen, Cheat-Toggle & Hackusations.
- **Timeline:** Rundenverlauf bleibt für das letzte `FACEIT`-Match erhalten (wird durch `ESEA` nicht überschrieben).

## 3. Transfers & Verträge

- **`5/5`-Regel:** jedes aktive Team hat `5` Spieler; ein `4/5`-Roster sperrt Matches bis ein 5. Spieler dazukommt.
- **Buyouts & Deal-Typen:** Direktkauf (`full`), Ratenzahlung (`installment`, `-15%`) oder Weiterverkaufsklausel (`resale_clause`, `10% / 15% / 25%`).
- **2- & 3-Team-Trades:** Multi-Club-Deals nach realem KI-Bedarf mit übernommenen Verträgen.
- **6-Monats-Leihen:** monatlicher Fortschritt, eindeutige Academy-Ersatzspieler, Rückruf, Kaufoption (`85%`) und Gegenangebot (`+10%`).
- **Free Agents & Scouting:** `$0 Buyout`-Pool, Talente `15–19` J. (`public/hltv-prospects.json`), Watchlist und Vertragsend-Warnungen.
- **Kapitänsrechte:** Kick, Trade, Trainerwechsel, monatliches Teamziel (`Vorbild-Leader`) und Verlängerungen.
- **Autonomer KI-Markt:** monatliche KI↔KI-Trades, Angebote, Pre-Major `DEADLINE DAY` mit Bietergefechten und `𝕏 Pulse`-News.

## 4. Ökonomie

- **Ära-Gehälter:** historischer Faktor (`0.35× → 1.15×`, `2013–2027+`) für Gehälter, Angebote, Tryouts, Preisgelder und Gebühren.
- **Salary Cap & FFP:** Grenzen nach Tier, Ära und Trophäen; `Cap Crunch`, `-15%`-Rabatt, `Trade Block` und `Salary Dump`.
- **Vereinsfinanzen:** Budget, filterbares Kassenbuch, S-Tier/Major-Preisgelder, beidseitige `sell-on`-Klauseln und formelsicherer CSV-Export.
- **Einkommen & Medien:** Agenten, Marken- und Gear-Sponsoren, `YouTube / Twitch`, Merch, VIP-Fanclub und Charity-Showmatch.
- **Skins & Hardware:** Kisten nach Ära, Float, `StatTrak™`, Autogramme, Souvenirs, Pins, `Trade-Up`, Skin-Markt und Monitor (`60–540 Hz`).
- **Wetten & Integrität:** Wetten in `HLTV`-Matches, Bankroll-Limit und `ESIC / 322`-Regel bei Wetten auf das eigene Team.

## 5. Wettbewerbe & Weltszene

- **FACEIT:** offizielles Elo (`K=50`, `100–5000`), `Solo Q / Duo / Trio / 5-Stack` (`+3 / -2` bei `4/4` Freunden), Serien, Tilt-Warnung, echtes `Δ Elo`.
- **ESEA:** 14 Ränge (`D- → Rank S`), 14 Liga-Matches (`-16⚡ / -12⚡ / -6⚡`), `Top 4`-Playoffs (HF/F je 1 Map, Division-Trophäe).
- **Academies & LANs:** historische Academies, Stipendien, T2-Leihen, Online-Cups, lokale LANs, `All-Star` und T1-Stand-ins.
- **Majors & Grand Slam:** Einladungen nach Ära (`Classic 16`, `RMR 24`, `VRS 32` ohne Academies), `Pick'Em`, `Roster Lock` und `CS Grand Slam`.
- **HLTV & Archive:** monatliche Top 32 (`0–1.000` Pkt.), `15` Jahre × `32` Teams, spoilerfreie Trophäen & Bans, `HLTV Awards`, Top 20 und Kalender.

## 6. Speicherstände, PWA & Stack

- **Stack:** Vite 6, React 18, striktes TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames`).
- **Lokale Saves:** `4` `localStorage`-Slots, atomares Backup, versionierte Migrationen, gesätes PRNG (`Mulberry32`) und Invarianten-Checks.
- **Optionale Cloud & Auth:** Supabase Auth, `cloud_saves` (`≤ 150 KB`, JSON-Objekt), RLS-geschützte `profiles`, schreibgeschützte `hof_scores` (`legacy`).
- **Exporte:** schreibgeschützte `.json`/`.md`-Zusammenfassungen + Vergleich (`≤ 64 KB`); kein Import spielbarer Saves.
- **PWA & Mobil:** Manifest, `192/512`-Icons, Offline-Service-Worker (`public/sw.js` ohne Supabase & `version.json`), `360–1280px` Responsive.
- **Sprachen & Schutz:** `6` Sprachen (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`), Dunkel-/Hell-Modus, Web Audio, CSP- und `Referrer-Policy`-Header.
- **CI / CD:** GitHub Actions (`Node 22`), Vitest, `tsc --noEmit`, Bundle-Budget (`scripts/check-bundle-budget.mjs`), Playwright E2E und GitHub Pages.
