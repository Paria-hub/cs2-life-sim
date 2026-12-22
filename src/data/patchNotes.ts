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
      { type: "ui", text: "Design matte FACEIT/HLTV, Mode Nuit / Jour (🌙/☀️), bouton Son (🔊/🔇) et tabular-nums." },
      { type: "fix", text: "Alignement de la clé Prestige (cs2_life_sim_prestige_pts), fix Live Twitch (dailyQ.stream - 1), versement Famille riche (+300 $/mois) et sauvegarde HoF locale à la retraite." },
      { type: "balance", text: "Verrouillage Mercato des contrats T1/T2/T3 selon Elo & Rating (messages 🔒 exacts)." }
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
