[Français](../../TECHNICAL_SPECIFICATIONS.md) · **English** · [Español](./TECHNICAL_SPECIFICATIONS.es.md) · [Português](./TECHNICAL_SPECIFICATIONS.pt.md) · [Deutsch](./TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

# Functional & Technical Specifications — CS2 Life Sim (`v0.0.1`)

> **Author / Owner:** Paria (`Paria-hub`)  
> **Current Status:** Playable pre-alpha **`v0.0.1`** continuously deployed at `https://paria-hub.github.io/cs2-life-sim/` (`main`).  
> **Versioning:** [`VERSIONING.md`](../../VERSIONING.md) • **Changelog:** [`CHANGELOG.md`](../../CHANGELOG.md).

---

## 1. Product Vision & Goals

**CS2 Life Sim** is a browser & PWA esports career simulator for **Counter-Strike (CS:GO → CS2, 2013–2027+)** designed to be fast to pick up, authentic in progression, and hardened against exploits.

### Core Principles
- **Fast & Accessible**: short turns, clear monthly loop (`6 AP`), automatic local persistence (`4` slots with atomic backup).
- **Authentic Counter-Strike**: year-by-year December HLTV rankings (`2013–2027+`), 3-pillar HLTV model (`Achievements 500 + Form 200 + Recent LANs 300`), official FACEIT Elo (`K=50`), Knife Round (`!stay` / `!switch`), 14-rank ESEA ladder (`D- → Rank S`), and authentic Academies (`United21`, `EPL`, `CCT`, `WePlay Academy League`).
- **Balanced (Anti-Exploit)**: no infinite AFK farming, no raw JSON save import/export, realistic salaries, pro & leetspeak nickname protection, Elo/Rating-gated Transfers.
- **Privacy & Security**: zero personal data or private keys in client code (public Supabase URL + `anon` key protected by RLS + admin RBAC).

---

## 2. Technical Architecture & TypeScript Standards

Built on **Vite + React 18 + strict TypeScript** (`96` Vitest tests, `0` build errors).

### `tsconfig.json` Strictness
| Flag | Purpose | Status |
| :--- | :--- | :--- |
| `strict: true` | Enables `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `useUnknownInCatchVariables`, etc. | ✅ Active |
| `noUnusedLocals` / `noUnusedParameters` | Zero dead variables or parameters | ✅ Active |
| `noFallthroughCasesInSwitch` | Prevents silent `switch` fallthrough bugs | ✅ Active |
| `noUncheckedIndexedAccess` | Guards `arr[i]` and dictionary lookups (`T \| undefined`) | ✅ Active |
| `noImplicitReturns` | Enforces explicit returns on every branch | ✅ Active |
| `forceConsistentCasingInFileNames` | Prevents Windows vs Linux import casing issues | ✅ Active |

### Progressive Web App (PWA) & Mobile Responsive
Reference: [MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps).

| Requirement | Detail | Status |
| :--- | :--- | :--- |
| HTTPS | Provided by GitHub Pages | ✅ Active |
| Web Manifest | `public/manifest.webmanifest` linked in `index.html` (`display: standalone`, theme colors) | ✅ Active |
| Icons | PNG `192×192` (`icon-192.png`), `512×512` (`icon-512.png`, `any maskable`) + `icon.svg` + `apple-touch-icon` | ✅ Active |
| Offline Support | Service Worker (`public/sw.js`): Network-first HTML, Stale-while-revalidate assets, bypasses Supabase & `version.json` | ✅ Active |
| Android / iOS / PC Install | `📲 Install` button (`beforeinstallprompt` + 5-language iOS Safari guide) & Apple Web App meta tags | ✅ Active |
| Mobile Responsive | `≤ 900px` / `≤ 640px` breakpoints, `safe-area-inset-*`, zero iOS input auto-zoom | ✅ Active |

---

## 3. Functional Scope

1. **Creator & Multi-Saves**: Nickname (pro-name guard), full birthday (minor `< 18` vs adult `≥ 18`), **8 eras** (`2013 → 2027+`), 6 regions (with nationality hint), 6 roles (incl. secret `Coach (HoF)`), F5-persisted Origin/Trait spins, 4 local slots.
2. **Monthly `6 AP` Loop & Jobs**: `Morning / Afternoon / Evening`, age-gated jobs (`Part-Time` / `Full-Time 35h`), irreversible age decline (`30–33` / `34+`), live update banner without F5 (`Supabase live_revision` + `version.json`).
3. **Competitive**: `5v5 Match Room` (Veto, Knife Round, 48 Role × Map scenarios, Cheat Toggle & Hackusations), `FACEIT`, `ESEA` (14 ranks), `LAN / Cups`, `Structure` & `Academies`.
4. **HLTV Scene & Media**: Year-by-year Top 32 (`2013–2027+`) + December HLTV Archives, `480/480` authentic rosters (`15` years × `32` teams), `Major Pick'Em`, `HLTV Awards`, `𝕏 Pulse Esports`, `YT / Twitch`, `Cases`, `Black Market`, `Hall of Fame` & permanent `Wall of Shame`.
5. **Localization & Accessibility**: Full 6-language support (**`FR` / `EN` / `ES` / `PT` / `RU` / `DE`**) verified by Vitest QA Gate, Dark/Light mode, Web Audio toggle.

---

## 4. Quality, Testing & Release

- **Unit Tests**: `npm test` (**Vitest**, `96/96` passing — rosters, 6-language i18n, 3-pillar HLTV, PWA, seeded PRNG, FSM invariants, 240-month soak test & Lots CR–GY).
- **Typecheck & Build**: `npm run build` (`tsc --noEmit && vite build`) = **`0` errors**.
- **CI / CD**: GitHub Actions (`.github/workflows/deploy.yml`) deploying `main` to GitHub Pages.


---

## v0.0.1+ Synchronization (Lots 1–3 & A–AF)
- **Pro Career & Endgame:** Esports Agents (3 tiers), Brand Sponsors, T1 Buyouts & benching, Major Stickers, Roster Mania, Org Owner Mode, Gaming House & Real Estate, Monthly Coach KPI (`coachKpiInsiderEngine.ts`).
- **Compete & Match Room:** RMR Open Qualifiers, Major Live Bracket (Swiss + Playoffs BO3/BO5 + OT), FPL/Rank S, Anti-Strat Bootcamp, Tactical Stratbook, Super-Duo, IGL Calls, Live Coach BO3, PR Redemption & Post-Match Interviews.
- **Scene, Skins & Content:** Regional Scenes (`EU/NA/SA/CIS/ASIA`), `2027+` Newgens, HLTV Fantasy League (`$1M`), Skins 2.0 (Float, StatTrak™, Loadout, Trade-Up, Sticker Capsules & Steam Market), 1-on-1 Mentors, Incoming Offers, All-Star Showmatch, Analyst/Caster Desk, Academy T2 Loan, X Pulse Esports Insider Mode, Role Workshop Maps (`Aim_Botz`, `Yprac Prefire`, `Refrag Utility`, `Fast Aim / Reflex`), 5 Historical Challenges, HLTV PNG Card & `Hardcore Ironman` temporarily locked.
- **Tech & Mobile/PWA:** 6 languages (`FR / EN / ES / PT / RU / DE`), Supabase Cloud Save (`cloud_saves`), WebAudio CS2 SFX, SVG Elo Chart, Vite Code-Splitting & Playwright E2E (`360px / 390px / 430px`).
- **Lots AG–AV (v0.0.1+):** `Realism+` mode (`1.35× HoF`), Daily Missions & Streaks, International Bootcamp (`EU/NA/ASIA`), CSV/JSON Export & Map Pool Winrate, Playable `Head Coach` role, Gear Sponsors (anti-exploit), `HLTV Confirmed` Podcast, Friend Comparator, Pick'Em Playoffs BO3 Live, Community Bounties, LAN Arena Audio, MatchRoom Economy (Loss Bonus `$1400–$3400`), Post-Major AI Mercato, Cloud Save Checksum & Modal ARIA.
- **Lots AW–BC (v0.0.1+):** Cloud Save FNV-1a Checksum envelope in `saveManager.ts`, Head Coach panel in `ProTeamTab`, Overwatch Demo Review & Integrity Badge (`Trusted/Watchlist/Flagged`), Gaming House Upgrades (`Subtick`, `Gym & Physio`, `Data Analyst`), Trophy Cabinet & 6-test Playwright E2E.
- **Lots BD–BK (v0.0.1+):** Org Roster player sale (`+$250` Treasury), HLTV Advanced Metrics (`Winrate %`, `ΔElo`, `Best Streak`), Pro Contract Extension `+12m (+15%)`, Merch Drop (`5k+ fans`), VIP Fan Club recurring revenue (`10k+ fans`) & `W/L` Match Filter.
- **Lots BL–BO (v0.0.1+):** `MatchRoom`/`FaceitTab`/`RelationsTab` code-splitting (`< 450 kB`), Academy Scholarship (`+$200`, trust ≥ 75) & Era Top 1 Legend comparison in Trophy Cabinet.
- **Lots BP–BS (v0.0.1+):** Live Skin Portfolio valuation (`CasesTab`), Annual Charity Showmatch (`1×/year`, `+800 fans`, `+6 Rep`, `-10% Suspicion` in `YoutubeTab`) & full hardening.
- **Lots BT–BW (v0.0.1+):** Permanent Prestige Perks (`HofTab`), Matchmaking Trust Factor (`Green/Yellow/Red` in `FaceitTab`), Personal Records showcase & full hardening.
- **Lots BX–CA (v0.0.1+):** Esports Psychologist (`1×/month`, `$120`, `-30 Tilt`, `+3 Mental`, `+2 Form`), National Elo Rank by origin country (`HltvTab`) & global polish.
- **Lots CB–CE (v0.0.1+):** Post-Match Replay Analysis (`1×/day`, `+1 Sense`, `+1 Mental` in `FaceitTab`), Twitch Partner Payout (`500+ subs`, `1×/month` in `YoutubeTab`) & Pro Config Summary in `ShopTab`.
- **Lots CF–CI (v0.0.1+ Senior QA Hardening):** Mulberry32 deterministic PRNG (`seedRngEngine.ts`), full F5 `normalizeLegacySave` persistence for all `v0.0.1+` fields in `saveManager.ts`, 200-iter Vitest property/fuzz testing & GitHub Actions CI with Playwright Chromium E2E.
- **Lots CJ–CM (v0.0.1+ Senior Architect & Level 2 QA):** Seeded PRNG dependency injection (`runSeed` + `rngStep`) across `gameLogic.ts`, `majorBracketEngine.ts`, `coachLiveAndGearEngine.ts`, and `MatchRoom.tsx`; explicit `CareerLifecyclePhase` FSM + `stateInvariantsGuard.ts` verified across 1,000-step fuzzing; Level 2 Playwright E2E suite (`desktop-1280` + `mobile-360/390/430`, `full-career-qa.spec.ts`); Vite `i18n-pack` code-splitting (`400.73 kB` / `391.33 KiB` main bundle); Admin QA Diagnostics panel in `AdminModal.tsx`; revision `2026-12-25-r53`.
- **Lots CN–CQ (v0.0.1+ Final Hardening & Headless MatchRoom):** Pure headless `matchRoomEngine.ts` extraction + F5 `MatchReplayTrace`; versioned save migration pipeline (`v0→v1→v2`) + multi-slot quota compaction in `saveManager.ts`; **240-month (20-year `2013→2033`)** Vitest endurance soak test + `worldSim.ts` mercato duplicate guard (`ROSTER_COUNT === 32`); CI bundle budget gate (`scripts/check-bundle-budget.mjs`), keyboard `Tab/Escape` + offline PWA E2E, temporary lock of `Hard/Realism+` & `Coach` on `StartScreen.tsx`, revision `2026-12-25-r54`.
- **Lots CR–CU (v0.0.1+ Pro Gameplay: Grand Slam, Roster Lock, MatchRoom V2 & Scrims):** **CS Grand Slam ($1M / $200k player share for 4/10 titles)** tracker, **Valve Major Roster Lock** (2m pre-Major), and **Franchise Player Clause** (`grandSlamAndCareerProEngine.ts` & `ContractsTab`); **R1/R13 Pistol Rounds** (*Dualies Rush* / *USP Kevlar*), **Save AWP** economy option & **Round-by-Round Timeline** (`MatchRoom` & `FaceitTab`); **Tourney Travel Fatigue** + Skip C-Tier (`CompsTab`) & **Map-Targeted Team Scrim**; **Named HLTV MVP Medals** in HoF Trophy Cabinet & PNG Card (`Hard`/`Coach`/`5 Career Challenges` kept locked), `< 400 KiB` bundle (`356.71 kB` / `348.35 KiB`), revision `2026-12-25-r56`.
- **Lots CV–CY (v0.0.1+ T1 Stand-In, Era Derbies, Genuine Pins & Role Comparator):** **Emergency T1 Stand-In Callup** (`rollStandInOffer` / `resolveStandInTournament`, Stand-in Champion trophy + T1 offer); **Historical Era Team Derbies** (*NiP vs FNATIC*, *Astralis vs Liquid*, *NAVI vs FaZe*, *Vitality vs Spirit*…) with `+4` MatchRoom momentum & 2x Fanbase on `𝕏 Pulse`; **Valve Genuine Pins ($25)** (`CasesTab`), spoiler-free **Role Head-to-Head Comparator** (`HltvTab`/`HofTab`), **Top 3 Career Highlights** (`HofTab` & PNG Card); CR–CU S4 polish (team-filtered Grand Slam badge, `openQualifier.halfYearKey`, synced R13/R16 trace pill), `v4` F5 persistence (`saveManager.ts`), strict `Hard/Coach/5 Challenges` locks kept, `< 400 KiB` bundle (`359.83 kB` / `351.40 KiB`), revision `2026-12-25-r57`.
- **Lots CZ–DG (v0.0.1+ Team Chemistry 2.0, Toxic Star Bench/Kick, Signature Merch, MatchRoom V3 & HLTV Top 20):** **Team Chemistry 2.0** (`chemistryAndAttitudeEngine.ts`: role-pair synergy, tenure, honeymoon, language barrier, locker matrix, Cohesion actions & 3-day Mini-Bootcamp `-2 AP`); **Behavior & Critical Dialogues** (`attitudeScore`, Captain promotion `+6%` salary OR Warning → Behavioral Bench → Mutiny Kick even as `#1` Rating star + Redemption path); **Signature Merch Drops & Extra Contract Clauses** (`signatureAndAwardsEngine.ts`: royalties & title spikes, **MVP Bonus** & **Anti-Poach** clauses); **MatchRoom V3** (`detectRoundHighlight` 1v3/1v4 Clutch, Ace, Ninja Defuse, Eco Win -> Arena SFX, auto Highlights & viral clips); era-bounded **HLTV Top 20** (`HltvTab`), **Player Autographs & Playoffs Souvenir Packages** (`CasesTab`, `CompsTab` Coin progress), mobile `.fm-mobile-strip` & `𝕏 Pulse`/Log filters, lossless `v5` migration, 6-lang Patch Notes, `< 400 KiB` bundle (`373.83 kB` / `365.07 KiB`), `Hard/Coach/5 Challenges` kept locked, revision `2026-12-26-r58`.

- **Lots DI–DO (v0.0.1+ Captain Power, Major BO3 Veto, Tryouts, Watch Parties & MatchRoom Keybinds):** **Captain Power** (`captainAndTryoutEngine.ts`, `ContractsTab`): kick/trade teammates & coach change (`1×/quarter`, era rosters) with star backlash (`≥ 1.12 R` / `≥ 70` affinity → Nemesis, strip captaincy & GM crisis dialogue); **3-match Pro Tryouts** (`+15%` salary) & **Annual Loyalty Bonus** (`12+` mo); **Major Live Bracket V2** (`preferredMap`, timeout `+4%`, Trophy/MVP Ceremony); **Watch Parties** (`YoutubeTab`) & **Pro Video Collabs** (`RelationsTab`); **HLTV PNG Card V2** & shareable summary (`HofTab`); **MatchRoom** `[1-4]` Buy & `[Space]` timing shortcuts; `ShopTab` Signature Drop funds guard, `v6` migration, bundle `< 400 KiB` (`374.71 kB` / `365.92 KiB`), revision `2026-12-26-r59`.
- **Lots DP–DT (v0.0.1+ Active Nemesis Rivalries, Tryout Cooldown, Timeline & Smart Veto):** **Active Nemesis Rivalries** (`⚔️ RIVALITÉ ACTIVE` banner, `+2 Rep / +400 Fans` & `𝕏 Pulse` taunt in `MatchRoom`, `CompsTab`, `FaceitTab`); **Tryout monthly cooldown** (`lastTryoutMonthKey`) & **event-aware Watch Party** (`YoutubeTab`); **Career Timeline** (`HofTab`); **Smart Veto** (personal map winrate in `MatchRoom` & Major Bracket); `v7` migration, bundle `< 400 KiB` (`376.68 kB` / `367.85 KiB`), revision `2026-12-26-r60`.
- **Lots DU–DZ (v0.0.1+ FM / NBA 2K Mercato, 2/3-Team Trades, Autonomous AI↔AI, Duo Pact & `.md` Export):** Pure `mercatoEngine.ts` (era buyouts, `potential`/`peakAge`/`declineAge`/Butterfly Effect, per-team AI needs, 2- & **3-team trades** with contract inheritance & `5/5` auto-fill, background AI↔AI swaps + proactive `pendingMercatoProposal` Accept/Counter/Decline); **Duo Career Pact** (`+3%` MatchRoom); **`.md` Career Report export** (`HofTab`); `winProb <= 88%` cap, `v8` migration, bundle `< 400 KiB` (`377.34 kB` / `368.49 KiB`), revision `2026-12-26-r61`.
- **Lots EA–EE (v0.0.1+ WorldState Sync, Deadline Day, Historical Scout & Team Valuation):** Real `worldState.rosters` sync on buyout/trade/AI↔AI swaps (`mercatoEngine.ts`); pre-Major **`🚨 DEADLINE DAY`** banner (doubled AI swaps); **Historical Prospects Scout** (`$500 / 1 AP`, editable `public/hltv-prospects.json`, era-exact ages); **Team Valuation & Global Mercato** card (`StructureTab`); `v9` migration, bundle `< 400 KiB` (`381.20 kB` / `372.27 KiB`), revision `2026-12-26-r62`.
- **Lots EF–EJ (v0.0.1+ Scout Watchlist, Teammate Extensions & Bundle Slimming):** Automatic `Scout Alert` posts on `𝕏 Pulse` for watched players with `< 6m` left; **`extendTeammateContract`** (`✍️ +12m` in `StructureTab`); inter-team `syncWorldRosterMove` deduplication; slimmed main bundle (`366.87 kB` / `358.27 KiB < 400 KiB`), revision `2026-12-26-r63`.
- **Lots EK–EO (v0.0.1+ Free Agents `$0`, Buyout Deal Types, HLTV Transfers & Mobile Audit):** **Free Agent pool** (`$0 buyout`, `signFreeAgent` with signing bonus); **`Deal Type` selector** (`full`, `installment -15%`, `resale_clause -20%`, zero discount `cashBack`); **`HltvTab` team modal** (`⚔️ Active Rivalry` tag + recent transfers); E2E `360px` overflow checks on `ContractsTab`/`StructureTab`/`HofTab`, bundle `367.13 kB` / `358.52 KiB < 400 KiB`, revision `2026-12-26-r64`.
- **Lots EP–ET (v0.0.1+ 6-Month Loans, Unique Academy Fillers, Captain E2E & Economy Audit):** **6-month Loans** (`loanPlayerOut` / `tickActiveLoans`: `+0.008 R/mo`, auto-return); **unique Academy fillers** + **`ACAD`** badge (`HltvTab`); dedicated **`captain-mercato.spec.ts`** E2E (`16/16`); `2013–2027` buyout/budget ratio audit; `v10` migration, bundle `367.49 kB` / `358.87 KiB < 400 KiB`, revision `2026-12-26-r65`.
- **Lots EU–EZ (v0.0.1+ FACEIT 5000 Elo Calibration, Loan Recall, Mercato Filters & Roster Lock):** **5000 Elo FACEIT cap** (`App.tsx`), Stand-in & Tryouts recalibrated (**`2800+` T2/T3**, **`3100+` T1**); **`recallLoanEarly`** (`$15k`, clean `5/5` restore) & buyout guard on loaned players; Mercato sub-filters (`SocialFeedTab`); **`🔒 ROSTER LOCK`** bench/kick alert; double-expiry tests; bundle `367.93 kB` / `359.31 KiB < 400 KiB`, revision `2026-12-26-r66`.
- **Lots FA–FE (v0.0.1+ Loan Buy Option 85%, Roster Mania Protection & 6-Language Mercato i18n):** FM-style **85% loan buy option** (`pendingLoanBuyOption` / `resolveLoanBuyOption`); `activeLoans ∪ pendingLoanBuyOption` excluded from `runRosterManiaIfBreak` & `runPostMajorMercatoTransfer`; 6-language `pickLang` on Mercato sub-filters & `🔒 ROSTER LOCK` alert; `v11` migration, revision `2026-12-26-r67`.
- **Lots FF–FJ (v0.0.1+ Option Badge & +10% Counter, Financial Fair-Play, Filterable Ledger & HLTV Loans):** `while (...length > 5)` multi-loan trim (`7→5`), `Option X $` badge & `counterLoanBuyOption` (`+10%`); **FFP** ratio (`Healthy` / `Tight >75%` / `Red >90%`) blocking deficit dry buyouts; `netMercatoBalance` & filter chips (`StructureTab`) + active loans (`📤`/`📥`) in `HltvTab` team modal; revision `2026-12-26-r68`.
- **Lots FK–FP (v0.0.1+ Dynamic Salary Cap, Trade Block / Salary Dump, Debt Alert, RNG Counter & Locker Drama):** `getStructureSalaryCap` (Tier × Era × Trophies), `evaluateSalaryCapCrunchMonthly` (**Trade Block** `-20%` paycut / **forced trade** or **Salary Dump** of pricey teammate), installment debt alert & purge (`applyClubChangeReset`), seeded RNG on `counterLoanBuyOption`, `resolveMercatoDrama`, 6-lang i18n polish; revision `2026-12-26-r69`.
- **Lots FQ–FU (v0.0.1+ Era-Scaled Salaries & Caps 2013–2027+, Strict `5/5` Force Trade, Renegotiation & Org Prize Money):** Historical `computeEraSalaryMultiplier` / `getEraScaledSalaryRange` (`0.35× → 1.15×`) across **all** salaries, offers, tryouts, promotions, caps & prizes; strict `5/5` on `force_trade`, projected `Salary Cap` blocking all dry buyouts (`full/installment/resale_clause`), `Cap: X%` tag (`HltvTab`), `renegotiatePlayerContract` (`+15%` / `+24m`), S-Tier/Major org prize money in `orgBudget` & `🏆 Cap Bonus` banner; revision `2026-12-26-r70`.
- **Lots FV–FZ (v0.0.1+ Era Recall Fees, AI Trophy Cap Boost, `Cap Crunch` `-15%` Buyout & Inflation Briefs):** `getLoanRecallFee` (`5,250 $` in 2014 → `15,000 $` in 2026+), historical/simulated AI trophy boost in `getTeamCapSnapshot`, **`💸 Cap Crunch`** filter (`HltvTab`) + **`-15%`** buyout discount on stressed sellers, historical **`𝕏 Pulse`** inflation briefs (`2015/2017/2020/2023/2025+`), `91/91` Vitest, bundle `370.89 kB` / `362.20 KiB < 400 KiB`, revision `2026-12-26-r71`.
- **Lots GA–GE (v0.0.1+ Persistent Inflation Flag, Exact 2013–2019 Majors, Active 15% Sell-On Clauses & HoF Economic Journey):** persistent `eraInflationShownYears`, exact 2013–2019 Major prize matching (`DreamHack Winter 2013/2014`, `EMS One Katowice`, `ESL One Cologne/Katowice`, `MLG Columbus`, `ELEAGUE`, `PGL Kraków`, `FACEIT London`), active **15% `sell-on` clauses** on `resale_clause` purchases (auto-deducted on resale/Salary Dump + purged on club switch), **Economic & Era Journey** card in `HofTab` (`buildCareerEconomySummary`), `92/92` Vitest, bundle `374.00 kB` / `365.24 KiB < 400 KiB`, revision `2026-12-26-r72`.
- **Lots GF–GJ (v0.0.1+ Peak Salary, Two-Way Sell-On Clauses, Era Economy Context & HLTV `Escape` Key):** persistent `careerPeakSalary` & `biggestBuyoutPaid` in `HofTab`, **`incomingSellOnClauses` 15%** receivables paid automatically during AI↔AI swaps (`tickAutonomousAiMercato`), active clause list + era salary multiplier + `totalOrgPrizeMoney` in `StructureTab`, `ESL One Katowice` bounded to `2015`, **`Escape`** keyboard close on `HltvTab` modals, `93/93` Vitest, bundle `378.26 kB` / `369.40 KiB < 400 KiB`, revision `2026-12-26-r73`.
- **Lots GK–GO (v0.0.1+ Bundle Diet `< 340 KiB`, Negotiable `10/15/25%` Sell-On Tiers, `50M` Cap Polish & Mercato CSV):** standalone **`patch-notes`** chunk (`vite.config.ts`) cutting main bundle to **`336.73 kB` / `328.84 KiB`**, negotiable `10/15/25%` `resale_clause` tiers, exact credited `50M` cap messages & quiet `(+0 $)` AI settlement, **`Escape`** priority E2E test (`selectedPlayer → selectedTeam → showFullCalendar`), formula-safe **`buildMercatoCsv`** export (`= + - @ \t \r` & leading spaces, `StructureTab`), `94/94` Vitest, revision `2026-12-26-r74`.
- **Lots GP–GT (v0.0.1+ Unified Esports Agents, Loan-Sale `sell-on`, `DEADLINE DAY` & 6-Lang Mercato i18n):** `getAgentMercatoPerks` wired onto existing `agentTier` (`0..3`: raise bonus `+4/+8/+15%`, `Trade Block` shield, AI offer boost, `5/10/15%` extension cut), `resolveLoanBuyOption(..., 10|15|25)` (`100%/95%/88%`), live **`⏰ DEADLINE DAY`** banner (`D-X` + `Cap Crunch` clubs in `ContractsTab` & `SocialFeedTab`), 6-lang mercato labels + widened `Sell-on %` select, `95/95` Vitest, bundle **`336.73 kB` / `328.84 KiB < 360 KiB`**, revision `2026-12-26-r75`.
- **Lots GU–GY (v0.0.1+ `DEADLINE DAY` Bidding Wars, Annual Agent Goal, HoF Records & Complete Mercato i18n):** `pendingBiddingWar` / `resolveBiddingWar` (`+8%/+15%`: Match / Overpay / Walk away), `getAgentAnnualGoal` / `claimAgentAnnualGoal` (bonus + `-3%` extension cut), `totalOrgPrizeMoney` / `sellOnEarnedTotal` / `deadlineDealsCount` counters (`HofTab`), final 6-lang mercato micro-labels + `SocialFeedTab` `DEADLINE DAY` E2E check, `96/96` Vitest, bundle **`338.88 kB` / `330.94 KiB < 360 KiB`**, revision `2026-12-26-r76`.
