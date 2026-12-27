import { getEraTeams } from "../data/gameData";
import type { LangCode } from "../i18n";
import { pickLang } from "../i18n/uiText";
import { getMonthKey } from "./socialEngine";
import { clamp, computeEraSalaryMultiplier, formatMoney, rand } from "./utils";
import type { PlayerState } from "../types/game";

// ── Lot Y: Dynamic Steam Skin Market ─────────────────────────────────────────
export function tickSkinMarketMonthly(state: PlayerState): { next: PlayerState; index: number; trend: "up" | "down" | "flat" } {
  const isPreMajor = state.month === 3 || state.month === 4 || state.month === 9 || state.month === 10;
  const isSteamSale = state.month === 5 || state.month === 11;
  const delta = isPreMajor ? rand(3, 8) / 100 : isSteamSale ? -rand(4, 8) / 100 : rand(-4, 5) / 100;
  const prev = state.skinMarketIndex ?? 1.0;
  const nextIndex = Number(clamp(prev + delta, 0.84, 1.18).toFixed(2));
  const trend: "up" | "down" | "flat" = nextIndex > prev + 0.01 ? "up" : nextIndex < prev - 0.01 ? "down" : "flat";
  return {
    next: { ...state, skinMarketIndex: nextIndex },
    index: nextIndex,
    trend
  };
}

export function getSkinMarketSellPrice(baseValue: number, marketIndex = 1.0): number {
  return Math.max(0.05, Math.round(baseValue * clamp(marketIndex, 0.84, 1.18) * 100) / 100);
}

// ── Lot Z: Analyst / Caster Desk Career ──────────────────────────────────────
export function joinCasterDesk(
  state: PlayerState,
  role: "Analyst" | "Caster",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  if (state.banType) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Les joueurs bannis ne sont pas éligibles au Desk.",
        en: "Banned players are not eligible for the Desk.",
        es: "Los jugadores baneados no son elegibles para el Desk.",
        pt: "Jogadores banidos não podem entrar no Desk.",
        ru: "Заблокированные игроки не допускаются к аналитике.",
        de: "Gesperrte Spieler sind nicht für das Desk zugelassen."
      })
    };
  }
  if (state.casterDesk?.active) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Déjà membre du Desk.",
        en: "Already a Desk member.",
        es: "Ya eres miembro del Desk.",
        pt: "Já é membro do Desk.",
        ru: "Вы уже в составе аналитики.",
        de: "Bereits Mitglied des Desks."
      })
    };
  }
  if (state.age < 26 && state.majorsWon === 0 && !state.ended && state.fans < 15000) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Requiert 26+ ans, ou 1 Major, ou 15 000+ fans.",
        en: "Requires age 26+, 1 Major, or 15,000+ fans.",
        es: "Requiere 26+ años, 1 Major o 15.000+ fans.",
        pt: "Requer 26+ anos, 1 Major ou 15.000+ fãs.",
        ru: "Требуется 26+ лет, 1 Major или 15 000+ фанатов.",
        de: "Erfordert 26+ Jahre, 1 Major oder 15.000+ Fans."
      })
    };
  }
  const salary = role === "Caster" ? 1600 : 1900;
  return {
    ok: true,
    next: {
      ...state,
      casterDesk: {
        active: true,
        role,
        salary,
        broadcastsMonth: 0,
        monthKey: getMonthKey(state.year, state.month)
      }
    }
  };
}

