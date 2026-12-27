import { getFullYearEvents } from "../data/eventCalendar";
import { MAPS } from "../data/gameData";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { clamp, computeEraBuyoutMultiplier, computeEraSalaryMultiplier, formatMoney, getCareerRating } from "./utils";

/**
 * LOT CR — Official CS Grand Slam ($1,000,000 pool / $200,000 player share):
 * Win 4 eligible Big Events / Majors inside a rolling window of 10 events.
 */
export function isGrandSlamEligibleEvent(eventName: string, category?: string): boolean {
  if (category === "major" || category === "stier") return true;
  return /major|katowice|cologne|pro league|epl|blast|eleague|masters|iEM|pgl/i.test(eventName);
}

export function recordGrandSlamEventResult(
  state: PlayerState,
  eventName: string,
  teamName: string,
  wonTitle: boolean,
  lang: LangCode = "fr"
): { next: PlayerState; wonGrandSlam: boolean; message?: string } {
  const prev = state.grandSlamProgress ?? [];
  // Rolling 10-event window records BOTH wins and losses so old titles age out after 10 events
  const nextWindow = [
    ...prev,
    { year: state.year, month: state.month, eventName, teamName, won: wonTitle }
  ].slice(-10);
  const winsInWindow = nextWindow.filter((e) => e.won && e.teamName === teamName).length;

  const eraSalMult = computeEraSalaryMultiplier(state.year);
  const eraOrgMult = computeEraBuyoutMultiplier(state.year);
  const tierBase = state.contract?.tier === 1 ? 1_850_000 : state.contract?.tier === 2 ? 520_000 : 120_000;
  const prevOrgBudget = typeof state.orgBudget === "number" && Number.isFinite(state.orgBudget)
    ? state.orgBudget
    : Math.round(tierBase * eraOrgMult);
  const trimmedEvent = eventName.trim();
  const isMajorEvent =
    /major|dreamhack winter 201[34]|ems one katowice|esl one katowice 2015$|dreamhack cluj-napoca|mlg columbus|eleague (?:atlanta|boston)|pgl krak[oó]w|faceit london|starladder berlin 2019/i.test(trimmedEvent) ||
    (/^esl one katowice$/i.test(trimmedEvent) && state.year === 2015) ||
    /^esl one cologne\s+201[4-6]$/i.test(trimmedEvent) ||
    (/^esl one cologne$/i.test(trimmedEvent) && state.year >= 2014 && state.year <= 2016);
  const orgPrizeInjection = wonTitle ? Math.round((isMajorEvent ? 250_000 : 90_000) * eraSalMult) : 0;
  const nextOrgBudget = clamp(Math.round(prevOrgBudget + orgPrizeInjection), 0, 50_000_000);
  const prevTotalOrgPrize = typeof state.totalOrgPrizeMoney === "number" && Number.isFinite(state.totalOrgPrizeMoney) && state.totalOrgPrizeMoney > 0
    ? state.totalOrgPrizeMoney
    : 0;
  const nextTotalOrgPrize = wonTitle
    ? clamp(Math.round(prevTotalOrgPrize + orgPrizeInjection), 0, 500_000_000)
    : prevTotalOrgPrize > 0 ? prevTotalOrgPrize : state.totalOrgPrizeMoney;

  if (winsInWindow >= 4 && wonTitle) {
    const payout = Math.round(200_000 * eraSalMult);
    const pTxt = formatMoney(payout, lang);
    const oTxt = formatMoney(orgPrizeInjection, lang);
    return {
      next: {
        ...state,
        money: Math.round((state.money + payout) * 100) / 100,
        totalEarned: Math.round((state.totalEarned + payout) * 100) / 100,
        orgBudget: nextOrgBudget,
        totalOrgPrizeMoney: nextTotalOrgPrize,
        fans: state.fans + 18000,
        grandSlamWins: (state.grandSlamWins ?? 0) + 1,
        grandSlamProgress: [],
        stats: { ...state.stats, rep: clamp(state.stats.rep + 8) }
      },
      wonGrandSlam: true,
      message: pickLang(lang, {
        fr: `🏆💰 CS GRAND SLAM REMPORTÉ avec ${teamName} ! (+${pTxt} part joueur, +${oTxt} dotation org, +18k fans)`,
        en: `🏆💰 CS GRAND SLAM WON with ${teamName}! (+${pTxt} player share, +${oTxt} org prize, +18k fans)`,
        es: `🏆💰 ¡CS GRAND SLAM GANADO con ${teamName}! (+${pTxt} jugador, +${oTxt} club, +18k fans)`,
        pt: `🏆💰 CS GRAND SLAM CONQUISTADO com ${teamName}! (+${pTxt} jogador, +${oTxt} org, +18k fãs)`,
        ru: `🏆💰 CS GRAND SLAM ВЫИГРАН с ${teamName}! (+${pTxt} игроку, +${oTxt} клубу, +18k фанатов)`,
        de: `🏆💰 CS GRAND SLAM GEWONNEN mit ${teamName}! (+${pTxt} Spieler, +${oTxt} Org, +18k Fans)`
      })
    };
  }

  const oTxt = formatMoney(orgPrizeInjection, lang);
  return {
    next: { ...state, grandSlamProgress: nextWindow, ...(wonTitle ? { orgBudget: nextOrgBudget, totalOrgPrizeMoney: nextTotalOrgPrize } : {}) },
    wonGrandSlam: false,
    message: wonTitle
      ? pickLang(lang, {
          fr: `🥇 Grand Slam : ${winsInWindow}/4 titres (${nextWindow.length}/10 events) • +${oTxt} dotation org`,
          en: `🥇 Grand Slam: ${winsInWindow}/4 titles (${nextWindow.length}/10 events) • +${oTxt} org prize`,
          es: `🥇 Grand Slam: ${winsInWindow}/4 títulos (${nextWindow.length}/10 eventos) • +${oTxt} club`,
          pt: `🥇 Grand Slam: ${winsInWindow}/4 títulos (${nextWindow.length}/10 eventos) • +${oTxt} org`,
          ru: `🥇 Grand Slam: ${winsInWindow}/4 титулов (${nextWindow.length}/10 турниров) • +${oTxt} клубу`,
          de: `🥇 Grand Slam: ${winsInWindow}/4 Titel (${nextWindow.length}/10 Events) • +${oTxt} Org`
        })
      : undefined
  };
}

