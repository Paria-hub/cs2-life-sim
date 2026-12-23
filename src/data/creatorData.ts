import type { RoleId } from "../types/game";

export type Rarity = "common" | "rare" | "epic" | "legendary" | "mythic" | "secret";

export interface FamilyOriginDef {
  id: string;
  name: string;
  chance: number;
  rarity: Rarity;
  desc: string;
  fx: Partial<{ aim: number; sense: number; mental: number; rep: number; money: number; energy: number }>;
}

export interface TraitDef {
  id: string;
  name: string;
  chance: number;
  rarity: Rarity;
  desc: string;
  fx: Partial<{ aim: number; sense: number; mental: number; rep: number; money: number; energy: number }>;
}

export interface CreatorRoleDef {
  id: RoleId | "Coach";
  name: string;
  desc: string;
  bonusText: string;
  bonus: Partial<{ aim: number; sense: number; mental: number; rep: number }>;
  requiresHoF?: boolean;
}

export const FAMILY_ORIGINS: FamilyOriginDef[] = [
  { id: "major_heir", name: "Héritier du Major", chance: 0.3, rarity: "secret", desc: "Fils d'un champion Major. +12 Sense, +10 Rep, +8 Mental, +1 200 $.", fx: { sense: 12, rep: 10, mental: 8, money: 1200 } },
  { id: "cybercafe_kid", name: "Enfant du Cybercafé", chance: 0.4, rarity: "secret", desc: "Élevé entre deux écrans CRT 1.6. +10 Aim, +8 Sense, +6 Mental.", fx: { aim: 10, sense: 8, mental: 6 } },
  { id: "hltv_sibling", name: "Fratrie d'une Star HLTV", chance: 1.5, rarity: "mythic", desc: "Ton grand frère joue en Tier 1. +8 Aim, +8 Rep, +6 Sense, +800 $.", fx: { aim: 8, rep: 8, sense: 6, money: 800 } },
  { id: "org_family", name: "Famille Sponsor / Org", chance: 1.5, rarity: "mythic", desc: "Parents dirigeants d'une org esport. +1 800 $, +10 Rep, +5 Mental.", fx: { money: 1800, rep: 10, mental: 5 } },
  { id: "t1_coach_son", name: "Fils de Coach Tier 1", chance: 3, rarity: "legendary", desc: "Élevé aux anti-strats. +10 Sense, +6 Mental, +5 Rep.", fx: { sense: 10, mental: 6, rep: 5 } },
  { id: "cs16_lineage", name: "Lignée d'un Ancien CS 1.6", chance: 3, rarity: "legendary", desc: "Héritage pure mécanique old-school. +9 Aim, +7 Sense.", fx: { aim: 9, sense: 7 } },
  { id: "pro_son", name: "Fils d'ancien joueur pro", chance: 4, rarity: "legendary", desc: "Mentor légendaire. +8 Sense, +8 Rep, +4 Mental.", fx: { sense: 8, rep: 8, mental: 4 } },
  { id: "sport_fam", name: "Famille Compétitive (Sport)", chance: 6, rarity: "epic", desc: "Discipline athlétique de haut niveau. +7 Mental, +6 Énergie, +3 Aim.", fx: { mental: 7, energy: 6, aim: 3 } },
  { id: "caster_son", name: "Fils de Manager / Caster", chance: 6, rarity: "epic", desc: "Réseau solide sur la scène. +9 Rep, +4 Sense, +400 $.", fx: { rep: 9, sense: 4, money: 400 } },
  { id: "semipro_son", name: "Fils de joueur semi-pro", chance: 9, rarity: "epic", desc: "Éducation esport solide. +5 Aim, +5 Sense.", fx: { aim: 5, sense: 5 } },
  { id: "lvl10_son", name: "Fils de Faceit Lvl 10 (3k Elo)", chance: 15, rarity: "rare", desc: "Bonne culture du jeu. +4 Aim, +4 Mental.", fx: { aim: 4, mental: 4 } },
  { id: "gamer_fam", name: "Famille gamer casual", chance: 24, rarity: "common", desc: "Parents compréhensifs. +3 Mental, +2 Rep.", fx: { mental: 3, rep: 2 } },
  { id: "neutral_fam", name: "Parents neutres", chance: 32, rarity: "common", desc: "Aucun bonus ni malus. Tout reste à prouver.", fx: {} },
  { id: "anti_game", name: "Famille anti-jeux vidéo", chance: 16, rarity: "common", desc: "-3 Mental au départ mais grosse rage de vaincre.", fx: { mental: -3, aim: 3 } }
];

