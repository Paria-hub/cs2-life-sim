import { pickLang } from "../i18n/uiText";
import type { LangCode, MatchRecord, PlayerState } from "../types/game";
import { formatMoney } from "./utils";

/**
 * LOT BH — Team & Player Merch Drop (Jersey / Mousepad).
 */
export function dropTeamMerchBatch(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.fans < 5000 && !state.ownTeam?.org) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "5 000 fans ou une Structure requise.",
        en: "5,000 fans or an Org required.",
        es: "5.000 fans o un Club requerido.",
        pt: "5.000 fãs ou uma Org necessária.",
        ru: "Нужно 5 000 фанатов или клуб.",
        de: "5.000 Fans oder eine Org nötig."
      })
    };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.merchMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Drop Merch déjà effectué ce mois-ci.",
        en: "Merch drop already done this month.",
        es: "Drop Merch ya hecho este mes.",
        pt: "Drop Merch já feito neste mês.",
        ru: "Мерч-дроп уже был в этом месяце.",
        de: "Merch-Drop diesen Monat bereits gemacht."
      })
    };
  }
  const profit = Math.min(1800, 120 + Math.floor(state.fans / 120));
  return {
    ok: true,
    next: {
      ...state,
      merchMonthKey: mk,
      money: Math.round((state.money + profit) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + profit) * 100) / 100,
      fans: state.fans + 150
    },
    msg: pickLang(lang, {
      fr: `👕 Drop Merch (Maillots & Tapis) : +${formatMoney(profit, lang)}, +150 fans`,
      en: `👕 Merch Drop (Jerseys & Pads): +${formatMoney(profit, lang)}, +150 fans`,
      es: `👕 Drop Merch (Camisetas y Alfombrillas): +${formatMoney(profit, lang)}, +150 fans`,
      pt: `👕 Drop Merch (Camisas e Mousepads): +${formatMoney(profit, lang)}, +150 fãs`,
      ru: `👕 Мерч-дроп (джерси и коврики): +${formatMoney(profit, lang)}, +150 фан.`,
      de: `👕 Merch-Drop (Trikots & Mauspads): +${formatMoney(profit, lang)}, +150 Fans`
    })
  };
}

/**
 * LOT BI — VIP Fan Club Monthly Subscriptions.
 */
export function activateVipFanClub(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.vipFanClub) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Fan Club VIP déjà actif.", en: "VIP Fan Club already active.", es: "Club VIP ya activo.", pt: "Fã-Clube VIP já ativo.", ru: "VIP фан-клуб уже активен.", de: "VIP-Fanclub bereits aktiv." })
    };
  }
  if (state.fans < 10000) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "10 000 fans requis pour le Fan Club VIP.", en: "10,000 fans required for VIP Fan Club.", es: "10.000 fans requeridos para el Club VIP.", pt: "10.000 fãs necessários para o Fã-Clube VIP.", ru: "Нужно 10 000 фанатов для VIP фан-клуба.", de: "10.000 Fans für VIP-Fanclub nötig." })
    };
  }
  return {
    ok: true,
    next: { ...state, vipFanClub: true },
    msg: pickLang(lang, {
      fr: "🌟 Fan Club VIP activé ! Revenus mensuels récurrents débloqués.",
      en: "🌟 VIP Fan Club activated! Monthly recurring revenue unlocked.",
      es: "🌟 ¡Club VIP activado! Ingresos mensuales desbloqueados.",
      pt: "🌟 Fã-Clube VIP ativado! Receita mensal desbloqueada.",
      ru: "🌟 VIP фан-клуб активен! Ежемесячный доход открыт.",
      de: "🌟 VIP-Fanclub aktiviert! Monatliches Einkommen freigeschaltet."
    })
  };
}

export function tickVipFanClubMonthly(
  state: PlayerState,
  lang: LangCode = "fr"
): { next: PlayerState; log: string | null } {
  if (!state.vipFanClub) return { next: state, log: null };
  const payout = Math.min(600, 150 + Math.floor(state.fans / 500));
  return {
    next: {
      ...state,
      money: Math.round((state.money + payout) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + payout) * 100) / 100
    },
    log: pickLang(lang, {
      fr: `🌟 Fan Club VIP : +${formatMoney(payout, lang)} abonnements`,
      en: `🌟 VIP Fan Club: +${formatMoney(payout, lang)} memberships`,
      es: `🌟 Club Fan VIP: +${formatMoney(payout, lang)} suscripciones`,
      pt: `🌟 Fã-Clube VIP: +${formatMoney(payout, lang)} assinaturas`,
      ru: `🌟 VIP фан-клуб: +${formatMoney(payout, lang)} подписки`,
      de: `🌟 VIP-Fanclub: +${formatMoney(payout, lang)} Abos`
    })
  };
}

/**
 * LOT BJ — Recent Matches Filter Helper.
 */
export function filterRecentMatches(
  state: PlayerState,
  outcome: "all" | "W" | "L"
): MatchRecord[] {
  const list = state.recentMatches ?? [];
  if (outcome === "all") return list;
  return list.filter((m) => (outcome === "W" ? m.won : !m.won));
}
