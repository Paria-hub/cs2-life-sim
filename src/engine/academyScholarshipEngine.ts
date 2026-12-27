import { getEraSpotlight } from "../data/eraSpotlight";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { clamp, formatMoney, getCareerRating } from "./utils";

/**
 * LOT BM — Academy Youth Scholarship Bonus ($200/month when trust >= 75 & matches >= 5).
 */
export function claimAcademyScholarship(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const acad = state.academy;
  if (!acad) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Académie requise.", en: "Academy required.", es: "Academia requerida.", pt: "Academia necessária.", ru: "Нужна академия.", de: "Akademie erforderlich." })
    };
  }
  if (acad.trust < 75) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Confiance ≥ 75 requise.", en: "Trust ≥ 75 required.", es: "Confianza ≥ 75 requerida.", pt: "Confiança ≥ 75 necessária.", ru: "Нужно доверие ≥ 75.", de: "Vertrauen ≥ 75 nötig." })
    };
  }
  if (state.matchesPlayed < 5) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "5 matchs minimum requis.", en: "At least 5 matches required.", es: "Mínimo 5 partidos requeridos.", pt: "Mínimo 5 jogos necessários.", ru: "Минимум 5 матчей.", de: "Mind. 5 Matches nötig." })
    };
  }

  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.academyBonusMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Bourse déjà réclamée ce mois-ci.", en: "Scholarship already claimed this month.", es: "Beca ya cobrada este mes.", pt: "Bolsa já resgatada neste mês.", ru: "Стипендия уже получена в этом месяце.", de: "Stipendium diesen Monat bereits erhalten." })
    };
  }
  const bonus = 200;
  return {
    ok: true,
    next: {
      ...state,
      academyBonusMonthKey: mk,
      money: Math.round((state.money + bonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + bonus) * 100) / 100,
      stats: { ...state.stats, mental: clamp(state.stats.mental + 1) }
    },
    msg: pickLang(lang, {
      fr: `🎓 Bourse Académie (+${formatMoney(bonus, lang)}, +1 Mental)`,
      en: `🎓 Academy Scholarship (+${formatMoney(bonus, lang)}, +1 Mental)`,
      es: `🎓 Beca Academia (+${formatMoney(bonus, lang)}, +1 Mental)`,
      pt: `🎓 Bolsa Academia (+${formatMoney(bonus, lang)}, +1 Mental)`,
      ru: `🎓 Стипендия академии (+${formatMoney(bonus, lang)}, +1 Ментал)`,
      de: `🎓 Akademie-Stipendium (+${formatMoney(bonus, lang)}, +1 Mental)`
    })
  };
}

/**
 * LOT BN — Compare Player vs Era Top 3 Legends.
 */
export function getEraLegendsComparison(state: PlayerState): {
  eraTitle: string;
  playerRating: number;
  top1Name: string;
  top1Rating: number;
  beatsTop1: boolean;
} {
  const spot = getEraSpotlight(state.year);
  const top1 = spot.top3[0];
  const playerRating = getCareerRating(state);
  return {
    eraTitle: spot.subtitle,
    playerRating,
    top1Name: top1.name,
    top1Rating: top1.rating,
    beatsTop1: playerRating >= top1.rating
  };
}
