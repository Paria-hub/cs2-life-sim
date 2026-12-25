**Français** · [English](./docs/specs/TECHNICAL_SPECIFICATIONS.en.md) · [Español](./docs/specs/TECHNICAL_SPECIFICATIONS.es.md) · [Português](./docs/specs/TECHNICAL_SPECIFICATIONS.pt.md) · [Deutsch](./docs/specs/TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./docs/specs/TECHNICAL_SPECIFICATIONS.ru.md)

# Cahier des Charges — CS2 Life Sim (`v0.0.1`)

> **Auteur / Propriétaire :** Paria (`Paria-hub`)  
> **Statut actuel :** Pré-alpha jouable **`v0.0.1`** déployée en continu sur `https://paria-hub.github.io/cs2-life-sim/` (`main`).  
> **Convention de versionage :** [`VERSIONING.md`](./VERSIONING.md) • **Journal des versions :** [`CHANGELOG.md`](./CHANGELOG.md).

---

## 1. Objectif & Vision Produit

**CS2 Life Sim** est un jeu web & PWA de simulation de carrière esport **Counter-Strike (CS:GO → CS2, 2013–2027+)** jouable directement dans le navigateur ou installé sur mobile/PC, rapide à prendre en main, réaliste dans sa progression et protégé contre les abus/exploits.

