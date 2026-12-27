import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { getWearFromFloat, type SkinWear } from "./skinsEngine";
import { clamp, formatMoney } from "./utils";

export type AdminRarity = "blue" | "purple" | "red" | "gold";
export type AdminLoadoutSlot = "none" | "knifeId" | "glovesId" | "rifleId" | "awpId";

export interface AdminSkinPreset {
  id: string;
  name: string;
  rarity: AdminRarity;
  value: number;
  slot: Exclude<AdminLoadoutSlot, "none">;
}

export const ADMIN_MAX_SKINS = 60;
export const ADMIN_MAX_SPINS = 200; // Matches saveManager normalizeLegacySave cap

export const ADMIN_SKIN_PRESETS: AdminSkinPreset[] = [
  { id: "bfk_emerald", name: "★ Butterfly Knife | Emerald", rarity: "gold", value: 2400, slot: "knifeId" },
  { id: "kara_doppler", name: "★ Karambit | Doppler", rarity: "gold", value: 1650, slot: "knifeId" },
  { id: "kara_ch", name: "★ Karambit | Case Hardened", rarity: "gold", value: 3200, slot: "knifeId" },
  { id: "m9_lore", name: "★ M9 Bayonet | Lore", rarity: "gold", value: 1450, slot: "knifeId" },
  { id: "skel_fade", name: "★ Skeleton Knife | Fade", rarity: "gold", value: 1100, slot: "knifeId" },
  { id: "kukri_fade", name: "★ Kukri Knife | Fade", rarity: "gold", value: 880, slot: "knifeId" },
  { id: "gloves_vice", name: "★ Sport Gloves | Vice", rarity: "gold", value: 1950, slot: "glovesId" },
  { id: "gloves_king", name: "★ Driver Gloves | King Snake", rarity: "gold", value: 1200, slot: "glovesId" },
  { id: "gloves_nocts", name: "★ Sport Gloves | Nocts", rarity: "gold", value: 680, slot: "glovesId" },
  { id: "awp_dlore", name: "AWP | Dragon Lore (Souvenir)", rarity: "gold", value: 12500, slot: "awpId" },
  { id: "awp_hydra", name: "AWP | Desert Hydra (Souvenir)", rarity: "red", value: 1800, slot: "awpId" },
  { id: "awp_asiimov", name: "AWP | Asiimov", rarity: "red", value: 145, slot: "awpId" },
  { id: "awp_chrome", name: "AWP | Chrome Cannon", rarity: "red", value: 75, slot: "awpId" },
  { id: "ak_arab", name: "AK-47 | Gold Arabesque (Souvenir)", rarity: "gold", value: 3200, slot: "rifleId" },
  { id: "ak_fire", name: "AK-47 | Fire Serpent", rarity: "red", value: 950, slot: "rifleId" },
  { id: "ak_vulcan", name: "AK-47 | Vulcan", rarity: "red", value: 240, slot: "rifleId" },
  { id: "ak_inherit", name: "AK-47 | Inheritance", rarity: "red", value: 95, slot: "rifleId" },
  { id: "m4a1_print", name: "M4A1-S | Printstream", rarity: "red", value: 220, slot: "rifleId" },
  { id: "m4a4_temukau", name: "M4A4 | Temukau", rarity: "red", value: 65, slot: "rifleId" },
  { id: "usp_print", name: "USP-S | Printstream", rarity: "red", value: 95, slot: "rifleId" },
  { id: "deagle_blaze", name: "Desert Eagle | Blaze", rarity: "purple", value: 640, slot: "rifleId" },
  { id: "deagle_print", name: "Desert Eagle | Printstream", rarity: "red", value: 82, slot: "rifleId" },
  { id: "glock_fade", name: "Glock-18 | Fade", rarity: "purple", value: 1400, slot: "rifleId" },
  { id: "ak_redline", name: "AK-47 | Redline", rarity: "purple", value: 24, slot: "rifleId" },
  { id: "awp_atheris", name: "AWP | Atheris", rarity: "purple", value: 12, slot: "awpId" },
  { id: "glock_winter", name: "Glock-18 | Winterized", rarity: "blue", value: 1.5, slot: "rifleId" }
];

const WEAR_DEFAULT_FLOAT: Record<SkinWear, number> = {
  FN: 0.015,
  MW: 0.095,
  FT: 0.22,
  WW: 0.41,
  BS: 0.62
};

function sanitizeSkinName(raw: string): string {
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 64);
  return cleaned;
}

