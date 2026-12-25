[Français](../../TECHNICAL_SPECIFICATIONS.md) · [English](./TECHNICAL_SPECIFICATIONS.en.md) · [Español](./TECHNICAL_SPECIFICATIONS.es.md) · [Português](./TECHNICAL_SPECIFICATIONS.pt.md) · **Deutsch** · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

*(Standard-Dokument: [Français](../../TECHNICAL_SPECIFICATIONS.md))*

# Technisches & Funktionales Pflichtenheft — CS2 Life Sim (`v0.0.1`)

> **Autor / Eigentümer:** Paria (`Paria-hub`)  
> **Aktueller Status:** Spielbare Pre-Alpha **`v0.0.1`** auf `https://paria-hub.github.io/cs2-life-sim/` (`main`).  
> **Versionierung:** [`VERSIONING.md`](../../VERSIONING.md) • **Changelog:** [`CHANGELOG.md`](../../CHANGELOG.md).

---

## 1. Produktvision & Ziele

**CS2 Life Sim** ist ein Browser- & PWA-Esports-Karrieresimulator für **Counter-Strike (CS:GO → CS2, 2013–2027+)** — schnell zugänglich, realistisch im Fortschritt und gegen Exploits geschützt.

### Leitprinzipien
- **Schnell & zugänglich**: klare Monatsrunden (`6 AP`), automatisches lokales Speichern (`4` Slots mit atomarem Backup).
- **Authentisches Counter-Strike**: jährliche Dezember-HLTV-Rankings (`2013–2027+`), 3-Säulen-HLTV-Modell (`Achievements 500 + Form 200 + Recent LANs 300`), offizielles FACEIT Elo (`K=50`), Knife Round (`!stay` / `!switch`), 14-stufige ESEA-Rangliste (`D- → Rank S`) und echte Akademien.
- **Ausbalanciert & sicher**: kein endloses AFK-Farming, Schutz vor Pro-Nicknames & Leetspeak, Supabase durch RLS & Admin-RBAC geschützt.

---

## 2. Technische Architektur, TypeScript & PWA

Entwickelt mit **Vite + React 18 + striktem TypeScript** (`100` Vitest-Tests, `0` Build-Fehler) und **vollständiger PWA** ([MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)):

- **Striktes TypeScript**: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames` — alle ✅ aktiv.
- **Installierbare PWA (Android / iOS / PC)**: `manifest.webmanifest`, PNG-Icons `192×192` & `512×512`, Service Worker (`public/sw.js`) für Offline-Spiel, `📲 Install`-Button und mobiles Responsive-Design (`≤ 640px`, `safe-area-inset-*`).

---

## 3. Funktionsumfang & Qualitätssicherung

1. **Charakter-Creator & 4 Speicherplätze**: 8 Ären (`2013–2027+`), 6 Regionen, 6 Rollen (inkl. geheimem `Coach`), F5-geschützte Spins.
2. **Wettkampf**: `5v5 Match Room` (Veto, Knife, 48 Rolle × Map-Szenarien, Integritätssystem), `FACEIT`, `ESEA`, `LAN / Cups`, `Struktur` & `Akademien`.
3. **HLTV-Szene & Medien**: Jährliche Top 32 + Dezember-HLTV-Archiv, `480/480` echte Roster, `Major Pick'Em`, `HLTV Awards`, `𝕏 Pulse`, `YT / Twitch`, `Cases`, `Schwarzmarkt` & `Hall of Fame`.
4. **Mehrsprachigkeit & QA**: Vollständige Unterstützung (**`FR / EN / ES / PT / RU / DE`** im Spiel + `DE` Doku), verifiziert durch Vitest QA Gate (`100/100` PASS) & GitHub Pages CI/CD.


---

