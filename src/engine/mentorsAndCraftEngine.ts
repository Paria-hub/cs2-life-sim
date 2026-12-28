import { getEraTeams, isRealHltvPro, PRO_PLAYERS, TIER_CONTRACT_RULES } from "../data/gameData";
import { getTeamRosterForYear } from "../data/rostersByEra";
import { generateTeammates } from "./gameLogic";
import { applyRosterLockOnTransfer } from "./grandSlamAndCareerProEngine";
import { computeBuyoutClause } from "./proCareerEngine";
import { getMonthKey } from "./socialEngine";
import { pickLang } from "../i18n/uiText";
import { clamp, formatMoney, getCareerRating, getEraScaledSalaryRange, rand } from "./utils";
import type { Contract, LangCode, PlayerState } from "../types/game";

// ── Lot U: Mentors & Retired Legends 1-on-1 ─────────────────────────────────
export interface MentorDef {
  id: string;
  name: string;
  flag: string;
  perkName: string;
  cost: number;
  statKey: "aim" | "sense" | "clutch" | "mental";
  statGain: number;
  minYear: number;
}

export const MENTOR_DEFS: readonly MentorDef[] = [
  { id: "get_right", name: "GeT_RiGhT", flag: "🇸🇪", perkName: "Clutch Sense", cost: 450, statKey: "clutch", statGain: 3, minYear: 2021 },
  { id: "kennys", name: "kennyS", flag: "🇫🇷", perkName: "AWP Flick", cost: 500, statKey: "aim", statGain: 3, minYear: 2023 },
  { id: "olofmeister", name: "olofmeister", flag: "🇸🇪", perkName: "Major Composure", cost: 480, statKey: "mental", statGain: 3, minYear: 2021 },
  { id: "gla1ve", name: "gla1ve", flag: "🇩🇰", perkName: "IGL Anti-Strat", cost: 520, statKey: "sense", statGain: 3, minYear: 2025 }
];

export function canTrainWithMentor(state: PlayerState, lang: LangCode = "fr"): { ok: boolean; reason: string } {
  if (state.contract || state.elo >= 1800 || state.fans >= 1500) return { ok: true, reason: "" };
  return {
    ok: false,
    reason: pickLang(lang, {
      fr: "Pro OU ≥ 1 800 Elo OU ≥ 1 500 fans requis.",
      en: "Pro OR ≥ 1,800 Elo OR ≥ 1,500 fans required.",
      es: "Pro O ≥ 1.800 Elo O ≥ 1.500 fans requeridos.",
      pt: "Pro OU ≥ 1.800 Elo OU ≥ 1.500 fãs necessários.",
      ru: "Нужен про-контракт, ≥ 1 800 Elo или ≥ 1 500 фанатов.",
      de: "Profi ODER ≥ 1.800 Elo ODER ≥ 1.500 Fans nötig."
    })
  };
}

export function trainWithMentor(
  state: PlayerState,
  mentorId: string,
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
        ru: "Карьера завершена или бан.",
        de: "Karriere beendet oder gebannt."
      })
    };
  }
  const elig = canTrainWithMentor(state, lang);
  if (!elig.ok) return { ok: false, next: state, reason: elig.reason };
  const def = MENTOR_DEFS.find((m) => m.id === mentorId);
  if (!def) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Mentor inconnu.",
        en: "Unknown mentor.",
        es: "Mentor desconocido.",
        pt: "Mentor desconhecido.",
        ru: "Неизвестный наставник.",
        de: "Unbekannter Mentor."
      })
    };
  }
  if (state.year < def.minYear) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `${def.name} est disponible en coaching à partir de ${def.minYear}.`,
        en: `${def.name} is available for mentoring starting in ${def.minYear}.`,
        es: `${def.name} estará disponible como mentor desde ${def.minYear}.`,
        pt: `${def.name} estará disponível como mentor a partir de ${def.minYear}.`,
        ru: `${def.name} доступен как наставник с ${def.minYear} года.`,
        de: `${def.name} ist ab ${def.minYear} als Mentor verfügbar.`
      })
    };
  }
  const owned = state.mentorPerks ?? [];
  if (owned.includes(def.id)) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Perk déjà débloqué.",
        en: "Perk already unlocked.",
        es: "Perk ya desbloqueado.",
        pt: "Perk já desbloqueado.",
        ru: "Перк уже открыт.",
        de: "Perk bereits freigeschaltet."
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
        es: "1 AP requerido.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }
  if (state.money < def.cost) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `${formatMoney(def.cost, lang)} requis.`,
        en: `${formatMoney(def.cost, lang)} required.`,
        es: `${formatMoney(def.cost, lang)} requeridos.`,
        pt: `${formatMoney(def.cost, lang)} necessários.`,
        ru: `Требуется ${formatMoney(def.cost, lang)}.`,
        de: `${formatMoney(def.cost, lang)} erforderlich.`
      })
    };
  }

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money - def.cost) * 100) / 100,
      mentorPerks: [...owned, def.id],
      stats: {
        ...state.stats,
        [def.statKey]: clamp(state.stats[def.statKey] + def.statGain, 10, 100)
      }
    }
  };
}

