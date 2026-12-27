import type { LangCode, RoleId } from "../types/game";
import type { LiveScoreboardRow } from "./matchRoomV4Engine";
import { getLossBonusAmount } from "./matchEconAndHardeningEngine";

export type WeaponLoadoutId = "rifle" | "awp" | "smg" | "deagle" | "pistol" | "hero_drop";

export interface WeaponLoadoutDef {
  id: WeaponLoadoutId;
  icon: string;
  minCash: number;
  bonusPct: number;
  killTag: string;
  label: Record<LangCode, string>;
  pistolAllowed: boolean;
}

export const WEAPON_LOADOUTS: ReadonlyArray<WeaponLoadoutDef> = [
  {
    id: "rifle",
    icon: "🔫",
    minCash: 2900,
    bonusPct: 2,
    killTag: "AK-47/M4",
    pistolAllowed: false,
    label: { fr: "AK/M4", en: "AK/M4", es: "AK/M4", pt: "AK/M4", ru: "AK/M4", de: "AK/M4" }
  },
  {
    id: "awp",
    icon: "🔭",
    minCash: 4750,
    bonusPct: 4,
    killTag: "AWP",
    pistolAllowed: false,
    label: { fr: "AWP", en: "AWP", es: "AWP", pt: "AWP", ru: "AWP", de: "AWP" }
  },
  {
    id: "smg",
    icon: "💨",
    minCash: 1650,
    bonusPct: 1,
    killTag: "MP9/MAC-10",
    pistolAllowed: false,
    label: { fr: "MP9/MAC-10", en: "MP9/MAC-10", es: "MP9/MAC-10", pt: "MP9/MAC-10", ru: "MP9/MAC-10", de: "MP9/MAC-10" }
  },
  {
    id: "deagle",
    icon: "🎯",
    minCash: 700,
    bonusPct: 0,
    killTag: "Deagle",
    pistolAllowed: false,
    label: { fr: "Deagle", en: "Deagle", es: "Deagle", pt: "Deagle", ru: "Deagle", de: "Deagle" }
  },
  {
    id: "pistol",
    icon: "🪙",
    minCash: 0,
    bonusPct: -2,
    killTag: "USP/Glock",
    pistolAllowed: true,
    label: { fr: "Eco Pistol", en: "Eco Pistol", es: "Eco Pistola", pt: "Eco Pistola", ru: "Эко Пистолет", de: "Eco-Pistole" }
  },
  {
    id: "hero_drop",
    icon: "🤝",
    minCash: 3700,
    bonusPct: 3,
    killTag: "P250 (Drop)",
    pistolAllowed: false,
    label: {
      fr: "Drop Rifle",
      en: "Drop Rifle",
      es: "Drop Rifle",
      pt: "Drop Rifle",
      ru: "Дроп винтовки",
      de: "Rifle droppen"
    }
  }
];

export function getWeaponBonusForRole(weaponId: WeaponLoadoutId, role: RoleId): number {
  const def = WEAPON_LOADOUTS.find((w) => w.id === weaponId);
  if (!def) return 0;
  let bonus = def.bonusPct;
  if (weaponId === "awp" && role === "AWPer") bonus += 2;
  if (weaponId === "smg" && role === "Entry") bonus += 1;
  if (weaponId === "hero_drop" && role === "Support") bonus += 2;
  return bonus;
}

export type UtilityKitId = "none" | "smoke" | "flash" | "molotov" | "defuse_kit";

export interface UtilityKitDef {
  id: UtilityKitId;
  icon: string;
  cost: number;
  ctBonus: number;
  tBonus: number;
  ctOnly?: boolean;
  killTag: string;
  sfx: "smoke" | "flash" | null;
  label: Record<LangCode, string>;
}

/** Tunable buy-phase utility loadout constants (zero external assets). */
export const UTILITY_KITS: ReadonlyArray<UtilityKitDef> = [
  {
    id: "none",
    icon: "—",
    cost: 0,
    ctBonus: 0,
    tBonus: 0,
    killTag: "",
    sfx: null,
    label: { fr: "Aucune", en: "None", es: "Ninguna", pt: "Nenhuma", ru: "Нет", de: "Keine" }
  },
  {
    id: "smoke",
    icon: "💨",
    cost: 300,
    ctBonus: 2,
    tBonus: 2,
    killTag: "Smoke",
    sfx: "smoke",
    label: { fr: "Smoke", en: "Smoke", es: "Humo", pt: "Smoke", ru: "Смок", de: "Smoke" }
  },
  {
    id: "flash",
    icon: "✨",
    cost: 200,
    ctBonus: 1,
    tBonus: 2,
    killTag: "Flash",
    sfx: "flash",
    label: { fr: "Flash", en: "Flash", es: "Flash", pt: "Flash", ru: "Флеш", de: "Flash" }
  },
  {
    id: "molotov",
    icon: "🔥",
    cost: 400,
    ctBonus: 3,
    tBonus: 2,
    killTag: "Molotov",
    sfx: "smoke",
    label: { fr: "Molotov", en: "Molotov", es: "Molotov", pt: "Molotov", ru: "Молотов", de: "Molotow" }
  },
  {
    id: "defuse_kit",
    icon: "🧰",
    cost: 400,
    ctBonus: 3,
    tBonus: 0,
    ctOnly: true,
    killTag: "Defuse Kit",
    sfx: null,
    label: { fr: "Kit désamorçage", en: "Defuse Kit", es: "Kit desactivación", pt: "Kit desarme", ru: "Набор сапёра", de: "Entschärfungskit" }
  }
];

