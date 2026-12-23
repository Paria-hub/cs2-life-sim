export type PatchItemType = "new" | "fix" | "balance" | "ui";

export interface PatchItem {
  type: PatchItemType;
  text: string;
  en?: string;
}

export interface PatchNoteEntry {
  version: string;
  date: string;
  tag: string;
  summary: string;
  summaryEn?: string;
  items: PatchItem[];
}

export const APP_VERSION = "0.0.1";
/** Incremented on every deployed patch while APP_VERSION stays 0.0.1 (drives the yellow update banner). */
export const PATCH_REVISION = "2026-12-23-r23";

export const PATCH_NOTES: PatchNoteEntry[] = [
  {
    version: "0.0.1",
    date: "2026-12-23",
    tag: "PRE-ALPHA TS",
    summary: "CS2 Life Sim — simulation de carrière esport CS:GO → CS2 (2013–2027+) en React 18 + TypeScript strict.",
    summaryEn: "CS2 Life Sim — CS:GO → CS2 esports career simulator (2013–2027+) built in React 18 + strict TypeScript.",
    items: [
      { type: "new", text: "Architecture modulaire Vite + React 18 + TypeScript strict avec ErrorBoundary, accessibilité, PWA installable, code-splitting propre (0 warning Vite) et 50 tests Vitest." },
      { type: "new", text: "Écran d'accueil & Créateur : saison par défaut 2027+, podium Top 3 HLTV avec transition crossfade, 10 spins famille, 5 spins traits indépendants, rareté SECRET, Prestige, rerolls explicites (Origine / Trait 1 / Trait 2), anniversaire complet et table % Drop." },
      { type: "new", text: "Déblocage du rôle principal Coach (Retraite + 100 % objectifs Hall of Fame) avec verrou propre Bientôt disponible en attente du gameplay Coach dédié." },
      { type: "new", text: "Comptes joueurs (Supabase Auth : inscription, connexion, déconnexion) & Admin Panel sécurisé par RBAC (is_admin côté serveur RLS + RPC admin_reset_stats, ?admin=1 désactivé en production, pseudo affiché sans l'email brut)." },
      { type: "new", text: "Couverture 100 % vrais rosters HLTV (480/480 = 15 années 2013–2027 × 32 équipes) vérifiée par QA Gate Vitest bloquant : zéro modale vide (EnVyUs 2015 corrigé), zéro faux filler." },
      { type: "new", text: "107 logos d'équipes en Pixel Art 32×32 par ère (87 organisations adaptatives selon l'année) + sprites Pixel Art 16×16 maison + portraits pros Pixel Art 16×16 & maillots officiels unifiés (TEAM_JERSEY_PALETTE)." },
      { type: "new", text: "Vitrine HLTV Pixel Art 16×16 (Major, Big Event LAN, MVP, Top 20, Panel Award, Grand Slam lingot d'or 3D) pour 100 % des joueurs PRO_PLAYERS et trophées d'équipe par ère (TEAM_ERA_TROPHIES + simulatedTrophies)." },
      { type: "new", text: "Simulation mondiale HLTV vivante (Persistent World State) : points officiels 0–1 000 pts, decay mensuel, upset multiplier, règle 3/5 core retention, deltas ▲/▼, forme 5 derniers W/L, séries et Butterfly Effect synchronisé (badge Transfert)." },
      { type: "new", text: "Paris intégrés directement dans les matchs à venir (Team A vs Team B) avec logos pixel art, rangs, cotes live HLTV, choix de mise (50–500 $), plafond bankroll, quotas mensuels et règle d'intégrité ESIC / 322." },
      { type: "new", text: "Nouvel onglet Structure (trésorerie orgLedger, propositions du Coach Accepter/Refuser par Tier/ère, objectifs Amateur → T3 → T2 → T1) & vraies LANs locales par pays (Pixel LAN Colmar, Gamers Assembly, Lyon e-Sport, PxL Arles, Copenhagen Games, DreamHack BYOC…) dans CompsTab (Online / LAN Offline)." },
      { type: "new", text: "Match Room 5v5 : 9 maps (dont Vertigo), Veto Lobby King, Knife Round (!stay/!switch), Serveur/IP, Timeout, mini-jeu de timing et interview post-match." },
      { type: "new", text: "Pick'Em Major officiel façon Valve (Classic 16 GSL ≤ 2017, RMR 24 Swiss 2018–2024, VRS 32 / 3 Stages 2025+) branché sur worldState live, Playoffs BO3 et vraies pièces Pick'Em SVG par époque." },
      { type: "new", text: "Gala annuel HLTV Awards non skippable (4 scènes mini-cinématiques) : Team of the Year, Panel Awards officiels (Anchor ≤ 2025 / Support ≥ 2026), Top 20 (#20 → #1) et bilan de saison." },
      { type: "new", text: "Académies par époque (14–17 ans : United21, EPL, CCT, WePlay Academy League), Mon Équipe Grassroots, Trahison & Rivalité Nemesis (Mirror Progression AI & buff Rage), négociation salariale (+15%) et Map Pool personnel (9 maps)." },
      { type: "new", text: "Registre historique des pros & coachs bannis (KQLY, Sf, emilio, iBUYPOWER, forsaken, Jamppi, Coach Bug ESIC) et Musée des Équipes Disparues (VeryGames, Titan, LDLC, EnVyUs, Luminosity, SK Gaming, HellRaisers)." },
      { type: "new", text: "Widget EVENTS & Calendrier HLTV dynamique (2013 → 2027+) avec compte à rebours en jours et modale Event calendar complète." },
      { type: "new", text: "Caisses & Skins filtrées par ère (CS:GO Weapon Case / Operation Bravo 2013 → Chroma 2 2015 → Fracture 2020 → Revolution 2023 → Kilowatt 2024), Hellcase, Souvenir (Dragon Lore 0.05%) et Trade-Up vérifié EV < prix (Monte Carlo 10 000 tirages)." },
      { type: "balance", text: "Déclin d'âge irréversible (30–33 ans progressif, 34+ gros déclin) : plafonds de stats décroissants (Aim / Clutch / Forme / Énergie) impossibles à remonter à l'entraînement, forçant une vraie retraite." },
      { type: "balance", text: "Économie & anti-spam : charges mensuelles de vie, jobs à mi-temps bloqués sous contrat pro T2/T1, quotas YouTube/Twitch (2 vidéos & 2 lives/mois), sponsors relevés (1 500 → 28 000 fans), Faceit Premium 1×/mois, Relations anti-spam avec rencontre RNG, bonus rôle à l'entraînement et tendinite/burnout." },
      { type: "fix", text: "Équipes réelles de l'ère dans HLTV & Mercato (filtre ère actif par défaut ; ex. en 2015 : NiKo → MOUZ, apEX → EnVyUs, FalleN → Luminosity, zéro Falcons / Vitality / Spirit / FURIA)." },
      { type: "fix", text: "Sauvegardes 4 slots avec rollback atomique, persistance complète après F5 (Matchs Pro Simulés, paris, propositions du coach, orgLedger, médailles Pick'Em, Awards, ESEA) et télémétrie propre (bloquée en dev/localhost/webdriver, décrément idempotent)." },
      { type: "fix", text: "Anti-exploit Créateur : Origine, Trait 1, Trait 2 et compteurs de rerolls persistés dans localStorage (rafraîchir la page F5 ne reroll plus gratuitement ; réinitialisé uniquement au lancement d'une nouvelle carrière)." },
      { type: "new", text: "Compteur temps réel de joueurs en ligne (ping_online_presence Supabase, heartbeat 30s, dédupliqué par appareil) + incrément automatique appareils uniques + bannière jaune permanente UPDATE v0.0.1 avec bouton Actualiser." },
      { type: "ui", text: "Interface HLTV/FACEIT sobre (Mode Nuit / Jour), barre Loyauté, KPI trophées Pixel Art, langue auto FR/EN/ES/PT/RU et disclaimer fan-game non officiel." },
      { type: "ui", text: "Nouveau visuel d'arène d'accueil (hero-arena.jpg) : 6 silhouettes rétro-éclairées or derrière le trophée (5 joueurs avec casque + 1 coach en costume) et tribunes remplies de fans dans la même DA." },
      { type: "ui", text: "Nouveau fond plein écran Arena Panorama (bg-arena.jpg) : prolonge les gradins, charpentes LED et faisceaux or sur toute la largeur sans gêner la lisibilité du créateur." },
      { type: "ui", text: "Titres des 8 ères harmonisés façon documentaire HLTV (2013 L'Aube de CS:GO → 2015 Âge d'Or → 2017 Duel des Titans → 2019 Dynastie → 2021 Règne de s1mple → 2023 Naissance CS2 → 2025 Back-to-Back → 2027 Nouvelle Ère)." },
      { type: "new", text: "Métiers adaptés à l'âge (< 18 ans : jobs mineur, Académie conseillée sur l'accueil ; ≥ 18 ans : choix Part-Time / Full-Time 35h avec alerte fatigue & charges mensuelles). Travail alimentaire désactivé dès la signature en Tier 3+." },
      { type: "balance", text: "Mode Difficile verrouillé (Bientôt disponible — prochaine MAJ) + bonus d'apprentissage jeune Aim (14–17 ans)." },
      { type: "ui", text: "Fonds d'écran dynamiques par catégorie (Contextual Backdrops) : Carrière (Pro Setup), Compétition (Esports Arena), Scène (Wireframe tactique CS2) et Média & Matos (Hall of Champions), rendus à pleine netteté (opacity 1 + scrim radial calibré comme l'écran d'accueil), crossfade GPU doux, léger zoom Ken Burns, glassmorphism sidebar, prefers-reduced-motion et cache-buster." },
      { type: "fix", text: "Correctifs QA Red-Team (P0/P1/P2) : retraite atomique unique (anti-duplication HoF/Prestige), validation/clamping strict des sauvegardes localStorage (NaN/Infinity/mois négatif/stats/tableaux), plafonds d'âge appliqués globalement (y compris Skip +1 An et Staff Pro limité 1×/mois + 1 AP), coach facturé même en cas de licenciement en cours de mois, quota mensuel propositions Coach, pendingEventId persisté (anti-skip F5), Caisses/Souvenir/Trade-Up filtrés par ère (Trade-Up passé à 10 skins avec EV plafonnée), Marché Noir ban immédiat à 100%, négociation salariale persistée, cohérence displacedPros, quota Démos 1×/j, maxLength inputs et Escape sur Patch Notes." },
      { type: "ui", text: "Correctifs UI live 1280×720 : retour à la ligne propre sur les boutons de jobs Part-Time (plus de chevauchement), contraste Light Mode corrigé sur la bannière jaune UPDATE v0.0.1, et contraste Dark Mode renforcé sur HLTV EVENTS." },
      { type: "new", text: "Système d'intégrité complet & Toggle Cheat (Pré-Match / Mid-Match dans MatchRoom, visible uniquement si équipement Marché Noir possédé) : risque contextuel Online 1.0× / ESEA 1.35× / LAN Offline 2.2×, ban live instantané (VAC BAN / ADMIN LAN BAN / ESIC 322), machine à états Hackusations (Clean → Clips → Sous enquête → Avertissement final → Banni), POV/Handcam 1×/mois (-1 AP, plus efficace si legit), et écran FIN DE PARTIE — BANNI écrit (trophées vacated, Coach HoF verrouillé)." },
      { type: "new", text: "Nouvel onglet 𝕏 Pulse Esport (procédural, zéro API, adapté à chaque ère 2013–2027+) : rumeurs mercato, HLTV Awards, équipe du moment, débats GOAT sans spoiler d'ère, drama/trahisons/hackusations, sondages communautaires, likes, réponses (Humble / Pro / Trash-talk) et ring buffer persisté à 60 posts max." },
      { type: "new", text: "Hero Spotlight dynamique Butterfly Effect (StartScreen) : sur tout slot contenant une sauvegarde vivante, les 3 équipes affichées (ex. Falcons, Furia & Vitality) et le podium #1/#2/#3 reflètent automatiquement le worldState live (transferts IA + joueur s'il atteint le Top 3), même si le joueur est encore Solo Queue / Amateur." },
      { type: "fix", text: "Correctifs QA Re-Audit (NEW-01 à NEW-06) : persistance round-par-round du Toggle Cheat (anti-skip F5 mid-match + deltas dans pendingResultRef), désactivation de Simuler la fin après activation du Toggle, écran BANNI forcé sur state.ended (y compris après F5 ou achat Marché Noir à 100%), anti-collision pseudo dans le Hero Spotlight, mémoïsation loadFromSlot, anti double-clic playRound, et contraste Light Mode sur StartScreen." },
      { type: "new", text: "Mur de la Honte permanent (recordBannedCareerInShame) : toute carrière bannie définitivement (VAC BAN, ESIC 322 ou ADMIN LAN BAN) est archivée une seule fois dans le Hall of Fame local et y reste définitivement même si le slot de sauvegarde est supprimé." },
      { type: "new", text: "Pack Master Spec (v0.0.1 r19) : Objectifs de carrière narratifs avec barres de progression, récompenses et Fibre Optique dynamique (mineur : convaincre ses parents / déménager vs majeur : installation autonome), Archétype de carrière HoF, blocage strict des pseudos de joueurs pro toutes ères & leetspeak (StartScreen + createNewCareer), double identité Pseudo • @Compte sur les 3 onglets HoF (permanent même après suppression de slot), Map Pool Active Duty officiel par date 2013–2027+ (dont le retour de Cache mi-2026 remplaçant Overpass) + règles MR15 (CS:GO) / MR12 (CS2 sept. 2023+), 48 scénarios interactifs Rôle × Map (dont Cache & Cobblestone) en plein match et suivi mapStats." },
      { type: "fix", text: "Correctifs QA Red-Team r20 (R19-01 à R19-07) : application complète de mentalDelta/repDelta/fanDelta/hackDelta des scénarios tactiques (avec lock anti double-clic scenarioResolvedRef), account_username inclus dans la requête Top 100 Supabase (avec fallback), translittération des homoglyphes cyrilliques/symboles + contrôle saveManager sur nicknameGuard, quickSim aligné sur MR15 (16 rounds) / MR12 (13 rounds), et rétention HoF harmonisée à 100 entrées pour préserver tous les bans permanents." },
      { type: "fix", text: "Traduction anglaise complète (?lang=en / EN) sur le tableau de bord Accueil (Planning quotidien, Matinée/Après-midi/Soirée, Attributs, POV/Handcam), MatchRoom (Veto, Knife, Timing, Interview), HLTV (titres & paris), Objectifs de carrière (dont Fiber Internet mineur/majeur) et Hall of Fame." },
      { type: "fix", text: "Priorité stricte du paramètre URL ?lang=en/fr/es/pt/ru sur localStorage dans getInitialLang() + traduction des derniers libellés Accueil (y/o, Loyalty, FACEIT/ESEA Friends, Caffeine, bannière UPDATE) et HLTV." },
      {
        type: "fix",
        text: "Localisation intégrale 5 langues (FR / EN / ES / PT / RU) : dictionnaire uiText.ts, StartScreen, EndScreen, Objectifs de carrière, Tableau de bord, et les 16 onglets du jeu (FACEIT, ESEA, Tournois, Académies, Contrats, Mon Équipe, Structure, Seek Team, YouTube, X Pulse, Shop, Caisses, Marché Noir, Relations, HLTV, Hall of Fame) + QA Gate Vitest i18n.",
        en: "Full 5-language localization (FR / EN / ES / PT / RU): uiText.ts & creatorText.ts dictionaries, StartScreen, EndScreen, DropsModal, PatchNotes, Career Objectives, Home Dashboard, and all 16 game tabs + Vitest i18n QA Gate."
      }
    ]
  }
];
