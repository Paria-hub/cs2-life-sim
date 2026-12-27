import { pickLang } from "../i18n/uiText";
import { clamp, formatMoney, rand } from "./utils";
import type { CompetitiveRegion, LangCode, PlayerState, RoleId } from "../types/game";

export interface RegionalEventDef {
  id: string;
  region: CompetitiveRegion;
  name: string;
  prize: number;
  fans: number;
  minElo: number;
}

export const REGIONAL_EVENTS: readonly RegionalEventDef[] = [
  { id: "esl_eu", region: "EU", name: "ESL Challenger Katowice / Jönköping", prize: 6500, fans: 1200, minElo: 1700 },
  { id: "esl_na", region: "NA", name: "ESL Challenger Atlanta", prize: 5500, fans: 950, minElo: 1550 },
  { id: "blast_sa", region: "SA", name: "BLAST Americas / FiReLEAGUE", prize: 5000, fans: 1100, minElo: 1550 },
  { id: "cct_cis", region: "CIS", name: "CIS Regional Cup / BetBoom Dacha", prize: 5800, fans: 1050, minElo: 1650 },
  { id: "pw_asia", region: "ASIA", name: "Perfect World Asia League", prize: 5200, fans: 900, minElo: 1500 }
];

export const REGION_LABELS: Record<CompetitiveRegion, string> = {
  EU: "🇪🇺 Europe",
  NA: "🇺🇸 North America",
  SA: "🇧🇷 South America",
  CIS: "🇷🇺 CIS",
  ASIA: "🌏 Asia-Pacific"
};

export function getRegionLabel(region: CompetitiveRegion, lang: LangCode = "fr"): string {
  switch (region) {
    case "EU":
      return pickLang(lang, { fr: "🇪🇺 Europe", en: "🇪🇺 Europe", es: "🇪🇺 Europa", pt: "🇪🇺 Europa", ru: "🇪🇺 Европа", de: "🇪🇺 Europa" });
    case "NA":
      return pickLang(lang, { fr: "🇺🇸 Amérique du Nord", en: "🇺🇸 North America", es: "🇺🇸 Norteamérica", pt: "🇺🇸 América do Norte", ru: "🇺🇸 Северная Америка", de: "🇺🇸 Nordamerika" });
    case "SA":
      return pickLang(lang, { fr: "🇧🇷 Amérique du Sud", en: "🇧🇷 South America", es: "🇧🇷 Sudamérica", pt: "🇧🇷 América do Sul", ru: "🇧🇷 Южная Америка", de: "🇧🇷 Südamerika" });
    case "CIS":
      return pickLang(lang, { fr: "🇷🇺 CEI / CIS", en: "🇷🇺 CIS", es: "🇷🇺 CEI / CIS", pt: "🇷🇺 CEI / CIS", ru: "🇷🇺 СНГ", de: "🇷🇺 GUS / CIS" });
    case "ASIA":
      return pickLang(lang, { fr: "🌏 Asie-Pacifique", en: "🌏 Asia-Pacific", es: "🌏 Asia-Pacífico", pt: "🌏 Ásia-Pacífico", ru: "🌏 Азия и Тихий океан", de: "🌏 Asien-Pazifik" });
  }
}

export function inferRegionFromOrigin(origin: string): CompetitiveRegion {
  if (origin === "BR") return "SA";
  if (origin === "RU") return "CIS";
  if (origin === "US" || origin === "CA") return "NA";
  if (origin === "MN" || origin === "CN" || origin === "AU") return "ASIA";
  return "EU";
}

