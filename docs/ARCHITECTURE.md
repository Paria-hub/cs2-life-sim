# Architecture — CS2 Life Sim

Quick orientation guide for developers new to the repository.

## Start here (read in this order)

1. `src/types/game.ts` — Single source of truth for `PlayerState`, rosters, contracts, matches, and cloud payloads.
2. `src/engine/gameLogic.ts` — Creates a new career (`createNewCareer`), teammates, and base progression helpers.
3. `src/App.tsx` — Root shell holding active state, monthly loop (`nextMonth`), tab routing, modals, and persistence.
4. `src/engine/saveManager.ts` — 4-slot `localStorage` persistence, atomic backups, versioned migrations, and Supabase cloud sync.
5. `src/components/StartScreen.tsx` — Creator form, save picker, pre-alpha feature locks, and career launch entry point.

## System overview

```mermaid
flowchart LR
  UI["UI (src/components/*)"] --> App["State Orchestrator (src/App.tsx)"]
  App --> Engine["Pure Engines (src/engine/*)"]
  Engine --> Data["Static Data (src/data/*)"]
  UI --> I18n["i18n (src/i18n/*)"]
  App --> Save["saveManager.ts"]
  Save --> Local["localStorage + sw.js"]
  Save --> Supa["Supabase (Auth, RLS, RPC)"]
  UI --> Supa
```

## What happens when a player finishes a month (`nextMonth` in `src/App.tsx`)

1. Guard checks: blocks if a match is open, `state.ap > 0`, or no morning job was done while unsigned.
2. Calendar & finance: increments `month`/`year`/`age`, computes Twitch/academy/pro pay minus agent cut, coach cost, and living costs.
3. World & aging: calls `ensureWorldState` and `applyMonthlyWorldDecay`, applies `clampStatsToAgeCaps` / `applyYearlyAgeDecline` on January, and rolls injury/burnout risk.
4. State reset: refills `ap` (`6`, minus `1` if injured), resets daily quotas/scrim flag, decrements academy/contract/ESEA pass timers, updates historical and scandal logs.
5. Events & social: rolls `VAC BAN` at `100%` suspicion or picks a narrative event (`pickRandomEvent`), then appends `generateSocialPulse` posts.
6. Monthly engine chain (in order): `checkMidSeasonBuyoutAndBench` → `applyClubChangeReset` → `tickMonthlyBrandSponsors` → `tickMonthlyStickers` → `runRosterManiaIfBreak` → `tickOrgMonthlyPayroll` → `tickExclusiveStreamDeal` → `tickRealEstateMonthly` → `applyMonthlyFatigueAndHealth` → `rollLockerDramaIfContract` → `rollIncomingTeamOffer` → `tickSkinMarketMonthly` → `tickAcademyLoanMonthly` → `evaluateCoachKpiMonthly` → `resolveInsiderLeaksMonthly` → `tickGearSponsorMonthly` → `runPostMajorMercatoTransfer` → `tickGamingHouseUpgradesMonthly` → `tickVipFanClubMonthly` → `tickSignatureDropMonthly` → `tickAutonomousAiMercato`.
7. Consequences & commit: runs `rollCriticalDialogue`, `evaluateBehaviorConsequences`, `applyClubChangeReset`, `evaluateChallengeStatus`, appends `eloHistory`, generates `2027+` newgens each January, builds logs, and commits/saves.

## `src/engine/` modules

