# Changelog — CS2 Life Sim

La convention de versionage est décrite dans [VERSIONING.md](./VERSIONING.md).
La source unique de vérité utilisée par le jeu est [`src/data/patchNotes.ts`](./src/data/patchNotes.ts).

## [0.0.1+] — 2026-12-23 → 2026-12-26 (Historique des Lots migré depuis `TECHNICAL_SPECIFICATIONS.md`)

- **Lots 1–3 & A–AF :** Agents (3 paliers), sponsors, buyouts T1, stickers Major, Roster Mania, mode Propriétaire de Structure, Gaming House, KPI Coach, RMR, Major Live Bracket, FPL/Rank S, Scènes régionales, Newgens `2027+`, Fantasy League, Skins 2.0, Mentors, Desk Analyste, Prêt Académie T2, Mode Insider, maps Workshop, 5 Défis (verrouillés), Carte HLTV PNG, 6 langues, Cloud Save Supabase, WebAudio CS2.
- **Lots AG–AV :** Mode `Realism+` (verrouillé), Missions du Jour & streaks, Bootcamp international (`EU/NA/ASIA`), export CSV/JSON, Head Coach (verrouillé), sponsors équipementiers, Podcast `HLTV Confirmed`, comparateur ami, `Pick'Em` BO3 live, défis communautaires, audio LAN, économie MatchRoom, mercato IA post-Major, checksum cloud et modales ARIA.
- **Lots AW–BC :** Enveloppe Cloud Save FNV-1a, panneau Head Coach, Overwatch Demo Review, upgrades Gaming House, Vitrine des Trophées et E2E Playwright.
- **Lots BD–BK :** Vente/libération joueurs Structure, métriques avancées HLTV, prolongation contrat `+12m (+15%)`, merch drop, Fan Club VIP et filtre `W/L`.
- **Lots BL–BO :** Code-splitting `MatchRoom`/`FaceitTab`/`RelationsTab`, bourse Académie et comparaison vs légende Top 1.
- **Lots BP–BS :** Portfolio Skins live et Showmatch Caritatif annuel.
- **Lots BT–BW :** Perks Prestige permanents, Trust Factor matchmaking et vitrine records personnels.
- **Lots BX–CA :** Psychologue esport et rang Elo national.
- **Lots CB–CE :** Analyse replay post-match, paiement partenaire Twitch et résumé config Pro.
- **Lots CF–CI :** PRNG déterministe `Mulberry32`, persistance `F5` complète, fuzzing invariants et CI Playwright.
- **Lots CJ–CM :** Injection PRNG seedé, FSM `CareerLifecyclePhase`, garde d'invariants 1 000 étapes, E2E desktop/mobile, split `i18n-pack` et panneau diagnostic admin.
- **Lots CN–CQ :** Extraction headless `matchRoomEngine.ts`, pipeline migrations versionné, soak test 240 mois, garde doublons `worldSim.ts`, budget bundle CI, audit clavier/offline.
- **Lots CR–CU :** `CS Grand Slam`, `Valve Major Roster Lock`, clause Franchise, pistol rounds `R1/R13`, `Save AWP`, timeline round par round, fatigue de tournée, scrims par map et médailles MVP.
- **Lots CV–CY :** Stand-in d'urgence T1, derbies historiques par ère, pins Valve Genuine, duel de poste sans spoiler et Top 3 Highlights.
- **Lots CZ–DG :** `Team Chemistry 2.0`, `attitudeScore` et bench/kick comportemental, merch signature, clauses Prime MVP & Anti-Poach, MatchRoom V3 (highlights auto), Top 20 HLTV, autographes, souvenirs Playoffs et bandeau mobile.
- **Lots DI–DO :** Pouvoir du capitaine (kick/trade/coach), tryouts 3 matchs, bonus fidélité, Major BO3 veto + timeout, Watch Parties, collabs vidéo, Carte PNG V2 et raccourcis `[1–4]`/`[Espace]`.
- **Lots DP–DT :** Rivalités Nemesis actives, cooldown tryout, frise chronologique et veto intelligent par winrate.
- **Lots DU–DZ :** `mercatoEngine.ts` (buyouts multi-ères, potentiel/déclin, trades à 2 et 3 équipes, swaps IA↔IA, propositions entrantes), Pacte Duo et export `.md`.
- **Lots EA–EE :** Sync `worldState.rosters`, bannière `DEADLINE DAY`, scout jeunes prodiges (`public/hltv-prospects.json`) et carte valeur d'équipe.
- **Lots EF–EJ :** Alertes `Scout Alert`, prolongations coéquipiers, dédoublonnage inter-équipes et allègement bundle.
- **Lots EK–EO :** Agents libres `$0`, sélecteur de type de deal (`full`/`installment`/`resale_clause`), modale transferts HLTV et audit `360px`.
- **Lots EP–ET :** Prêts 6 mois, fillers Academy uniques, suite E2E `captain-mercato.spec.ts` et audit économique `2013–2027`.
- **Lots EU–EZ :** Plafond `5000` Elo FACEIT, rappel de prêt anticipé, blocage rachat joueur prêté, sous-filtres mercato et alerte `ROSTER LOCK`.
- **Lots FA–FE :** Option d'achat sur prêt (`85%`), protection Roster Mania/post-Major et i18n 6 langues des filtres mercato & `ROSTER LOCK`.
- **Lots FF–FJ :** Trim multi-prêts (`7→5`), contre-offre `+10%`, Fair-Play Financier, balance nette, filtres journal et prêts dans `HltvTab`.
- **Lots FK–FP :** Salary Cap dynamique, `Trade Block` / `Salary Dump`, dette échelonnée & purge changement club, contre-offre RNG seedée et drames vestiaire mercato.
- **Lots FQ–FU :** Salaires & caps scalés par ère (`0.35× → 1.15×`), `force_trade` `5/5`, Salary Cap sur deals sans départ, renégociation joueur et dotations S-Tier/Major.
- **Lots FV–FZ :** Frais rappel par ère, bonus trophées IA, filtre `Cap Crunch` `-15%` et brèves inflation `𝕏 Pulse`.
- **Lots GA–GE :** Drapeau inflation persistant, prix Majors `2013–2019` exacts, clauses `sell-on` `15%` actives et bilan économique HoF.
- **Lots GF–GJ :** Record salarial, plus gros buyout, clauses `sell-on` bidirectionnelles IA↔IA et touche `Escape` sur `HltvTab`.
- **Lots GK–GO :** Chunk `patch-notes` dédié, paliers `sell-on` `10/15/25%`, plafond `50M`, priorité `Escape` E2E et export `buildMercatoCsv` anti-formule.
- **Lots GP–GT :** Avantages agent unifiés, `sell-on` vente de prêt, bandeau `DEADLINE DAY` (`J-X`) et i18n mercato 6 langues.
- **Lots GU–GY :** Guerres d'enchères `DEADLINE DAY`, objectif annuel agent et compteurs records HoF.
- **Lots GZ–HD :** Conférence de presse pré-match, objectif mensuel capitaine et export JSON carrière.
- **Lots HE–HI :** Filtre `Presse` `𝕏 Pulse`, série leadership capitaine (`Leader Exemplaire`) et comparateur JSON strict (`≤ 64 Ko`).
- **Lots HJ–HN :** Typage strict JSON, verdict `vs` avec deltas, snapshot annuel de saison et résilience offline `HofTab`.
- **Lots HO–HT :** Cap 100 tests, vrai knife round 50/50, bascule mi-temps `CT ↔ T`, bouton Copier Verdict et Service Worker `v2`.
- **Lots HU–HY :** MatchRoom `ESEA` + lifecycle `cancelSubmitRef`, trace `startSide → endSide` / `HT` et prolongations `OT MR3`.
- **Lots HZ–IG :** Fil Mercato HLTV réel, isolation `Nexo` dans Amis, scout strict `15–19` ans, `Seek Team` `+250` Elo, verrous réalisme Jour 1, parité stricte `5/5` et Playwright `20/20`.
- **Lots IH–IL :** Exclusion académies `VRS 32`, Map Pool Active Duty unifié, refonte `ShopTab`, alignement `karrigan`, verrous `CompsTab` et sweep EN.
- **Lots IM–IP :** Finitions EN secondaires, fallback `60Hz` bout-en-bout et adversaires mock uniques.
- **Lots IQ–IT :** Cosmétique 6 langues, tournois HLTV `2013–2027+`, `MR15`/`MR12`, compteur Major cliquable et filtres inventaire skins.
- **Lots IU–IX :** `Escape` calendrier HLTV, `BLAST Pro` `2017+`, pluriels russes `getRuPluralForm`, sticker picker mobile iOS-safe et confirmations `350ms`/`4s`.
- **Lots IY–JC :** `MatchRoom V4` (`matchRoomV4Engine.ts`), scoreboard live `5v5`, playbook symétrique `CT ↔ T`, vrai détail Elo `FACEIT` et playoffs `ESEA Top 4`.
- **Lots JD–JG :** Vrai bonus `5-Stack` (`+3/-2`), séparation `competition` (`faceit`/`esea`/`esea_playoff`), `CAP 5000`, plancher Elo `100`, gardes énergie ESEA (`-16/-12/-6⚡`), interview 6 langues et alignement `HofTab` sur la colonne `legacy`.