/**
 * LOT CR — Valve Major Roster Lock (within 2 months before an upcoming Major).
 */
export function getMajorRosterLockStatus(
  year: number,
  month: number
): { locked: boolean; upcomingMajorName?: string; monthsUntil?: number } {
  const eventsThisYear = getFullYearEvents(year);
  const eventsNextYear = getFullYearEvents(year + 1);
  const candidates = [
    ...eventsThisYear.map((e) => ({ ...e, y: year })),
    ...eventsNextYear.map((e) => ({ ...e, y: year + 1 }))
  ].filter((e) => e.category === "major");

  for (const ev of candidates) {
    const diff = (ev.y - year) * 12 + (ev.month - month);
    if (diff >= 0 && diff <= 2) {
      return { locked: true, upcomingMajorName: ev.name, monthsUntil: diff };
    }
  }
  return { locked: false };
}

export function applyRosterLockOnTransfer(
  state: PlayerState,
  lang: LangCode = "fr"
): { next: PlayerState; log?: string } {
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (!lock.locked || !lock.upcomingMajorName) return { next: state };
  return {
    next: {
      ...state,
      majorRosterLockedUntil: lock.upcomingMajorName
    },
    log: pickLang(lang, {
      fr: `⚠️ Valve Roster Lock (${lock.upcomingMajorName}) : transfert tardif -> passage obligé par Open/RMR Qualifier !`,
      en: `⚠️ Valve Roster Lock (${lock.upcomingMajorName}): late transfer -> must go through Open/RMR Qualifier!`,
      es: `⚠️ Valve Roster Lock (${lock.upcomingMajorName}): fichaje tardío -> ¡debes pasar por Open/RMR Qualifier!`,
      pt: `⚠️ Valve Roster Lock (${lock.upcomingMajorName}): transferência tardia -> precisa passar pelo Open/RMR Qualifier!`,
      ru: `⚠️ Valve Roster Lock (${lock.upcomingMajorName}): поздний трансфер -> путь через Open/RMR Qualifier!`,
      de: `⚠️ Valve Roster Lock (${lock.upcomingMajorName}): später Transfer -> Umweg über Open/RMR-Qualifier!`
    })
  };
}

/**
 * LOT CR — Franchise Player Contract Extension (+$2,500 bonus, +12% salary, +12 months).
 */
