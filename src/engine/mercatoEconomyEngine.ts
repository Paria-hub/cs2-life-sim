import { mTxt } from "../i18n/mercatoEngineText";
import { computeEraSalaryMultiplier, getCareerRating } from "./utils";
import { safeNonNegFinite, type AnnualSeasonSnapshot } from "./mercatoExports";
import type { LangCode, PlayerState } from "../types/game";

export function getStructureSalaryCap(
  tier: 1 | 2 | 3,
  year: number,
  majorsWon = 0,
  sTierWins = 0
): number {
  const base = tier === 1 ? 48_000 : tier === 2 ? 24_000 : 12_000;
  const eraSalaryMult = computeEraSalaryMultiplier(year);
  const trophyBonus = 1 + Math.min(0.6, Math.max(0, majorsWon) * 0.15 + Math.min(6, Math.max(0, sTierWins)) * 0.05);
  return Math.round(base * eraSalaryMult * trophyBonus);
}

export function getLoanRecallFee(year: number): number {
  return Math.max(2_500, Math.round(15_000 * (year >= 2024 ? 1 : computeEraSalaryMultiplier(year))));
}

export function getEraInflationNewsForDate(year: number, month: number, lang: LangCode = "fr"): string | null {
  if (month !== 0) return null;
  if (year === 2015) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2015 : Les Majors explosent en audience — salaires & caps passent à ×0.55 (+57% vs 2013-2014).",
    en: "📈 ECONOMY 2015: Majors surge in viewership — salaries & caps rise to ×0.55 (+57% vs 2013-2014).",
    es: "📈 ECONOMÍA 2015: Los Majors disparan la audiencia — salarios y topes suben a ×0.55 (+57% vs 2013-2014).",
    pt: "📈 ECONOMIA 2015: Majors explodem em audiência — salários e tetos sobem para ×0.55 (+57% vs 2013-2014).",
    ru: "📈 ЭКОНОМИКА 2015: Взрыв просмотров Major — зарплаты и потолки выросли до ×0.55 (+57% к 2013-2014).",
    de: "📈 WIRTSCHAFT 2015: Majors boomen bei den Zuschauern — Gehälter & Caps steigen auf ×0.55 (+57% vs 2013-2014)."
  });
  if (year === 2017) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2017 : Vague VC & ligues franchisées (ELEAGUE/ECS) — salaires pro ×0.80 (+45% vs 2016).",
    en: "📈 ECONOMY 2017: VC wave & franchise leagues (ELEAGUE/ECS) — pro salaries ×0.80 (+45% vs 2016).",
    es: "📈 ECONOMÍA 2017: Ola VC y ligas franquiciadas (ELEAGUE/ECS) — salarios pro ×0.80 (+45% vs 2016).",
    pt: "📈 ECONOMIA 2017: Onda VC e ligas franqueadas (ELEAGUE/ECS) — salários pro ×0.80 (+45% vs 2016).",
    ru: "📈 ЭКОНОМИКА 2017: Волна VC и франшизные лиги (ELEAGUE/ECS) — зарплаты про ×0.80 (+45% к 2016).",
    de: "📈 WIRTSCHAFT 2017: VC-Welle & Franchise-Ligen (ELEAGUE/ECS) — Pro-Gehälter ×0.80 (+45% vs 2016)."
  });
  if (year === 2020) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2020 : Boom online mondial & records de buyouts — salaires pro ×0.95 (ère Astralis/NAVI).",
    en: "📈 ECONOMY 2020: Global online boom & record buyouts — pro salaries ×0.95 (Astralis/NAVI era).",
    es: "📈 ECONOMÍA 2020: Boom online global y récords de buyouts — salarios pro ×0.95 (era Astralis/NAVI).",
    pt: "📈 ECONOMIA 2020: Boom online global e recordes de buyouts — salários pro ×0.95 (era Astralis/NAVI).",
    ru: "📈 ЭКОНОМИКА 2020: Мировой онлайн-бум и рекорды выкупов — зарплаты про ×0.95 (эра Astralis/NAVI).",
    de: "📈 WIRTSCHAFT 2020: Globaler Online-Boom & Rekord-Buyouts — Pro-Gehälter ×0.95 (Astralis/NAVI-Ära)."
  });
  if (year === 2023) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2023 : Arrivée de CS2 & VRS — base de référence 1.00× sur les salaires et dotations.",
    en: "📈 ECONOMY 2023: CS2 & VRS launch — 1.00× baseline for salaries and prize pools.",
    es: "📈 ECONOMÍA 2023: Llegada de CS2 y VRS — base de referencia 1.00× para salarios y premios.",
    pt: "📈 ECONOMIA 2023: Chegada do CS2 e VRS — base de referência 1.00× para salários e premiações.",
    ru: "📈 ЭКОНОМИКА 2023: Запуск CS2 и VRS — базовый коэффициент 1.00× для зарплат и призовых.",
    de: "📈 WIRTSCHAFT 2023: CS2- & VRS-Start — 1.00×-Referenzwert für Gehälter und Preisgelder."
  });
  if (year === 2025) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2025+ : Marché des superstars T1 (Falcons/Vitality/Spirit) — salaires & caps à 1.15× !",
    en: "📈 ECONOMY 2025+: T1 superstar market (Falcons/Vitality/Spirit) — salaries & caps at 1.15×!",
    es: "📈 ECONOMÍA 2025+: Mercado de superestrellas T1 (Falcons/Vitality/Spirit) — ¡salarios y topes a 1.15×!",
    pt: "📈 ECONOMIA 2025+: Mercado de superestrelas T1 (Falcons/Vitality/Spirit) — salários e tetos a 1.15×!",
    ru: "📈 ЭКОНОМИКА 2025+: Рынок суперзвёзд T1 (Falcons/Vitality/Spirit) — зарплаты и потолки 1.15×!",
    de: "📈 WIRTSCHAFT 2025+: T1-Superstar-Markt (Falcons/Vitality/Spirit) — Gehälter & Caps bei 1.15×!"
  });
  return null;
}