| Theme | Files | One-line role |
| :--- | :--- | :--- |
| **Core & World** | `gameLogic.ts` | Creates careers, starting stats, and teammates. |
| | `worldSim.ts` | Simulates Top 32 HLTV points, decay, and roster swaps. |
| | `balanceEngine.ts` | Irreversible age caps and yearly stat decline. |
| | `stateInvariantsGuard.ts` | Checks career phase FSM and state invariants. |
| | `seedRngEngine.ts` | Deterministic Mulberry32 seeded PRNG helpers. |
| | `regionalAndNewgenEngine.ts` | Regional scenes and generated `2027+` youth players. |
| | `nicknameGuard.ts` | Blocks pro player nicknames and homoglyphs. |
| | `utils.ts` | Shared math, Elo, stars, formatting, and stat RPCs. |
| **Matches & Leagues** | `matchRoomEngine.ts` | Headless Match Room state, veto, knife, pistol, OT, ESEA league. |
| | `matchRoomV4Engine.ts` | 5v5 live scoreboard, `CT`/`T` playbook, Elo breakdown, ESEA playoffs. |
| | `matchRoom2Engine.ts` | Buy-phase loadouts, utility kits, teammate drop, enemy economy read, round killfeed. |
| | `matchBriefingEngine.ts` | Pre-match opponent CT/T bias, exact team H2H record, derby/rivalry banner, and per-map veto intel. |
| | `trainingMinigamesEngine.ts` | Interactive Aim, Reaction, and Smoke lineup Map Pool scoring. |
| | `matchEconAndHardeningEngine.ts` | Loss bonuses, save checksum, and cloud envelope wrapping. |
| | `majorBracketEngine.ts` | Live Major Swiss and playoff bracket simulation. |
| | `majorQualification.ts` | Era-aware Classic/RMR/VRS Major invites and Buchholz pairing. |
| | `standInDerbyPinsEngine.ts` | T1 emergency stand-in, era derbies, pins, and role duels. |
| | `replayAnalysisEngine.ts` | Daily post-match replay analysis drill. |
| **Mercato & Career** | `mercatoEngine.ts` | Buyouts, 2/3-team trades, loans, cap crunch, and AI swaps. |
| | `mercatoExports.ts` | Safe CSV/Markdown/JSON career exports and comparison parser. |
| | `mercatoFeedEngine.ts` | Deduplicated HLTV mercato feed built from real moves, loans, and era rumors. |
| | `mercatoRosterGuard.ts` | Strict 5/5 active roster enforcement, Academy fillers, and emergency signings. |
| | `historyFilterEngine.ts` | Career Timeline, Mercato History filters, net balance recap, and tactical call stats. |
| | `contractNegotiationEngine.ts` | Monthly 3-lever contract negotiation (`max_salary`, `mvp_bonus`, `low_buyout`) with era/trade-block/budget guards. |
| | `sponsorNegotiationEngine.ts` | Monthly 3-lever brand sponsor negotiation (`raise_pay`, `extend_term`, `reduce_streams`) with era caps and cooldown. |
| | `mercatoLoansEngine.ts` | Cohesive loan module extracted from `mercatoEngine.ts` (`loanPlayerOut`, `tickActiveLoans`, buy options, recalls). |
| | `mercatoAiEngine.ts` | Autonomous AI mercato loop extracted from `mercatoEngine.ts` (`tickAutonomousAiMercato`). |
| | `mercatoTradesEngine.ts` | Buyouts, 2/3-team trades, and salary cap crunch extracted from `mercatoEngine.ts`. |
| | `proCareerEngine.ts` | Sponsors, Roster Mania, fatigue, buyouts, PNG card export. |
| | `grandSlamAndCareerProEngine.ts` | Grand Slam tracking, roster lock, franchise clause, scrims. |
| | `captainAndTryoutEngine.ts` | Captain kick/trade/coach power, tryouts, rivalries, timeline. |
| | `chemistryAndAttitudeEngine.ts` | Team chemistry v2, locker attitude, bench/kick consequences. |
| | `academyScholarshipEngine.ts` | Academy scholarships and era legend comparison. |
| | `betrayalEngine.ts` | Indie team progression and betrayed-team nemesis tracking. |
| | `orgOwnerEngine.ts` | Player-owned org payroll, real estate, and exclusive deals. |
| | `rmrAndInvestmentsEngine.ts` | RMR qualifiers and investments helpers. |
| **Coach & Tactics** | `coachProposals.ts` | Monthly coach proposals for the structure inbox. |
| | `coachLiveAndGearEngine.ts` | Live coach actions, pro gear, and monitor Hz settings. |
| | `coachKpiInsiderEngine.ts` | Coach KPI evaluation and insider leak events. |
| | `coachGearPodcastEngine.ts` | Gear sponsors, podcast events, friend compare code parser. |
| | `coachRosterMgmtEngine.ts` | Advanced HLTV metrics and roster management helpers. |
| | `tacticsAndMediaEngine.ts` | Tactical stratbook and media actions. |
| **Economy & Media** | `skinsEngine.ts` | Cases, floats, StatTrak, trade-ups, and skin market ticks. |
| | `marketAndDeskEngine.ts` | Skin market swings and analyst desk gigs. |
| | `merchAndFanClubEngine.ts` | Merch drops, VIP fan club, and match filters. |
| | `signatureAndAwardsEngine.ts` | Signature drops, HLTV Top 20, and Major coin progress. |
| | `charityAndPortfolioEngine.ts` | Charity showmatch and skin portfolio valuation. |
| | `fantasyEngine.ts` | HLTV fantasy league scoring. |
| | `bountiesPickemAudioEngine.ts` | Community bounties, Pick'Em helpers, arena audio cues. |
| **Social & Progression** | `socialEngine.ts` | Encounter-gated pro relations, affinity, and duo synergy. |
| | `careerArcsEngine.ts` | 6 three-episode narrative arcs (`bench_revenge`, `igl_star_clash`, `transfer_saga`, `post_major_press`, `rookie_breakout`, `visa_crisis`). |
| | `socialFeedEngine.ts` | X Pulse feed ring buffer, press filters, GOAT debates. |
| | `mentorsAndCraftEngine.ts` | 1-on-1 mentors and craft perks. |
| | `mentalCoachEngine.ts` | Sports psychologist and national Elo rank. |
| | `hardcoreAndPrEngine.ts` | Realism+ legacy multiplier, PR events, season summaries. |
| | `achievementsEngine.ts` | Persistent account badges and achievement checks. |
| | `prestigePerksEngine.ts` | Permanent prestige perks stored locally. |
| | `challengesEngine.ts` | Historical challenges (currently locked) and HoF validation. |
| | `realismMissionsExportEngine.ts` | Daily missions, bootcamps, map winrates, safe CSV/JSON export. |
| | `integrityEngine.ts` | Cheat toggle, hackusations, bans, and Wall of Shame. |
| | `overwatchAndUpgradesEngine.ts` | Demo review, integrity badge, gaming house upgrades. |
| **Platform & Tests** | `saveManager.ts` | Local slots, backups, schema migrations, cloud save sync. |
| | `auth.ts` | Supabase Auth sessions, profiles, sanitized errors, admin RPC. |
| | `supabaseStats.ts` | Global counters, `version.json` check, and presence ping. |
| | `telemetry.ts` | Production-only anonymous device UUID deduplication. |
| | `sound.ts` | Web Audio SFX and LAN arena cues. |
| | `*.test.ts` | Vitest suites (`game.test.ts`, `gameRegression.test.ts`, `security.test.ts`, `r90Features.test.ts`–`r94Features.test.ts`, `r97Features.test.ts`–`r103Features.test.ts`). |