export function claimFranchisePlayerClause(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const c = state.contract;
  if (!c) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Aucun contrat pro actif.",
        en: "No active pro contract.",
        es: "Sin contrato pro activo.",
        pt: "Nenhum contrato pro ativo.",
        ru: "Нет активного про-контракта.",
        de: "Kein aktiver Profivertrag."
      })
    };
  }
  if (c.benched) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Indisponible tant que tu es sur le banc.",
        en: "Unavailable while benched.",
        es: "No disponible mientras estás en el banquillo.",
        pt: "Indisponível enquanto estiver no banco.",
        ru: "Недоступно, пока вы на скамейке.",
        de: "Nicht verfügbar, solange du auf der Bank sitzt."
      })
    };
  }
  if (state.franchiseTeam === c.teamName) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Déjà Franchise Player chez ${c.teamName}.`,
        en: `Already Franchise Player at ${c.teamName}.`,
        es: `Ya eres Franchise Player en ${c.teamName}.`,
        pt: `Já é Franchise Player na ${c.teamName}.`,
        ru: `Уже Franchise Player в ${c.teamName}.`,
        de: `Bereits Franchise Player bei ${c.teamName}.`
      })
    };
  }
  const rating = getCareerRating(state);
  if (rating < 1.12 || c.matchesInTeam < 5 || state.suspicion >= 20) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Requis : Rating ≥ 1.12, 5+ matchs dans l'équipe et Suspicion < 20%.",
        en: "Required: Rating ≥ 1.12, 5+ matches with team, and Suspicion < 20%.",
        es: "Requerido: Rating ≥ 1.12, 5+ partidos en el equipo y Sospecha < 20%.",
        pt: "Requerido: Rating ≥ 1.12, 5+ partidas no time e Suspeita < 20%.",
        ru: "Требуется: Rating ≥ 1.12, 5+ матчей в команде и Подозрение < 20%.",
        de: "Erforderlich: Rating ≥ 1.12, 5+ Team-Matches und Verdacht < 20%."
      })
    };
  }
  const bonus = 2500;
  const newSalary = Math.round(c.salary * 1.12);
  const bonusTxt = formatMoney(bonus, lang);
  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money + bonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + bonus) * 100) / 100,
      franchiseTeam: c.teamName,
      stats: { ...state.stats, rep: clamp(state.stats.rep + 4) },
      contract: {
        ...c,
        salary: newSalary,
        monthsLeft: c.monthsLeft + 12,
        yearsTotal: c.yearsTotal + 1,
        trust: clamp(c.trust + 5, 0, 100)
      }
    },
    msg: pickLang(lang, {
      fr: `⭐ Statut Franchise Player chez ${c.teamName} ! (+${bonusTxt} prime, +12% salaire, +12 mois)`,
      en: `⭐ Franchise Player status at ${c.teamName}! (+${bonusTxt} bonus, +12% salary, +12 mo)`,
      es: `⭐ ¡Estatus Franchise Player en ${c.teamName}! (+${bonusTxt} bono, +12% salario, +12 m)`,
      pt: `⭐ Status Franchise Player na ${c.teamName}! (+${bonusTxt} bônus, +12% salário, +12 m)`,
      ru: `⭐ Статус Franchise Player в ${c.teamName}! (+${bonusTxt} бонус, +12% зарплата, +12 мес.)`,
      de: `⭐ Franchise-Player-Status bei ${c.teamName}! (+${bonusTxt} Bonus, +12% Gehalt, +12 Mon.)`
    })
  };
}

/**
 * LOT CT — Travel Fatigue & Strategic Event Skip + Map-Targeted Team Scrim.
 */
export function adjustSeasonFatigue(state: PlayerState, delta: number): PlayerState {
  return {
    ...state,
    seasonFatigue: clamp((state.seasonFatigue ?? 0) + delta, 0, 100)
  };
}

export function skipMinorEventForRecovery(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.fatigueSkipMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Repos de tournée déjà effectué ce mois-ci.",
        en: "Tour recovery already taken this month.",
        es: "Descanso de gira ya realizado este mes.",
        pt: "Descanso de turnê já feito este mês.",
        ru: "Восстановление после тура уже использовано в этом месяце.",
        de: "Tour-Erholung diesen Monat bereits genutzt."
      })
    };
  }
  const fatigue = state.seasonFatigue ?? 0;
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "1 AP requis.",
        en: "1 AP required.",
        es: "1 AP requerido.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }
  if (fatigue <= 0) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Fatigue de tournée déjà à 0%.",
        en: "Travel fatigue is already 0%.",
        es: "La fatiga de gira ya está en 0%.",
        pt: "A fadiga de viagem já está em 0%.",
        ru: "Усталость от перелётов уже 0%.",
        de: "Reisemüdigkeit bereits bei 0%."
      })
    };
  }
  const nextFatigue = Math.max(0, fatigue - 25);
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      seasonFatigue: nextFatigue,
      fatigueSkipMonthKey: mk,
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy + 8),
        mental: clamp(state.stats.mental + 3)
      }
    },
    msg: pickLang(lang, {
      fr: `🧘 Tournoi mineur skippé : Fatigue ${fatigue}% → ${nextFatigue}% (+8 ⚡, +3 Mental)`,
      en: `🧘 Minor event skipped: Fatigue ${fatigue}% → ${nextFatigue}% (+8 ⚡, +3 Mental)`,
      es: `🧘 Torneo menor omitido: Fatiga ${fatigue}% → ${nextFatigue}% (+8 ⚡, +3 Mental)`,
      pt: `🧘 Torneio menor pulado: Fadiga ${fatigue}% → ${nextFatigue}% (+8 ⚡, +3 Mental)`,
      ru: `🧘 Мелкий турнир пропущен: Усталость ${fatigue}% → ${nextFatigue}% (+8 ⚡, +3 Менталка)`,
      de: `🧘 Kleines Turnier übersprungen: Müdigkeit ${fatigue}% → ${nextFatigue}% (+8 ⚡, +3 Mental)`
    })
  };
}

export function runTeamMapScrim(
  state: PlayerState,
  mapName: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.contract && !state.academy && !state.ownTeam) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Requis : contrat pro, académie ou équipe perso pour un Scrim.",
        en: "Required: pro contract, academy, or own team for a Scrim.",
        es: "Requerido: contrato pro, academia o equipo propio para un Scrim.",
        pt: "Requerido: contrato pro, academia ou time próprio para um Scrim.",
        ru: "Для скрима нужен про-контракт, академия или своя команда.",
        de: "Erforderlich: Profivertrag, Akademie oder eigenes Team für ein Scrim."
      })
    };
  }
  if (!MAPS.includes(mapName as typeof MAPS[number])) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Map non reconnue.",
        en: "Unrecognized map.",
        es: "Mapa no reconocido.",
        pt: "Mapa não reconhecido.",
        ru: "Неизвестная карта.",
        de: "Unbekannte Map."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "1 AP requis.",
        en: "1 AP required.",
        es: "1 AP requerido.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }
  if (state.stats.energy < 10) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "10% Énergie requise.",
        en: "10% Energy required.",
        es: "10% Energía requerida.",
        pt: "10% Energia necessária.",
        ru: "Требуется 10% энергии.",
        de: "10% Energie erforderlich."
      })
    };
  }
  const cur = state.mapPool?.[mapName] ?? 42;
  if (cur >= 100) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `${mapName} est déjà maîtrisée à 100%.`,
        en: `${mapName} is already mastered at 100%.`,
        es: `${mapName} ya está dominado al 100%.`,
        pt: `${mapName} já está dominado em 100%.`,
        ru: `${mapName} уже освоена на 100%.`,
        de: `${mapName} ist bereits zu 100% gemeistert.`
      })
    };
  }
  const nextVal = clamp(cur + 10);
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      mapPool: { ...(state.mapPool ?? {}), [mapName]: nextVal },
      pracLevel: clamp(state.pracLevel + 4),
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - 10),
        sense: clamp(state.stats.sense + 1)
      }
    },
    msg: pickLang(lang, {
      fr: `🎯 Team Scrim ${mapName} : ${cur}% → ${nextVal}% (+4% PRAC, +1 Sense)`,
      en: `🎯 Team Scrim ${mapName}: ${cur}% → ${nextVal}% (+4% PRAC, +1 Sense)`,
      es: `🎯 Team Scrim ${mapName}: ${cur}% → ${nextVal}% (+4% PRAC, +1 Sense)`,
      pt: `🎯 Team Scrim ${mapName}: ${cur}% → ${nextVal}% (+4% PRAC, +1 Sense)`,
      ru: `🎯 Командный скрим ${mapName}: ${cur}% → ${nextVal}% (+4% PRAC, +1 Sense)`,
      de: `🎯 Team-Scrim ${mapName}: ${cur}% → ${nextVal}% (+4% PRAC, +1 Sense)`
    })
  };
}

/**
 * LOT CU — Named HLTV MVP Medal Award (era-safe, zero duplicates).
 */
export function awardNamedMvpMedal(
  state: PlayerState,
  year: number,
  eventName: string,
  rating: number
): PlayerState {
  const prev = state.namedMvpMedals ?? [];
  if (prev.some((m) => m.year === year && m.eventName === eventName)) {
    return state;
  }
  const mvpCash = state.contract?.mvpBonus ?? 0;
  return {
    ...state,
    money: mvpCash > 0 ? Math.round((state.money + mvpCash) * 100) / 100 : state.money,
    totalEarned: mvpCash > 0 ? Math.round((state.totalEarned + mvpCash) * 100) / 100 : state.totalEarned,
    namedMvpMedals: [{ year, eventName, rating: Number(rating.toFixed(2)) }, ...prev].slice(0, 40)
  };
}
