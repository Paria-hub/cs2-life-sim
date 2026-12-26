[Français](../../TECHNICAL_SPECIFICATIONS.md) · **English** · [Español](./TECHNICAL_SPECIFICATIONS.es.md)
[Português](./TECHNICAL_SPECIFICATIONS.pt.md) · [Deutsch](./TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

# Functional & Technical Specifications — CS2 Life Sim (`v0.0.1` Pre-Alpha)

> **Owner:** Paria (`Paria-hub`) · **Live:** `https://paria-hub.github.io/cs2-life-sim/`
> **CI Status:** [![CI](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml)
> **Full History:** [`CHANGELOG.md`](../../CHANGELOG.md) · **Architecture:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)

---

## 1. Career & Core Loop

- **Player creator:** nickname (pro-name and homoglyph guard), full birthday (14–30 y/o), origin, and 2 traits (rerolls persisted across `F5`).
- **Eras:** `8` starting eras (`2013, 2015, 2017, 2019, 2021, 2023, 2025, 2027`) spanning `15` calendar years (`2013–2027+`).
- **Pre-alpha locks:** **Hard / Realism+**, **Head Coach**, and all **5 Career Challenges** remain locked on the start screen.
- **Monthly loop:** `6 AP` per month shared across matches, training, scrims, streaming, scouting, and social actions.
- **Aging & health:** irreversible stat caps (`30–33` gradual, `34+` steep), injury/burnout risk (`-1 AP`), and sports psychologist.
- **Jobs & living costs:** age-gated jobs (`< 18`, part-time, full-time), monthly expenses, disabled under higher-tier pro contracts.
- **Relations & behavior:** encounter-gated pros, affinity, Duo Pact, `Team Chemistry 2.0`, critical dialogues (captaincy, bench, or kick).
- **Retirement & Hall of Fame:** career milestones, trophies, timeline, prestige perks, permanent Wall of Shame, read-only `.md`/`.json` summaries.

## 2. Matches (`5v5 Match Room`)

- **Match setup:** map veto with personal winrates, server/IP choice, knife round (`!stay` / `!switch`), pistol rounds (`R1`/`R13`), tactical timeout.
- **Era rules:** `MR15` (`≤ 2023`) and `MR12` (`2024+`), single `CT ↔ T` halftime swap, `MR3` overtime (`$10,000` and swap every 3 rounds).
- **Scoreboard & tactics:** live `5v5` scoreboard (`K/D/A`, `ADR`, `HS%`, opening duels, clutches, `MVP`), split `CT`/`T` ratings, 5 calls per side (`READ!` / `COUNTERED`).
- **Economy & controls:** `Full / Force / Eco / Save AWP` (locked on pistol), loss bonuses, keyboard shortcuts `[1–4]` and `[Space]`.
- **Immersion & integrity:** 48 role × map scenarios, auto highlights, pre-match press stance, 6-language interview, cheat toggle, and hackusations.
- **Timeline:** round-by-round trace kept for the last `FACEIT` match (not overwritten by `ESEA` matches).

## 3. Transfers & Contracts

- **Strict `5/5` parity:** every active team stays at `5` players; a `4/5` roster blocks matches until a 5th player joins.
- **Buyouts & deal types:** full cash, `installment` (`-15%`), or `resale_clause` (`10% / 15% / 25%` sell-on tiers).
- **2- & 3-team trades:** multi-club deals driven by AI roster needs with contract inheritance.
- **6-month loans:** outgoing loans with monthly growth, unique academy fillers, early recall, `85%` buy option, and `+10%` counter-offer.
- **Free agents & scouting:** `$0 buyout` pool, `15–19 y/o` prospects (`public/hltv-prospects.json`), watchlist, and expiring-contract alerts.
- **Captain power:** kick, trade, coach swap, monthly roster goal (`Exemplary Leader`), and teammate extensions.
- **Autonomous AI market:** monthly AI↔AI swaps, incoming offers, pre-Major `DEADLINE DAY` bidding wars, and `𝕏 Pulse` feed updates.

## 4. Economy

- **Era-scaled salaries:** historical multiplier (`0.35× → 1.15×`, `2013–2027+`) applied to salaries, offers, tryouts, prizes, and fees.
- **Salary Cap & FFP:** caps scaled by tier, era, and trophies; `Cap Crunch` alerts, `-15%` seller discount, `Trade Block`, and `Salary Dump`.
- **Org finances:** org budget, filterable ledger, S-Tier/Major prize money, two-way `sell-on` clauses, and formula-safe CSV export.
- **Personal income & media:** esports agents (negotiation bonus and cut), gear/brand sponsors, `YouTube / Twitch`, merch, VIP fan club, charity showmatch.
- **Skins & gear:** era-filtered cases, floats, `StatTrak™`, autographs, souvenirs, pins, `Trade-Up`, skin market, and monitor/gear (`60–540 Hz`).
- **Betting & integrity:** embedded `HLTV` match bets, bankroll caps, and `ESIC / 322` suspicion rules when betting on your own team.

## 5. Competitions & World Scene

- **FACEIT:** official Elo (`K=50`, clamped `100–5000`), `Solo Q / Duo / Trio / 5-Stack` (`+3 / -2` at `4/4` friends), streaks, tilt alerts, real `Δ Elo` breakdown.
- **ESEA:** 14 ranks (`D- → Rank S`), 14-match regular season (`-16⚡ / -12⚡ / -6⚡` energy guards), `Top 4` playoffs (single-map SF/F, division trophy).
- **Academies & LANs:** historical academies, scholarships, T2 loans, academy events, online cups, local LANs, `All-Star`, and T1 stand-ins.
- **Majors & Grand Slam:** era-aware invites (`Classic 16`, `RMR 24`, `VRS 32` without academies), Swiss/Playoff `Pick'Em`, `Roster Lock`, `CS Grand Slam`.
- **HLTV & archives:** monthly Top 32 (`0–1,000` pts), `15` years × `32` teams, spoiler-free trophies and bans, annual `HLTV Awards`, Top 20, `2013–2027+` calendar.

## 6. Saves, PWA & Technical Stack

- **Stack:** Vite 6, React 18, strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames`).
- **Local saves:** `4` `localStorage` slots, atomic backup per slot, versioned migrations, seeded PRNG (`Mulberry32`), and invariant guards.
- **Optional cloud & auth:** Supabase Auth, `cloud_saves` (`≤ 150 KB`, JSON object check), RLS-protected `profiles`, read-only public `hof_scores` (`legacy`).
- **Career summary exports:** read-only `.json` and `.md` exports plus side-by-side comparator (`≤ 64 KB`); no playable save import.
- **PWA & mobile:** web manifest, `192/512` icons, offline Service Worker (`public/sw.js` bypassing Supabase and `version.json`), `360–1280px` responsive layout.
- **Localization & hardening:** `6` languages (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`), dark/light mode, Web Audio SFX, CSP and `Referrer-Policy` meta headers.
- **CI / CD:** GitHub Actions (`Node 22`), Vitest, `tsc --noEmit`, bundle budget gate (`scripts/check-bundle-budget.mjs`), Playwright E2E, and GitHub Pages deploy.