### Principes directeurs
- **Accessible & rapide** : parties courtes, boucles claires (planning mensuel `6 AP`), sauvegarde locale automatique (`4` slots avec backup atomique).
- **Authentique Counter-Strike** : classements HLTV de Décembre année par année (`2013–2027+`), 3 piliers HLTV (`Achievements 500 + Form 200 + Recent LANs 300`), formule Elo FACEIT officielle (`K=50`), Knife Round (`!stay` / `!switch`), échelle ESEA officielle (`D- → Rank S`), vrais tournois Académies (`United21`, `EPL`, `CCT`, `WePlay Academy League`).
- **Équilibré (Anti-abus)** : pas de farm infini AFK, pas d'import/export JSON de sauvegardes, revenus réalistes, blocage des pseudos pro & leetspeak, verrouillage Mercato par Elo & Rating.
- **Confidentialité & Sécurité** : aucune donnée personnelle ni clé privée dans le code client (uniquement l'URL Supabase publique et sa clé `anon` protégée par RLS + RBAC admin).

---

## 2. Architecture Technique & Standards TypeScript

La version **`v0.0.1+`** repose sur **Vite + React 18 + TypeScript strict** (`91` tests Vitest, `0` erreur de build).

### Standards `tsconfig.json`
| Flag | Rôle | Statut |
| :--- | :--- | :--- |
| `strict: true` | Active `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `useUnknownInCatchVariables`, etc. | ✅ Actif |
| `noUnusedLocals` / `noUnusedParameters` | Zéro variable ou paramètre mort | ✅ Actif |
| `noFallthroughCasesInSwitch` | Évite les bugs silencieux dans les `switch` | ✅ Actif |
| `noUncheckedIndexedAccess` | Sécurise les accès `arr[i]` / dictionnaires (`T \| undefined`) | ✅ Actif |
| `noImplicitReturns` | Garantit un retour explicite sur chaque branche | ✅ Actif |
| `forceConsistentCasingInFileNames` | Évite les erreurs d'imports entre Windows et Linux (GitHub Actions) | ✅ Actif |

### Application Web Progressive (PWA) & Responsive Mobile
Référence : [MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps).

| Exigence | Détail | Statut |
| :--- | :--- | :--- |
| HTTPS | Fourni par GitHub Pages | ✅ Actif |
| Manifeste | `public/manifest.webmanifest` relié à `index.html` (`display: standalone`, couleurs, orientation) | ✅ Actif |
| Icônes | PNG `192×192` (`icon-192.png`), `512×512` (`icon-512.png`, `any maskable`) + `icon.svg` + `apple-touch-icon` | ✅ Actif |
| Hors ligne | Service Worker (`public/sw.js`) : *Network-first* HTML, *Stale-while-revalidate* assets, exclusions Supabase & `version.json` | ✅ Actif |
| Installation Android / iOS / PC | Bouton `📲 Installer` (`beforeinstallprompt` natif + guide Safari iOS 5 langues) & balises Apple Web App | ✅ Actif |
| Responsive Mobile | Breakpoints `≤ 900px` / `≤ 640px`, `safe-area-inset-*`, sans auto-zoom iOS | ✅ Actif |

---

## 3. Périmètre Fonctionnel

1. **Créateur & Multi-sauvegardes** : Pseudo (anti-pseudo pro), anniversaire complet (mineur `< 18` vs majeur `≥ 18`), **8 ères** (`2013 → 2027+`), 6 régions (avec note nationalité), 6 rôles (dont `Coach (HoF)` secret), spins Origine/Traits persistés contre F5, 4 slots locaux.
2. **Planning `6 AP` & Métiers** : `Matinée / Après-midi / Soirée`, jobs adaptés à l'âge (`Part-Time` / `Full-Time 35h`), déclin d'âge irréversible (`30–33` / `34+`), détection live des mises à jour sans F5 (`Supabase live_revision` + `version.json`).
3. **Compétitif** : `Match Room 5v5` (Veto, Knife Round, 48 scénarios Rôle × Map, Toggle Cheat & Hackusations), `FACEIT`, `ESEA` (14 rangs), `LAN / Cups`, `Structure` & `Académies`.
4. **Scène HLTV & Médias** : Top 32 par année (`2013–2027+`) + Archives Décembre HLTV, vrais rosters `480/480` (`15` ans × `32` équipes), `Pick'Em Major`, `HLTV Awards`, `𝕏 Pulse Esport`, `YT / Twitch`, `Caisses`, `Marché Noir`, `Hall of Fame` & `Mur de la Honte` permanent.
5. **Multilingue & Accessibilité** : 6 langues complètes (**`FR` / `EN` / `ES` / `PT` / `RU` / `DE`**) vérifiées par QA Gate Vitest (`Patch Notes`, `Drop Rates`, `EndScreen`, `Modales`, `16` onglets), Mode Nuit / Jour, Son.

---

## 4. Qualité, Tests & Déploiement

- **Tests unitaires** : `npm test` (**Vitest**, `91/91` tests passés dont QA Gates rosters, i18n 6 langues, 3 piliers HLTV, PWA, PRNG seedé, FSM invariants, soak test 240 mois & Lots CR–FZ).
- **Typage & Build** : `npm run build` (`tsc --noEmit && vite build`) = **`0` erreur**.
- **CI / CD** : GitHub Actions (`.github/workflows/deploy.yml`) vers GitHub Pages (`main`).


---

## Synchronisation v0.0.1+ (Lots 1–3 & A–AF)
- **Carrière Pro & Endgame :** Agents esport (3 paliers), Sponsors personnels, Buyouts T1 & benching, Stickers Major, Roster Mania, Mode Propriétaire de Structure (`OrgOwner`), Gaming House & investissements immobiliers, KPI Mensuel du Coach (`coachKpiInsiderEngine.ts`).
- **Compétition & Match Room :** Open Qualifiers RMR, Major Live Bracket (Swiss + Playoffs BO3/BO5 + OT), FPL/Rank S, Bootcamp Anti-Strat, Stratbook tactique, Super-Duo, Calls IGL, Coach Live BO3, Conférence RP & Interviews.
- **Scène, Skins & Contenu :** Scènes Régionales (`EU/NA/SA/CIS/ASIA`), Newgens `2027+`, HLTV Fantasy League (`1M$`), Skins 2.0 (Float, StatTrak™, Loadout, Trade-Up, Capsules Stickers & Marché Steam), Mentors 1-on-1, Offres Entrantes, All-Star Showmatch, Desk Analyste/Caster, Prêt Académie T2, Mode Insider / Journaliste Esport sur 𝕏 Pulse, Maps Workshop par rôle (`Aim_Botz`, `Yprac Prefire`, `Refrag Utility`, `Fast Aim / Reflex`), 5 Défis Historiques (`Save Titan`, `Teen Prodigy`, `Academy to T1`, `Last Dance`, `Zero-to-Owner`), Carte HLTV PNG & `Hardcore Ironman` temporairement verrouillé.
- **Technique & Mobile/PWA :** 6 langues (`FR / EN / ES / PT / RU / DE`), Cloud Save Supabase (`cloud_saves`), Sound Design WebAudio CS2, Courbe Elo SVG, Code-Splitting Vite & E2E Playwright (`360px / 390px / 430px`).
- **Lots AG–AV (v0.0.1+) :** Mode `Realism+` (`1.35× HoF`), Missions du Jour & Streaks, Bootcamp International (`EU/NA/ASIA`), Export CSV/JSON & Map Pool Winrate, Rôle `Head Coach` débloqué, Sponsors Équipementiers (anti-cumul), Podcast `HLTV Confirmed`, Comparateur Ami, Pick'Em Playoffs BO3 Live, Défis Communautaires, Audio LAN Arena, Économie MatchRoom (Loss Bonus `$1400–$3400`), Mercato IA Post-Major, Checksum Cloud Save & Modales ARIA.
- **Lots AW–BC (v0.0.1+) :** Enveloppe Cloud Save avec Checksum FNV-1a dans `saveManager.ts`, panneau Head Coach dans `ProTeamTab`, Overwatch Demo Review & Badge Intégrité (`Trusted/Watchlist/Flagged`), Upgrades Gaming House (`Subtick`, `Sport & Kiné`, `Data Analyst`), Vitrine des Trophées & E2E Playwright 6 tests.
- **Lots BD–BK (v0.0.1+) :** Vente/Libération joueurs Structure (`+$250` Trésorerie), Métriques avancées HLTV (`Winrate %`, `ΔElo`, `Best Streak`), Prolongation contrat pro `+12m (+15%)`, Drop Merch (`5k+ fans`), Fan Club VIP récurrent (`10k+ fans`) & Filtre matchs `W/L`.
- **Lots BL–BO (v0.0.1+) :** Code-splitting `MatchRoom`/`FaceitTab`/`RelationsTab` (`< 450 kB`), Bourse Académie (`+$200`, confiance ≥ 75) & Comparaison vs Légende Top 1 de l'Ère dans la Vitrine des Trophées.
- **Lots BP–BS (v0.0.1+) :** Portfolio Skins en direct (`CasesTab`), Showmatch Caritatif annuel (`1×/an`, `+800 fans`, `+6 Rép`, `-10% Suspicion` dans `YoutubeTab`) & hardening complet.
- **Lots BT–BW (v0.0.1+) :** Perks Prestige permanents (`HofTab`), Trust Factor Matchmaking (`Green/Yellow/Red` dans `FaceitTab`), Vitrine Records Personnels & hardening complet.
- **Lots BX–CA (v0.0.1+) :** Psychologue Esport (`1×/mois`, `$120`, `-30 Tilt`, `+3 Mental`, `+2 Forme`), Rang Elo National par pays d'origine (`HltvTab`) & polish global.
- **Lots CB–CE (v0.0.1+) :** Analyse Replay Post-Match (`1×/jour`, `+1 Sense`, `+1 Mental` dans `FaceitTab`), Paiement Partenaire Twitch (`500+ subs`, `1×/mois` dans `YoutubeTab`) & Résumé Config Pro dans `ShopTab`.
- **Lots CF–CI (v0.0.1+ QA Senior Hardening) :** PRNG déterministe Mulberry32 (`seedRngEngine.ts`), persistance complète F5 de tous les champs `v0.0.1+` dans `saveManager.ts`, Fuzzing invariants 200 itérations Vitest & CI GitHub Actions complète avec Playwright Chromium E2E.
- **Lots CJ–CM (v0.0.1+ Architecte Senior & QA Niveau 2) :** Injection de dépendances PRNG seedé (`runSeed` + `rngStep`) dans `gameLogic.ts`, `majorBracketEngine.ts`, `coachLiveAndGearEngine.ts` et `MatchRoom.tsx` ; FSM explicite `CareerLifecyclePhase` + garde d'invariants `stateInvariantsGuard.ts` vérifiés sur 1000 étapes ; suite Playwright E2E Niveau 2 `desktop-1280` + `mobile-360/390/430` (`full-career-qa.spec.ts`) ; code-splitting `i18n-pack` (chunk principal `400.73 kB` / `391.33 KiB`), panneau `Diagnostic QA & Telemetry Health` dans `AdminModal.tsx`, et révision `2026-12-25-r53`.
- **Lots CN–CQ (v0.0.1+ Blindage Final & Architecture Headless) :** Extraction headless de `MatchRoom` vers `matchRoomEngine.ts` + `MatchReplayTrace` F5 ; pipeline de migrations versionné (`v0→v1→v2`) + compaction quota multi-slots dans `saveManager.ts` ; soak test Vitest **240 mois (20 ans `2013→2033`)** + garde anti-duplication mercato dans `worldSim.ts` (`ROSTER_COUNT === 32`) ; CI gate budget bundle (`scripts/check-bundle-budget.mjs`), audit clavier `Tab/Escape` + résilience offline PWA, verrouillage temporaire `Hard/Realism+` & `Coach` sur `StartScreen.tsx`, et révision `2026-12-25-r54`.
- **Lots CR–CU (v0.0.1+ Contenu Pro : Grand Slam, Roster Lock, MatchRoom V2 & Scrims) :** Traqueur **CS Grand Slam ($1M / $200k joueur sur 4/10 titres)**, règle **Valve Major Roster Lock** (2 mois pré-Major) et **Clause Franchise Player** dans `grandSlamAndCareerProEngine.ts` & `ContractsTab` ; **Pistol Rounds R1/R13** (*Dualies Rush* / *USP Kevlar*), option **Save AWP** et **Timeline visuelle Round-par-Round** dans `MatchRoom` & `FaceitTab` ; **Fatigue de tournée** + Skip C-Tier (`CompsTab`) & **Team Scrim ciblé par Map** ; **Médailles HLTV MVP nominatives** dans la Vitrine HoF et sur la Carte HLTV PNG (verrous `Difficile`/`Coach`/`5 Défis Carrières` maintenus), build `< 400 KiB` (`356.71 kB` / `348.35 KiB`), révision `2026-12-25-r56`.
- **Lots CV–CY (v0.0.1+ Stand-In T1, Derbies par Ère, Pins Valve & Duel de Poste) :** **Appel Stand-in d'Urgence T1** (`rollStandInOffer` / `resolveStandInTournament`, badge Stand-in Champion + offre T1 directe) ; **Derbies Historiques par Ère** (*NiP vs FNATIC*, *Astralis vs Liquid*, *NAVI vs FaZe*, *Vitality vs Spirit*…) avec bonus momentum `+4` dans `MatchRoom` & Fanbase ×2 sur `𝕏 Pulse` ; **Valve Genuine Pins ($25)** (`CasesTab`), **Duel de Poste Head-to-Head** sans spoiler futur (`HltvTab` / `HofTab`), **Top 3 Highlights** (`1v4 Clutch`/`Ace`/Carte PNG) ; finitions S4 CR–CU (Grand Slam filtré par club, `openQualifierState.halfYearKey`, trace R13/R16 synchronisée), persistance `v4` (`saveManager.ts`), verrous stricts `Hard/Coach/5 Défis` préservés, build `< 400 KiB` (`359.83 kB` / `351.40 KiB`), révision `2026-12-25-r57`.
- **Lots CZ–DG (v0.0.1+ Team Chemistry 2.0, Dialogues & Bench/Kick de Star, Merch Signature, MatchRoom V3 & Top 20 HLTV) :** **Team Chemistry 2.0** (`chemistryAndAttitudeEngine.ts` : synergie binômes de rôles, ancienneté, honeymoon, barrière langue, Matrice vestiaire, Dîner/VOD 5-Stack/Médiation & Mini-Bootcamp 3j `-2 AP`) ; **Comportement & Dialogues Critiques** (`attitudeScore`, promotion Capitaine `+6%` salaire OU Avertissement → Bench comportemental → Kick/Mutiny même avec un Rating `#1` + Voie de Rédemption) ; **Merch Signature & Clauses Contrat** (`signatureAndAwardsEngine.ts` : drops Périphérique/Maillot dès 15k fans, royalties mensuelles & pics LAN/Major, clauses **Prime MVP** & **Anti-Poach**) ; **MatchRoom V3** (`detectRoundHighlight` Clutch 1v3/1v4, Ace, Ninja Defuse, Eco Win + Audio Arena + Top 3 Highlights + clips viraux `𝕏 Pulse`/YouTube) ; **HLTV Top 20 Détaillé** borné à l'ère (`HltvTab`), **Autographes Joueur & Packages Souvenir Playoffs** (`CasesTab`, `CompsTab` Coin Bronze→Diamant), **Bandeau Mobile** `.fm-mobile-strip` & filtres `𝕏 Pulse`/Logs, migration `v5` sans perte F5, patch notes **6 langues**, build `< 400 KiB` (`373.83 kB` / `365.07 KiB`), verrous `Hard/Coach/5 Défis` maintenus, révision `2026-12-26-r58`.

- **Lots DI–DO (v0.0.1+ Pouvoir du Capitaine, Major BO3 Veto, Tryouts, Watch Parties & MatchRoom Keys) :** **Pouvoir du Capitaine** (`captainAndTryoutEngine.ts`, `ContractsTab`) : Kick/Trade coéquipiers & changement de Coach (`1×/trimestre`, rosters d'ère) avec backlash star (`≥ 1.12 R` / `≥ 70` affinité → Némésis, retrait brassard & dialogue crise GM Bench/Kick) ; **Tryouts Pro 3 matchs** (`+15%` salaire) & **Bonus Fidélité annuel** (`12+` mois) ; **Major Live Bracket V2** (`preferredMap`, timeout `+4%`, Cérémonie Trophée/MVP) ; **Watch Parties** (`YoutubeTab`) & **Collabs Vidéo Pro** (`RelationsTab`) ; **Carte HLTV PNG V2** & résumé partageable (`HofTab`) ; raccourcis **MatchRoom** `[1-4]` Buy & `[Espace]` Tir ; fonds vérifiés sur `ShopTab` Signature Drop, migration `v6`, bundle `< 400 KiB` (`374.71 kB` / `365.92 KiB`), révision `2026-12-26-r59`.
- **Lots DP–DT (v0.0.1+ Rivalités Nemesis, Tryout Cooldown, Timeline & Veto Intelligent) :** **Rivalités & Nemesis Actives** (`findActiveNemesisRivalry` / `applyNemesisRivalryOutcome` : bandeau `⚔️ RIVALITÉ ACTIVE`, `+2 Rép / +400 Fans` & taunt `𝕏 Pulse` dans `MatchRoom`, `CompsTab`, `FaceitTab`) ; **Cooldown mensuel Tryout** (`lastTryoutMonthKey`) & **Watch Party adaptée au calendrier** (`YoutubeTab`) ; **Frise Chronologique de Carrière** (`HofTab`) ; **Veto Intelligent** (winrate personnel par map dans `MatchRoom` & Major Bracket) ; migration `v7`, bundle `< 400 KiB` (`376.68 kB` / `367.85 KiB`), révision `2026-12-26-r60`.
- **Lots DU–DZ (v0.0.1+ Mercato FM / NBA 2K, Trades 2/3 Équipes, IA↔IA Autonome, Pacte Duo & Export `.md`) :** Nouveau moteur pur `mercatoEngine.ts` (buyouts multi-ères, `potential`/`peakAge`/`declineAge`/Butterfly Effect, besoins IA pour chaque équipe, trades 2 & **3 équipes** avec héritage strict des contrats & auto-complétion `5/5`, mercato autonome IA↔IA + `pendingMercatoProposal` Accept/Counter/Decline) ; **Pacte de Carrière Duo** (`RelationsTab`, `+3%` MatchRoom) ; **Export Bilan `.md`** (`HofTab`) ; plafond `winProb <= 88%` (`matchRoomEngine.ts`), migration `v8`, bundle `< 400 KiB` (`377.34 kB` / `368.49 KiB`), révision `2026-12-26-r61`.
- **Lots EA–EE (v0.0.1+ Sync WorldState, Deadline Day, Scout Historique & Valeur d'Équipe) :** Sync réelle `worldState.rosters` sur chaque buyout/trade/swap IA↔IA (`mercatoEngine.ts`) ; bannière **`🚨 DEADLINE DAY`** pré-Major (activité IA doublée) ; **Scout Jeunes Prodiges** (`$500 / 1 AP`, `public/hltv-prospects.json` évolutif, vrais âges par ère sans anachronisme) ; encart **Valeur d'Équipe & Mercato Mondial** (`StructureTab`) ; migration `v9`, bundle `< 400 KiB` (`381.20 kB` / `372.27 KiB`), révision `2026-12-26-r62`.
- **Lots EF–EJ (v0.0.1+ Watchlist Scout, Prolongations Coéquipiers & Allègement Bundle) :** Alertes automatiques `Scout Alert` sur `𝕏 Pulse` pour les joueurs suivis en fin de contrat (`< 6m`) ; **`extendTeammateContract`** (`✍️ +12m` dans `StructureTab`) pour verrouiller les buyouts ; dédoublonnage inter-équipes `syncWorldRosterMove` ; chunk principal allégé (`366.87 kB` / `358.27 KiB < 400 KiB`), révision `2026-12-26-r63`.
- **Lots EK–EO (v0.0.1+ Agents Libres `$0`, Négociation Buyout, Transferts HLTV & Audit Mobile) :** Pool **Agents Libres** (`contractMonthsLeft === 1` → `"Agent Libre"` `$0 buyout`, `signFreeAgent` avec prime de signature) ; sélecteur **`Type de deal`** (`full`, `installment -15%`, `resale_clause -20%`, `cashBack = 0` sur rabais) ; fiche équipe **`HltvTab`** (tag `⚔️ Rivalité Active` + `Transferts récents`) ; audit anti-overflow `360px` E2E sur `ContractsTab`/`StructureTab`/`HofTab`, bundle `367.13 kB` / `358.52 KiB < 400 KiB`, révision `2026-12-26-r64`.
- **Lots EP–ET (v0.0.1+ Prêts 6 mois, Fillers Academy Uniques, E2E Capitaine & Audit Économique) :** Système de **Prêts 6 mois** (`loanPlayerOut` / `tickActiveLoans` : `+0.008 R/mois`, retour auto) ; **fillers Academy uniques** + badge **`ACAD`** (`HltvTab`) ; suite Playwright dédiée **`captain-mercato.spec.ts`** (`16/16`) ; audit ratios `buyout / orgBudget` `2013–2027` ; migration `v10`, bundle `367.49 kB` / `358.87 KiB < 400 KiB`, révision `2026-12-26-r65`.
- **Lots EU–EZ (v0.0.1+ Calibrage Elo FACEIT 5000, Rappel de Prêt, Filtres Mercato & Roster Lock) :** Plafond **5000 Elo FACEIT** (`App.tsx`), Stand-in & Tryouts recalibrés (**`2800+` T2/T3**, **`3100+` T1**) ; **`recallLoanEarly`** (`$15k`, retrait exact du filler `5/5`) + blocage rachat joueur prêté ; sous-filtres Mercato sur `SocialFeedTab` ; alerte **`🔒 ROSTER LOCK`** bench/kick ; tests double expiration ; bundle `367.93 kB` / `359.31 KiB < 400 KiB`, révision `2026-12-26-r66`.
- **Lots FA–FE (v0.0.1+ Option d'Achat de Prêt 85%, Protection Roster Mania & i18n Mercato 6 Langues) :** Option d'achat **FM-style (`85%` buyout)** sur prêt 6 mois (`pendingLoanBuyOption` / `resolveLoanBuyOption` Vendre ou Refuser & rapatrier `5/5`) ; exclusion `activeLoans ∪ pendingLoanBuyOption` dans `runRosterManiaIfBreak` et `runPostMajorMercatoTransfer` ; traduction **6 langues** des sous-filtres Mercato (`SocialFeedTab`) & alerte **`🔒 ROSTER LOCK`** (`ContractsTab`) ; migration `v11`, révision `2026-12-26-r67`.
- **Lots FF–FJ (v0.0.1+ Badge & Contre-Offre +10%, Fair-Play Financier, Journal Filtrable & Prêts HLTV) :** Boucle `while (...length > 5)` multi-prêts (`7→5`), badge `Option X $` sur prêts actifs & `counterLoanBuyOption` (`+10%`) ; ratio **FFP** (`annualPayroll / orgBudget` : `Sain` / `Tendu >75%` / `Rouge >90%`) bloquant les buyouts secs en déficit sévère ; `netMercatoBalance` & filtres (`Tous/Buyouts/Ventes/3-Équipes/IA`) dans `StructureTab` + prêts entrants/sortants (`📤`/`📥`) dans le modal `HltvTab` ; révision `2026-12-26-r68`.
- **Lots FK–FP (v0.0.1+ Salary Cap Dynamique, Trade Block / Salary Dump, Dette Échelonnée, RNG & Vestiaire Mercato) :** `getStructureSalaryCap` (Tier × Ère × Trophées), `evaluateSalaryCapCrunchMonthly` (**Trade Block** avec baisse `-20%` / **trade forcé**, ou **Salary Dump** de coéquipier cher si le joueur performe), alerte & purge `pendingInstallmentDebt` (`applyClubChangeReset` + `App.tsx commit`), risque RNG seedé sur `counterLoanBuyOption`, `resolveMercatoDrama` (`reassure/trophies/defend/paycut/force_trade`), i18n 6 langues `StructureTab`/`ContractsTab` ; révision `2026-12-26-r69`.
- **Lots FQ–FU (v0.0.1+ Salaires & Caps par Ère 2013–2027+, Trade Forcé `5/5`, Renégociation & Primes Org) :** Multiplicateur historique `computeEraSalaryMultiplier` / `getEraScaledSalaryRange` (`0.35× → 1.15×`) sur **tous** les salaires, offres, tryouts, promotions, caps et primes ; parité `5/5` stricte sur `force_trade`, garde `Salary Cap` projeté sur **tout** buyout sans départ (`full/installment/resale_clause`), tag `Cap : X%` (`HltvTab`), `renegotiatePlayerContract` (`+15%` / `+24m`), dotations org S-Tier/Major dans `orgBudget` & bandeau `🏆 Bonus Cap` (`StructureTab`) ; révision `2026-12-26-r70`.
- **Lots FV–FZ (v0.0.1+ Frais Rappel par Ère, Bonus Trophées IA, Filtre `Cap Crunch` `-15%` & Brèves Inflation) :** `getLoanRecallFee` (`5 250 $` en 2014 → `15 000 $` en 2026+), bonus trophées historiques/simulés IA dans `getTeamCapSnapshot`, filtre **`💸 Cap Crunch`** (`HltvTab`) + rabais buyout **`-15%`** sur club vendeur en crise, brèves **`𝕏 Pulse`** historiques (`2015/2017/2020/2023/2025+`), `91/91` Vitest, bundle `370.89 kB` / `362.20 KiB < 400 KiB`, révision `2026-12-26-r71`.
