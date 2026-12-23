export type PatchItemType = "new" | "fix" | "balance" | "ui";

export interface PatchItem {
  type: PatchItemType;
  text: string;
}

export interface PatchNoteEntry {
  version: string;
  date: string;
  tag: string;
  summary: string;
  items: PatchItem[];
}

export const APP_VERSION = "0.0.1";

export const PATCH_NOTES: PatchNoteEntry[] = [
  {
    version: "0.0.1",
    date: "2026-12-23",
    tag: "PRE-ALPHA TS",
    summary: "Base pre-alpha React + TypeScript strict (reprise complète de la version JS avec tests unitaires et QA).",
    items: [
      { type: "new", text: "Architecture modulaire React + TypeScript strict (zéro wrapper legacy _orig*)." },
      { type: "new", text: "Créateur complet : 10 spins famille, 5 spins traits indépendants, Prestige, rôle Coach (HoF), anniversaire complet et table % Drop." },
      { type: "new", text: "Match Room 5v5 : 9 maps (dont Vertigo), Veto Lobby King, Knife Round (!stay/!switch), Serveur/IP, Timeout, mini-jeu de timing et interview." },
      { type: "new", text: "Données complètes : 32 équipes HLTV triées par points, 21 pros avec portraits studio SVG, 24 académies par époque, 6 compétitions dont MAJOR CS." },
      { type: "new", text: "8 caisses officielles avec vrais noms de skins, High-Roller 200 $, Souvenir (Dragon Lore 0.05%) et Trade-Up." },
      { type: "new", text: "9 événements narratifs (dont 322 permaban) et EndScreen avec 4 choix de reconversion." },
      { type: "new", text: "Pick'Em Major officiel façon Valve : Group Stage Swiss (16 équipes, Drag & Drop + clic), 3 Stages (I, II, III), règle stricte 3:0 ≠ 3:1/3:2, seuil 5/10 et Coin Bronze → Diamant." },
      { type: "new", text: "Classement HLTV dynamique par ère (2013 → 2025+) : Top 1–15 Tier 1, Top 16–26 Tier 2, Top 27–32 Tier 3 (branché dans HLTV, Contrats et Pick'Em)." },
      { type: "new", text: "Mercato & Transferts IA dynamiques par ère : statuts RUMEUR (avec % fiabilité), OFFICIEL, TRIAL et BENCH, buyouts estimés et bouton Actualiser Mercato." },
      { type: "new", text: "Seek Team : marketplace de 12 free agents avec filtres par rôle et score Compat %, recrutement et retrait de membres." },
      { type: "new", text: "Contrats : grille Map Pool personnel (9 maps) avec entraînement (-8 Énergie → +8% maîtrise)." },
      { type: "new", text: "HoF : tri dynamique (Legacy Score / Majors / Rating / Fans), bouton Partager, médailles Pick'Em et historique HLTV Awards persistés." },
      { type: "new", text: "ESEA : affichage du RWS et bouton Faceit Premium (8 $)." },
      { type: "ui", text: "Boutons de reroll explicites sur l'accueil : lignes dédiées Origine, Trait 1 et Trait 2 avec bouton ↺ Relancer (X) visible." },
      { type: "new", text: "Portraits pros en Pixel Art 16×16 net (shape-rendering crispEdges / image-rendering pixelated) avec designs distincts pour les stars du Top 3 (ZywOo, donk, ropz, s1mple, m0NESY, NiKo, device, coldzera, olofmeister, GeT_RiGhT, f0rest)." },
      { type: "new", text: "Logos d'équipes en vrai Pixel Art 16×16 (matrices pixel SVG silhouette iconography pour les 32 équipes modernes + 7 organisations historiques : Vitality, Spirit, NAVI, G2, FaZe, MOUZ, Falcons, Astralis, Liquid, FURIA, Virtus.pro, FNATIC, NiP, Cloud9, Titan, VeryGames, EnVyUs, LDLC, Luminosity, SK Gaming, HellRaisers…) synchronisés avec TEAM_JERSEY_PALETTE." },
      { type: "fix", text: "Audit QA Red-Team (P0/P1/P2) : sauvegarde/rollback V20 complets (plus aucune perte au F5), anti-spam Collabs/Pick'Em/Map Pool, suppression du profit garanti Trade-Up (+15%), correction formatDate ESEA (+1 mois), année réelle HLTV Awards (2025 déclenchée en janv. 2026), suppression des faux fillers CW_Ent1 et fuite rosters 2026 dans les anciennes ères, resolvePlayerEraState dans Relations." },
      { type: "fix", text: "Mise à jour complète des Majors 2025 & 2026 (StarLadder Budapest 2025 Vitality, IEM Cologne Major 2026 Falcons / MVP m0NESY, PGL Singapore 2026 FURIA / MVP molodoy) : apEX 4 Majors, ZywOo 3 Majors (3 MVP), ropz 3, FalleN 3, karrigan 2, mezii 2, flameZ 2, NiKo 1, m0NESY 1 (MVP), molodoy 1 (MVP)." },
      { type: "new", text: "Démarrage par défaut Saison 2027+ (En cours), en attendant les HLTV Awards 2026 (janvier 2027)." },
      { type: "new", text: "Cycle historique des organisations (VeryGames → Titan → G2, LDLC → EnVyUs, Luminosity → SK Gaming → MIBR, HellRaisers), notifications automatiques au changement d'année et Musée des Équipes Disparues dans HLTV." },
      { type: "new", text: "Vitrine HLTV Pixel Art 16×16 (TrophySprite : Coupe Major, Big Event LAN, Médaille MVP, Plaque Top 20, Trophée Panel Award) pour 100 % des joueurs PRO_PLAYERS (dont pashaBiceps, shox, ScreaM, FalleN, karrigan, b1t, Maka), adaptative selon l'ère (zéro spoiler)." },
      { type: "new", text: "Couverture 100 % vrais rosters (480/480 = 15 années 2013–2027 × 32 équipes) vérifiée par QA Gate Vitest bloquant : zéro modale vide (EnVyUs 2015 corrigé), zéro faux filler." },
      { type: "new", text: "Trophées d'équipe par ère (TEAM_ERA_TROPHIES + simulatedTrophies) & Butterfly Effect synchronisé (badge Transfert dans la modale équipe, transferts joueur & IA dans worldState.rosters et displacedPros)." },
      { type: "new", text: "Paris intégrés directement dans les matchs à venir (Team A vs Team B) avec logos pixel art, rangs, cotes dynamiques HLTV live, choix de mise (50–500 $) et quotas mensuels anti-spam." },
      { type: "new", text: "Nouvel onglet Structure (trésorerie orgLedger, propositions du Coach Accepter/Refuser par Tier/ère, objectifs Amateur → T3 → T2 → T1) & vraies LANs locales par pays (Pixel LAN Colmar, Gamers Assembly, Lyon e-Sport, Copenhagen Games, DreamHack BYOC…) dans CompsTab sans faux Major générique." },
      { type: "fix", text: "Correctifs QA : Faceit Premium mensuel anti-spam, Pick'Em branché sur worldState live, déduction mensuelle salaire coach, coût AP sur handleSupportMate (AcademyTab) et année dynamique sur tous les TeamLogo." },
      { type: "balance", text: "Déclin d'âge irréversible (30–33 ans progressif, 34+ gros déclin) : plafonds de stats décroissants (Aim / Clutch / Forme / Énergie) impossibles à remonter à l'entraînement, forçant une vraie retraite." },
      { type: "new", text: "Déblocage du rôle principal Coach (Retraite + 100% objectifs Hall of Fame) avec verrou propre Bientôt disponible en attente du gameplay Coach dédié." },
      { type: "balance", text: "Anti-exploit économique : charges mensuelles de vie, jobs à mi-temps bloqués sous contrat pro T2/T1, règle d'intégrité ESIC / 322 sur les paris (interdit sur son propre match), plafond de mise selon la bankroll et test Monte Carlo EV < prix." },
      { type: "fix", text: "Observations QA live corrigées : filtre ère actif par défaut sur Joueurs Pros HLTV et persistance des Matchs Pro Simulés après F5." },
      { type: "new", text: "Bonus d'entraînement selon le rôle (AWPer Aim, IGL Sense, Lurker Clutch, Entry Forme, Support Mental), risque tendinite/burnout & négociation salariale (+15%) sur les offres de contrat." },
      { type: "fix", text: "Correction des équipes anachroniques dans HLTV & Mercato (ex. en 2015 : NiKo → MOUZ, apEX → Titan/EnVyUs, karrigan → Astralis, zéro Falcons / Vitality / Spirit / FURIA)." },
      { type: "fix", text: "Assainissement télémétrie : blocage strict des stats sur dev / localhost / bots QA (webdriver), décrément idempotent à la suppression de carrière (countedInGlobalStats) et script supabase/reset_stats.sql." },
      { type: "new", text: "Comptes joueurs (Supabase Auth : inscription, connexion, déconnexion) & Admin Panel sécurisé par RBAC (is_admin côté serveur RLS + RPC admin_reset_stats, ?admin=1 désactivé en production)." },
      { type: "fix", text: "Confidentialité Compte : affichage du pseudo du joueur (jamais l'email brut) dans la modale Compte et fallback sur user_metadata.username." },
      { type: "balance", text: "YouTube / Twitch anti-spam : quota mensuel strict (2 vidéos & 2 lives/mois), gains de fans/abonnés rééquilibrés et seuils des 5 sponsors CS relevés (1 500 → 28 000 fans, 14 → 42 Rép)." },
      { type: "fix", text: "Filtrage strict des équipes par ère (activeFrom/activeTo) : ajout de VeryGames, Titan, LDLC, EnVyUs, Luminosity, SK Gaming, HellRaisers, iBUYPOWER, Dignitas, Epsilon, Flipsid3, North & Gambit ; zéro Team Vitality/Spirit/Falcons/Astralis en 2013 (y compris dans les Matchs Pro Simulés)." },
      { type: "fix", text: "Restauration du key art d'arène d'origine net (hero-arena.jpg haute résolution)." },
      { type: "new", text: "107 logos d'équipes en Pixel Art 32×32 nets (87 organisations, adaptatifs selon l'année : ex. NAVI 2012–2021 vs 2021+, Vitality 2020–2021 / 2022–2023 / 2023+, FaZe 2016–2018 / 2018–2025 / 2025+, MOUZ, Spirit, NiP, Titan, VeryGames, SK Gaming…)." },
      { type: "ui", text: "Sprite Grand Slam redessiné en vrai lingot d'or 3D diagonal en Pixel Art 16×16 (brillant métallique & biseau sombre)." },
      { type: "new", text: "Créateur enrichi : nouvelle rareté SECRET (cyan holo), 8 nouvelles origines (Héritier du Major, Enfant du Cybercafé, Fratrie d'une Star HLTV, Famille Sponsor…) et 11 nouveaux traits (Aimbot Biologique, Bénédiction de Gaben, Élu du Serveur, Démon de l'AWP…) avec % normalisés dans DropsModal." },
      { type: "ui", text: "Dashboard Attributs & Journal enrichi : barre Loyauté (liée aux trahisons), compteur d'amis FACEIT/ESEA et vitrine KPI Pixel Art (Majors, Grand Slam, MVPs, Stickers, Pick'Em Coins, LANs, Caféine)." },
      { type: "new", text: "Mon Équipe Grassroots (Lot 2) : crée ta stack avec tes amis FACEIT/ESEA, joue des LANs locales/municipales (100 % amateurs, zéro pro), recrute un coach (+15 PRAC), fonde ta structure (trésorerie ESEA) et grimpe ESEA Open → Premier (T3 → T2 → T1)." },
      { type: "new", text: "Trahison & Rivalité Nemesis (Lot 3) : refuse les contrats pro pour rester fidèle (+Loyauté) ou trahis ton équipe (-20 Loyauté, DM furieux) — ton ancienne équipe progresse en miroir (toi T2 → eux T3, T1 → T2, Major → T1) et joue avec un buff Rage contre toi." },
      { type: "fix", text: "Relations anti-spam & déblocage RNG (Lot 1) : pros/légendes verrouillés jusqu'à rencontre réelle (FACEIT, ESEA, Pracc, LAN, Tournoi), cooldown 1 interaction/mois par joueur, coût -1 AP / -8 ⚡, rendements décroissants (+10/+6/+3), liste d'amis FACEIT/ESEA et bonus Synergie Duo." },
      { type: "new", text: "Qualifications & Pools Major fidèles à Valve / HLTV selon l'ère (Classic 16 GSL ≤ 2017, RMR 24 Swiss 2018–2024, VRS 32 / 3 Stages 2025+) : invitations Stage 3/2/1 calculées en direct sur les points worldState, répartition EU/Americas/APAC, Roster Lock 3/5 et appariement Buchholz." },
      { type: "new", text: "Widget EVENTS & Calendrier HLTV dynamique adapté à toutes les ères (2013 → 2026+) avec compte à rebours exact en jours (ex. HLTV Awards, BLAST Bounty, PGL Bucharest, IEM Kraków Stage 1 / IEM Kraków, Majors, IEM Cologne) et modale Event calendar complète." },
      { type: "new", text: "Registre historique des pros & coachs bannis (KQLY, Sf, emilio, iBUYPOWER, forsaken, Jamppi, Coach Bug ESIC) : alertes BREAKING au mois exact du ban, filtrage strict avant l'ère (zéro spoiler), Règle des 5 ans Valve (2021) et section Archives des Bans & Scandales dans HLTV." },
      { type: "new", text: "Simulation mondiale HLTV vivante (Persistent World State) : chaque mois et chaque match IA/joueur mettent à jour les points HLTV (plafond 1 000 pts, decay mensuel, upset multiplier, règle 3/5 core retention), les deltas de rang (▲/▼), la forme (5 derniers W/L), les séries (🔥) et les trophées simulés." },
      { type: "new", text: "Vrais rosters HLTV 2026 au démarrage (Vitality, Spirit avec tN1R/magixx/zont1x, MOUZ avec PR/xelex, FURIA avec molodoy/YEKINDAR, NAVI avec makazze, Falcons avec m0NESY/NiKo/karrigan/kyousuke) avec mercato IA rotatif persistant." },
      { type: "new", text: "Pipeline de vrais logos Pixel Art PNG/WebP (public/teams/<slug>.png en Nearest-Neighbor pixelated, guide README.md inclus) prêt à recevoir des sprites haute précision 32×32 / 48×48." },
      { type: "fix", text: "Points officiels HLTV World Ranking (plafond strict 1 000 pts, décroissance exponentielle jusqu'au #32) affichés dans HLTV & modales d'équipes (au lieu des points Elo internes)." },
      { type: "ui", text: "Badge du lobby corrigé en SAISON 2026+ • EN COURS (plus de doublon 2026 • 2026) et rendu pixel art plus net sur les logos d'équipes (contour net, anti-flou)." },
      { type: "fix", text: "Correction fiche légendes (ex. pashaBiceps) : résolution unique du statut Actif/Retraité (plus de contradiction), maillot & logo pixel de l'équipe iconique (Virtus.pro orange/noir, Titan, NiP, SK Gaming…) et badge Maillot officiel conditionnel." },
      { type: "ui", text: "Accueil Hero avec key art d'arène esport (trophée doré, projecteurs volumétriques, murs LED, public), scrim lisible et podium Top 3 HLTV avec transition crossfade." },
      { type: "new", text: "Support prêt à l'emploi de vraies photos joueurs autorisées dans public/players/ avec fallback automatique sur les portraits studio SVG (zéro erreur 404)." },
      { type: "new", text: "Sauvegardes de secours atomiques automatiques (rollback auto si une sauvegarde principale est corrompue)." },
      { type: "new", text: "Vrais rosters pros HLTV (5 vrais joueurs) pour toutes les ères (2013 → 2025+) dans HLTV et lors de la signature de contrat pro." },
      { type: "new", text: "Gala annuel HLTV Awards non skippable (4 scènes mini-cinématiques) : Team of the Year, Panel Awards officiels (Anchor ≤ 2025 / Support ≥ 2026), Top 20 (#20 → #4), prédiction #1 et podium final #3 → #1." },
      { type: "new", text: "Pick'Em Major complet avec Playoffs BO3 (Quarts → Demis → Grande Finale) et simulation Elo." },
      { type: "new", text: "Rôle Coach (HoF) avec bonus PRAC initial (+20%) et rumeurs Mercato ciblant directement ton joueur (badge TOI)." },
      { type: "new", text: "Bilan de Saison dans HLTV Awards (Winrate, Elo, Gains, Pick'Em Coin) et manifest PWA installable (PC / mobile)." },
      { type: "fix", text: "Stats Supabase en direct partout (accueil & création/suppression de carrière) avec déduplication par deviceId unique (5 onglets = 1 joueur, 2 appareils sur le même Wi-Fi = 2 joueurs)." },
      { type: "new", text: "Bannière de mise à jour automatique en haut de l'écran (accueil & en jeu) avec bouton Voir Patch Notes et fermeture mémorisée par version." },
      { type: "ui", text: "Dashboard pleine largeur sans boîtes imbriquées : topbar bord à bord, sidebar intégrée et sections séparées par lignes fines comme l'écran d'accueil." },
      { type: "new", text: "Vrais trophées Pick'Em SVG par époque : trophées triangle/bouclier (2014–2018) et pièces rondes gravées (2019–2026) Bronze / Argent / Or / Diamant." },
      { type: "ui", text: "Refonte UI sobre façon HLTV/FACEIT : retrait des bordures gauches style IA et des emojis bruyants, onglets underline, topbar groupée, planning numéroté, barres d'attributs dynamiques et Mode Nuit / Jour." },
      { type: "fix", text: "Persistance complète (ESEA, Coach, Collabs, Affinités, Hackusations), sauvegarde auto MatchRoom avant interview, warning React EndScreen corrigé et contraste Mode Jour renforcé." },
      { type: "fix", text: "Alignement de la clé Prestige (cs2_life_sim_prestige_pts), fix Live Twitch (dailyQ.stream - 1), versement Famille riche (+300 $/mois), labels de version unifiés sur v0.0.1." },
      { type: "balance", text: "Verrouillage Mercato des contrats T1/T2/T3 selon Elo & Rating." },
      { type: "new", text: "Standards repo & perf : README, CONTRIBUTING, SECURITY, CI GitHub Actions, Dependabot, ErrorBoundary React, a11y (tablist/reduced-motion), code-splitting (-21% bundle initial), TypeScript ultra-strict et 14 tests Vitest." }
    ]
  },
  {
    version: "19.2.0",
    date: "2026-12-22",
    tag: "I18N",
    summary: "Détection automatique de la langue Windows/navigateur et liens ?lang=XX.",
    items: [
      { type: "new", text: "Détection auto FR / EN / ES / PT / RU + paramètre URL ?lang=." },
      { type: "fix", text: "Traductions ajoutées pour Académies, Team Pro et Patch Notes." }
    ]
  },
  {
    version: "19.1.0",
    date: "2026-12-22",
    tag: "5★ & GOAT",
    summary: "Objectifs An 1 en remplaçant un joueur 5★ et quête GOAT de la Team.",
    items: [
      { type: "new", text: "Remplacer un 5★ (m0NESY, ZywOo, donk) exige 1 Major + 1 MVP la première année." },
      { type: "new", text: "Quête GOAT de la Team : multiples Majors, MVPs, Grand Slam et HLTV Awards." }
    ]
  },
  {
    version: "19.0.0",
    date: "2026-12-22",
    tag: "ACADÉMIE & TOP 5",
    summary: "Vrais tournois Académie, chimie des 4 coéquipiers et objectifs Top 5 Mondial.",
    items: [
      { type: "new", text: "Circuit officiel Académie : United21, European Pro League, CCT Contenders/Series, WePlay Academy League LAN." },
      { type: "new", text: "Relations avec 4 coéquipiers (Chimie 0–100%), team building et scrim mensuel contre l'équipe première." },
      { type: "balance", text: "Organisation Top 5 Mondial : 2 Majors en 2 ans, Rating ≥ 1.16, Chimie ≥ 70%." }
    ]
  },
  {
    version: "18.0.0",
    date: "2026-12-22",
    tag: "ACADÉMIES",
    summary: "Académies pro pour les joueurs de 14 à 17 ans (24 académies de 2013 à 2026).",
    items: [
      { type: "new", text: "Score de Hype (0–100), essais bootcamp 3 maps, indemnité modeste (150–400 $/mois) et promotion équipe première." },
      { type: "fix", text: "Suppression d'une sauvegarde décrémente le compteur global de carrières Supabase." }
    ]
  },
  {
    version: "17.0.0",
    date: "2026-12-22",
    tag: "ANTI-ABUS",
    summary: "AP stricts, échelle ESEA D- → Rank S, sponsors CS et contrats NBA 2K.",
    items: [
      { type: "balance", text: "AP de skip stricts (1/1), travail du matin obligatoire et suppression de l'import/export JSON." },
      { type: "new", text: "Échelle officielle ESEA 14 rangs, 5 sponsors CS prérequis des streameurs, étoiles 1★–5★ et DMs de rivalité." }
    ]
  },
  {
    version: "16.0.0",
    date: "2026-12-22",
    tag: "PLANNING & SAVES",
    summary: "Planning 6 AP, logos SVG HLTV, 4 slots de sauvegarde et algo de Tilt.",
    items: [
      { type: "new", text: "Planning structuré Matinée/Après-midi/Soirée, 4 slots locaux et algorithme de Tilt après défaite FACEIT." }
    ]
  },
  {
    version: "15.0.0",
    date: "2026-12-22",
    tag: "AUDITS & FACEIT",
    summary: "Audits seniors, Knife Round officiel et impact Santé/Forme.",
    items: [
      { type: "new", text: "Knife Round (!stay/!switch), impact Santé/Forme en match et portraits HLTV studio." },
      { type: "balance", text: "Anti-exploit argent sur Skip Offre Pro et arrondi monétaire propre." }
    ]
  }
];
