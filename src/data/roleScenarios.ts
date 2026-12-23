import type { RoleId } from "../types/game";
import type { OfficialMap } from "./mapPoolsByEra";

export interface ScenarioChoice {
  id: string;
  label: string;
  winBonus: number;
  mentalDelta?: number;
  repDelta?: number;
  fanDelta?: number;
  hackDelta?: number;
  summary: string;
}

export interface MatchScenarioDef {
  id: string;
  scope: "role" | "map";
  role?: RoleId;
  map?: OfficialMap;
  title: string;
  prompt: string;
  choices: readonly [ScenarioChoice, ScenarioChoice];
}

export const ROLE_SCENARIOS: readonly MatchScenarioDef[] = [
  // AWPer (3)
  {
    id: "role_awp_mid",
    scope: "role",
    role: "AWPer",
    title: "Duel opening au sniper",
    prompt: "Tu as le meilleur spawn pour l'opening duel au mid.",
    choices: [
      { id: "aggro", label: "Prendre le peek agressif", winBonus: 14, mentalDelta: 1, repDelta: 1, summary: "Duel décisif en ouverture !" },
      { id: "safe", label: "Fallback angle safe", winBonus: 6, mentalDelta: 1, summary: "Tu joues la discipline d'équipe." }
    ]
  },
  {
    id: "role_awp_save",
    scope: "role",
    role: "AWPer",
    title: "Save vs Retake 1v3 (AWP)",
    prompt: "Bombe posée, il reste 3 adversaires et ton AWP vaut 4 750 $.",
    choices: [
      { id: "hero", label: "Tenter le clutch hero", winBonus: 12, fanDelta: 120, mentalDelta: -1, summary: "Tentative folle pour le public !" },
      { id: "save", label: "Sauver l'AWP", winBonus: 5, mentalDelta: 2, summary: "Décision économique intelligente." }
    ]
  },
  {
    id: "role_awp_smoke",
    scope: "role",
    role: "AWPer",
    title: "Flick fumigène / Wallbang",
    prompt: "Un bruit se fait entendre derrière la smoke — timing parfait.",
    choices: [
      { id: "wallbang", label: "Tirer à travers la smoke", winBonus: 16, hackDelta: 3, repDelta: 2, summary: "Tir irréel à travers la smoke !" },
      { id: "hold", label: "Attendre le contact", winBonus: 7, summary: "Hold propre sans prise de risque." }
    ]
  },
  // Entry (3)
  {
    id: "role_entry_swing",
    scope: "role",
    role: "Entry",
    title: "Exécute site A",
    prompt: "L'équipe prépare le split mais les smokes se dissipent vite.",
    choices: [
      { id: "wide", label: "Wide swing immédiat", winBonus: 14, repDelta: 1, summary: "Tu ouvres l'espace à fond !" },
      { id: "wait", label: "Attendre la flash support", winBonus: 8, mentalDelta: 1, summary: "Trade assuré par le groupe." }
    ]
  },
  {
    id: "role_entry_info",
    scope: "role",
    role: "Entry",
    title: "Prise d'espace offensive",
    prompt: "La défense semble passive sur l'extrémité de la map.",
    choices: [
      { id: "push", label: "Pousser pour l'info", winBonus: 12, summary: "Tu sécurises la map control." },
      { id: "util", label: "Utilitaire & recul", winBonus: 7, mentalDelta: 1, summary: "Round structuré sans mort bête." }
    ]
  },
  {
    id: "role_entry_force",
    scope: "role",
    role: "Entry",
    title: "Force-buy explosif",
    prompt: "Économie cassée — Deagle et kevlar contre des rifles.",
    choices: [
      { id: "lead", label: "Mener le rush Deagle", winBonus: 13, fanDelta: 90, summary: "One-tap possible pour retourner le round !" },
      { id: "contact", label: "Jouer le contact tardif", winBonus: 6, summary: "Tu cherches l'arme au sol." }
    ]
  },
  // IGL (3)
  {
    id: "role_igl_midround",
    scope: "role",
    role: "IGL",
    title: "Call mid-round (0:35)",
    prompt: "Les défenses adverses viennent de rotate — il faut décider.",
    choices: [
      { id: "fake", label: "Fake puis rotate rapide", winBonus: 13, mentalDelta: 1, summary: "Lecture tactique propre !" },
      { id: "commit", label: "Full commit sur le site", winBonus: 8, summary: "Exécution directe et rapide." }
    ]
  },
  {
    id: "role_igl_timeout",
    scope: "role",
    role: "IGL",
    title: "Série de rounds perdus",
    prompt: "Ton équipe commence à tilter après 3 rounds consécutifs perdus.",
    choices: [
      { id: "motivate", label: "Discours positif", winBonus: 9, mentalDelta: 4, summary: "Le moral remonte instantanément !" },
      { id: "setup", label: "Changer le setup CT/T", winBonus: 12, summary: "Les adversaires sont surpris." }
    ]
  },
  {
    id: "role_igl_eco",
    scope: "role",
    role: "IGL",
    title: "Force-buy ou Full Eco ?",
    prompt: "Décision cruciale pour les 2 prochains rounds.",
    choices: [
      { id: "force", label: "Call force-buy surprise", winBonus: 12, summary: "Gros coup de poker tactique !" },
      { id: "eco", label: "Full save discipliné", winBonus: 6, mentalDelta: 2, summary: "Achat complet garanti au prochain round." }
    ]
  },
  // Lurker (3)
  {
    id: "role_lurk_timing",
    scope: "role",
    role: "Lurker",
    title: "Timing dans le dos",
    prompt: "Tes mates font du bruit à l'opposé — tu entends une rotation.",
    choices: [
      { id: "wait5", label: "Attendre 5 secondes de plus", winBonus: 14, repDelta: 2, summary: "Double backstab énorme !" },
      { id: "now", label: "Tirer immédiatement", winBonus: 8, summary: "Kill garanti et info prise." }
    ]
  },
  {
    id: "role_lurk_fake",
    scope: "role",
    role: "Lurker",
    title: "1v2 post-plant en silence",
    prompt: "Tu as 12 secondes avant l'explosion — les adversaires hésitent.",
    choices: [
      { id: "tap", label: "Fake defuse / tap bombe", winBonus: 13, mentalDelta: 1, summary: "Mindgame parfait !" },
      { id: "line", label: "Tenir la ligne serrée", winBonus: 7, summary: "Duel propre sur l'angle." }
    ]
  },
  {
    id: "role_lurk_knife",
    scope: "role",
    role: "Lurker",
    title: "Rotation dos tourné",
    prompt: "Un ennemi traverse devant toi sans te voir.",
    choices: [
      { id: "knife", label: "Tenter le cut humiliant", winBonus: 11, fanDelta: 150, repDelta: 2, summary: "Clip instantané sur 𝕏 Pulse !" },
      { id: "rifle", label: "Kill propre à la rifle", winBonus: 9, summary: "Efficace et sans risque." }
    ]
  },
  // Support (3)
  {
    id: "role_sup_drop",
    scope: "role",
    role: "Support",
    title: "Drop d'arme pour la star",
    prompt: "Tu peux acheter une AK pour ton star player et jouer P250.",
    choices: [
      { id: "drop", label: "Drop le rifle & jouer P250", winBonus: 12, repDelta: 2, summary: "La star carry grâce à ton sacrifice !" },
      { id: "keep", label: "Garder ton rifle", winBonus: 7, summary: "Puissance de feu personnelle maintenue." }
    ]
  },
  {
    id: "role_sup_flash",
    scope: "role",
    role: "Support",
    title: "Pop-flash décisive",
    prompt: "Ton Entry s'apprête à swing le contact principal.",
    choices: [
      { id: "blind", label: "Pop-flash parfaite", winBonus: 13, mentalDelta: 1, summary: "Double kill offert à ton Entry !" },
      { id: "flank", label: "Tenir la flank", winBonus: 8, summary: "Aucune surprise dans le dos." }
    ]
  },
  {
    id: "role_sup_anchor",
    scope: "role",
    role: "Support",
    title: "Anchor seul sous exécute",
    prompt: "Tu entends 4 pas foncer sur ton site — tes mates arrivent dans 8s.",
    choices: [
      { id: "delay", label: "Retarder smoke + molotov", winBonus: 12, mentalDelta: 1, summary: "Rotation parfaite de l'équipe !" },
      { id: "trade", label: "All-in kills d'échange", winBonus: 9, summary: "Tu affaiblis fort l'assaut." }
    ]
  }
];