export function broadcastDeskMatch(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; cash: number; reason?: string } {
  const desk = state.casterDesk;
  if (!desk?.active) {
    return {
      ok: false,
      next: state,
      cash: 0,
      reason: pickLang(lang, {
        fr: "Rejoins d'abord le Desk.",
        en: "Join the Desk first.",
        es: "Únete primero al Desk.",
        pt: "Entre no Desk primeiro.",
        ru: "Сначала вступите в Desk.",
        de: "Tritt zuerst dem Desk bei."
      })
    };
  }
  const mk = getMonthKey(state.year, state.month);
  const used = desk.monthKey === mk ? desk.broadcastsMonth : 0;
  if (used >= 3) {
    return {
      ok: false,
      next: state,
      cash: 0,
      reason: pickLang(lang, {
        fr: "Cap mensuel de 3 broadcasts atteint.",
        en: "Monthly cap of 3 broadcasts reached.",
        es: "Límite mensual de 3 emisiones alcanzado.",
        pt: "Limite mensal de 3 transmissões atingido.",
        ru: "Достигнут месячный лимит (3 эфира).",
        de: "Monatslimit von 3 Broadcasts erreicht."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      cash: 0,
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

  const cash = Math.round(desk.salary / 3);
  return {
    ok: true,
    cash,
    next: {
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money + cash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + cash) * 100) / 100,
      fans: state.fans + rand(120, 260),
      stats: { ...state.stats, rep: clamp(state.stats.rep + 1, 0, 100) },
      casterDesk: { ...desk, broadcastsMonth: used + 1, monthKey: mk }
    }
  };
}

// ── Lot AA: Academy 3-Month Loan to Tier 2 ───────────────────────────────────
export function requestAcademyLoan(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  if (!state.academy) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Réservé aux joueurs sous contrat Académie.",
        en: "Academy contract required.",
        es: "Solo para jugadores con contrato Academia.",
        pt: "Reservado a jogadores da Academia.",
        ru: "Только для игроков с контрактом Академии.",
        de: "Nur für Spieler mit Akademie-Vertrag."
      })
    };
  }
  if (state.academyLoan) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Prêt déjà en cours.",
        en: "Loan already active.",
        es: "Cesión ya activa.",
        pt: "Empréstimo já ativo.",
        ru: "Аренда уже активна.",
        de: "Leihe bereits aktiv."
      })
    };
  }
  if (state.elo < 1850) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "1850+ Elo requis pour un prêt Tier 2.",
        en: "1850+ Elo required for a Tier 2 loan.",
        es: "1850+ Elo requeridos para cesión Tier 2.",
        pt: "1850+ Elo necessários para empréstimo Tier 2.",
        ru: "Для аренды в Tier 2 требуется 1850+ Elo.",
        de: "1850+ Elo für eine Tier-2-Leihe nötig."
      })
    };
  }

  const t2Teams = getEraTeams(state.year).filter((t) => t.tier === 2);
  const dest = t2Teams[rand(0, Math.max(0, t2Teams.length - 1))];
  if (!dest) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Aucune équipe T2 disponible.",
        en: "No Tier 2 team available.",
        es: "No hay equipos T2 disponibles.",
        pt: "Nenhuma equipe T2 disponível.",
        ru: "Нет доступных команд T2.",
        de: "Kein T2-Team verfügbar."
      })
    };
  }

  return {
    ok: true,
    next: {
      ...state,
      academyLoan: { teamName: dest.name, tier: 2, monthsLeft: 3, salary: Math.round(1350 * computeEraSalaryMultiplier(state.year)) }
    }
  };
}

export function tickAcademyLoanMonthly(
  state: PlayerState,
  lang: LangCode = "fr"
): { next: PlayerState; log: string | null } {
  const loan = state.academyLoan;
  if (!loan) return { next: state, log: null };
  const nextMonths = loan.monthsLeft - 1;
  const salStr = formatMoney(loan.salary, lang);
  return {
    next: {
      ...state,
      money: Math.round((state.money + loan.salary) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + loan.salary) * 100) / 100,
      academyLoan: nextMonths > 0 ? { ...loan, monthsLeft: nextMonths } : null
    },
    log:
      nextMonths > 0
        ? pickLang(lang, {
            fr: `📋 Prêt T2 (${loan.teamName}) : +${salStr} (${nextMonths}m restants).`,
            en: `📋 T2 Loan (${loan.teamName}): +${salStr} (${nextMonths}m left).`,
            es: `📋 Cesión T2 (${loan.teamName}): +${salStr} (${nextMonths}m rest.).`,
            pt: `📋 Empréstimo T2 (${loan.teamName}): +${salStr} (${nextMonths}m rest.).`,
            ru: `📋 Аренда T2 (${loan.teamName}): +${salStr} (осталось ${nextMonths}м).`,
            de: `📋 T2-Leihe (${loan.teamName}): +${salStr} (${nextMonths}M übrig).`
          })
        : pickLang(lang, {
            fr: `📋 Fin du prêt T2 chez ${loan.teamName} (+${salStr}).`,
            en: `📋 T2 Loan ended at ${loan.teamName} (+${salStr}).`,
            es: `📋 Fin de cesión T2 en ${loan.teamName} (+${salStr}).`,
            pt: `📋 Fim do empréstimo T2 em ${loan.teamName} (+${salStr}).`,
            ru: `📋 Конец аренды T2 в ${loan.teamName} (+${salStr}).`,
            de: `📋 T2-Leihe bei ${loan.teamName} beendet (+${salStr}).`
          })
  };
}
