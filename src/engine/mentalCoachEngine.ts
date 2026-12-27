import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { clamp, formatMoney } from "./utils";

/**
 * LOT BX — Esports Psychologist / Mental Reset Session (1x/month).
 */
export function runMentalResetSession(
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
  const cost = 120;
  if (state.money < cost) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Budget insuffisant (${formatMoney(cost, lang)} requis).`,
        en: `Insufficient funds (${formatMoney(cost, lang)} required).`,
        es: `Saldo insuficiente (${formatMoney(cost, lang)} requeridos).`,
        pt: `Saldo insuficiente (${formatMoney(cost, lang)} necessários).`,
        ru: `Недостаточно средств (нужно ${formatMoney(cost, lang)}).`,
        de: `Nicht genug Geld (${formatMoney(cost, lang)} erforderlich).`
      })
    };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.mentalResetMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Séance psy déjà effectuée ce mois-ci.",
        en: "Psych session already done this month.",
        es: "Sesión psicológica ya hecha este mes.",
        pt: "Sessão com psicólogo já feita neste mês.",
        ru: "Сеанс с психологом уже был в этом месяце.",
        de: "Psychologen-Sitzung diesen Monat bereits genutzt."
      })
    };
  }
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      mentalResetMonthKey: mk,
      money: Math.round((state.money - cost) * 100) / 100,
      tiltLevel: Math.max(0, state.tiltLevel - 30),
      stats: {
        ...state.stats,
        mental: clamp(state.stats.mental + 3),
        form: clamp(state.stats.form + 2)
      }
    },
    msg: pickLang(lang, {
      fr: "🧘 Séance Psychologue Esport : -30 Tilt, +3 Mental, +2 Forme",
      en: "🧘 Esports Psychologist Session: -30 Tilt, +3 Mental, +2 Form",
      es: "🧘 Sesión Psicólogo Esports: -30 Tilt, +3 Mental, +2 Forma",
      pt: "🧘 Sessão Psicólogo Esports: -30 Tilt, +3 Mental, +2 Forma",
      ru: "🧘 Сеанс киберспорт-психолога: -30 тильт, +3 Ментал, +2 Форма",
      de: "🧘 Esports-Psychologe: -30 Tilt, +3 Mental, +2 Form"
    })
  };
}

/**
 * LOT BY — National Elo Ladder Rank by Origin Country.
 */
export function getNationalEloRank(
  state: PlayerState,
  lang: LangCode = "fr"
): { country: string; rankLabel: string } {
  const elo = state.elo;
  const suffix = pickLang(lang, {
    fr: "National",
    en: "National",
    es: "Nacional",
    pt: "Nacional",
    ru: "в стране",
    de: "National"
  });
  const rankLabel =
    elo >= 2900
      ? `#1 ${suffix}`
      : elo >= 2500
        ? `Top 5 ${suffix}`
        : elo >= 2100
          ? `Top 15 ${suffix}`
          : elo >= 1650
            ? `Top 50 ${suffix}`
            : `Top 250 ${suffix}`;
  return { country: state.origin, rankLabel };
}