export function transferCompetitiveRegion(
  state: PlayerState,
  target: CompetitiveRegion,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  const current = state.competitiveRegion ?? inferRegionFromOrigin(state.origin);
  if (current === target) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Déjà dans cette région.",
        en: "Already in this region.",
        es: "Ya estás en esta región.",
        pt: "Já está nesta região.",
        ru: "Вы уже в этом регионе.",
        de: "Bereits in dieser Region."
      })
    };
  }
  if (state.elo < 1500 && !state.contract) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "1500 Elo ou contrat pro requis pour changer de région.",
        en: "1500 Elo or pro contract required to switch region.",
        es: "1500 Elo o contrato pro requerido para cambiar de región.",
        pt: "1500 Elo ou contrato pro necessário para mudar de região.",
        ru: "Нужно 1500 Elo или про-контракт для смены региона.",
        de: "1500 Elo oder Profivertrag für Regionswechsel nötig."
      })
    };
  }
  const cost = state.contract ? 600 : 1200;
  if (state.money < cost) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `${formatMoney(cost, lang)} requis pour le déménagement.`,
        en: `${formatMoney(cost, lang)} required to relocate.`,
        es: `${formatMoney(cost, lang)} requeridos para mudarte.`,
        pt: `${formatMoney(cost, lang)} necessários para mudança.`,
        ru: `Требуется ${formatMoney(cost, lang)} для переезда.`,
        de: `${formatMoney(cost, lang)} für den Umzug nötig.`
      })
    };
  }

  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - cost) * 100) / 100,
      competitiveRegion: target,
      languageBarrierMonths: 2,
      stats: { ...state.stats, sense: clamp(state.stats.sense - 1, 10, 100) }
    }
  };
}