export const STARTING_TRAITS: TraitDef[] = [
  { id: "bio_aimbot", name: "Aimbot Biologique", rarity: "secret", chance: 0.3, desc: "Réflexes surhumains. +14 Aim, +5 Sense.", fx: { aim: 14, sense: 5 } },
  { id: "gaben_blessing", name: "Bénédiction de Gaben", rarity: "secret", chance: 0.4, desc: "Chance insolente. +1 000 $, +6 Mental, +6 Rep.", fx: { money: 1000, mental: 6, rep: 6 } },
  { id: "server_chosen", name: "Élu du Serveur", rarity: "mythic", chance: 1.5, desc: "Tout réussit dans les rounds clés. +8 Aim, +8 Sense, +6 Mental.", fx: { aim: 8, sense: 8, mental: 6 } },
  { id: "shadow_brain", name: "Cerveau de l'Ombre", rarity: "mythic", chance: 1.5, desc: "Lecture de jeu niveau IGL Major. +12 Sense, +6 Mental.", fx: { sense: 12, mental: 6 } },
  { id: "rich_family", name: "Famille riche", rarity: "mythic", chance: 2, desc: "+3 500 $ au départ et +300 $/mois (hors skip).", fx: { money: 3500 } },
  { id: "awp_demon", name: "Démon de l'AWP", rarity: "legendary", chance: 3, desc: "Précision chirurgicale. +9 Aim, +4 Mental.", fx: { aim: 9, mental: 4 } },
  { id: "lan_beast", name: "Bête de LAN", rarity: "legendary", chance: 3, desc: "Se transcende devant la foule. +8 Mental, +6 Rep, +3 Aim.", fx: { mental: 8, rep: 6, aim: 3 } },
  { id: "cs16_vet", name: "Vieux Briscard de 1.6", rarity: "legendary", chance: 3, desc: "Anticipation et calme légendaires. +7 Sense, +7 Mental.", fx: { sense: 7, mental: 7 } },
  { id: "champ_genes", name: "Génétique de champion", rarity: "legendary", chance: 5, desc: "+6 Aim, +6 Sense, +5 Mental.", fx: { aim: 6, sense: 6, mental: 5 } },
  { id: "headshot_hunter", name: "Chasseur de Headshots", rarity: "epic", chance: 5, desc: "Taux HS absurde. +8 Aim, +2 Rep.", fx: { aim: 8, rep: 2 } },
  { id: "natural_leader", name: "Leader Naturel", rarity: "epic", chance: 5, desc: "Cohésion d'équipe boostée. +6 Sense, +5 Mental, +4 Rep.", fx: { sense: 6, mental: 5, rep: 4 } },
  { id: "tireless_grinder", name: "Grindeur Infatigable", rarity: "epic", chance: 6, desc: "Récupération rapide. +10 Énergie, +4 Mental.", fx: { energy: 10, mental: 4 } },
  { id: "micro_aim", name: "Aim de Mouche", rarity: "epic", chance: 5, desc: "Micro-ajustements parfaits. +7 Aim, +2 Sense.", fx: { aim: 7, sense: 2 } },
  { id: "prodigy", name: "Prodige mécanique", rarity: "epic", chance: 8, desc: "+7 Aim et progression Aim accélérée.", fx: { aim: 7 } },
  { id: "clutch_king", name: "Roi du clutch", rarity: "epic", chance: 8, desc: "+6 Mental et +6% en rounds clés.", fx: { mental: 6 } },
  { id: "lan_ice", name: "Sang-froid LAN", rarity: "epic", chance: 7, desc: "+6 Mental, imperturbable devant le public.", fx: { mental: 6 } },
  { id: "pistol_demon", name: "Maître des pistols", rarity: "rare", chance: 12, desc: "+4 Aim & +3 Sense.", fx: { aim: 4, sense: 3 } },
  { id: "brain", name: "Cerveau tactique", rarity: "rare", chance: 12, desc: "+6 Game Sense.", fx: { sense: 6 } },
  { id: "streamer", name: "Streameur né", rarity: "rare", chance: 11, desc: "+10 Réputation & collabs boostées.", fx: { rep: 10 } },
  { id: "night_owl", name: "Joueur nocturne", rarity: "common", chance: 13, desc: "+3 Aim, mais -6 Énergie initiale.", fx: { aim: 3, energy: -6 } },
  { id: "good_reflex", name: "Bons réflexes", rarity: "common", chance: 13, desc: "+3 Aim & +2 Mental.", fx: { aim: 3, mental: 2 } },
  { id: "broken_pc", name: "PC en sueur (60 FPS)", rarity: "common", chance: 9, desc: "-4 Aim au départ, mais gros mental (+5).", fx: { aim: -4, mental: 5 } }
];

