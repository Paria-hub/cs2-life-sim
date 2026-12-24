import { clamp } from "./utils";
import type { PlayerState } from "../types/game";

export type SkinWear = "FN" | "MW" | "FT" | "WW" | "BS";

export function getWearFromFloat(f: number): SkinWear {
  if (f < 0.07) return "FN";
  if (f < 0.15) return "MW";
  if (f < 0.38) return "FT";
  if (f < 0.45) return "WW";
  return "BS";
}

export function rollSkinMetadata(baseValue: number, allowStatTrak = true): {
  float: number;
  wear: SkinWear;
  statTrak: boolean;
  kills: number;
  finalValue: number;
} {
  const float = Number((Math.random() * 0.85).toFixed(4));
  const wear = getWearFromFloat(float);
  const statTrak = allowStatTrak && Math.random() < 0.1;
  const wearMult = wear === "FN" ? 1.35 : wear === "MW" ? 1.12 : wear === "FT" ? 1.0 : wear === "WW" ? 0.85 : 0.72;
  const stMult = statTrak ? 1.45 : 1.0;
  const finalValue = Math.max(0.1, Math.round(baseValue * wearMult * stMult * 100) / 100);
  return { float, wear, statTrak, kills: 0, finalValue };
}

export function executeTradeUpContract(
  state: PlayerState,
  skinIds: string[]
): { ok: boolean; next: PlayerState; resultName?: string; resultValue?: number; reason?: string } {
  const uniqueIds = Array.from(new Set(skinIds));
  if (uniqueIds.length !== 10) return { ok: false, next: state, reason: "Sélectionne exactement 10 skins." };

  const picked = state.skins.filter((s) => uniqueIds.includes(s.id));
  if (picked.length !== 10) return { ok: false, next: state, reason: "Skins introuvables." };

  const rarity = picked[0]?.rarity;
  if (!rarity || (rarity !== "blue" && rarity !== "purple")) {
    return { ok: false, next: state, reason: "Trade-Up possible uniquement avec 10 skins Bleus ou 10 Violets." };
  }
  if (!picked.every((s) => s.rarity === rarity)) {
    return { ok: false, next: state, reason: "Tous les 10 skins doivent avoir la même rareté." };
  }

  const nextRarity = rarity === "blue" ? "purple" : "red";
  const inputTotal = picked.reduce((sum, s) => sum + s.value, 0);
  // Anti-exploit: output value strictly bounded below total 10-skin input cost (0.45x - 0.85x)
  const outMult = 0.45 + Math.random() * 0.4;
  const rawOutValue = clamp(Math.round(inputTotal * outMult * 100) / 100, 1.5, rarity === "blue" ? 28 : 140);
  const float = Number((Math.random() * 0.45).toFixed(4));
  const wear = getWearFromFloat(float);
  const resultName = nextRarity === "purple" ? "AK-47 | Ice Coaled (Trade-Up)" : "AWP | Asiimov (Trade-Up)";

  const remaining = state.skins.filter((s) => !uniqueIds.includes(s.id));
  const nextLoadout = state.equippedLoadout
    ? {
        knifeId: state.equippedLoadout.knifeId && uniqueIds.includes(state.equippedLoadout.knifeId) ? undefined : state.equippedLoadout.knifeId,
        glovesId: state.equippedLoadout.glovesId && uniqueIds.includes(state.equippedLoadout.glovesId) ? undefined : state.equippedLoadout.glovesId,
        rifleId: state.equippedLoadout.rifleId && uniqueIds.includes(state.equippedLoadout.rifleId) ? undefined : state.equippedLoadout.rifleId,
        awpId: state.equippedLoadout.awpId && uniqueIds.includes(state.equippedLoadout.awpId) ? undefined : state.equippedLoadout.awpId
      }
    : undefined;
  const newSkin = {
    id: `tu_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    name: resultName,
    rarity: nextRarity,
    value: rawOutValue,
    float,
    wear,
    statTrak: false,
    kills: 0
  };

  return {
    ok: true,
    resultName,
    resultValue: rawOutValue,
    next: {
      ...state,
      skins: [newSkin, ...remaining],
      equippedLoadout: nextLoadout
    }
  };
}

export function equipLoadoutSkin(
  state: PlayerState,
  slot: "knifeId" | "glovesId" | "rifleId" | "awpId",
  skinId: string
): PlayerState {
  if (!state.skins.some((s) => s.id === skinId)) return state;
  return {
    ...state,
    equippedLoadout: {
      ...(state.equippedLoadout ?? {}),
      [slot]: skinId
    }
  };
}
