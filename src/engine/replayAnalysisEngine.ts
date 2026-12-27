import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { clamp, formatMoney } from "./utils";

/**
 * LOT CB — Post-Match Replay Analysis (1x/day, +1 Sense, +1 Mental).
 */
export function analyzeLastMatchReplay(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if ((state.recentMatches ?? []).length === 0) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Joue d'abord un match pour analyser un replay.",
        en: "Play a match first to analyze a replay.",
        es: "Juega primero un partido para analizar un replay.",
        pt: "Jogue uma partida primeiro para analisar o replay.",
        ru: "Сначала сыграй матч, чтобы разобрать демку.",
        de: "Spiele zuerst ein Match für die Replay-Analyse."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "1 AP requis.", en: "1 AP required.", es: "1 AP requerido.", pt: "1 AP necessário.", ru: "Нужен 1 AP.", de: "1 AP nötig." })
    };
  }
  const dk = `${state.year}-${state.month + 1}-${state.day}`;
  if (state.replayAnalyzedDayKey === dk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Replay déjà analysé aujourd'hui.",
        en: "Replay already analyzed today.",
        es: "Replay ya analizado hoy.",
        pt: "Replay já analisado hoje.",
        ru: "Демка уже разобрана сегодня.",
        de: "Replay heute bereits analysiert."
      })
    };
  }
  const last = state.recentMatches[0]!;
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      replayAnalyzedDayKey: dk,
      stats: {
        ...state.stats,
        sense: clamp(state.stats.sense + 1),
        mental: clamp(state.stats.mental + 1)
      }
    },
    msg: pickLang(lang, {
      fr: `🎥 Replay analysé (${last.map} ${last.score}) : +1 Sense, +1 Mental`,
      en: `🎥 Replay analyzed (${last.map} ${last.score}): +1 Sense, +1 Mental`,
      es: `🎥 Replay analizado (${last.map} ${last.score}): +1 Sense, +1 Mental`,
      pt: `🎥 Replay analisado (${last.map} ${last.score}): +1 Sense, +1 Mental`,
      ru: `🎥 Демка разобрана (${last.map} ${last.score}): +1 Sense, +1 Ментал`,
      de: `🎥 Replay analysiert (${last.map} ${last.score}): +1 Sense, +1 Mental`
    })
  };
}

/**
 * LOT CC — Twitch Partner Monthly Sub Payout (1x/month when twitchSubs >= 500).
 */
export function claimTwitchPartnerPayout(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.twitchSubs < 500) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "500 abonnés Twitch requis pour le Partenariat.",
        en: "500 Twitch subs required for Partnership.",
        es: "500 subs en Twitch requeridos.",
        pt: "500 subs na Twitch necessários.",
        ru: "Нужно 500 сабов Twitch для партнёрки.",
        de: "500 Twitch-Subs für Partnerschaft nötig."
      })
    };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.twitchPartnerMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Paiement Partenaire Twitch déjà réclamé ce mois-ci.",
        en: "Twitch Partner payout already claimed this month.",
        es: "Pago de Partner Twitch ya cobrado este mes.",
        pt: "Pagamento Parceiro Twitch já resgatado neste mês.",
        ru: "Выплата партнёрки Twitch уже получена.",
        de: "Twitch-Partner-Auszahlung diesen Monat bereits erhalten."
      })
    };
  }
  const payout = Math.min(1200, Math.round(state.twitchSubs * 0.45));
  return {
    ok: true,
    next: {
      ...state,
      twitchPartnerMonthKey: mk,
      money: Math.round((state.money + payout) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + payout) * 100) / 100
    },
    msg: pickLang(lang, {
      fr: `🟣 Partenaire Twitch (${state.twitchSubs} subs) : +${formatMoney(payout, lang)}`,
      en: `🟣 Twitch Partner (${state.twitchSubs} subs): +${formatMoney(payout, lang)}`,
      es: `🟣 Partner Twitch (${state.twitchSubs} subs): +${formatMoney(payout, lang)}`,
      pt: `🟣 Parceiro Twitch (${state.twitchSubs} subs): +${formatMoney(payout, lang)}`,
      ru: `🟣 Партнёр Twitch (${state.twitchSubs} сабов): +${formatMoney(payout, lang)}`,
      de: `🟣 Twitch-Partner (${state.twitchSubs} Subs): +${formatMoney(payout, lang)}`
    })
  };
}

/**
 * LOT CD — Pro Gear & Config Summary.
 */
const MONITOR_HZ_BY_TIER = [60, 144, 240, 360, 540] as const;

export function getMonitorHzFromBuild(state: PlayerState): number {
  const tier = state.pcBuild?.monitor ?? 0;
  return MONITOR_HZ_BY_TIER[Math.max(0, Math.min(MONITOR_HZ_BY_TIER.length - 1, tier))] ?? 60;
}

export function getTotalGearBonusSummary(state: PlayerState): {
  gearCount: number;
  hz: number;
  edpi: number;
  res: string;
} {
  const cfg = state.proConfig;
  const monitorHz = getMonitorHzFromBuild(state);
  return {
    gearCount: (cfg?.gearOwned ?? []).length,
    hz: monitorHz,
    edpi: cfg ? Math.round(cfg.dpi * cfg.sens) : 800,
    res: cfg?.res ?? "4:3 Stretched"
  };
}
