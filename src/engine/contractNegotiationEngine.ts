import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { clamp, computeEraSalaryMultiplier, formatMoney, getCareerRating } from "./utils";

export type ContractLeverId = "max_salary" | "mvp_bonus" | "low_buyout";

export interface NegotiationResult {
  ok: boolean;
  outcome: "accept" | "counter" | "reject" | "blocked";
  next: PlayerState;
  msg: string;
}

export const TIER_MAX_SALARY: Record<1 | 2 | 3, number> = {
  1: 55000,
  2: 18000,
  3: 6500
};

export const TIER_MAX_MVP_BONUS: Record<1 | 2 | 3, number> = {
  1: 8000,
  2: 4000,
  3: 1500
};

export const MIN_BUYOUT_CLAUSE = 10000;

export function getEraMaxSalary(tier: 1 | 2 | 3, year: number): number {
  const base = TIER_MAX_SALARY[tier] ?? 18000;
  const mult = Number.isFinite(year) ? computeEraSalaryMultiplier(year) : 1;
  return Math.max(1000, Math.round(base * mult));
}

export function getEraMaxMvpBonus(tier: 1 | 2 | 3, year: number): number {
  const base = TIER_MAX_MVP_BONUS[tier] ?? 4000;
  const mult = Number.isFinite(year) ? computeEraSalaryMultiplier(year) : 1;
  return Math.max(500, Math.round(base * mult));
}

export function getContractNegCooldownKey(year: number, month: number): string {
  const y = Number.isFinite(year) ? Math.max(1999, Math.min(2199, Math.round(year))) : 2024;
  const m = Number.isFinite(month) ? Math.max(0, Math.min(11, Math.round(month))) : 0;
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}