function makeAdminSkinId(): string {
  return `adm_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

export function adminSetSpins(
  state: PlayerState,
  target: number,
  lang: LangCode = "fr"
): { next: PlayerState; label: string } {
  const safe = Number.isFinite(target) ? clamp(Math.round(target), 0, ADMIN_MAX_SPINS) : (state.souvenirTokens ?? 0);
  return {
    next: { ...state, souvenirTokens: safe },
    label: pickLang(lang, {
      fr: `Spins / Jetons → ${safe}`,
      en: `Spins / Tokens → ${safe}`,
      es: `Spins / Fichas → ${safe}`,
      pt: `Spins / Tokens → ${safe}`,
      ru: `Спины / Жетоны → ${safe}`,
      de: `Spins / Tokens → ${safe}`
    })
  };
}

export function adminGrantSpins(
  state: PlayerState,
  delta: number,
  lang: LangCode = "fr"
): { next: PlayerState; label: string } {
  const cur = state.souvenirTokens ?? 0;
  const safeDelta = Number.isFinite(delta) ? Math.round(delta) : 0;
  const nextVal = clamp(cur + safeDelta, 0, ADMIN_MAX_SPINS);
  const sign = safeDelta >= 0 ? `+${safeDelta}` : `${safeDelta}`;
  return {
    next: { ...state, souvenirTokens: nextVal },
    label: pickLang(lang, {
      fr: `${sign} Spins / Jetons (${nextVal})`,
      en: `${sign} Spins / Tokens (${nextVal})`,
      es: `${sign} Spins / Fichas (${nextVal})`,
      pt: `${sign} Spins / Tokens (${nextVal})`,
      ru: `${sign} Спинов / Жетонов (${nextVal})`,
      de: `${sign} Spins / Tokens (${nextVal})`
    })
  };
}

export interface CustomSkinInput {
  name: string;
  rarity: AdminRarity;
  value: number;
  wear?: SkinWear;
  float?: number;
  statTrak?: boolean;
  equipSlot?: AdminLoadoutSlot;
}

export function adminGrantCustomSkin(
  state: PlayerState,
  input: CustomSkinInput,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; label: string; skin?: PlayerState["skins"][number] } {
  const name = sanitizeSkinName(input.name);
  if (name.length < 2) {
    return {
      ok: false,
      next: state,
      label: pickLang(lang, {
        fr: "Nom de skin trop court (min. 2 caractères).",
        en: "Skin name too short (min. 2 chars).",
        es: "Nombre demasiado corto (mín. 2 car.).",
        pt: "Nome curto demais (mín. 2 car.).",
        ru: "Имя скина слишком короткое (мин. 2 симв.).",
        de: "Skin-Name zu kurz (mind. 2 Zeichen)."
      })
    };
  }
  const safeWear: SkinWear = input.wear ?? "FN";
  const rawFloat = Number.isFinite(input.float) ? clamp(Number(input.float), 0, 0.9999) : WEAR_DEFAULT_FLOAT[safeWear];
  const float = Number(rawFloat.toFixed(4));
  const wear: SkinWear = Number.isFinite(input.float) ? getWearFromFloat(float) : safeWear;
  const safeValue = Number.isFinite(input.value) ? clamp(Math.round(input.value * 100) / 100, 0.05, 50_000) : 10;
  const skin = {
    id: makeAdminSkinId(),
    name,
    rarity: input.rarity,
    value: safeValue,
    float,
    wear,
    statTrak: Boolean(input.statTrak),
    kills: 0
  };
  const nextSkins = [skin, ...state.skins].slice(0, ADMIN_MAX_SKINS);
  const keepIds = new Set(nextSkins.map((s) => s.id));
  const prevLoadout = state.equippedLoadout ?? {};
  const nextLoadout: NonNullable<PlayerState["equippedLoadout"]> = {
    knifeId: prevLoadout.knifeId && keepIds.has(prevLoadout.knifeId) ? prevLoadout.knifeId : undefined,
    glovesId: prevLoadout.glovesId && keepIds.has(prevLoadout.glovesId) ? prevLoadout.glovesId : undefined,
    rifleId: prevLoadout.rifleId && keepIds.has(prevLoadout.rifleId) ? prevLoadout.rifleId : undefined,
    awpId: prevLoadout.awpId && keepIds.has(prevLoadout.awpId) ? prevLoadout.awpId : undefined
  };
  if (input.equipSlot && input.equipSlot !== "none") {
    nextLoadout[input.equipSlot] = skin.id;
  }
  return {
    ok: true,
    skin,
    next: {
      ...state,
      skins: nextSkins,
      equippedLoadout: nextLoadout
    },
    label: pickLang(lang, {
      fr: `+Skin : ${skin.statTrak ? "StatTrak™ " : ""}${skin.name} (${wear}, ${formatMoney(skin.value, lang)})`,
      en: `+Skin: ${skin.statTrak ? "StatTrak™ " : ""}${skin.name} (${wear}, ${formatMoney(skin.value, lang)})`,
      es: `+Skin: ${skin.statTrak ? "StatTrak™ " : ""}${skin.name} (${wear}, ${formatMoney(skin.value, lang)})`,
      pt: `+Skin: ${skin.statTrak ? "StatTrak™ " : ""}${skin.name} (${wear}, ${formatMoney(skin.value, lang)})`,
      ru: `+Скин: ${skin.statTrak ? "StatTrak™ " : ""}${skin.name} (${wear}, ${formatMoney(skin.value, lang)})`,
      de: `+Skin: ${skin.statTrak ? "StatTrak™ " : ""}${skin.name} (${wear}, ${formatMoney(skin.value, lang)})`
    })
  };
}

export function adminRollFreeSpin(
  state: PlayerState,
  mode: "any" | "red" | "gold",
  lang: LangCode = "fr",
  rng: () => number = Math.random
): { next: PlayerState; label: string; skin: PlayerState["skins"][number] } {
  const pool =
    mode === "gold"
      ? ADMIN_SKIN_PRESETS.filter((p) => p.rarity === "gold")
      : mode === "red"
        ? ADMIN_SKIN_PRESETS.filter((p) => p.rarity === "red")
        : ADMIN_SKIN_PRESETS;
  const pickIdx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  const chosen = pool[pickIdx] ?? ADMIN_SKIN_PRESETS[0]!;
  const float = Number((rng() * 0.45).toFixed(4));
  const wear = getWearFromFloat(float);
  const statTrak = rng() < 0.25;
  const mult = (wear === "FN" ? 1.35 : wear === "MW" ? 1.12 : wear === "FT" ? 1 : 0.85) * (statTrak ? 1.45 : 1);
  const finalVal = clamp(Math.round(chosen.value * mult * 100) / 100, 0.5, 50_000);
  const res = adminGrantCustomSkin(
    state,
    {
      name: chosen.name,
      rarity: chosen.rarity,
      value: finalVal,
      float,
      wear,
      statTrak,
      equipSlot: chosen.rarity === "gold" ? chosen.slot : "none"
    },
    lang
  );
  return {
    next: res.next,
    skin: res.skin!,
    label: pickLang(lang, {
      fr: `🎲 Spin gratuit → ${statTrak ? "StatTrak™ " : ""}${chosen.name} (${wear}, ${formatMoney(finalVal, lang)})`,
      en: `🎲 Free spin → ${statTrak ? "StatTrak™ " : ""}${chosen.name} (${wear}, ${formatMoney(finalVal, lang)})`,
      es: `🎲 Spin gratis → ${statTrak ? "StatTrak™ " : ""}${chosen.name} (${wear}, ${formatMoney(finalVal, lang)})`,
      pt: `🎲 Spin grátis → ${statTrak ? "StatTrak™ " : ""}${chosen.name} (${wear}, ${formatMoney(finalVal, lang)})`,
      ru: `🎲 Беспл. спин → ${statTrak ? "StatTrak™ " : ""}${chosen.name} (${wear}, ${formatMoney(finalVal, lang)})`,
      de: `🎲 Gratis-Spin → ${statTrak ? "StatTrak™ " : ""}${chosen.name} (${wear}, ${formatMoney(finalVal, lang)})`
    })
  };
}

export function adminRemoveSkin(state: PlayerState, skinId: string): PlayerState {
  const nextSkins = state.skins.filter((s) => s.id !== skinId);
  const lo = state.equippedLoadout;
  const nextLoadout = lo
    ? {
        knifeId: lo.knifeId === skinId ? undefined : lo.knifeId,
        glovesId: lo.glovesId === skinId ? undefined : lo.glovesId,
        rifleId: lo.rifleId === skinId ? undefined : lo.rifleId,
        awpId: lo.awpId === skinId ? undefined : lo.awpId
      }
    : undefined;
  return { ...state, skins: nextSkins, equippedLoadout: nextLoadout };
}

export function adminClearSkins(state: PlayerState): PlayerState {
  return { ...state, skins: [], equippedLoadout: {} };
}

export function adminSetStatValue(
  state: PlayerState,
  statKey: keyof PlayerState["stats"],
  value: number
): PlayerState {
  if (!Number.isFinite(value)) return state;
  return {
    ...state,
    stats: {
      ...state.stats,
      [statKey]: clamp(Math.round(value), 0, 100)
    }
  };
}

export function adminSetAllStats(state: PlayerState, value: number): PlayerState {
  const safe = clamp(Math.round(Number.isFinite(value) ? value : 85), 0, 100);
  return {
    ...state,
    stats: {
      ...state.stats,
      aim: safe,
      sense: safe,
      mental: safe,
      clutch: safe,
      energy: clamp(Math.max(state.stats.energy, safe), 0, 100),
      health: clamp(Math.max(state.stats.health, safe), 0, 100),
      form: safe,
      rep: safe
    }
  };
}

export function adminApplyResourcePatch(
  state: PlayerState,
  patch: Partial<{
    money: number;
    orgBudget: number;
    elo: number;
    ap: number;
    drinks: number;
    fans: number;
    ytSubs: number;
    twitchSubs: number;
    pracLevel: number;
    tiltLevel: number;
    suspicion: number;
    attitudeScore: number;
  }>
): PlayerState {
  const next: PlayerState = { ...state };
  if (patch.money !== undefined && Number.isFinite(patch.money)) {
    const newMoney = clamp(Math.round(patch.money * 100) / 100, 0, 100_000_000);
    const diff = newMoney - state.money;
    next.money = newMoney;
    if (diff > 0) next.totalEarned = Math.round((state.totalEarned + diff) * 100) / 100;
  }
  if (patch.orgBudget !== undefined && Number.isFinite(patch.orgBudget)) {
    next.orgBudget = clamp(Math.round(patch.orgBudget), 0, 50_000_000);
  }
  if (patch.elo !== undefined && Number.isFinite(patch.elo)) {
    next.elo = clamp(Math.round(patch.elo), 100, 5000);
  }
  if (patch.ap !== undefined && Number.isFinite(patch.ap)) {
    next.ap = clamp(Math.round(patch.ap), 0, Math.min(12, Math.max(state.apMax, 6)));
  }
  if (patch.drinks !== undefined && Number.isFinite(patch.drinks)) {
    next.drinks = clamp(Math.round(patch.drinks), 0, 20);
  }
  if (patch.fans !== undefined && Number.isFinite(patch.fans)) {
    next.fans = clamp(Math.round(patch.fans), 0, 50_000_000);
  }
  if (patch.ytSubs !== undefined && Number.isFinite(patch.ytSubs)) {
    next.ytSubs = Math.max(0, Math.round(patch.ytSubs));
  }
  if (patch.twitchSubs !== undefined && Number.isFinite(patch.twitchSubs)) {
    next.twitchSubs = Math.max(0, Math.round(patch.twitchSubs));
  }
  if (patch.pracLevel !== undefined && Number.isFinite(patch.pracLevel)) {
    next.pracLevel = clamp(Math.round(patch.pracLevel), 0, 100);
  }
  if (patch.tiltLevel !== undefined && Number.isFinite(patch.tiltLevel)) {
    next.tiltLevel = clamp(Math.round(patch.tiltLevel), 0, 100);
  }
  if (patch.suspicion !== undefined && Number.isFinite(patch.suspicion)) {
    next.suspicion = clamp(Math.round(patch.suspicion), 0, 100);
  }
  if (patch.attitudeScore !== undefined && Number.isFinite(patch.attitudeScore)) {
    next.attitudeScore = clamp(Math.round(patch.attitudeScore), 0, 100);
  }
  return next;
}

export function adminApplyCareerPatch(
  state: PlayerState,
  patch: Partial<{
    majorsWon: number;
    mvps: number;
    sTierWins: number;
    age: number;
    year: number;
    month: number;
    captainRank: boolean;
    trust: number;
    clearBench: boolean;
    clearBan: boolean;
  }>
): PlayerState {
  const next: PlayerState = { ...state };
  if (patch.majorsWon !== undefined && Number.isFinite(patch.majorsWon)) next.majorsWon = clamp(Math.round(patch.majorsWon), 0, 30);
  if (patch.mvps !== undefined && Number.isFinite(patch.mvps)) next.mvps = clamp(Math.round(patch.mvps), 0, 100);
  if (patch.sTierWins !== undefined && Number.isFinite(patch.sTierWins)) next.sTierWins = clamp(Math.round(patch.sTierWins), 0, 200);
  if (patch.age !== undefined && Number.isFinite(patch.age)) next.age = clamp(Math.round(patch.age), 14, 50);
  if (patch.year !== undefined && Number.isFinite(patch.year)) next.year = clamp(Math.round(patch.year), 2013, 2100);
  if (patch.month !== undefined && Number.isFinite(patch.month)) next.month = clamp(Math.round(patch.month), 0, 11);
  if (patch.captainRank !== undefined) next.captainRank = Boolean(patch.captainRank);
  if (patch.clearBench) {
    next.benchReason = undefined;
    if (next.contract) next.contract = { ...next.contract, benched: false };
  }
  if (patch.clearBan) {
    next.banType = undefined;
    next.ended = false;
  }
  if (patch.trust !== undefined && Number.isFinite(patch.trust) && next.contract) {
    next.contract = { ...next.contract, trust: clamp(Math.round(patch.trust), 0, 100) };
  }
  return next;
}
