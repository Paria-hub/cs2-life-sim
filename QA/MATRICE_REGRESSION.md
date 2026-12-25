# Matrice de régression

La mémoire de la QA : chaque feature livrée y a une ligne, et la garde. L'IA la remplit au premier passage, à partir des specs, du code et des tests, puis la complète à chaque mise à jour.

**Priorités** : **P0** à chaque campagne · **P1** si la mise à jour la touche, puis par rotation · **P2** par rotation et avant une version publique.
**Couverture** : 🤖 test automatique · 🟡 en partie · ✋ à la main ou à automatiser.
**Verdict** : ⚪ jamais exécuté · ✅ PASS · ❌ FAIL · ⛔ BLOQUÉ, avec la date et le rapport.

| ID | Priorité | Feature | Critère d'acceptation | Couverture | Verdict |
|---|---|---|---|---|---|
| REG-001 | P0 | Compilation & Build | `tsc --noEmit` + `vite build` 0 erreur, 0 cycle, chunk principal `< 400 KiB` (`336.73 kB` / `328.84 KiB`) | 🤖 `npm run build` + `check-bundle-budget.mjs` | ✅ PASS (2026-12-25) |
| REG-002 | P0 | Parcours principal E2E | Création IGL Normal (Hard/Coach verrouillés) -> Workshop -> MatchRoom Veto/Knife/Play -> F5 -> HLTV CSV + Offline | 🤖 `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-003 | P0 | Données du joueur F5 | `MISSING_FIELDS_COUNT=0`, `runSeed`/`rngStep` et checksum FNV-1a préservés | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-004 | P0 | Anciennes données | `normalizeLegacySave` migre les sauvegardes v0.0.1 sans perte | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-005 | P0 | Version compilée PWA | Manifest, SW, `mobile-360/390/430` + `desktop-1280` sans overflow ni erreurs | 🤖 `pwa-mobile.spec.ts` | ✅ PASS (2026-12-25) |
| REG-006 | P0 | Exactitude Historique HLTV | 480 rosters `2013–2027+` sans anachronisme d'équipe, joueur ni format MR12/MR15 | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-007 | P0 | Gate i18n 6 langues | `FR / EN / ES / PT / RU / DE` complets sans clé manquante | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-008 | P1 | PRNG Seedé Déterministe | `runSeed` + `rngStep` reproductibles sur Major Bracket, Coach BO3 & MatchRoom | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-009 | P1 | FSM & Invariants Carrière | `deriveCareerPhase` + `assertCareerInvariants` sur fuzzing 1000 transitions | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-010 | P1 | Anti-Exploit Gear & Integrity | Non-cumul sponsors équipementiers, Overwatch & Ban définitif `ended=true` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-011 | P0 | Headless MatchRoom & Trace | Moteur pur `matchRoomEngine.ts` + persistance F5 `MatchReplayTrace` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-012 | P0 | Migrations & Quota Storage | Pipeline versionné `v0→v1→v2→v3→v4→v5→v6→v7→v8→v9→v10→v11`, compaction `logs`/`feed` & garde `ROSTER_COUNT === 32` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-013 | P0 | Soak Test 240 mois (20 ans) | Simulation continue `2013→2033` sans doublon roster, NaN ni désynchro HLTV | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-014 | P0 | Verrou Hard/Coach/Défis & Offline A11y | `Coach`, `Hard/Realism+` & `#cs2-challenge` (5 Défis) `disabled` sur `StartScreen`, `Tab/Escape` & mode offline | 🤖 `full-career-qa.spec.ts` + `pwa-mobile.spec.ts` | ✅ PASS (2026-12-25) |
| REG-015 | P1 | Budget Build CI | Verification automatique chunk principal `< 400 KiB` et `i18n-pack` en CI | 🤖 `scripts/check-bundle-budget.mjs` | ✅ PASS (2026-12-25) |
| REG-016 | P0 | CS Grand Slam ($1M) | Suivi glissant 4/10 Big Events/Majors, prime joueur `$200k` & compteur Vitrine | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-017 | P0 | Valve Roster Lock & Franchise | Fenêtre 2 mois pré-Major (`applyRosterLockOnTransfer`) & Clause Franchise (`+$2,500`, `+12%`) | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-018 | P0 | MatchRoom V2 (Pistols/Save/Timeline) | Pistol R1/R13 (`Dualies Rush`/`USP Kevlar`), `Save AWP` (`+$2100`) & Timeline `FaceitTab` | 🤖 `game.test.ts` + `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-019 | P1 | Fatigue Tournée & Team Scrim | Récupération `-25%` fatigue via Skip C-Tier (`skipMinorEventForRecovery`) & `runTeamMapScrim` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-020 | P1 | Médailles MVP Nominatives & Card PNG | Attribution dédupliquée (`namedMvpMedals`) dans Vitrine HoF & Carte HLTV PNG | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-021 | P0 | Appel Stand-in T1 (`2200+` Elo) | `rollStandInOffer` / `resolveStandInTournament` + offre T1 & badge Stand-in Champion | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-022 | P0 | Derbies Historiques par Ère | Classicos adaptés par année (`findActiveDerby`), `+4` momentum & Fanbase ×2 | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-023 | P1 | Valve Genuine Pins & Highlights | Capsule Pins `$25` (recyclage doublons `$12`) + Top 3 Highlights PNG (`CasesTab`, `HofTab`) | 🤖 `game.test.ts` + `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-024 | P1 | Duel de Poste Head-to-Head | Comparaison joueur vs légende HLTV de même rôle sans spoiler futur (`HltvTab`, `HofTab`) | 🤖 `game.test.ts` + `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-025 | P0 | Finitions S4 CR–CU (`2026-12-25-r57`) | Badge Grand Slam filtré par équipe, trace R13 sync & `openQualifier.halfYearKey` requis | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-026 | P0 | Signature Merch & Clauses Pro (`2026-12-26-r58`) | `launchSignatureDrop` (15k+ fans), royalties/spikes, clauses Prime MVP & Anti-Poach | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-027 | P0 | Team Chemistry 2.0 (`chemistryAndAttitudeEngine`) | Matrice rôles/ancienneté/barrière, Cohésion 1×/mois, Mini-Bootcamp & impact MatchRoom | 🤖 `game.test.ts` + `MatchRoom` | ✅ PASS (2026-12-25) |
| REG-028 | P0 | Comportement, Dialogues & Bench/Kick Star | Promotion Capitaine OU Avertissement → Bench comportemental → Kick (Rating 1.3+) + Rédemption | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-029 | P0 | MatchRoom V3 Highlights & Top 20 HLTV | `detectRoundHighlight` (Clutch 1v3/1v4, Ace, Ninja, Eco Win) + `buildHltvYearTop20` borné ère | 🤖 `game.test.ts` + `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-030 | P1 | Autographes, Souvenirs & Mobile UX | `mintPlayerAutograph`, `openPlayoffSouvenirDrop`, Coin Major, `.fm-mobile-strip` & filtres `𝕏` | 🤖 `game.test.ts` + `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-031 | P0 | Pouvoir du Capitaine (`2026-12-26-r59`) | Kick/Trade/Coach (`1×/trimestre`, rosters d'ère), backlash star, Némésis, retrait brassard & crise GM | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-032 | P0 | Tryouts Pro & Bonus Fidélité | Essai 3 matchs (`+15%` salaire) & Bonus Fidélité annuel (`12+` mois, `1×/an`) | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-033 | P1 | Major BO3 V2, Watch Parties & Collabs | `preferredMap` + timeout `+4%` + Cérémonie Trophée/MVP ; Watch Parties (`YoutubeTab`) & Collabs Pro (`RelationsTab`) | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-034 | P1 | Carte HLTV V2 & Raccourcis MatchRoom | PNG V2 (`CAPITAINE`, `ATTITUDE`, `AUTOGRAPHS`, `PINS`, Highlight #1), Copier Résumé & `[1-4]`/`[Espace]` | 🤖 `game.test.ts` + `MatchRoom` | ✅ PASS (2026-12-25) |
| REG-035 | P0 | Rivalités Nemesis (`2026-12-26-r60`) | `findActiveNemesisRivalry` / `applyNemesisRivalryOutcome` (`+2 Rép / +400 Fans` & taunt `𝕏`) | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-036 | P0 | Tryout Cooldown & Watch Party Event | `lastTryoutMonthKey` bloque relance après échec ; Watch Party liée à `getFullYearEvents` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-037 | P1 | Frise Chronologique & Veto Intelligent | `buildCareerTimelineEntries` (`HofTab`) & winrate map en Veto (`MatchRoom` + `CompsTab`) | 🤖 `game.test.ts` + `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-038 | P0 | Mercato FM/NBA 2K (`2026-12-26-r61`) | Buyouts multi-ères, potentiel/déclin, besoins IA, trades 2 & **3 équipes** + héritage contrats & auto-fill `5/5` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-039 | P0 | Mercato Autonome IA↔IA & Offres IA | `tickAutonomousAiMercato` mensuel + `pendingMercatoProposal` Accept/Counter/Decline | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-040 | P1 | Pacte Duo, Export `.md` & Cap `winProb <= 88` | `activateDuoCareerPact` (`+3%`), `buildCareerMarkdownReport` & plafond `88%` MatchRoom | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-041 | P0 | Sync `worldState.rosters` & Deadline Day (`2026-12-26-r62`) | Trades & IA↔IA mettent à jour `worldState.rosters` ; activité doublée avant Lock | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-042 | P0 | Scout Historique (`hltv-prospects.json`) | Vrais âges par ère sans anachronisme, `$500 / 1 AP`, `scoutedPlayerNames` F5 `v9` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-043 | P1 | Valeur d'Équipe (`StructureTab`) | `computeTeamValuationSummary` (valeur 5, masse salariale, fins `< 6m`, 20 transferts) | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-044 | P0 | Watchlist Scout & Prolongations (`2026-12-26-r63`) | Alertes `Scout Alert` `< 6m`, `extendTeammateContract` (`+12m`) & dédoublonnage inter-équipes `syncWorldRosterMove` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-045 | P0 | Agents Libres `$0` & Deal Types (`2026-12-26-r64`) | Fins de contrat vers `Agent Libre`, `signFreeAgent` (`5/5` swap), `installment`/`resale_clause` zéro `cashBack` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-046 | P1 | Fiche HLTV Transfers & Audit `360px` | Tag `⚔️ Rivalité Active` + `Transferts récents` (`HltvTab`) & anti-overflow E2E `Contracts`/`Structure`/`HoF` | 🤖 `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-047 | P0 | Prêts 6m & Fillers Academy (`2026-12-26-r65`) | `loanPlayerOut` / `tickActiveLoans` (`+0.008 R/m`, retour auto), fillers uniques & badge `ACAD` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-048 | P0 | E2E Capitaine & Audit Économique | `captain-mercato.spec.ts` (`16/16` sans overflow `360px`) & ratios `buyout/budget` `2013–2027` | 🤖 `captain-mercato.spec.ts` + `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-049 | P0 | Elo FACEIT `5000` & Rappel de Prêt (`2026-12-26-r66`) | Cap `5000` Elo (`2800+` T2/T3, `3100+` T1), `recallLoanEarly` (`$15k`), blocage rachat joueur prêté & double expiration | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-050 | P1 | Sous-filtres Mercato & Alerte Roster Lock | Chips `Tous/Trades/Prêts/Agents Libres/Watchlist` (`SocialFeedTab`) & bandeau `🔒 ROSTER LOCK` bench/kick (`ContractsTab`) | 🤖 `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-051 | P0 | Option d'Achat Prêt `85%` & Protection Mania (`2026-12-26-r67`) | `buyOptionPrice`, `pendingLoanBuyOption` / `resolveLoanBuyOption` (gardes `captainRank`/`fromTeam`, `5/5`), `getProtectedLoanNames` (`activeLoans ∪ pendingLoanBuyOption`), auto-purge orpheline, exclusion Mania/Post-Major & i18n 6 langues | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-052 | P0 | Contre-Offre `+10%`, `7→5` & FFP (`2026-12-26-r68`) | `settleLoanBuyOptionSale` (`while > 5`), `counterLoanBuyOption` (`canAfford &&`), FFP `healthy/tight/red` + `pendingInstallmentDebt` remboursé à 100 % & `netMercatoBalance` cumulé | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-053 | P1 | Journal Filtrable & Prêts HLTV (`2026-12-26-r68`) | Puces `Tous/Buyouts/Ventes/3-Équipes/IA`, `Balance nette mercato` (`StructureTab`), prêts `📤`/`📥` (`HltvTab` modal) & E2E `360px` | 🤖 `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-054 | P0 | Salary Cap, Trade Block & Salary Dump (`2026-12-26-r69`) | `getStructureSalaryCap` (Tier/Ère/Trophées), `evaluateSalaryCapCrunchMonthly`, baisse `-20%` / `force_trade` (sync `worldState`/`proMarket` & purge dette) ou `Salary Dump` unique | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-055 | P1 | Dette Échelonnée, RNG `+10%` & Vestiaire (`2026-12-26-r69`) | Alerte `💳 Dette échelonnée` + `applyClubChangeReset` (`App.tsx`), risque RNG seedé `counterLoanBuyOption`, `resolveMercatoDrama` & i18n 6 langues | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-056 | P0 | Salaires & Caps par Ère `2013–2027+` (`2026-12-26-r70`) | `computeEraSalaryMultiplier` / `getEraScaledSalaryRange` (`0.35× → 1.15×`), plancher `getDefaultOrgBudget` Sain (`<= 75%` en `2014 T3`) & dotations org bornées `[0, 50M]` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-057 | P0 | `force_trade` `5/5`, Renégociation & Cap HLTV (`2026-12-26-r70`) | `force_trade` `5/5` + parité `teammates`/`worldState`, Cap sur `installment`/`resale_clause`, cooldown `1×/semestre` `raise`, `Cap : X%` (`HltvTab`) & E2E `Trade Block` `360px` | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-058 | P0 | Frais Rappel Ère & Bonus Trophées IA (`2026-12-26-r71`) | `getLoanRecallFee` (`5 250 $ → 15 000 $`), `t.kind === "major"` dédupliqué dans `getTeamCapSnapshot` & `Cap : X%` 6 langues | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-059 | P1 | Filtre `Cap Crunch` `-15%` & Brèves Inflation (`2026-12-26-r71`) | Puce `💸 Cap Crunch` (`HltvTab`, mémoïsée 1×, live only), plancher combiné `0.75×` buyout & posts `era-inf-${year}` (`2015–2025+`) | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-060 | P0 | Inflation Persistante & Majors 2013–2019 (`2026-12-26-r72`) | `eraInflationShownYears` (`.slice(-20)` survit à purge `socialFeed`) & matrice exacte `getFullYearEvents(2013..2019)` + `ESL One Cologne` borné `2014–2016` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-061 | P0 | Clauses `sell-on` 15% & Parcours Économique HoF (`2026-12-26-r72`) | Déduction auto 15% (`settleLoanBuyOptionSale`, `Salary Dump`), purge sur tous les départs/changements de club, gardes `__proto__`/`constructor` & carte `HofTab` 6 langues `360px` | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-062 | P0 | Record Salarial & `sell-on` Bidirectionnelles (`2026-12-26-r73`) | `careerPeakSalary`, `biggestBuyoutPaid`, `totalOrgPrizeMoney`, créances `incomingSellOnClauses` 15% encaissées en IA↔IA / `bridge` 3-team (sans fantôme Salary Dump), sync plafond `50M`, `normClauseKey` & gardes `NaN/Infinity` | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-063 | P1 | Contexte d'Ère, `ESL One Katowice` & `Escape` HLTV (`2026-12-26-r73`) | `ESL One Katowice` borné `2015`, puces `Ère ×...` / `Dotations` (`StructureTab`), clauses actives 6 langues & fermeture clavier `Escape` (`selectedPlayer` → `selectedTeam` → `showFullCalendar`) | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-064 | P0 | Bundle `< 340 KiB` & Paliers `sell-on` `10/15/25%` (`2026-12-26-r74`) | Chunk `patch-notes` sans cycle (`328.84 KiB`), `sellOnPct` sanitisé (`10/15/25%`), `actualCrunchPct` dynamique au plancher `0.75` & messages crédit réel `50M` sans spam `+0` | 🤖 `game.test.ts` + `check-bundle-budget.mjs` | ✅ PASS (2026-12-25) |
| REG-065 | P0 | Export Mercato CSV & Priorité `Escape` E2E (`2026-12-26-r74`) | `buildMercatoCsv` anti-injection (`\r\n|\r|\n` + `= + - @ \t` + espaces initiaux), `URL.revokeObjectURL` différé 1s, réel event `download` `.csv` & chaîne `Escape` 3 niveaux (`2→1→0` / `1→0`) | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-066 | P0 | Agents Esport Unifiés & `sell-on` Vente Prêt (`2026-12-26-r75`) | `getAgentMercatoPerks` sur `agentTier` (`0..3`), `raise` plafonné `35%`, comm. `extend`, bouclier `Trade Block` si surpayé, `resolveLoanBuyOption(..., 10\|15\|25)` avec rejet strict invalides & reset UI | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-067 | P1 | Bandeau `DEADLINE DAY` & i18n Mercato 6 Langues (`2026-12-26-r75`) | `getDeadlineDayStatus` (`Date.UTC` + garde `NaN`), bandeau live `ContractsTab` & `SocialFeedTab` + clubs `Cap Crunch`, 6 labels mercato + carte Agent en 6 langues & `Sell-on %` élargi | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-068 | P0 | Enchères IA `DEADLINE DAY` (`2026-12-26-r76`) | `pendingBiddingWar` / `resolveBiddingWar` (`+8%/+15%`, `tradeValue` déduit, `0` rep sur `walk_away` + `rngStep + 1`, clamp `50M`, purge changement club & fuzz `sellIds`/`baseCash`) | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |
| REG-069 | P0 | Objectif Annuel Agent & Records HoF (`2026-12-26-r76`) | `getAgentAnnualGoal` (`code` 6 langues) / `claimAgentAnnualGoal` (garde `banType \|\| ended`, `-3%` comm. prolongations), `sellOnEarnedTotal` réel, `deadlineDealsCount` & `totalOrgPrizeMoney` (`HofTab` 6 langues) | 🤖 `game.test.ts` + `captain-mercato.spec.ts` | ✅ PASS (2026-12-25) |

## Tenir la matrice

- Un ID ne change jamais et ne ressert jamais. Une feature retirée est marquée « Retirée » avec la date.
- Un bug S1 ou S2 corrigé ajoute son test à la ligne concernée.