export function getUtilityBonusForSide(id: UtilityKitId, side: "CT" | "T"): number {
  const def = UTILITY_KITS.find((u) => u.id === id);
  if (!def) return 0;
  if (def.ctOnly && side !== "CT") return 0;
  return side === "CT" ? def.ctBonus : def.tBonus;
}

export function resolveEffectiveUtility(
  id: UtilityKitId,
  side: "CT" | "T",
  teamCash: number,
  isPistolRound: boolean
): UtilityKitDef {
  const fallback = UTILITY_KITS[0]!;
  if (isPistolRound || id === "none") return fallback;
  const def = UTILITY_KITS.find((u) => u.id === id);
  if (!def) return fallback;
  if (def.ctOnly && side !== "CT") return fallback;
  if (!Number.isFinite(teamCash) || teamCash < def.cost) return fallback;
  return def;
}

export interface EnemyEconomyRead {
  tier: "full" | "force" | "eco";
  cash: number;
  lossBonus: number;
  color: string;
  label: Record<LangCode, string>;
}

export function estimateEnemyEconomy(enemyCash: number, enemyLossStreak: number): EnemyEconomyRead {
  const cash = Math.max(0, Math.min(16000, Math.round(enemyCash)));
  const lossBonus = getLossBonusAmount(enemyLossStreak);
  if (cash >= 3800) {
    return {
      tier: "full",
      cash,
      lossBonus,
      color: "var(--red)",
      label: {
        fr: "Full Buy",
        en: "Full Buy",
        es: "Full Buy",
        pt: "Full Buy",
        ru: "Фулл-бай",
        de: "Full Buy"
      }
    };
  }
  if (cash >= 1900) {
    return {
      tier: "force",
      cash,
      lossBonus,
      color: "var(--gold)",
      label: {
        fr: "Force Buy",
        en: "Force Buy",
        es: "Force Buy",
        pt: "Force Buy",
        ru: "Форс-бай",
        de: "Force Buy"
      }
    };
  }
  return {
    tier: "eco",
    cash,
    lossBonus,
    color: "var(--green)",
    label: {
      fr: "Eco",
      en: "Eco",
      es: "Eco",
      pt: "Eco",
      ru: "Эко",
      de: "Eco"
    }
  };
}

export function stepEnemyEconomy(enemyCash: number, enemyLossStreak: number, enemyWon: boolean): { cash: number; lossStreak: number } {
  const spend = enemyCash >= 3800 ? 3900 : enemyCash >= 1900 ? 2000 : 250;
  const nextLoss = enemyWon ? 0 : Math.min(4, enemyLossStreak + 1);
  const reward = enemyWon ? 3250 : getLossBonusAmount(nextLoss);
  return {
    cash: Math.min(16000, Math.max(0, enemyCash - spend) + reward),
    lossStreak: nextLoss
  };
}

export interface KillfeedLine {
  id: string;
  round: number;
  killer: string;
  victim: string;
  weapon: string;
  hs: boolean;
  allyKill: boolean;
  youInvolved: boolean;
}

export function buildRoundKillfeed(
  board: ReadonlyArray<LiveScoreboardRow>,
  wonRound: boolean,
  roundNum: number,
  weaponId: WeaponLoadoutId,
  rng: () => number
): KillfeedLine[] {
  const allies = board.filter((p) => p.isAlly);
  const opps = board.filter((p) => !p.isAlly);
  if (allies.length === 0 || opps.length === 0) return [];
  const you = allies.find((p) => p.isYou) ?? allies[0]!;
  const wDef = WEAPON_LOADOUTS.find((w) => w.id === weaponId);
  const enemyWeapon = rng() < 0.25 ? "AWP" : rng() < 0.7 ? "AK-47/M4" : "Deagle";
  const count = 2 + Math.floor(rng() * 3); // 2..4 crisp events per round
  const out: KillfeedLine[] = [];
  for (let i = 0; i < count; i++) {
    const allyKill = wonRound ? i < count - (rng() < 0.45 ? 1 : 0) : i === 0 && rng() < 0.55;
    const killer = allyKill
      ? (i === 0 && rng() < 0.65 ? you : allies[Math.floor(rng() * allies.length)]!)
      : opps[Math.floor(rng() * opps.length)]!;
    const victim = allyKill
      ? opps[Math.floor(rng() * opps.length)]!
      : (i === count - 1 && !wonRound && rng() < 0.4 ? you : allies[Math.floor(rng() * allies.length)]!);
    const weapon = allyKill
      ? (killer.isYou ? (wDef?.killTag ?? "AK-47/M4") : (killer.role === "AWPer" ? "AWP" : "AK-47/M4"))
      : enemyWeapon;
    const hs = weapon !== "AWP" && rng() < 0.54;
    out.push({
      id: `kf-${roundNum}-${i}`,
      round: roundNum,
      killer: `${killer.flag} ${killer.name}`,
      victim: `${victim.flag} ${victim.name}`,
      weapon,
      hs,
      allyKill,
      youInvolved: Boolean(killer.isYou || victim.isYou)
    });
  }
  return out;
}