## Synchronisation v0.0.1+ (Lots 1–3 & A–AF)
- **Pro-Karriere & Endgame:** Esports-Agenten, Sponsoren, T1-Buyouts, Major-Sticker, Roster Mania, Eigene Org, Gaming House & Monats-KPI des Coachs.
- **Wettkampf & Match Room:** RMR Open Qualifiers, Major Live Bracket (Swiss + Playoffs), FPL/Rank S, Anti-Strat Bootcamp, Stratbook, Super-Duo, IGL-Calls, Live Coach BO3 & Interviews.
- **Szene, Skins & Content:** Regionale Szenen, Newgens `2027+`, HLTV Fantasy, Skins 2.0 (Float, StatTrak™, Trade-Up, Sticker-Kapseln & Steam-Markt), Mentoren 1-on-1, Caster-Desk, T2-Leihe, Insider-Modus auf 𝕏 Pulse, Workshop-Maps nach Rolle, 5 Historische Challenges & gesperrter `Hardcore Ironman`.
- **Technik & PWA:** 6 Sprachen (`FR / EN / ES / PT / RU / DE`), Supabase Cloud-Save & Playwright E2E (`360px / 390px / 430px`).
- **Lots AG–AV (v0.0.1+):** `Realism+`-Modus (`1.35×`), Tagesmissionen, Int. Bootcamp, CSV/JSON-Export, `Head Coach`-Rolle, Hardware-Sponsoren, `HLTV Confirmed` Podcast, Karriere-Vergleich, Pick'Em BO3, Community-Bounties, LAN-Arena-Audio, MatchRoom-Ökonomie (Loss Bonus), KI-Mercato, Cloud-Save-Checksum & ARIA-Modale.
- **Lots AW–BC (v0.0.1+):** Cloud-Save-Checksum in `saveManager.ts`, Head-Coach-Panel in `ProTeamTab`, Overwatch Demo-Analyse, Gaming-House-Upgrades, Trophäenvitrine & 6 Playwright-E2E-Tests.
- **Lots BD–BK (v0.0.1+):** Org-Spielerverkauf (`+$250`), Erweiterte HLTV-Metriken, Vertragsverlängerung `+12m (+15%)`, Merch-Drop (`5k+ Fans`), VIP-Fanclub (`10k+ Fans`) & `W/L`-Matchfilter.
- **Lots BL–BO (v0.0.1+):** Code-Splitting `MatchRoom`/`FaceitTab`/`RelationsTab`, Akademie-Stipendium (`+$200`) & Vergleich mit Ära-Top-1-Legende.
- **Lots BP–BS (v0.0.1+):** Live-Skin-Portfolio (`CasesTab`), Jährliches Charity-Showmatch (`1×/Jahr`) & vollständiges Hardening.
- **Lots BT–BW (v0.0.1+):** Permanente Prestige-Perks (`HofTab`), Matchmaking Trust Factor (`FaceitTab`) & Persönliche Rekorde.
- **Lots BX–CA (v0.0.1+):** Esports-Psychologe (`1×/Monat`, `$120`, `-30 Tilt`), Nationaler Elo-Rang nach Land (`HltvTab`) & Feinschliff.
- **Lots CB–CE (v0.0.1+):** Post-Match Replay-Analyse (`1×/Tag`), Twitch-Partner-Auszahlung (`500+ Subs`) & Pro-Config-Übersicht im `ShopTab`.
- **Lots CF–CI (v0.0.1+ Senior QA Hardening):** Deterministischer Mulberry32-PRNG (`seedRngEngine.ts`), volle F5-Persistenz aller `v0.0.1+`-Felder in `saveManager.ts`, 200-Iter Fuzzing-Tests & GitHub Actions CI mit Playwright E2E.
- **Lots CJ–CM (v0.0.1+ Senior Architect & QA Level 2):** Deterministische PRNG-Dependency-Injection (`runSeed` + `rngStep`) in `gameLogic.ts`, `majorBracketEngine.ts`, `coachLiveAndGearEngine.ts` & `MatchRoom.tsx`; explizite `CareerLifecyclePhase`-FSM + `stateInvariantsGuard.ts` (1000-Schritte-Fuzzing); Playwright E2E Level 2 (`desktop-1280` + Mobil, `full-career-qa.spec.ts`); Vite `i18n-pack` Code-Splitting (`400.73 kB` / `391.33 KiB` Hauptbundle); Admin QA-Diagnosepanel in `AdminModal.tsx`; Revision `2026-12-25-r53`.
- **Lots CN–CQ (v0.0.1+ Finales Hardening & Headless MatchRoom):** Reine Logik-Extraktion `matchRoomEngine.ts` + F5 `MatchReplayTrace`; versionierte Migrationen (`v0→v1→v2`) & Quota-Kompaktierung in `saveManager.ts`; **240-Monate Soak-Test (`2013→2033`)** + Duplikat-Guard im `worldSim.ts`-Mercato; CI-Budget-Gate `scripts/check-bundle-budget.mjs`, Tastatur-`Tab/Escape` + Offline-PWA E2E, vorübergehende Sperrung von `Hard/Realism+` & `Coach` auf `StartScreen.tsx`, Revision `2026-12-25-r54`.
- **Lots CR–CU (v0.0.1+ Pro-Gameplay: Grand Slam, Roster Lock, MatchRoom V2 & Scrims):** **CS Grand Slam ($1M / $200k Spieler-Anteil bei 4/10 Titeln)** Tracker, **Valve Major Roster-Lock** (2M vor Major) & **Franchise Player Klausel** (`grandSlamAndCareerProEngine.ts` & `ContractsTab`); **Pistol-Runden R1/R13**, **Save AWP**-Option & **Runden-Timeline** (`MatchRoom` & `FaceitTab`); **Turnier-Ermüdung** + Skip C-Tier (`CompsTab`) & **Team Map-Scrim**; **Namentliche HLTV-MVP-Medaillen** in Vitrine & PNG-Karte (`Hard`/`Coach`/`5 Karriere-Challenges` weiterhin gesperrt), Bundle `< 400 KiB` (`356.71 kB` / `348.35 KiB`), Revision `2026-12-25-r56`.
- **Lots CV–CY (v0.0.1+ T1 Stand-In, Ära-Derbys, Genuine Pins & Rollen-Duell):** Notfall **T1 Stand-In** (`rollStandInOffer` / `resolveStandInTournament`); **Historische Ära-Derbys** (`NiP vs FNATIC`, `NAVI vs FaZe`, `Vitality vs Spirit`… +4 Momentum & 2x Fanbase); **Valve Genuine Pins ($25)**, **Rollen-Duell HLTV** & **Top 3 Highlights** (`CasesTab`, `HltvTab`, `HofTab`, PNG); S4-CR–CU-Finishes, `v4`-Persistenz, strikte `Hard/Coach/5 Challenges`-Sperren, Bundle `< 400 KiB` (`359.83 kB` / `351.40 KiB`), Revision `2026-12-25-r57`.
- **Lots CZ–DG (v0.0.1+ Team Chemistry 2.0, Star-Bench/Kick, Signature Merch, MatchRoom V3 & HLTV Top 20):** **Team Chemistry 2.0** (Rollensynergie, Dienstzeit, Mini-Bootcamp `-2 AP`), **Verhalten & Kritische Dialoge** (Kapitän `+6%` oder Warnung → Verhaltens-Bench → Kick trotz Rating `#1` + Redemption), **Signature Merch Drops & MVP/Anti-Poach-Klauseln**, **MatchRoom V3** (1v3/1v4 Clutches, Aces, Ninja Defuse, Eco-Wins -> Highlights & virale Clips), ära-begrenztes **HLTV Top 20**, **Autogramme, Playoffs-Souvenirs & Major-Coin**, Mobile-Leiste & `𝕏 Pulse`-Filter, `v5`-Migration, Bundle `< 400 KiB` (`373.83 kB` / `365.07 KiB`), Revision `2026-12-26-r58`.