## [0.0.1] — 2026-12-23 (`PRE-ALPHA TS`)
Base pré-alpha propre en **Vite + React + TypeScript strict** (anciennes versions JS archivées ci-dessous).
- **NEW** : Architecture modulaire React + TypeScript strict (zéro wrapper legacy `_orig*`).
- **NEW** : Créateur complet (10 spins famille, 5 spins traits indépendants, Prestige, rôle `Coach (HoF)`, anniversaire jour/mois/année, modale `% Drop`).
- **NEW** : Match Room 5v5 (9 maps dont `Vertigo`, Veto Lobby King, Knife Round `!stay/!switch`, Serveur/IP, Timeout, mini-jeu timing, Interview).
- **NEW** : 32 équipes HLTV triées par points, 21 pros (portraits studio SVG), 24 académies par époque, 6 compétitions dont `MAJOR CS`.
- **NEW** : 8 caisses officielles avec vrais noms de skins, `High-Roller 200 $`, `Souvenir` (`Dragon Lore 0.05%`) et `Trade-Up`.
- **NEW** : 9 événements narratifs (dont `322 permaban`) et `EndScreen` avec 4 choix de reconversion.
- **NEW** : **Pick'Em Major officiel façon Valve** : Group Stage Swiss (16 équipes, Drag & Drop + clic), 3 Stages (`I`, `II`, `III`), règle stricte `3:0 ≠ 3:1/3:2`, seuil `5/10` et Coin `Bronze → Diamant`.
- **NEW** : **Classement HLTV dynamique par ère (`2013 → 2025+`)** : `15` T1 (`#1–15`), `11` T2 (`#16–26`), `6` T3 (`#27–32`) synchronisés dans `HLTV`, `Contrats` et `Pick'Em`.
- **NEW** : **Mercato & Transferts IA dynamiques** par ère : `RUMEUR` (`%` fiabilité évolutif), `OFFICIEL`, `TRIAL`, `BENCH`, buyouts estimés et bouton `Actualiser Mercato`.
- **NEW** : `Seek Team` marketplace (12 free agents, filtres rôle, `Compat %`), `Map Pool` personnel (9 maps), tri & partage `HoF`, `RWS` & `Faceit Premium (8 $)` dans `ESEA`, calendrier S-Tier & médailles Pick'Em dans `HLTV`.
- **UI** : **Rerolls explicites** sur l'accueil (`Origine`, `Trait 1`, `Trait 2`, chacun avec son bouton `↺ Relancer (X)`).
- **NEW** : **Portraits Pixel Art 16×16** nets (`crispEdges` / `image-rendering: pixelated`) avec presets reconnaissables pour les stars du Top 3 et fallback déterministe pour tous les pros.
- **NEW** : **Vrais logos Pixel Art 16×16** (`src/data/teamPixelLogos.ts`, matrices pixel SVG pour les 32 équipes + 7 orgs historiques) & **maillots officiels unifiés** (`TEAM_JERSEY_PALETTE`) partagés entre `<TeamLogo />` et `<ProPortrait />`.
- **FIX** : **Audit QA Red-Team (P0/P1/P2)** : `saveManager.ts` préserve tous les champs V20 au `F5` / rollback, anti-spam `Collabs` / `Pick'Em` / `Map Pool`, fix `Trade-Up` `+15%`, fix `EseaTab.formatDate` (`month + 1`), année `AwardsModal` (`year - 1` en janv.), suppression des faux fillers (`CW_Ent1`) et fuite rosters `2026` dans les ères `2013–2024`, `resolvePlayerEraState` dans `RelationsTab`.
- **FIX** : **Palmarès Majors 2025–2026 complets (`teamHistory.ts`)** : `apEX` **4 Majors**, `ZywOo` **3 Majors (3 MVP)**, `ropz` **3**, `FalleN` **3**, `karrigan` **2**, `mezii` **2**, `flameZ` **2**, `NiKo` **1** (`IEM Cologne 2026`), `m0NESY` **1 MVP** (`IEM Cologne 2026`), `molodoy` **1 MVP** (`PGL Singapore 2026`).
- **NEW** : **Démarrage par défaut Saison `2027+ • EN COURS`** (`StartScreen.tsx`, `eraSpotlight.ts`).
- **NEW** : **Histoire des organisations & Musée des Équipes Disparues** dans `HLTV` (`VeryGames → Titan → G2`, `LDLC → EnVyUs`, `Luminosity → SK Gaming → MIBR`, `HellRaisers`) + événements historiques automatiques au changement d'année.
- **NEW** : **Vitrine `Trophies & Medals` Pixel Art 16×16** (`TrophySprite.tsx` : Major, Big Event LAN, MVP, Top 20, Panel Award) couvrant **100 % des `PRO_PLAYERS`** (`pashaBiceps`, `shox`, `ScreaM`, `karrigan`, `FalleN`, `b1t`, `Maka`, etc.), filtrée dynamiquement selon l'ère jouée (`year <= state.year`).
- **BALANCE** : **YouTube / Twitch anti-spam (`YoutubeTab.tsx`, `gameData.ts`)** : quotas mensuels (`2 vidéos` & `2 lives/mois`), gains de fans/subs réalistes et seuils des **5 sponsors CS** relevés (`1 500 → 28 000 fans`, `14 → 42 Rép`).
- **FIX** : **Filtrage strict des équipes par ère (`activeFrom/activeTo`)** : `VeryGames`, `Titan`, `LDLC`, `EnVyUs`, `Luminosity`, `SK Gaming`, `HellRaisers`, `iBUYPOWER`, `Dignitas`, `Epsilon`, `Flipsid3`, `North`, `Gambit` intégrées au Top 32 historique ; zéro `Vitality / Spirit / Falcons / Astralis` en `2013` (matchs simulés inclus).
- **FIX** : Restauration du `hero-arena.jpg` haute résolution net sur l'écran d'accueil.
- **NEW** : **107 logos Pixel Art `32×32` par ère (`public/teams/` + `src/data/teamEraLogoManifest.ts`)** : 87 organisations avec changement automatique selon l'année (`NAVI`, `Vitality`, `FaZe`, `MOUZ`, `Spirit`, `NiP`, `Titan`, `VeryGames`, `SK Gaming`…).
- **UI** : **Lingot d'or 3D diagonal `16×16`** pour le **Grand Slam** (`TrophySprite.tsx`).
- **UI** : **Fonds d'écran dynamiques par catégorie (`Contextual Backdrops`)** : Carrière (`bg-career.jpg`), Compétition (`bg-compete.jpg`), Scène (`bg-scene.jpg`), Média & Matos (`bg-media.jpg`) avec crossfade GPU doux, léger zoom Ken Burns, scrim radial/linéaire, glassmorphism sur la sidebar, `prefers-reduced-motion` et cache-buster `?v=r12`.
- **FIX** : **Audit QA Red-Team + Live (`P0/P1/P2`)** : retraite atomique unique (`ended: true`), validation/clamping `saveManager.ts`, plafonds d'âge globaux dans `commit()` + `handleSkip()`, quota mensuel `PRO_STAFF_ACTIONS` & `StructureTab`, facturation coach mensuelle verrouillée, `pendingEventId` persisté (anti-skip `F5`), `CasesTab` `minYear` + Trade-Up 10 skins, `DarkMarketTab` ban immédiat à `100%`, persistance `negotiationResults`, `displacedPros` cohérent, quota `demos`, `maxLength` inputs, `Escape` Patch Notes, SQL `SET search_path = public` + `CHECK username`, et correctifs UI live (`Part-Time` wrap, Light Mode bannière jaune, Dark Mode `HLTV EVENTS`).
- **NEW** : **Intégrité complète, Toggle Cheat (Pré/Mid-Match) & `𝕏 Pulse Esport`** : `integrityEngine.ts` (machine à états `Hackusations`, multiplicateurs `Online 1.0× / ESEA 1.35× / LAN 2.2×`, POV/Handcam 1×/mois -1 AP), Toggle Cheat conditionnel dans `MatchRoom.tsx` avec ban live `VAC BAN` / `ADMIN LAN BAN`, écran écrit `FIN DE PARTIE — BANNI` (`EndScreen.tsx`, sans image tant qu'elle ne correspond pas à la DA), et onglet `SocialFeedTab.tsx` / `socialFeedEngine.ts` (débats GOAT par ère sans spoiler, mercato, drama, sondages, réponses, ring buffer 60 posts).
- **NEW** : **Hero Spotlight dynamique *Butterfly Effect*** (`resolveHeroSpotlight()` dans `eraSpotlight.ts` & `StartScreen.tsx`) : les 3 équipes en header et le podium `#1/#2/#3` suivent automatiquement le `worldState` live du slot sélectionné (transferts IA + joueur Top 3), même en Solo Queue / Amateur.
- **FIX** : **Re-Audit QA `NEW-01..06`** : persistance round-par-round du Toggle Cheat (`onCheatTick` + `pendingResultRef`), `quickSim` bloqué après activation Toggle, `EndScreen` forcé sur `state.ended` & `DarkMarketTab` (`banType: "VAC BAN"`), anti-collision pseudo Hero Spotlight, `useMemo` `loadFromSlot`, `roundLockRef` anti double-clic, et contraste Light Mode `StartScreen`.
- **NEW** : **Mur de la Honte permanent** (`recordBannedCareerInShame()` dans `integrityEngine.ts`) : tout ban définitif (`VAC BAN`, `ESIC 322`, `ADMIN LAN BAN`) reste gravé dans `cs2_life_sim_hof` même après suppression du slot.
- **NEW** : **Pack Master Spec (`r19`)** : `objectivesData.ts` (objectifs narratifs + `Fibre Optique` selon l'âge + Archétype HoF), `nicknameGuard.ts` (blocage pseudos pro toutes ères + leetspeak), `Pseudo • @Compte` sur les 3 onglets `HofTab`, `mapPoolsByEra.ts` (Active Duty exact `2013–2027+` dont retour `Cache` mi-2026 + `MR15`/`MR12`), `roleScenarios.ts` (`48` scénarios uniques `Rôle × Map` dont `Cache` & `Cobblestone` dans `MatchRoom.tsx`) et `mapStats`.
- **FIX** : **QA Red-Team `r20` (`R19-01..07`)** : deltas scénarios (`mental/rep/fan/hack`) appliqués + `scenarioResolvedRef`, `account_username` dans la query `Top 100`, homoglyphes cyrilliques/symboles + `saveManager` sur `nicknameGuard`, `quickSim` aligné `MR15`/`MR12`, et rétention HoF `100` entrées.
- **FIX** : **i18n Anglais (`?lang=en` — `r21`)** : traduction des libellés Accueil (`App.tsx`), `MatchRoom.tsx`, `HltvTab.tsx`, `objectivesData.ts` et `HofTab.tsx` en anglais.
- **FIX** : **Priorité `?lang=` & finitions EN (`r22`)** : le paramètre URL `?lang=` prime désormais sur `localStorage` (`getInitialLang()`), et les derniers libellés Accueil (`y/o`, `Loyalty`, `FACEIT/ESEA Friends`, `Caffeine`, bannière `UPDATE`) et `HLTV` passent en anglais.
- **NEW** : **Rareté `SECRET`, 8 origines & 11 traits (`src/data/creatorData.ts`)** + taux normalisés dans `DropsModal`.
- **UI** : **Dashboard Attributs & Journal** enrichi : barre **`Loyauté` (`Trahisons`)**, compteur amis FACEIT/ESEA et **vitrine Pixel Art** (`Majors`, `Grand Slam`, `MVPs`, `Stickers`, `Pick'Em Coins`, `LANs`, `Caféine`).
- **NEW** : **Mon Équipe Grassroots & Trahison Nemesis (`src/engine/betrayalEngine.ts`, `ProTeamTab.tsx`, `ContractsTab.tsx`)** : crée ta stack avec tes amis FACEIT/ESEA, LANs locales amateurs, Coach, Structure (trésorerie ESEA), ascension `Open → Premier` (`T3 → T2 → T1`), refus de contrat (`+Loyauté`), ou trahison avec **Mirror Progression AI** et buff **Rage**.
- **FIX** : **Relations anti-spam & déblocage RNG (`src/engine/socialEngine.ts`)** : pros verrouillés jusqu'à rencontre réelle (`FACEIT / ESEA / Pracc / LAN / Tournoi`), cooldown `1×/mois` par joueur, coût `-1 AP / -8 ⚡`, rendements décroissants (`+10/+6/+3`), liste d'amis `FACEIT/ESEA` et bonus **Synergie Duo** (`+3% / +5%`).
- **NEW** : **Couverture 100 % vrais rosters (`480/480`)** sur les 15 années (`2013–2027`) × 32 équipes (`src/data/rostersByEraExtra.ts`) vérifiée par **QA Gate Vitest bloquant** : zéro modale vide (`EnVyUs 2015`), zéro faux filler.
- **NEW** : **Trophées d'équipe par ère (`TEAM_ERA_TROPHIES` + `simulatedTrophies`)** et **Butterfly Effect complet** (badge `Transfert`, sync bidirectionnelle `worldState.rosters` ↔ `displacedPros`).
- **NEW** : **Paris intégrés dans les matchs (`Team A vs Team B`)** dans `HltvTab.tsx` avec logos pixel art, rangs, cotes live, choix de mise (`50–500 $`), historique persisté et limite mensuelle.
- **NEW** : **Onglet `Structure` (`StructureTab.tsx`, `coachProposals.ts`)** : trésorerie `orgLedger`, inbox **Propositions du Coach** (`Accepter/Refuser`) adaptées au Tier/ère, objectifs `Amateur → T3 → T2 → T1` et **vraies LANs locales** (`tournamentsData.ts` : Pixel LAN Colmar, Gamers Assembly, Lyon e-Sport, Copenhagen Games, DreamHack BYOC…) dans `CompsTab.tsx` (retrait du faux `MAJOR CS`).
- **FIX** : **Correctifs QA** : `Faceit Premium` mensuel anti-spam (`EseaTab`), `PickemModal` branché sur `worldState`, déduction mensuelle salaire coach (`App.tsx`), `1 AP` sur `handleSupportMate` (`AcademyTab`), `year={state.year}` sur tous les `<TeamLogo>`.
- **BALANCE** : **Déclin d'âge irréversible (`30–33` progressif, `34+` gros déclin)** (`balanceEngine.ts`) : plafonds de stats décroissants (`Aim / Clutch / Forme / Énergie`) impossibles à récupérer à l'entraînement pour forcer naturellement la retraite.
- **NEW** : **Déblocage `Coach (Rôle principal)` via Retraite + 100 % objectifs HoF** (`EndScreen.tsx`, `StartScreen.tsx`) — **verrouillé `Bientôt disponible`** jusqu'au gameplay Coach dédié.
- **BALANCE** : **Anti-exploit économique** : charges mensuelles de vie, jobs à mi-temps désactivés sous contrat pro `T2/T1`, **règle d'intégrité ESIC / 322** sur les paris (`+10%` suspicion si pari sur son équipe), plafond de mise selon bankroll & **test Monte Carlo** (`EV < prix`).
- **FIX** : **QA Live** : filtre ère activé par défaut dans `HltvTab` & persistance `recentProMatches` après `F5`.
- **NEW** : **Bonus entraînement par rôle**, risque **tendinite/burnout** (`-1 AP` si fatigue extrême) & **négociation de contrat (`+15%` salaire)** dans `ContractsTab.tsx`.
- **FIX** : **Équipes réelles de l'ère dans `HLTV` & `Mercato`** : source unique via `worldState.rosters` + `timeline` (`resolvePlayerEraState`), zéro `Falcons / Vitality / Spirit / FURIA` en `2015`.
- **FIX** : **Télémétrie propre** (`telemetry.ts`, `saveManager.ts`, `gameLogic.ts`, `supabase/reset_stats.sql`) : aucun envoi depuis `DEV` / `localhost` / bots QA (`webdriver`), décrément sûr à la suppression (`countedInGlobalStats`).
- **NEW** : **Comptes joueurs & Admin Panel RBAC** (`src/engine/auth.ts`, `AuthModal.tsx`, `AdminModal.tsx`, `supabase/auth_and_admin.sql`) : inscription/connexion/déconnexion Supabase Auth (jeu jouable sans compte en invité local), profil `is_admin` protégé par RLS, RPC `admin_reset_stats()` et désactivation de `?admin=1` en production.
- **NEW** : **Métiers selon l'âge & mode `Part-Time / Full-Time`** (`gameData.ts`, `App.tsx`) : jobs mineurs `< 18 ans` (Académie conseillée à la création), choix `Part-Time / Full-Time 35h` `≥ 18 ans` avec alerte fatigue et charges mensuelles, désactivés dès le Tier 3+, + **bonus Aim jeune (`14–17 ans`)** & **mode Difficile verrouillé**.
- **UI** : **Fond plein écran `Arena Panorama` (`public/bg-arena.jpg`)** sur l'écran d'accueil, assorti à l'arène du trophée (gradins, LED, faisceaux or, centre sombre lisible).
- **UI** : **Nouveau visuel d'arène d'accueil (`public/hero-arena.jpg`)** : 6 silhouettes rétro-éclairées or derrière le trophée (5 joueurs + 1 coach) et tribunes remplies de fans respectant exactement la DA.
- **NEW** : **Présence en temps réel** (`supabase/online_presence.sql`, `pingOnlinePresence`) : joueurs en ligne maintenant (heartbeat 30s, dédupliqué par appareil), incrément automatique `total_players` + **bannière jaune permanente `UPDATE v0.0.1`** pilotée par `PATCH_REVISION` avec bouton `↻ Actualiser` et `Patch Notes`.
- **FIX** : **Anti-exploit Créateur (`StartScreen.tsx`)** : `Origine`, `Trait 1`, `Trait 2` et compteurs de rerolls persistés (`localStorage`) — **`F5` ne reroll plus jamais gratuitement** (uniquement consommé au lancement de la carrière).
- **NEW** : **Caisses filtrées par ère** (`CasesTab.tsx`), **disclaimer fan-game** (`StartScreen.tsx`), **code-splitting propre** (`0` warning Vite) et **nettoyage complet des anciennes notes v15–v19** dans le modal in-game `Patch Notes` (`v0.0.1`).
- **FIX** : **Confidentialité Compte** (`AuthModal.tsx`, `auth.ts`) : masque l'email brut et affiche toujours le pseudo du joueur.
- **NEW** : **Qualifications & Pools Major par ère (`src/engine/majorQualification.ts`)** : `Classic 16 GSL` (`≤ 2017`), `RMR 24 Swiss` (`2018–2024`), **`VRS 32 / 3 Stages`** (`2025+`) calculés en direct depuis `worldState`, répartition **`EU / Americas / APAC`**, badge `TOI`, `Roster Lock 3/5` et seeding **Buchholz**.
- **NEW** : **Widget `EVENTS` & Calendrier HLTV (`src/data/eventCalendar.ts`)** adapté à toutes les ères (`2013 → 2026+`) avec compte à rebours exact en jours (`HLTV Awards`, `BLAST Bounty`, `PGL Bucharest`, `IEM Kraków`, `Majors`…) et modale `Event calendar`.
- **NEW** : **Registre des pros & coachs bannis (`src/data/bannedPros.ts`)** : `KQLY`, `Sf`, `emilio`, `iBUYPOWER`, `forsaken`, `Jamppi`, `Coach Bug ESIC` (`HUNDEN`, `Rejin`, `zoneR`) avec alertes `BREAKING` au mois exact, **zéro spoiler avant l'ère**, **Règle des 5 ans Valve (2021)** et **Archives des Bans & Scandales** dans `HLTV`.
- **NEW** : **Simulation mondiale HLTV vivante (`src/engine/worldSim.ts`)** : `Persistent World State`, points `0–1 000` normalisés, decay mensuel, upset multiplier, règle `3/5` core retention, deltas `▲/▼`, forme 5 matchs (`W/L`), séries `🔥` et trophées simulés.
- **NEW** : **Vrais rosters HLTV `2026`** (`Spirit`, `Vitality`, `MOUZ`, `FURIA`, `NAVI`, `Falcons`, `G2`, `FaZe`) avec mercato IA dynamique persistant + **pipeline `public/teams/<slug>.png`** (`Nearest-Neighbor pixelated`) pour déposer de vrais logos pixel art `32×32`/`48×48`.
- **FIX** : **Points officiels HLTV World Ranking (`0–1 000 pts`)** via `calcHltvRankingPoints(rank)` dans `HLTV` et les modales d'équipes (les points Elo internes restent dédiés au matchmaking).
- **UI** : Badge lobby **`SAISON 2026+ • EN COURS`** (fin du doublon `2026 • 2026`) et contour pixel net anti-flou sur `<TeamLogo />`.
- **FIX** : **`resolvePlayerEraState()`** corrige les fiches de légendes (ex. `pashaBiceps` → **`Virtus.pro`**, `Retraité`, Major EMS One Katowice 2014 MVP + Top 20 `#19/#3/#18` + Big Events) et rend le badge `Maillot officiel` conditionnel.
- **UI** : **Accueil Hero avec key art d'arène esport** (`public/hero-arena.jpg`, trophée doré, projecteurs, murs LED, public) + `scrim` CSS et podium **Top 3 HLTV par ère** avec `crossfade`.
- **NEW** : **Support opt-in de vraies photos joueurs** (`public/players/<nom>.webp` dans `ProPortrait.tsx`) avec fallback studio SVG garanti sans erreur `404`.
- **NEW** : **Sauvegardes de secours atomiques** (`_backup` par slot avec rollback automatique si la sauvegarde principale est corrompue).
- **NEW** : **Vrais rosters pros HLTV par ère (`2013 → 2025+`)** dans `src/data/rostersByEra.ts` (branchés dans `HLTV` et `Contrats`) + **Gala annuel HLTV Awards non skippable** en 4 mini-cinématiques (`Team of the Year`, `Panel Awards` officiels avec `Anchor ≤ 2025 / Support ≥ 2026`, `Top 20` + prédiction `#1`, podium `#3 → #1`).
- **NEW** : **Pick'Em Major Playoffs BO3** (Quarts → Demis → Grande Finale), **rôle `Coach (HoF)`** (`+20%` PRAC initial), **rumeurs Mercato ciblant ton joueur** (`TOI`), **Bilan de Saison** dans `HLTV Awards` et **manifest PWA installable** (`manifest.webmanifest` + `icon.svg`).
- **FIX** : **Stats Supabase en direct partout** (accueil & création/suppression de carrière) avec déduplication par `deviceId` unique (`5` onglets même PC = `1` joueur, `2` appareils même Wi-Fi = `2` joueurs) ; tests Vitest isolés du réseau.
- **NEW** : **Bannière de mise à jour automatique** en haut de l'écran (accueil & en jeu), mémorisée par `APP_VERSION` (`localStorage`), avec accès direct aux Patch Notes.
- **UI** : **Dashboard pleine largeur ultra-clean** aligné sur l'écran d'accueil (topbar et sidebar bord à bord, sections séparées par lignes fines, zéro boîte imbriquée).
- **NEW** : **Trophées Pick'Em SVG (`PickemCoin`)** fidèles à Valve : triangle/bouclier (`2014–2018`) et pièce ronde gravée (`2019–2026`) `Bronze / Argent / Or / Diamant`.
- **UI** : Refonte sobre façon HLTV/FACEIT (retrait des bordures gauches style IA et des emojis superflus, onglets underline, topbar groupée, planning numéroté, barres d'attributs colorées dynamiquement, Mode Nuit / Jour + contraste amélioré).
- **FIX** : Persistance complète (`ESEA`, `Coach`, `Collabs`, `Affinités`, `Hackusations`, `awardsHistory`, `pickemMedals`), sauvegarde auto `MatchRoom` avant interview, warning React `EndScreen`, synchro du thème au 1er clic, labels de version unifiés sur `v0.0.1` (`APP_VERSION` + `i18n` + log initial).
- **FIX** : Clé Prestige alignée (`cs2_life_sim_prestige_pts`), fix `Live Twitch` (`dailyQ.stream - 1`), versement `Famille riche` (`+300 $/mois`), sauvegarde HoF locale à la retraite.
- **BALANCE** : Verrouillage Mercato des contrats `T1 / T2 / T3` selon Elo & Rating.
- **CHORE** : `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/pull_request_template.md`, CI GitHub Actions, `Dependabot`, `ErrorBoundary`, `a11y` (`tablist` / `prefers-reduced-motion`), code-splitting `React.lazy` (**-21 %** bundle initial), `tsconfig.json` strict (`noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames`) et **`14 / 14` tests Vitest** (dont simulation headless de 50 carrières et ères HLTV).

## [19.2.0] — 2026-12-22 (`I18N`)
- **NEW** : Détection automatique de la langue Windows/navigateur (`FR / EN / ES / PT / RU`) + `?lang=XX`.
- **FIX** : Traductions complétées pour `Académies`, `Team Pro` et `Patch Notes`.

## [19.1.0] — 2026-12-22 (`5★ & GOAT`)
- **NEW** : Remplacer un joueur `5★` (`m0NESY`, `ZywOo`, `donk`) déclenche l'objectif An 1 (`1 Major + 1 MVP`) puis la quête **GOAT de la Team**.

## [19.0.0] — 2026-12-22 (`ACADÉMIE & TOP 5`)
- **NEW** : Tournois officiels Académie (`United21`, `EPL`, `CCT Contenders/Series`, `WePlay AL LAN`), chimie des 4 coéquipiers, scrim mensuel vs équipe première.
- **BALANCE** : Objectif Top 5 Mondial (`2 Majors en 2 ans`, Rating ≥ `1.16`, Chimie ≥ `70%`).

## [18.0.0] — 2026-12-22 (`ACADÉMIES`)
- **NEW** : 24 académies pro par époque (`14–17 ans`), score de Hype (`0–100`), essai bootcamp 3 maps, indemnité modeste (`150–400 $/mois`), promotion équipe première.
- **FIX** : Supprimer une sauvegarde décrémente le compteur global de carrières Supabase.

## [17.0.0] — 2026-12-22 (`ANTI-ABUS`)
- **BALANCE** : AP de skip stricts (`1/1`), travail obligatoire du matin, suppression Import/Export JSON.
- **NEW** : Échelle officielle ESEA 14 rangs (`D- → Rank S`), 5 sponsors CS prérequis des streameurs, étoiles `1★–5★` et DMs de rivalité.

## [16.0.0] — 2026-12-22 (`PLANNING & SAVES`)
- **NEW** : Planning 6 AP (`Matinée / Après-midi / Soirée`), 4 slots locaux et algorithme de Tilt.

## [15.0.0] — 2026-12-22 (`AUDITS & FACEIT`)
- **NEW** : Knife Round officiel (`!stay/!switch`), impact Santé/Forme en match, portraits HLTV studio.
- **BALANCE** : Anti-exploit argent sur `Skip → Offre Pro` et arrondi monétaire propre.