export function buildAnnualSeasonSnapshotFromState(state: PlayerState): AnnualSeasonSnapshot {
  const year = typeof state.year === "number" && Number.isFinite(state.year)
    ? Math.max(2012, Math.min(2099, Math.floor(state.year)))
    : 2026;
  const matchesPlayed = Math.round(safeNonNegFinite(state.matchesPlayed));
  const wins = Math.min(matchesPlayed, Math.round(safeNonNegFinite(state.wins)));
  const winratePct = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;
  const rawRating = getCareerRating(state);
  const avgRating = matchesPlayed > 0 && Number.isFinite(rawRating) ? Number(Math.max(0, rawRating).toFixed(2)) : 0;
  const currentSalary = Math.round(safeNonNegFinite(state.contract?.salary));
  const tier = state.contract?.tier ?? 3;
  const majorsWon = Math.round(safeNonNegFinite(state.majorsWon));
  const sTierWins = Math.round(safeNonNegFinite(state.sTierWins));
  const salaryCap = getStructureSalaryCap(tier, year, majorsWon, sTierWins);
  const capPct = salaryCap > 0 && currentSalary > 0 ? Math.min(999, Math.round((currentSalary / salaryCap) * 100)) : 0;
  const mercatoDealsThisYear = (state.mercatoHistory ?? []).filter((m) => m.year === year && m.mode !== "ai_trade").length;
  return {
    year,
    matchesPlayed,
    wins,
    winratePct,
    avgRating,
    currentSalary,
    salaryCap,
    capPct,
    majorsWon,
    sTierWins,
    mercatoDealsThisYear
  };
}

export function buildCareerJsonExportWithEconomy(
  state: PlayerState,
  econ: {
    currentSalary: number;
    careerPeakSalary: number;
    biggestBuyoutPaid: number;
    totalOrgPrizeMoney: number;
    sellOnEarnedTotal: number;
    deadlineDealsCount: number;
    captainGoalsCompleted: number;
    netMercatoBalance: number;
    activeLoansCount: number;
    activeSellOnCount: number;
    incomingSellOnCount: number;
    styleBadge: string;
  }
): string {
  const payload = {
    schema: "cs2-life-sim-career-export-v1",
    exportedAt: new Date().toISOString(),
    runSeed: state.runSeed ?? null,
    identity: {
      name: state.name,
      origin: state.origin,
      role: state.role,
      difficulty: state.difficulty,
      age: state.age,
      year: state.year,
      month: state.month + 1,
      team: state.contract?.teamName ?? "Agent Libre",
      captainRank: Boolean(state.captainRank)
    },
    career: {
      elo: Math.round(safeNonNegFinite(state.elo)),
      rating: Number(safeNonNegFinite(getCareerRating(state)).toFixed(2)),
      matchesPlayed: Math.round(safeNonNegFinite(state.matchesPlayed)),
      wins: Math.round(safeNonNegFinite(state.wins)),
      majorsWon: Math.round(safeNonNegFinite(state.majorsWon)),
      sTierWins: Math.round(safeNonNegFinite(state.sTierWins)),
      mvps: Math.round(safeNonNegFinite(state.mvps)),
      fans: Math.round(safeNonNegFinite(state.fans)),
      totalEarned: Math.round(safeNonNegFinite(state.totalEarned) * 100) / 100,
      ended: Boolean(state.ended),
      banType: state.banType ?? null
    },
    economy: {
      currentSalary: econ.currentSalary,
      careerPeakSalary: econ.careerPeakSalary,
      biggestBuyoutPaid: econ.biggestBuyoutPaid,
      totalOrgPrizeMoney: econ.totalOrgPrizeMoney,
      sellOnEarnedTotal: econ.sellOnEarnedTotal,
      deadlineDealsCount: econ.deadlineDealsCount,
      captainGoalsCompleted: econ.captainGoalsCompleted,
      netMercatoBalance: econ.netMercatoBalance,
      activeLoansCount: econ.activeLoansCount,
      activeSellOnCount: econ.activeSellOnCount,
      incomingSellOnCount: econ.incomingSellOnCount,
      styleBadge: econ.styleBadge
    }
  };
  return JSON.stringify(payload, null, 2);
}
