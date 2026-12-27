import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { getSkinMarketSellPrice } from "./marketAndDeskEngine";
import { clamp } from "./utils";

/**
 * LOT BP — Skin Inventory Portfolio Valuation at live Steam Market index.
 */
export function computeSkinPortfolioValue(state: PlayerState): {
  totalValue: number;
  count: number;
  goldCount: number;
  bestSkinName: string | null;
} {
  const skins = state.skins ?? [];
  const idx = state.skinMarketIndex ?? 1.0;
  let totalValue = 0;
  let goldCount = 0;
  let bestVal = -1;
  let bestSkinName: string | null = null;
  for (const s of skins) {
    const v = getSkinMarketSellPrice(s.value, idx);
    totalValue += v;
    if (s.rarity === "gold") goldCount += 1;
    if (v > bestVal) {
      bestVal = v;
      bestSkinName = s.name;
    }
  }
  return {
    totalValue: Math.round(totalValue * 100) / 100,
    count: skins.length,
    goldCount,
    bestSkinName
  };
}

export function canRunCharityShowmatch(state: PlayerState, lang: LangCode = "fr"): { ok: boolean; reason: string } {
  const totalSubs = (state.ytSubs ?? 0) + (state.twitchSubs ?? 0);
  if (state.contract || state.fans >= 5000 || totalSubs >= 2500) return { ok: true, reason: "" };
  return {
    ok: false,
    reason: pickLang(lang, {
      fr: "Pro OU ≥ 5 000 fans OU ≥ 2 500 abos requis.",
      en: "Pro OR ≥ 5,000 fans OR ≥ 2,500 subs required.",
      es: "Pro O ≥ 5.000 fans O ≥ 2.500 subs requeridos.",
      pt: "Pro OU ≥ 5.000 fãs OU ≥ 2.500 subs necessários.",
      ru: "Нужен про-контракт ИЛИ ≥ 5 000 фан. ИЛИ ≥ 2 500 сабов.",
      de: "Pro ODER ≥ 5.000 Fans ODER ≥ 2.500 Subs nötig."
    })
  };
}

/**
 * LOT BQ — Annual Charity Showmatch (1x/year, +800 fans, +6 Rep, -10% Suspicion).
 */
export function runCharityShowmatch(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "1 AP requis.", en: "1 AP required.", es: "1 AP requerido.", pt: "1 AP necessário.", ru: "Нужен 1 AP.", de: "1 AP nötig." })
    };
  }
  const elig = canRunCharityShowmatch(state, lang);
  if (!elig.ok) return { ok: false, next: state, msg: elig.reason };
  if (state.charityYear === state.year) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Showmatch caritatif déjà organisé cette année.",
        en: "Charity showmatch already held this year.",
        es: "Showmatch benéfico ya realizado este año.",
        pt: "Showmatch beneficente já feito neste ano.",
        ru: "Благотворительный матч уже прошёл в этом году.",
        de: "Charity-Showmatch dieses Jahr bereits gespielt."
      })
    };
  }
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      charityYear: state.year,
      fans: state.fans + 800,
      suspicion: clamp(state.suspicion - 10, 0, 100),
      stats: {
        ...state.stats,
        rep: clamp(state.stats.rep + 6)
      }
    },
    msg: pickLang(lang, {
      fr: `💖 Showmatch Caritatif ${state.year} : +800 fans, +6 Rép, -10% Suspicion`,
      en: `💖 Charity Showmatch ${state.year}: +800 fans, +6 Rep, -10% Suspicion`,
      es: `💖 Showmatch Benéfico ${state.year}: +800 fans, +6 Rep, -10% Sospecha`,
      pt: `💖 Showmatch Beneficente ${state.year}: +800 fãs, +6 Rep, -10% Suspeita`,
      ru: `💖 Благотворительный матч ${state.year}: +800 фан., +6 Реп., -10% подозр.`,
      de: `💖 Charity-Showmatch ${state.year}: +800 Fans, +6 Rep, -10% Verdacht`
    })
  };
}