// ── Lot V: Bidirectional Mercato (Incoming Team Offers) ──────────────────────
export function rollIncomingTeamOffer(state: PlayerState): PlayerState {
  const mk = getMonthKey(state.year, state.month);
  const activeOffer = state.incomingOffer?.expiresMonthKey === mk ? state.incomingOffer : null;
  if (state.banType || state.ended || activeOffer || state.elo < 1650 || Math.random() > 0.25) {
    return activeOffer === state.incomingOffer ? state : { ...state, incomingOffer: null };
  }
  const rating = getCareerRating(state);
  const targetTier: 1 | 2 | 3 = state.elo >= 2250 && rating >= 1.1 ? 1 : state.elo >= 1850 ? 2 : 3;
  const candidates = getEraTeams(state.year).filter(
    (t) => t.tier === targetTier && t.name !== state.contract?.teamName
  );
  const team = candidates[rand(0, Math.max(0, candidates.length - 1))];
  if (!team) return { ...state, incomingOffer: null };

  const rule = TIER_CONTRACT_RULES[targetTier];
  const eraRange = getEraScaledSalaryRange(rule.salaryRange, state.year);
  const salary = clamp(Math.round((eraRange[0] + eraRange[1]) * 0.55), eraRange[0], eraRange[1]);
  return {
    ...state,
    incomingOffer: {
      teamName: team.name,
      tier: targetTier,
      country: team.country,
      salary,
      months: 12,
      expiresMonthKey: mk
    }
  };
}