export function playRegionalEvent(
  state: PlayerState,
  eventId: string,
  lang: LangCode = "fr"
): { ok: boolean; won: boolean; prize: number; next: PlayerState; reason?: string } {
  const ev = REGIONAL_EVENTS.find((e) => e.id === eventId);
  if (!ev) {
    return {
      ok: false,
      won: false,
      prize: 0,
      next: state,
      reason: pickLang(lang, {
        fr: "Tournoi inconnu.",
        en: "Unknown tournament.",
        es: "Torneo desconocido.",
        pt: "Torneio desconhecido.",
        ru: "Неизвестный турнир.",
        de: "Unbekanntes Turnier."
      })
    };
  }
  const curRegion = state.competitiveRegion ?? inferRegionFromOrigin(state.origin);
  if (curRegion !== ev.region) {
    return {
      ok: false,
      won: false,
      prize: 0,
      next: state,
      reason: pickLang(lang, {
        fr: `Réservé à la région ${ev.region}.`,
        en: `Restricted to ${ev.region} region.`,
        es: `Reservado a la región ${ev.region}.`,
        pt: `Restrito à região ${ev.region}.`,
        ru: `Доступно только региону ${ev.region}.`,
        de: `Nur für Region ${ev.region}.`
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      won: false,
      prize: 0,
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
  if (state.elo < ev.minElo) {
    return {
      ok: false,
      won: false,
      prize: 0,
      next: state,
      reason: pickLang(lang, {
        fr: `${ev.minElo}+ Elo requis.`,
        en: `${ev.minElo}+ Elo required.`,
        es: `${ev.minElo}+ Elo requeridos.`,
        pt: `${ev.minElo}+ Elo necessários.`,
        ru: `Требуется ${ev.minElo}+ Elo.`,
        de: `${ev.minElo}+ Elo erforderlich.`
      })
    };
  }
  if ((state.academyCooldowns?.[ev.id] ?? 0) > 0) {
    return {
      ok: false,
      won: false,
      prize: 0,
      next: state,
      reason: pickLang(lang, {
        fr: "Tournoi régional déjà joué ce mois-ci (1×/mois).",
        en: "Regional event already played this month (1×/mo).",
        es: "Torneo regional ya jugado este mes (1×/mes).",
        pt: "Torneio regional já disputado este mês (1×/mês).",
        ru: "Региональный турнир уже сыгран в этом месяце (1×/мес).",
        de: "Regional-Turnier diesen Monat bereits gespielt (1×/Mon.)."
      })
    };
  }

  const barrierPenalty = (state.languageBarrierMonths ?? 0) > 0 ? -0.06 : 0;
  const winProb = clamp(0.48 + (state.elo - ev.minElo) / 1200 + (state.pracLevel - 35) * 0.002 + barrierPenalty, 0.25, 0.85);
  const won = Math.random() < winProb;
  const prize = won ? ev.prize : rand(0, Math.round(ev.prize * 0.15));

  return {
    ok: true,
    won,
    prize,
    next: {
      ...state,
      ap: state.ap - 1,
      lansPlayed: state.lansPlayed + 1,
      academyCooldowns: { ...(state.academyCooldowns ?? {}), [ev.id]: 1 },
      money: Math.round((state.money + prize) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
      fans: state.fans + (won ? ev.fans : Math.round(ev.fans * 0.25))
    }
  };
}

// ── Lot J: Newgen Generator & Draft Académie (2027–2040+) ────────────────────
const NEWGEN_PREFIXES = ["kyr", "nex", "zav", "m0x", "val", "ryn", "k4i", "sor", "drx", "l1n", "v3x", "taz"];
const NEWGEN_SUFFIXES = ["on", "ix", "ek", "az", "ey", "0w", "is", "ur", "ia", "zz"];
const NEWGEN_FLAGS: Record<CompetitiveRegion, string[]> = {
  EU: ["🇫🇷", "🇩🇪", "🇩🇰", "🇸🇪", "🇵🇱", "🇪🇸"],
  NA: ["🇺🇸", "🇨🇦"],
  SA: ["🇧🇷", "🇦🇷"],
  CIS: ["🇷🇺", "🇺🇦", "🇰🇿"],
  ASIA: ["🇲🇳", "🇨🇳", "🇦🇺"]
};
const ROLES: readonly RoleId[] = ["AWPer", "Entry", "IGL", "Lurker", "Support"];

export function generateNewgensForYear(year: number, region: CompetitiveRegion): NonNullable<PlayerState["newgenPool"]> {
  const flags = NEWGEN_FLAGS[region];
  return Array.from({ length: 4 }, (_, i) => {
    const p = NEWGEN_PREFIXES[(year + i * 3) % NEWGEN_PREFIXES.length] ?? "nex";
    const s = NEWGEN_SUFFIXES[(year * 2 + i) % NEWGEN_SUFFIXES.length] ?? "ix";
    const potential = 74 + ((year * 7 + i * 11) % 24);
    const elo = clamp(1650 + potential * 8 + ((i * 37) % 120) - 40, 1750, 2650);
    return {
      id: `ng_${year}_${region}_${i}`,
      name: `${p}${s}`,
      flag: flags[i % flags.length] ?? "🇪🇺",
      role: ROLES[(year + i) % ROLES.length] ?? "Entry",
      age: 15 + ((year + i) % 4),
      potential,
      elo,
      region
    };
  });
}

export function draftNewgenIntoOrg(
  state: PlayerState,
  newgenId: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  const org = state.ownTeam?.org;
  if (!state.ownTeam || !org) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Fonde d'abord ta Structure.",
        en: "Found your Org first.",
        es: "Funda primero tu club.",
        pt: "Funde primeiro sua organização.",
        ru: "Сначала создайте организацию.",
        de: "Gründe zuerst deine Org."
      })
    };
  }
  if (state.ownTeam.members.length >= 5) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Roster complet (5/5).",
        en: "Roster full (5/5).",
        es: "Plantilla completa (5/5).",
        pt: "Elenco completo (5/5).",
        ru: "Состав полон (5/5).",
        de: "Roster voll (5/5)."
      })
    };
  }
  const pool = state.newgenPool ?? [];
  const ng = pool.find((n) => n.id === newgenId);
  if (!ng) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Pépite introuvable.",
        en: "Prospect not found.",
        es: "Promesa no encontrada.",
        pt: "Promessa não encontrada.",
        ru: "Талант не найден.",
        de: "Talent nicht gefunden."
      })
    };
  }
  if (state.ownTeam.members.some((m) => m.name === ng.name)) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Déjà dans le roster.",
        en: "Already on the roster.",
        es: "Ya está en el roster.",
        pt: "Já está no elenco.",
        ru: "Уже в составе.",
        de: "Bereits im Roster."
      })
    };
  }

  const signCost = 600;
  if (org.treasury < signCost) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `Trésorerie insuffisante (${formatMoney(signCost, lang)}).`,
        en: `Insufficient treasury (${formatMoney(signCost, lang)} required).`,
        es: `Caja insuficiente (${formatMoney(signCost, lang)} requeridos).`,
        pt: `Caixa insuficiente (${formatMoney(signCost, lang)} necessários).`,
        ru: `Недостаточно средств в казне (нужно ${formatMoney(signCost, lang)}).`,
        de: `Kasse zu niedrig (${formatMoney(signCost, lang)} erforderlich).`
      })
    };
  }

  return {
    ok: true,
    next: {
      ...state,
      newgenPool: pool.filter((n) => n.id !== newgenId),
      ownTeam: {
        ...state.ownTeam,
        members: [...state.ownTeam.members, { id: ng.id, name: ng.name, flag: ng.flag, role: ng.role, elo: ng.elo }],
        org: { ...org, treasury: Math.max(0, org.treasury - signCost) }
      }
    }
  };
}