export function negotiateContractLever(
  state: PlayerState,
  lever: ContractLeverId,
  lang: LangCode = "fr"
): NegotiationResult {
  const c = state.contract;
  if (!c || c.benched || state.ended || Boolean(state.banType)) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Négociation indisponible (sans contrat actif, sur le banc ou carrière suspendue).",
        en: "Negotiation unavailable (no active contract, benched, or suspended career).",
        es: "Negociación no disponible (sin contrato activo, banquillo o carrera suspendida).",
        pt: "Negociação indisponível (sem contrato ativo, banco ou carreira suspensa).",
        ru: "Переговоры недоступны (нет активного контракта, запас или бан).",
        de: "Verhandlung nicht verfügbar (kein aktiver Vertrag, Bank oder gesperrte Karriere)."
      })
    };
  }

  if (state.onTradeBlock) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Négociation bloquée : tu es sur le Trade Block.",
        en: "Negotiation blocked: you are on the Trade Block.",
        es: "Negociación bloqueada: estás en el Trade Block.",
        pt: "Negociação bloqueada: você está no Trade Block.",
        ru: "Переговоры заблокированы: ты в списке трансферов.",
        de: "Verhandlung blockiert: du stehst auf dem Trade Block."
      })
    };
  }

  const key = getContractNegCooldownKey(state.year, state.month);
  if (c.lastContractNegKey === key) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Déjà négocié ce mois-ci (1×/mois).",
        en: "Already negotiated this month (1×/mo).",
        es: "Ya negociaste este mes (1×/mes).",
        pt: "Já negociou neste mês (1×/mês).",
        ru: "В этом месяце переговоры уже были (1×/мес).",
        de: "Diesen Monat bereits verhandelt (1×/Mon.)."
      })
    };
  }

  const eraYear = Number.isFinite(state.year) ? state.year : 2024;
  const baseCap = getEraMaxSalary(c.tier, eraYear);
  const bonusCap = getEraMaxMvpBonus(c.tier, eraYear);
  const curSalary = Number.isFinite(c.salary) && c.salary > 0 ? Math.round(c.salary) : 1000;
  const curBonus = Number.isFinite(c.mvpBonus ?? 0) && (c.mvpBonus ?? 0) > 0 ? Math.round(c.mvpBonus ?? 0) : 0;
  const curBuyout = Number.isFinite(c.buyoutClause ?? 0) && (c.buyoutClause ?? 0) > 0 ? Math.round(c.buyoutClause ?? 0) : curSalary * 18;

  if (lever === "max_salary" && typeof state.orgBudget === "number" && Number.isFinite(state.orgBudget) && state.orgBudget <= 0) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Budget org épuisé : impossible d'augmenter le salaire.",
        en: "Org budget depleted: cannot raise salary.",
        es: "Presupuesto del club agotado: no se puede subir el salario.",
        pt: "Orçamento da org esgotado: impossível aumentar o salário.",
        ru: "Бюджет клуба исчерпан: нельзя повысить зарплату.",
        de: "Org-Budget erschöpft: Gehaltserhöhung unmöglich."
      })
    };
  }

  if (lever === "max_salary" && curSalary >= baseCap) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Salaire déjà au plafond de ton tier/ère.",
        en: "Salary already at tier/era cap.",
        es: "Salario ya al máximo de tu tier/era.",
        pt: "Salário já no teto do seu tier/era.",
        ru: "Зарплата уже на максимуме тира/эпохи.",
        de: "Gehalt bereits am Tier-/Ära-Limit."
      })
    };
  }
  if (lever === "mvp_bonus" && curBonus >= bonusCap) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Prime MVP déjà au maximum de ton tier/ère.",
        en: "MVP bonus already at tier/era max.",
        es: "Bono MVP ya al máximo de tu tier/era.",
        pt: "Bônus MVP já no máximo do seu tier/era.",
        ru: "Бонус MVP уже на максимуме тира/эпохи.",
        de: "MVP-Bonus bereits am Tier-/Ära-Maximum."
      })
    };
  }
  if (lever === "low_buyout" && curBuyout <= MIN_BUYOUT_CLAUSE) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Clause buyout déjà au plancher.",
        en: "Buyout clause already at minimum.",
        es: "Cláusula buyout ya al mínimo.",
        pt: "Cláusula buyout já no mínimo.",
        ru: "Выкуп уже на минимуме.",
        de: "Buyout-Klausel bereits am Minimum."
      })
    };
  }

  const safeTrust = Number.isFinite(c.trust) ? clamp(c.trust) : 50;
  const safeRep = Number.isFinite(state.stats.rep) ? clamp(state.stats.rep) : 0;
  const rating = getCareerRating(state);
  const safeRating = Number.isFinite(rating) ? rating : 1.0;
  const safeAgentTier = Number.isFinite(state.agentTier ?? 0) ? clamp(state.agentTier ?? 0, 0, 3) : 0;
  const safeFans = Number.isFinite(state.fans) ? state.fans : 0;
  const agentBoost = safeAgentTier * 6;
  const fanBoost = safeFans >= 50000 ? 12 : safeFans >= 15000 ? 6 : 0;
  const ratingScore = Math.max(0, Math.min(35, Math.round((safeRating - 0.9) * 90)));
  const score = Math.round(safeTrust * 0.4 + safeRep * 0.25 + ratingScore + agentBoost + fanBoost);

  const outcome: "accept" | "counter" | "reject" =
    score >= 72 ? "accept" : score >= 52 ? "counter" : "reject";

  if (outcome === "reject") {
    const nextTrust = clamp(safeTrust - 3);
    return {
      ok: true,
      outcome: "reject",
      next: {
        ...state,
        contract: {
          ...c,
          salary: curSalary,
          mvpBonus: curBonus,
          buyoutClause: curBuyout,
          trust: nextTrust,
          lastContractNegKey: key
        }
      },
      msg: pickLang(lang, {
        fr: `❌ ${c.teamName} refuse ta demande (-3 confiance).`,
        en: `❌ ${c.teamName} rejects your demand (-3 trust).`,
        es: `❌ ${c.teamName} rechaza tu petición (-3 conf.).`,
        pt: `❌ ${c.teamName} recusa seu pedido (-3 conf.).`,
        ru: `❌ ${c.teamName} отклоняет запрос (-3 дов.).`,
        de: `❌ ${c.teamName} lehnt deine Forderung ab (-3 Vertr.).`
      })
    };
  }

  const ratio = outcome === "accept" ? 1 : 0.5;
  const trustDelta = outcome === "accept" ? 1 : -1;

  if (lever === "max_salary") {
    const raise = Math.max(250, Math.round(curSalary * 0.16 * ratio));
    const nextSalary = Math.max(curSalary, Math.min(baseCap, curSalary + raise));
    return {
      ok: true,
      outcome,
      next: { ...state, contract: { ...c, salary: nextSalary, mvpBonus: curBonus, buyoutClause: curBuyout, trust: clamp(safeTrust + trustDelta), lastContractNegKey: key } },
      msg: pickLang(lang, {
        fr: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName} : salaire → ${formatMoney(nextSalary, lang)}/m.`,
        en: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: salary → ${formatMoney(nextSalary, lang)}/mo.`,
        es: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: salario → ${formatMoney(nextSalary, lang)}/mes.`,
        pt: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: salário → ${formatMoney(nextSalary, lang)}/mês.`,
        ru: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: ЗП → ${formatMoney(nextSalary, lang)}/мес.`,
        de: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: Gehalt → ${formatMoney(nextSalary, lang)}/Mon.`
      })
    };
  }

  if (lever === "mvp_bonus") {
    const eraMult = computeEraSalaryMultiplier(eraYear);
    const stepBase = c.tier === 1 ? 1000 : c.tier === 2 ? 500 : 250;
    const rawInc = Math.round(stepBase * eraMult * ratio);
    const inc = Math.max(outcome === "accept" ? 100 : 50, rawInc);
    const nextBonus = Math.min(bonusCap, curBonus + inc);
    return {
      ok: true,
      outcome,
      next: { ...state, contract: { ...c, salary: curSalary, mvpBonus: nextBonus, buyoutClause: curBuyout, trust: clamp(safeTrust + trustDelta), lastContractNegKey: key } },
      msg: pickLang(lang, {
        fr: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName} : prime MVP → ${formatMoney(nextBonus, lang)}.`,
        en: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: MVP bonus → ${formatMoney(nextBonus, lang)}.`,
        es: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: bono MVP → ${formatMoney(nextBonus, lang)}.`,
        pt: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: bônus MVP → ${formatMoney(nextBonus, lang)}.`,
        ru: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: бонус MVP → ${formatMoney(nextBonus, lang)}.`,
        de: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: MVP-Bonus → ${formatMoney(nextBonus, lang)}.`
      })
    };
  }

  const cut = Math.round(curBuyout * 0.15 * ratio);
  const nextBuyout = Math.min(curBuyout, Math.max(MIN_BUYOUT_CLAUSE, curBuyout - cut));
  return {
    ok: true,
    outcome,
    next: { ...state, contract: { ...c, salary: curSalary, mvpBonus: curBonus, buyoutClause: nextBuyout, trust: clamp(safeTrust + trustDelta), lastContractNegKey: key } },
    msg: pickLang(lang, {
      fr: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName} : clause buyout → ${formatMoney(nextBuyout, lang)}.`,
      en: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: buyout clause → ${formatMoney(nextBuyout, lang)}.`,
      es: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: cláusula buyout → ${formatMoney(nextBuyout, lang)}.`,
      pt: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: cláusula buyout → ${formatMoney(nextBuyout, lang)}.`,
      ru: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: выкуп → ${formatMoney(nextBuyout, lang)}.`,
      de: `${outcome === "accept" ? "✅" : "🤝"} ${c.teamName}: Buyout-Klausel → ${formatMoney(nextBuyout, lang)}.`
    })
  };
}