export const CREATOR_ROLES: CreatorRoleDef[] = [
  { id: "AWPer", name: "AWPer", desc: "Sniper star, décisif sur les premiers kills et les holds.", bonusText: "Aim +6 • Mental +3", bonus: { aim: 6, mental: 3 } },
  { id: "Entry", name: "Entry Fragger", desc: "Ouvre les sites en premier. Gros risques, gros highlights.", bonusText: "Aim +7 • Rep +3", bonus: { aim: 7, rep: 3 } },
  { id: "IGL", name: "IGL (Leader)", desc: "Cerveau tactique. Calls, anti-strats et leadership.", bonusText: "Sense +8 • Mental +4", bonus: { sense: 8, mental: 4 } },
  { id: "Lurker", name: "Lurker", desc: "Maître du timing et des 1v2 impossibles dans le dos.", bonusText: "Sense +6 • Aim +4", bonus: { sense: 6, aim: 4 } },
  { id: "Support", name: "Support", desc: "Smokes pixel-perfect, flashs pour la team et sang-froid.", bonusText: "Sense +6 • Mental +6", bonus: { sense: 6, mental: 6 } },
  { id: "Coach", name: "Coach (HoF)", desc: "Rôle secret débloqué après 1 carrière au Hall of Fame !", bonusText: "Sense +12 • Mental +8 • Rep +6", bonus: { sense: 12, mental: 8, rep: 6 }, requiresHoF: true }
];

function weightedPick<T extends { chance: number }>(items: readonly T[]): T {
  const total = items.reduce((acc, x) => acc + x.chance, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.chance;
    if (r <= 0) return item;
  }
  return items[items.length - 1]!;
}

export function rollFamilyOrigin(): FamilyOriginDef {
  return weightedPick(FAMILY_ORIGINS);
}

export function rollStartingTrait(excludeIds: string[] = []): TraitDef {
  const pool = STARTING_TRAITS.filter((t) => !excludeIds.includes(t.id));
  return weightedPick(pool.length ? pool : STARTING_TRAITS);
}

export function getPrestigePoints(): number {
  try {
    const raw = localStorage.getItem("cs2_life_sim_prestige_pts") ?? localStorage.getItem("cs2_life_sim_prestige");
    return Math.max(0, parseInt(raw ?? "0", 10) || 0);
  } catch {
    return 0;
  }
}

export function spendPrestigePoints(cost: number): boolean {
  const cur = getPrestigePoints();
  if (cur < cost) return false;
  try { localStorage.setItem("cs2_life_sim_prestige_pts", String(cur - cost)); } catch { /* ignore */ }
  return true;
}

export function hasHoFCompletion(): boolean {
  try {
    const raw = localStorage.getItem("cs2_life_sim_hof");
    if (!raw) return false;
    const arr = JSON.parse(raw) as unknown[];
    return Array.isArray(arr) && arr.length > 0;
  } catch {
    return false;
  }
}