- **Lots DI–DO (v0.0.1+ Kapitänsmacht, Major BO3 Veto, Tryouts, Watch Parties & MatchRoom-Shortcuts):** **Kapitänsmacht** (`1×/Quartal`, Star-Backlash, Nemesis, GM-Krise), **3-Match-Tryouts** (`+15%` Gehalt) & **Treuebonus** (`12+` M.), **Major Live Bracket V2** (`preferredMap`, Timeout `+4%`, Sieger-/MVP-Zeremonie), **Watch Parties** & **Pro-Collabs**, **HLTV-PNG-Karte V2** + Zusammenfassung, **MatchRoom**-Shortcuts `[1-4]`/`[Leertaste]`, `ShopTab`-Guthabenschutz, `v6`-Migration, Bundle `< 400 KiB` (`374.71 kB` / `365.92 KiB`), Revision `2026-12-26-r59`.
- **Lots DP–DT (v0.0.1+ Nemesis-Rivalitäten, Tryout-Cooldown, Timeline & Smart-Veto):** **Nemesis-Rivalitäten** (`+2 Rep / +400 Fans` & `𝕏 Pulse`-Taunt), **monatlicher Tryout-Cooldown** (`lastTryoutMonthKey`), **Event-Watch-Party**, **Karriere-Timeline** (`HofTab`), **Smart-Veto** (Map-Winrate), `v7`-Migration, Bundle `< 400 KiB` (`376.68 kB` / `367.85 KiB`), Revision `2026-12-26-r60`.
- **Lots DU–DZ (v0.0.1+ FM / NBA 2K Mercato, 2/3-Team-Trades, KI↔KI, Duo-Pakt & `.md`-Export):** Reines `mercatoEngine.ts` (Ära-Buyouts, Potenzial/Verfall, KI-Bedarf, 2- & **3-Team-Trades** mit Vertragsübernahme, autonome KI↔KI-Deals & eingehende Angebote), **Duo-Pakt** (`+3%`), **`.md`-Export**, Cap `winProb <= 88%`, `v8`-Migration, Bundle `< 400 KiB` (`377.34 kB` / `368.49 KiB`), Revision `2026-12-26-r61`.
- **Lots EA–EE (v0.0.1+ WorldState-Sync, Deadline Day, Historischer Scout & Teamwert):** Echte `worldState.rosters`-Sync, Pre-Major **`🚨 DEADLINE DAY`**, Scout (`$500 / 1 AP`) via `public/hltv-prospects.json`, Teamwert (`StructureTab`), `v9`-Migration, Bundle `< 400 KiB` (`381.20 kB` / `372.27 KiB`), Revision `2026-12-26-r62`.
- **Lots EF–EJ (v0.0.1+ Scout-Watchlist, Verlängerungen & Bundle-Optimierung):** Automatische `Scout Alert`-Posts (`< 6M`), **`extendTeammateContract`** (`✍️ +12M` im `StructureTab`), `syncWorldRosterMove`-Deduplizierung, Hauptbundle `< 360 KiB` (`366.87 kB` / `358.27 KiB`), Revision `2026-12-26-r63`.
- **Lots EK–EO (v0.0.1+ Free Agents `$0`, Deal-Typen, HLTV-Transfers & Mobile-Audit):** **Free-Agent-Pool** (`$0 buyout`, `signFreeAgent`), **`Deal-Typ`**-Auswahl (`full`, `installment -15%`, `resale_clause -20%`), **`HltvTab`**-Teamkarte (`⚔️ Rivalität` + Transfers), E2E-`360px`-Audit, Bundle `367.13 kB` / `358.52 KiB`, Revision `2026-12-26-r64`.
- **Lots EP–ET (v0.0.1+ 6-Monats-Leihen, Eindeutige Academy-Filler, Kapitäns-E2E & Wirtschafts-Audit):** **6M-Leihen** (`+0.008 R/Monat`, Auto-Rückkehr), **`ACAD`**-Badge, **`captain-mercato.spec.ts`** (`16/16`), `2013–2027`-Budget-Audit, `v10`-Migration, Bundle `367.49 kB` / `358.87 KiB`, Revision `2026-12-26-r65`.
- **Lots EU–EZ (v0.0.1+ FACEIT 5000 Elo, Leih-Rückruf, Mercato-Filter & Roster Lock):** Limit **5000 Elo** (`2800+` T2/T3, `3100+` T1), **`recallLoanEarly`** (`$15k`), Unterfilter (`SocialFeedTab`), **`🔒 ROSTER LOCK`**-Hinweis, Bundle `367.93 kB` / `359.31 KiB`, Revision `2026-12-26-r66`.
- **Lots FA–FE (v0.0.1+ Leih-Kaufoption 85%, Roster-Mania-Schutz & 6-Sprachen-i18n):** FM-Kaufoption (`85%`), Leihspieler-Schutz in `runRosterManiaIfBreak`/`runPostMajorMercatoTransfer`, 6-Sprachen-i18n für Unterfilter & `🔒 ROSTER LOCK`, `v11`-Migration, Revision `2026-12-26-r67`.
- **Lots FF–FJ (v0.0.1+ Badge, Gegenangebot +10%, FFP & HLTV-Leihen):** `while`-Schleife (`7→5`), Badge `Option X $`, `counterLoanBuyOption` (`+10%`), **FFP**-Balken (`Gesund`/`Knapp`/`Rot`), `netMercatoBalance`, Filter in `StructureTab` & Leihen im `HltvTab`; Revision `2026-12-26-r68`.
- **Lots FK–FP (v0.0.1+ Dynamischer Salary Cap, Trade Block / Salary Dump, Schulden & Kabinen-Drama):** `getStructureSalaryCap` (Tier/Ära/Trophäen), `evaluateSalaryCapCrunchMonthly` (Trade Block `-20%` / Zwangs-Trade oder Salary Dump), Anzeige & Löschung `pendingInstallmentDebt`, RNG bei `+10%`, `resolveMercatoDrama` & 6-Sprachen-i18n; Revision `2026-12-26-r69`.
- **Lots FQ–FU (v0.0.1+ Ära-Gehälter 2013–2027+, `5/5` Zwangs-Trade, Nachverhandlung & Preisgeld):** `computeEraSalaryMultiplier` / `getEraScaledSalaryRange` (`0.35× → 1.15×`), strikte `5/5` in `force_trade`, projizierter Salary Cap für alle Buyouts ohne Abgang, `Cap : X%` (`HltvTab`), `renegotiatePlayerContract` (`+15%` / `+24M`), Preisgeld in `orgBudget` & `🏆 Cap-Bonus`; Revision `2026-12-26-r70`.
- **Lots FV–FZ (v0.0.1+ Ära-Rückholgebühr, KI-Trophäen-Cap, `Cap Crunch`-Filter `-15%` & Inflations-News):** `getLoanRecallFee` nach Ära, KI-Trophäen in `getTeamCapSnapshot`, Filter `💸 Cap Crunch` (`HltvTab`), `-15%` Buyout-Rabatt bei Krise & historische `𝕏 Pulse`-Meldungen (`2015–2025+`); `91/91` Vitest, Bundle `370.89 kB` / `362.20 KiB`, Revision `2026-12-26-r71`.
- **Lots GA–GE (v0.0.1+ Persistentes Inflations-Flag, Exakte Majors 2013–2019, `sell-on` 15% & HoF-Wirtschaftsbilanz):** `eraInflationShownYears`, exakte 2013–2019 Major-Preisgelder, aktive `sell-on` 15%-Klauseln bei `resale_clause` (Auto-Abzug bei Weiterverkauf/Salary Dump + Bereinigung bei Vereinswechsel) & Bilanz-Karte in `HofTab`; `92/92` Vitest, Bundle `374.00 kB` / `365.24 KiB`, Revision `2026-12-26-r72`.
- **Lots GF–GJ (v0.0.1+ Rekordgehalt, Zweiseitige `sell-on` 15%, Ära-Kontext & HLTV `Escape`):** `careerPeakSalary` / `biggestBuyoutPaid`, `incomingSellOnClauses` 15% bei KI↔KI-Trades, Klauselliste + Ära-Multiplikator + `totalOrgPrizeMoney` (`StructureTab`), `ESL One Katowice` auf `2015` begrenzt & `Escape` in `HltvTab`; `93/93` Vitest, Bundle `378.26 kB` / `369.40 KiB`, Revision `2026-12-26-r73`.
- **Lots GK–GO (v0.0.1+ Bundle `< 340 KiB`, `sell-on`-Stufen `10/15/25%`, `50M`-Cap & CSV):** `patch-notes`-Chunk (`vite.config.ts`) senkt das Bundle auf **`336.73 kB` / `328.84 KiB`**, verhandelbare `10/15/25%`-Klauseln, exakte Beträge & Stille `(+0 $)` bei `50M`, `Escape`-Priorität E2E und sicherer **`buildMercatoCsv`**-Export (`= + - @ \t \r` & führende Leerzeichen, `StructureTab`); `94/94` Vitest, Revision `2026-12-26-r74`.
- **Lots GP–GT (v0.0.1+ Vereinheitlichte Agenten, Verkaufs-`sell-on`, `DEADLINE DAY` & 6-Sprachen-Mercato):** `getAgentMercatoPerks` auf `agentTier` (`0..3`), `resolveLoanBuyOption(..., 10|15|25)` (`100%/95%/88%`), `⏰ DEADLINE DAY`-Banner (`ContractsTab` + `SocialFeedTab`) & 6-Sprachen-Labels; `95/95` Vitest, Bundle **`336.73 kB` / `328.84 KiB`**, Revision `2026-12-26-r75`.
- **Lots GU–GY (v0.0.1+ `DEADLINE DAY`-Bietergefechte, Agent-Jahresziel, HoF-Rekorde & Volle i18n):** `pendingBiddingWar` / `resolveBiddingWar` (`+8%/+15%`), `getAgentAnnualGoal` / `claimAgentAnnualGoal` (`-3%` Prov.), `totalOrgPrizeMoney` / `sellOnEarnedTotal` / `deadlineDealsCount` (`HofTab`) & letzte 6-Sprachen-Mercato-Labels; `96/96` Vitest, Bundle **`338.88 kB` / `330.94 KiB`**, Revision `2026-12-26-r76`.
- **Lots GZ–HD (v0.0.1+ Pre-Match-PK, Kapitäns-Monatsziel & JSON-Export):** `buildPreMatchPressOutcome` (`MatchRoom` 6 Sprachen, `1×/Match`), `activateCaptainRosterGoal` / `claimCaptainRosterGoal` (`+1` Spiel nötig, striktes `saveManager`-Fuzzing, `50M`-Deckel), `buildCareerJsonExport` (`HofTab` **`📥 JSON-Export`**), RU `Рейтинг ≥ 1.10` & `50M`-`overpay`-Test; `97/97` Vitest, Bundle **`340.84 kB` / `332.85 KiB`**, Revision `2026-12-26-r77`.
- **Lots HE–HI (v0.0.1+ `Presse`-Filter, Führungsserie & JSON-Vergleich):** 6-Sprachen-`Presse`-Chip (`SocialFeedTab`), `captainGoalsCompleted` + **`🎖️ Vorbild-Leader (+10%)`** ab 3 (`ContractsTab`, `HofTab`), striktes `parseCareerJsonExport` (`≤ 64 KB`, anti-`__proto__`) + **`📤 JSON vergleichen`** & `NaN`/`-1`-`saveManager`-Fuzz; `98/98` Vitest, Bundle **`346.99 kB` / `338.85 KiB`**, Revision `2026-12-26-r78`.
- **Lots HJ–HN (v0.0.1+ Strikte JSON-Typen, `vs`-Score, Saisonbilanz & `HofTab` Offline):** `invalid_types` + BiDi-Strip + `Math.floor`, Gesamtscore & Deltas (`HofTab`), Karte **`📅 Karriere · ${year}`** (Majors/S-Tier getrennt) (`HofTab`/`StructureTab`) & `HofTab` im Hauptbundle für 100% Offline-PWA; `99/99` Vitest, Bundle **`350.15 kB` / `341.94 KiB`**, Revision `2026-12-26-r79`.
- **Lots HO–HT (v0.0.1+ Meilenstein `100/100`: Messerrunde 50/50, Halbzeit `CT↔T`, Urteil kopieren & SW `v2`):** `resolveKnifeRoundEntry`, einmaliger Wechsel `CT ↔ T` MR12/MR15 (`$800`-Reset + `MAP_SIDE_BIAS_EXT`), **`📋 Urteil kopieren`** (`HofTab`), Cache `cs2-life-sim-pwa-v2` & `Moves`-Tooltip; **`100/100`** Vitest, Bundle **`351.62 kB` / `343.38 KiB`**, Revision `2026-12-26-r80`.
