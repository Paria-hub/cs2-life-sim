import type { LangCode } from "../i18n";
import { pickLang } from "../i18n/uiText";
import { getMonthKey } from "./socialEngine";
import { clamp, formatMoney, getCareerRating } from "./utils";
import type { PlayerState } from "../types/game";

// ── Lot Q / AG: Realism+ Legacy Multiplier ───────────────────────────────────
export function getHardcoreLegacyMultiplier(state: PlayerState): number {
  return state.difficulty === "hard" ? 1.35 : 1.0;
}

export function canRunImageRedemptionPr(
  state: PlayerState,
  mode: "press_conf" | "charity_stream",
  lang: LangCode = "fr"
): { ok: boolean; reason: string } {
  const totalSubs = (state.ytSubs ?? 0) + (state.twitchSubs ?? 0);
  if (mode === "press_conf") {
    if (state.contract || state.fans >= 2500 || (state.hackusations ?? 0) >= 15) return { ok: true, reason: "" };
    return {
      ok: false,
      reason: pickLang(lang, {
        fr: "Pro OU ≥ 2 500 fans OU hackusations ≥ 15% requis.",
        en: "Pro OR ≥ 2,500 fans OR hackusations ≥ 15% required.",
        es: "Pro O ≥ 2.500 fans O acusaciones ≥ 15% requerido.",
        pt: "Pro OU ≥ 2.500 fãs OU acusações ≥ 15% necessário.",
        ru: "Нужен контракт Pro ИЛИ ≥ 2 500 фанатов ИЛИ ≥ 15% подозрений.",
        de: "Pro ODER ≥ 2.500 Fans ODER ≥ 15% Verdacht nötig."
      })
    };
  }
  if (state.contract || state.fans >= 5000 || totalSubs >= 2500) return { ok: true, reason: "" };
  return {
    ok: false,
    reason: pickLang(lang, {
      fr: "Pro OU ≥ 5 000 fans OU ≥ 2 500 abos requis.",
      en: "Pro OR ≥ 5,000 fans OR ≥ 2,500 subs required.",
      es: "Pro O ≥ 5.000 fans O ≥ 2.500 subs requerido.",
      pt: "Pro OU ≥ 5.000 fãs OU ≥ 2.500 inscritos necessário.",
      ru: "Нужен контракт Pro ИЛИ ≥ 5 000 фанатов ИЛИ ≥ 2 500 подписчиков.",
      de: "Pro ODER ≥ 5.000 Fans ODER ≥ 2.500 Abos nötig."
    })
  };
}

// ── Lot S: Image Redemption & Press Conference ───────────────────────────────
export function runImageRedemptionPr(
  state: PlayerState,
  mode: "press_conf" | "charity_stream",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  if (state.banType || state.ended) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Carrière terminée ou bannie.",
        en: "Career ended or banned.",
        es: "Carrera terminada o baneada.",
        pt: "Carreira encerrada ou banida.",
        ru: "Карьера завершена или заблокирована.",
        de: "Karriere beendet oder gesperrt."
      })
    };
  }
  const elig = canRunImageRedemptionPr(state, mode, lang);
  if (!elig.ok) return { ok: false, next: state, reason: elig.reason };
  const mk = getMonthKey(state.year, state.month);
  if (state.prRedemptionMonthKey === mk) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Action RP déjà effectuée ce mois-ci.",
        en: "PR action already used this month.",
        es: "Acción RP ya realizada este mes.",
        pt: "Ação de RP já realizada neste mês.",
        ru: "PR-действие уже выполнено в этом месяце.",
        de: "PR-Aktion diesen Monat bereits genutzt."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "1 AP requis.",
        en: "1 AP required.",
        es: "Se requiere 1 AP.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }
  const cost = mode === "charity_stream" ? 500 : 250;
  if (state.money < cost) {
    const costStr = formatMoney(cost, lang);
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `${costStr} requis.`,
        en: `${costStr} required.`,
        es: `Se requiere ${costStr}.`,
        pt: `${costStr} necessário.`,
        ru: `Требуется ${costStr}.`,
        de: `${costStr} erforderlich.`
      })
    };
  }

  const repGain = mode === "charity_stream" ? 5 : 3;
  const suspDrop = mode === "charity_stream" ? 8 : 4;
  const hackDrop = (state.hackusations ?? 0) > 0 ? 1 : 0;

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      prRedemptionMonthKey: mk,
      money: Math.round((state.money - cost) * 100) / 100,
      suspicion: clamp(state.suspicion - suspDrop, 0, 100),
      hackusations: Math.max(0, (state.hackusations ?? 0) - hackDrop),
      fans: state.fans + (mode === "charity_stream" ? 450 : 200),
      stats: { ...state.stats, rep: clamp(state.stats.rep + repGain, 0, 100) }
    }
  };
}

// ── Lot T: Season Summary ────────────────────────────────────────────────────
export interface SeasonSummary {
  year: number;
  elo: number;
  rating: string;
  majorsWon: number;
  mvps: number;
  totalEarned: number;
  difficulty: "normal" | "hard";
}

export function buildSeasonSummary(state: PlayerState): SeasonSummary {
  return {
    year: state.year,
    elo: state.elo,
    rating: getCareerRating(state).toFixed(2),
    majorsWon: state.majorsWon,
    mvps: state.mvps,
    totalEarned: state.totalEarned,
    difficulty: state.difficulty
  };
}