export function respondIncomingOffer(state: PlayerState, accept: boolean): { ok: boolean; next: PlayerState } {
  const offer = state.incomingOffer;
  if (!offer) return { ok: false, next: state };
  if (offer.expiresMonthKey !== getMonthKey(state.year, state.month)) {
    return { ok: false, next: { ...state, incomingOffer: null } };
  }
  if (!accept) return { ok: true, next: { ...state, incomingOffer: null } };

  const rule = TIER_CONTRACT_RULES[offer.tier];
  const roster = getTeamRosterForYear(offer.teamName, state.year);
  const teammates = roster && roster.length >= 4
    ? roster.slice(0, 4).map((p, i) => ({
        id: `inc_${i}`,
        name: p.name,
        flag: p.flag,
        role: p.role,
        age: rand(19, 27),
        affinity: 60,
        rating: p.rating
      }))
    : generateTeammates(false);

  const newContract: Contract = {
    teamName: offer.teamName,
    tier: offer.tier,
    country: offer.country,
    salary: offer.salary,
    yearsTotal: 1,
    monthsLeft: offer.months,
    monthsPlayed: 0,
    matchesInTeam: 0,
    trust: 66,
    benched: false,
    isTop5: false,
    minRating: rule.minRating,
    minMatches: rule.minMatches,
    minPrac: rule.minPrac,
    minChemistry: rule.minChemistry,
    majorsAtSign: state.majorsWon,
    buyoutClause: computeBuyoutClause(offer.salary, offer.months, offer.tier),
    teammates
  };

  const nextMetPros = { ...(state.metPros ?? {}) };
  for (const m of teammates) {
    const def = PRO_PLAYERS.find((p) => isRealHltvPro(p) && p.name.toLowerCase() === m.name.toLowerCase());
    if (def && !nextMetPros[def.id]) {
      nextMetPros[def.id] = { metAt: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`, source: "prac" };
    }
  }
  const signed: PlayerState = {
    ...state,
    academy: null,
    metPros: nextMetPros,
    ownTeam: null,
    franchiseTeam: state.franchiseTeam === offer.teamName ? state.franchiseTeam : undefined,
    incomingOffer: null,
    contract: newContract
  };
  return {
    ok: true,
    next: applyRosterLockOnTransfer(signed).next
  };
}

// ── Lot W: Sticker Capsules & Skin Craft ─────────────────────────────────────
export function openTeamStickerCapsule(
  state: PlayerState,
  lang: LangCode = "fr"
): {
  ok: boolean;
  next: PlayerState;
  sticker?: { team: string; rarity: "Paper" | "Holo" | "Gold"; value: number };
  reason?: string;
} {
  const price = 2.0;
  if (state.money < price) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `${formatMoney(price, lang)} requis.`,
        en: `${formatMoney(price, lang)} required.`,
        es: `${formatMoney(price, lang)} requeridos.`,
        pt: `${formatMoney(price, lang)} necessários.`,
        ru: `Требуется ${formatMoney(price, lang)}.`,
        de: `${formatMoney(price, lang)} erforderlich.`
      })
    };
  }

  const teams = getEraTeams(state.year).slice(0, 16);
  const team = teams[rand(0, Math.max(0, teams.length - 1))]?.name ?? "Vitality";
  const r = Math.random() * 100;
  // Bounded EV strictly < $2.00
  const rarity: "Paper" | "Holo" | "Gold" = r < 1.5 ? "Gold" : r < 14 ? "Holo" : "Paper";
  const value = rarity === "Gold" ? 18 : rarity === "Holo" ? 3.2 : 0.45;
  const entry = { id: `st_${Date.now()}_${rand(1, 999)}`, team, rarity, value };

  return {
    ok: true,
    sticker: { team, rarity, value },
    next: {
      ...state,
      money: Math.round((state.money - price) * 100) / 100,
      teamStickersOwned: [entry, ...(state.teamStickersOwned ?? [])].slice(0, 60)
    }
  };
}

export function applyStickerToSkin(
  state: PlayerState,
  stickerId: string,
  skinId: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  const sticker = (state.teamStickersOwned ?? []).find((s) => s.id === stickerId);
  const skin = state.skins.find((s) => s.id === skinId);
  if (!sticker || !skin) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Sticker ou skin introuvable.",
        en: "Sticker or skin not found.",
        es: "Sticker o skin no encontrada.",
        pt: "Adesivo ou skin não encontrado.",
        ru: "Наклейка или скин не найдены.",
        de: "Sticker oder Skin nicht gefunden."
      })
    };
  }

  // Applied sticker adds only 35% of sticker value to skin (anti-exploit EV cap)
  const valueBump = Math.round(sticker.value * 0.35 * 100) / 100;
  const nextSkins = state.skins.map((s) =>
    s.id === skinId ? { ...s, value: Math.round((s.value + valueBump) * 100) / 100 } : s
  );
  return {
    ok: true,
    next: {
      ...state,
      skins: nextSkins,
      teamStickersOwned: (state.teamStickersOwned ?? []).filter((s) => s.id !== stickerId)
    }
  };
}

// ── Lot X: All-Star Showmatch & Career Records ───────────────────────────────
export function playAllStarShowmatch(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; won: boolean; next: PlayerState; reason?: string } {
  if (state.banType || state.ended) {
    return {
      ok: false,
      won: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Carrière terminée ou bannie.",
        en: "Career ended or banned.",
        es: "Carrera terminada o baneada.",
        pt: "Carreira encerrada ou banida.",
        ru: "Карьера завершена или бан.",
        de: "Karriere beendet oder gebannt."
      })
    };
  }
  if (state.elo < 2100 && state.majorsWon === 0) {
    return {
      ok: false,
      won: false,
      next: state,
      reason: pickLang(lang, {
        fr: "2100+ Elo ou 1 Major requis pour le All-Star.",
        en: "2100+ Elo or 1 Major required for All-Star.",
        es: "2100+ Elo o 1 Major requerido para el All-Star.",
        pt: "2100+ Elo ou 1 Major necessário para o All-Star.",
        ru: "Нужно 2100+ Elo или 1 Major для All-Star.",
        de: "2100+ Elo oder 1 Major für das All-Star nötig."
      })
    };
  }
  const yearKey = `${state.year}`;
  if (state.allStarMonthKey === yearKey) {
    return {
      ok: false,
      won: false,
      next: state,
      reason: pickLang(lang, {
        fr: "All-Star déjà joué cette année.",
        en: "All-Star already played this year.",
        es: "All-Star ya jugado este año.",
        pt: "All-Star já jogado este ano.",
        ru: "All-Star уже сыгран в этом году.",
        de: "All-Star dieses Jahr bereits gespielt."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      won: false,
      next: state,
      reason: pickLang(lang, {
        fr: "1 AP requis.",
        en: "1 AP required.",
        es: "1 AP requerido.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }

  const won = Math.random() < 0.55;
  const prize = won ? 1500 : 400;
  return {
    ok: true,
    won,
    next: {
      ...state,
      ap: state.ap - 1,
      allStarMonthKey: yearKey,
      money: Math.round((state.money + prize) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
      fans: state.fans + (won ? 800 : 250)
    }
  };
}

export function updateCareerRecords(state: PlayerState, matchRating: number, won: boolean, prize = 0): PlayerState {
  const prev = state.careerRecords ?? {
    bestMatchRating: 0,
    bestWinStreak: 0,
    currentWinStreak: 0,
    biggestPrize: 0,
    youngestMajorAge: null
  };
  const currentWinStreak = won ? prev.currentWinStreak + 1 : 0;
  return {
    ...state,
    careerRecords: {
      bestMatchRating: Math.max(prev.bestMatchRating, Number(matchRating.toFixed(2))),
      bestWinStreak: Math.max(prev.bestWinStreak, currentWinStreak),
      currentWinStreak,
      biggestPrize: Math.max(prev.biggestPrize, prize),
      youngestMajorAge:
        state.majorsWon > 0 && (prev.youngestMajorAge === null || state.age < prev.youngestMajorAge)
          ? state.age
          : prev.youngestMajorAge
    }
  };
}