## Invariants not to break

- **Active 5-player rosters:** Keep teams normalized to `5` active players (`normalizeWorldRosterToFive` / `isPlayerRosterIncomplete`).
- **Seeded randomness:** Pass PRNG functions (`seedRngEngine.ts`) into simulation logic instead of introducing unseeded `Math.random()` inside deterministic paths.
- **Versioned save migrations:** Bump `CURRENT_SCHEMA_VERSION` and add a step in `SAVE_MIGRATION_PIPELINE` (`saveManager.ts`) without breaking older slots.
- **6 languages:** Every player-facing string belongs in `FR`, `EN`, `ES`, `PT`, `RU`, `DE` (`src/i18n/`).
- **Pre-alpha locks:** Keep `hard`, `Coach`, and all 5 `#cs2-challenge` entries disabled on `StartScreen.tsx`.

## How to add…

- **A narrative event:** Add an entry to `src/data/eventsData.ts`; `pickRandomEvent` picks it up automatically.
- **A team:** Add metadata to `src/data/gameData.ts`, rosters for each bucket in `src/data/rostersByEra.ts` / `src/data/rostersByEraExtra.ts`, pixel colors in `src/data/teamHistory.ts` / `teamPixelLogos.ts`, and optional PNG logo in `public/teams/` + `teamEraLogoManifest.ts`.
- **A translation:** Add keys in `src/i18n/uiText.ts` (`UI_PHRASES` for lazy-loaded text) or `src/i18n/index.ts` covering all 6 codes (`fr`, `en`, `es`, `pt`, `ru`, `de`).

## Known technical debt

- Large files: `src/engine/mercatoEngine.ts` (`~1,920` lines; exports/feed/5-man guard/loans/AI/trades split out, texts in `src/i18n/mercatoEngineText.ts`), `src/components/tabs/HltvTab.tsx` (`~1,557` lines; museum, calendar, Top 20 & detail modals in `hltv/`, incl. `HltvDetailModals.tsx` `526` l.), `src/components/tabs/ContractsTab.tsx` (`~1,604` lines; Header, Chemistry, Captain, Mercato, negotiation, history, map pool, agent & bottom cards in `contracts/`), `src/App.tsx` (`~2,212` lines; update overlays & dialogue modal extracted, tabs/modals lazy-loaded).
- Split test suites: `src/engine/game.test.ts` (`3,364` lines) and `src/engine/gameRegression.test.ts` (`2,711` lines) alongside `security.test.ts`, `r90Features.test.ts`–`r94Features.test.ts`, `r97Features.test.ts`–`r103Features.test.ts`.