export const MAP_SCENARIOS: readonly MatchScenarioDef[] = [
  // Mirage (3)
  { id: "map_mirage_window", scope: "map", map: "Mirage", title: "Mirage — Window / Connector", prompt: "La smoke Mid s'ouvre sur Window à 0:15.", choices: [{ id: "repeek", label: "Repeek Window", winBonus: 13, summary: "Duel iconique gagné sur Mirage !" }, { id: "jungle", label: "Fall back Jungle", winBonus: 8, summary: "Contrôle solide vers le site A." }] },
  { id: "map_mirage_a", scope: "map", map: "Mirage", title: "Mirage — Execute A (CT/Jungle/Stairs)", prompt: "Tout le stuff est prêt devant A Ramp et Palace.", choices: [{ id: "split", label: "Split Mid → Connector", winBonus: 12, summary: "Pression croisée imparable !" }, { id: "exec", label: "Execute 3 smokes classique", winBonus: 9, summary: "Prise de site propre." }] },
  { id: "map_mirage_b", scope: "map", map: "Mirage", title: "Mirage — Market / Apps B", prompt: "Bruit massif dans les appartements B.", choices: [{ id: "delay", label: "Smoke + molotov Apps", winBonus: 12, summary: "Rush B totalement stoppé !" }, { id: "spot", label: "Jump-spot info Market", winBonus: 7, summary: "Rotation anticipée proprement." }] },
  // Inferno (3)
  { id: "map_inferno_banana", scope: "map", map: "Inferno", title: "Inferno — Bataille de Banana", prompt: "Les molotovs pleuvent dès le début de round dans Banana.", choices: [{ id: "fight", label: "Stack HE / fight Banana", winBonus: 13, summary: "Contrôle Banana verrouillé !" }, { id: "give", label: "Céder Banana et tenir B", winBonus: 8, summary: "Économie de stuff optimale." }] },
  { id: "map_inferno_pit", scope: "map", map: "Inferno", title: "Inferno — Pit / Apartments", prompt: "Post-plant 1v2 sous le balcon A.", choices: [{ id: "pit", label: "Hold serré dans Pit", winBonus: 12, summary: "Impossible de te déloger !" }, { id: "apps", label: "Agresser Apps en surprise", winBonus: 10, summary: "Duel inattendu remporté." }] },
  { id: "map_inferno_arch", scope: "map", map: "Inferno", title: "Inferno — Arch / Mid Wrap", prompt: "0:40 au chrono, rotations ennemies incertaines.", choices: [{ id: "fakeb", label: "Fake B puis wrap Arch", winBonus: 13, summary: "Défense adverse piégée !" }, { id: "rushb", label: "Full execute B directe", winBonus: 8, summary: "Contact massif sur B." }] },
  // Dust2 (3)
  { id: "map_d2_mid", scope: "map", map: "Dust2", title: "Dust2 — Mid Doors", prompt: "Un sniper adverse tient la fente des portes Mid.", choices: [{ id: "duel", label: "Tirer à travers la smoke Mid", winBonus: 13, hackDelta: 2, summary: "Entry Mid d'anthologie !" }, { id: "long", label: "Passer directement Long", winBonus: 8, summary: "Timing sûr sur Long A." }] },
  { id: "map_d2_long", scope: "map", map: "Dust2", title: "Dust2 — Long A Spawn", prompt: "Tu as le spawn parfait pour prendre Long A.", choices: [{ id: "spawn", label: "Fight Long sous flash", winBonus: 12, summary: "Long A sécurisé en 10s !" }, { id: "cross", label: "Smoke cross vers A", winBonus: 7, summary: "Passage discret sur le site." }] },
  { id: "map_d2_short", scope: "map", map: "Dust2", title: "Dust2 — Catwalk / Short", prompt: "Bruit suspect vers Lower Tunnels et Short.", choices: [{ id: "push", label: "Push agressif Catwalk", winBonus: 12, summary: "Flank décisif sur A !" }, { id: "lurk", label: "Late lurk Lower Tunnels", winBonus: 9, summary: "Timing propre vers Mid/B." }] },
  // Nuke (3)
  { id: "map_nuke_secret", scope: "map", map: "Nuke", title: "Nuke — Outside / Secret", prompt: "Le mur de smokes Outside est aligné.", choices: [{ id: "secret", label: "Descendre Secret vers B", winBonus: 12, summary: "Infiltration sous-sol réussie !" }, { id: "red", label: "Duel Red Box agressif", winBonus: 10, summary: "Gros duel individuel." }] },
  { id: "map_nuke_ramp", scope: "map", map: "Nuke", title: "Nuke — Ramp / Vent Drop", prompt: "Calme plat côté Ramp mais mouvement en A.", choices: [{ id: "vent", label: "Drop Vent ultra-rapide", winBonus: 13, summary: "Flank instantané en B !" }, { id: "hold", label: "Tenir le contact Ramp", winBonus: 8, summary: "Défense solide." }] },
  { id: "map_nuke_hut", scope: "map", map: "Nuke", title: "Nuke — Hut / Squeaky", prompt: "Pop-flash prête devant la porte Squeaky.", choices: [{ id: "rush", label: "Burst Hut + Squeaky", winBonus: 12, summary: "Site A pris en un éclair !" }, { id: "fake", label: "Fake A puis descente B", winBonus: 9, summary: "Belle diversion." }] },
  // Ancient (3)
  { id: "map_ancient_mid", scope: "map", map: "Ancient", title: "Ancient — Mid / Red Room", prompt: "Gros brawl contesté dès l'ouverture du Mid.", choices: [{ id: "brawl", label: "Fight Mid dès le spawn", winBonus: 13, summary: "Domination du Mid !" }, { id: "donut", label: "Hold passif Donut", winBonus: 8, summary: "Défense structurée." }] },
  { id: "map_ancient_cave", scope: "map", map: "Ancient", title: "Ancient — Cave / B Lane", prompt: "La pression monte autour de Cave vers le site B.", choices: [{ id: "retake", label: "Molotov + reprise Cave", winBonus: 12, summary: "Contrôle B repris !" }, { id: "stack", label: "Stack 3 joueurs site B", winBonus: 8, summary: "Piège défensif tendu." }] },
  { id: "map_ancient_a", scope: "map", map: "Ancient", title: "Ancient — Main A / Elbow", prompt: "Fenêtre de timing ouverte côté A.", choices: [{ id: "elbow", label: "Timing flank par Elbow", winBonus: 12, summary: "Défense surprise dans le dos !" }, { id: "main", label: "Exécute Main A groupée", winBonus: 8, summary: "Avancée méthodique." }] },
  // Anubis (3)
  { id: "map_anubis_canal", scope: "map", map: "Anubis", title: "Anubis — Canal / Mid Bridge", prompt: "Contact imminent dans l'eau sous Mid Bridge.", choices: [{ id: "water", label: "Agresser Canal vers B", winBonus: 13, summary: "Contrôle Canal énorme !" }, { id: "bridge", label: "Tenir Mid Bridge", winBonus: 8, summary: "Info propre sur la map." }] },
  { id: "map_anubis_a", scope: "map", map: "Anubis", title: "Anubis — Main A / Ruins", prompt: "Les rotations CT sont étirées sur Anubis.", choices: [{ id: "ruins", label: "Split A par Ruins", winBonus: 12, summary: "Site A submergé !" }, { id: "fakeb", label: "Fake B puis rotation Canal", winBonus: 9, summary: "Rotation maligne." }] },
  { id: "map_anubis_b", scope: "map", map: "Anubis", title: "Anubis — B Site Retake", prompt: "Bombe posée sur B, kit de désamorçage en main.", choices: [{ id: "retake", label: "Retake depuis CT", winBonus: 12, summary: "Defuse héroïque réussi !" }, { id: "save", label: "Save rifle sur éco serrée", winBonus: 6, summary: "Éco préservée." }] },
  // Overpass (3)
  { id: "map_overpass_monster", scope: "map", map: "Overpass", title: "Overpass — Monster / B Short", prompt: "Les T préparent un push Monster.", choices: [{ id: "molo", label: "Bloquer Monster au stuff", winBonus: 12, summary: "Push ralenti et puni !" }, { id: "water", label: "Aggro Water / Fountain", winBonus: 10, summary: "Info avancée prise." }] },
  { id: "map_overpass_conn", scope: "map", map: "Overpass", title: "Overpass — Connector / Bathrooms", prompt: "Bataille cruciale pour le contrôle de Connector.", choices: [{ id: "conn", label: "Prendre Connector", winBonus: 13, summary: "Rotations coupées net !" }, { id: "long", label: "Hold angle long A", winBonus: 8, summary: "Position sécurisée." }] },
  { id: "map_overpass_bank", scope: "map", map: "Overpass", title: "Overpass — Long A / Bank", prompt: "Duel décisif en fin de round près de Bank.", choices: [{ id: "duel", label: "Opening duel Long A", winBonus: 12, summary: "Kill décisif sur A !" }, { id: "late", label: "Fake late-round Bank", winBonus: 9, summary: "Temps gagné pour la bombe." }] },
  // Vertigo (3)
  { id: "map_vertigo_ramp", scope: "map", map: "Vertigo", title: "Vertigo — A Ramp Smoke", prompt: "Les ennemis spamment à travers la smoke A Ramp.", choices: [{ id: "spray", label: "Spray transfer dans la smoke", winBonus: 13, hackDelta: 1, summary: "Double kill monstrueux !" }, { id: "sandbags", label: "Fallback Sandbags / Heaven", winBonus: 8, summary: "Angle de trade sécurisé." }] },
  { id: "map_vertigo_mid", scope: "map", map: "Vertigo", title: "Vertigo — Mid / B Stairs", prompt: "Opportunité de flank silencieux par le Mid.", choices: [{ id: "flank", label: "Flank Mid vers CT", winBonus: 12, summary: "Défense prise à revers !" }, { id: "execb", label: "Exécute B Stairs rapide", winBonus: 9, summary: "Prise directe sur B." }] },
  { id: "map_vertigo_yellow", scope: "map", map: "Vertigo", title: "Vertigo — Sidewalk / Elevator", prompt: "Post-plant tendu sous les smokes jaunes.", choices: [{ id: "hold", label: "Hold serré Sidewalk", winBonus: 12, summary: "Post-plant maîtrisé !" }, { id: "elev", label: "Agresser par Elevator", winBonus: 9, summary: "Kill surprise sur la retake." }] },
  // Train (3)
  { id: "map_train_ivy", scope: "map", map: "Train", title: "Train — Ivy / Alley", prompt: "Long couloir d'Ivy ouvert dès l'engagement.", choices: [{ id: "awp", label: "Tenir la ligne longue Ivy", winBonus: 13, summary: "Ivy verrouillé !" }, { id: "alley", label: "Double push Alley", winBonus: 9, summary: "Info et trade propres." }] },
  { id: "map_train_popdog", scope: "map", map: "Train", title: "Train — Popdog / Ladder", prompt: "Un ennemi descend Popdog pour surprendre les rotations.", choices: [{ id: "drop", label: "Drop agressif Popdog", winBonus: 12, summary: "Timing décisif entre les wagons !" }, { id: "zconn", label: "Tenir Z-Connector", winBonus: 8, summary: "Couloir couvert proprement." }] },
  { id: "map_train_inner", scope: "map", map: "Train", title: "Train — Inner B / Outer A", prompt: "Fin de round électrique entre les wagons.", choices: [{ id: "inner", label: "Split Inner massif", winBonus: 12, summary: "Bomb site B submergé !" }, { id: "outer", label: "Execute Outer bomb train", winBonus: 9, summary: "Plant rapide sécurisé." }] },
  // Cache (3) — returns in mid-2026 Premier S5!
  { id: "map_cache_amain", scope: "map", map: "Cache", title: "Cache — A Main / Forklift", prompt: "Duel explosif à la sortie de A Main face à Forklift.", choices: [{ id: "entry", label: "Entry agressif A Main", winBonus: 13, summary: "A Main ouvert en puissance !" }, { id: "pop", label: "Pop-flash depuis Quad", winBonus: 9, summary: "Duel proprement préparé." }] },
  { id: "map_cache_mid", scope: "map", map: "Cache", title: "Cache — Mid / Highway", prompt: "Smoke Mid prête pour le contrôle vers Z-Connector.", choices: [{ id: "boost", label: "Boost garage / Highway", winBonus: 13, repDelta: 1, summary: "Mid dominé comme en 2015 !" }, { id: "white", label: "Hold passif White Box", winBonus: 8, summary: "Angle serré maîtrisé." }] },
  { id: "map_cache_b", scope: "map", map: "Cache", title: "Cache — Checkers / Heaven B", prompt: "Post-plant sur le site B de Cache.", choices: [{ id: "heaven", label: "Retake par Heaven", winBonus: 12, summary: "Kill décisif depuis Heaven !" }, { id: "checkers", label: "Tenir Checkers en silence", winBonus: 9, summary: "Timing parfait sur le defuse." }] },
  // Cobblestone (3) — 2014–2018 Active Duty!
  { id: "map_cbble_drop", scope: "map", map: "Cobblestone", title: "Cobblestone — Dropper / B Plat", prompt: "Bataille ultra-rapide dans le légendaire Dropper.", choices: [{ id: "drop", label: "Drop agressif plat B", winBonus: 13, summary: "Dropper nettoyé !" }, { id: "flash", label: "Cross sous flash vers B", winBonus: 8, summary: "Passage sécurisé vers B." }] },
  { id: "map_cbble_long", scope: "map", map: "Cobblestone", title: "Cobblestone — Long A", prompt: "Ligne mythique de sniper face à A Long.", choices: [{ id: "snipe", label: "Duel sniper Long A", winBonus: 13, repDelta: 2, summary: "Un shot mémorable sur Cobble !" }, { id: "coop", label: "Rotation Chicken Coop", winBonus: 8, summary: "Prise de position solide." }] },
  { id: "map_cbble_wall", scope: "map", map: "Cobblestone", title: "Cobblestone — B Broken Wall", prompt: "Exécute B complète en vue sur Broken Wall.", choices: [{ id: "exec", label: "Execute 3 smokes B", winBonus: 12, summary: "Site B emporté !" }, { id: "fake", label: "Fake B → split A tardif", winBonus: 9, summary: "Défense adverse déroutée." }] }
];

export function pickMatchScenario(
  role: RoleId,
  map: string,
  rng: () => number = Math.random
): MatchScenarioDef {
  const mapPool = MAP_SCENARIOS.filter((s) => s.map === map);
  const rolePool = ROLE_SCENARIOS.filter((s) => s.role === role);
  // 65% chance to pull the map-specific iconic scenario, 35% role-specific
  const chosenPool = mapPool.length > 0 && rng() < 0.65 ? mapPool : rolePool.length > 0 ? rolePool : MAP_SCENARIOS;
  const idx = Math.floor(rng() * chosenPool.length) % chosenPool.length;
  return chosenPool[idx]!;
}
