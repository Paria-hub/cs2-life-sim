import { getFullYearEvents } from "../data/eventCalendar";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS, TIER_CONTRACT_RULES } from "../data/gameData";
import { getPlayerSnapshotForYear, resolvePlayerEraState } from "../data/teamHistory";
import { pickLang } from "../i18n/uiText";
import { stepSeededRng, randIntWithRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, formatMoney, getCareerRating, getEraScaledSalaryRange } from "./utils";
import type { LangCode, PlayerState, SocialPost } from "../types/game";

// ── LOT CV — Emergency Stand-In T1/Major Engine ──────────────────────────────
export function rollStandInOffer(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Carrière terminée.",
        en: "Career ended.",
        es: "Carrera terminada.",
        pt: "Carreira encerrada.",
        ru: "Карьера завершена.",
        de: "Karriere beendet."
      })
    };
  }
  if (state.elo < 2800) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "2800+ Elo FACEIT requis (T2/T3) • 3100+ Elo pour un Stand-in T1.",
        en: "2800+ FACEIT Elo required (T2/T3) • 3100+ Elo for T1 Stand-in.",
        es: "2800+ Elo FACEIT requeridos (T2/T3) • 3100+ Elo para Stand-in T1.",
        pt: "2800+ Elo FACEIT necessários (T2/T3) • 3100+ Elo para Stand-in T1.",
        ru: "Нужно 2800+ Elo FACEIT (T2/T3) • 3100+ Elo для Stand-in T1.",
        de: "2800+ FACEIT-Elo erforderlich (T2/T3) • 3100+ Elo für T1-Stand-in."
      })
    };
  }
  if (state.contract && state.contract.tier === 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Tu es déjà sous contrat Tier 1 !",
        en: "You are already under a Tier 1 contract!",
        es: "¡Ya tienes contrato Tier 1!",
        pt: "Você já tem contrato Tier 1!",
        ru: "У тебя уже контракт Tier 1!",
        de: "Du hast bereits einen Tier-1-Vertrag!"
      })
    };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.pendingStandIn?.monthKey === mk || state.lastStandInMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Appel Stand-in déjà reçu ce mois-ci.",
        en: "Stand-in call already received this month.",
        es: "Llamada Stand-in ya recibida este mes.",
        pt: "Convite Stand-in já recebido este mês.",
        ru: "Приглашение Stand-in уже получено в этом месяце.",
        de: "Stand-in-Anruf diesen Monat bereits erhalten."
      })
    };
  }

  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.month * 17 + 41);
  const isT1Eligible = state.elo >= 3100;
  const poolTeams = getEraTeams(state.year).filter(
    (t) => (isT1Eligible ? t.tier === 1 : t.tier >= 2) && t.name !== state.contract?.teamName
  );
  const pickedTeam = poolTeams[randIntWithRng(rng, 0, Math.max(0, poolTeams.length - 1))]?.name ?? (isT1Eligible ? "Team Vitality" : "Mix T2");
  const evPool = getFullYearEvents(state.year).filter((e) => (isT1Eligible ? e.category === "stier" || e.category === "major" : e.category === "stier" || e.category === "stage"));
  const pickedEvent = evPool[randIntWithRng(rng, 0, Math.max(0, evPool.length - 1))]?.name ?? `IEM ${state.year}`;
  const tierTag = isT1Eligible ? "T1" : "T2/T3";

  return {
    ok: true,
    next: {
      ...state,
      lastStandInMonthKey: mk,
      pendingStandIn: { teamName: pickedTeam, eventName: pickedEvent, monthKey: mk }
    },
    msg: pickLang(lang, {
      fr: `🚨 Appel d'urgence Stand-in ${tierTag} : ${pickedTeam} t'invite pour ${pickedEvent} !`,
      en: `🚨 Emergency ${tierTag} Stand-in call: ${pickedTeam} invites you to ${pickedEvent}!`,
      es: `🚨 Llamada de emergencia Stand-in ${tierTag}: ¡${pickedTeam} te invita a ${pickedEvent}!`,
      pt: `🚨 Convite urgente Stand-in ${tierTag}: ${pickedTeam} te convida para ${pickedEvent}!`,
      ru: `🚨 Срочный вызов Stand-in ${tierTag}: ${pickedTeam} зовёт на ${pickedEvent}!`,
      de: `🚨 Notfall-Stand-in ${tierTag}: ${pickedTeam} lädt dich zu ${pickedEvent} ein!`
    })
  };
}

export function resolveStandInTournament(
  state: PlayerState,
  style: "disciplined" | "carry",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; wonTitle: boolean; msg: string } {
  const offer = state.pendingStandIn;
  if (!offer) {
    return {
      ok: false,
      next: state,
      wonTitle: false,
      msg: pickLang(lang, {
        fr: "Aucun appel Stand-in actif.",
        en: "No active Stand-in call.",
        es: "Ninguna llamada Stand-in activa.",
        pt: "Nenhum convite Stand-in ativo.",
        ru: "Нет активного вызова Stand-in.",
        de: "Kein aktiver Stand-in-Aufruf."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      wonTitle: false,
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

  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.matchesPlayed * 11 + 77);
  const careerR = getCareerRating(state);
  const winProb = clamp(
    0.34 + (careerR - 1.0) * 0.45 + (state.stats.sense - 50) * 0.003 + (style === "carry" ? 0.06 : 0.02),
    0.2,
    0.82
  );
  const wonTitle = rng() < winProb;
  const rating = Number((wonTitle ? 1.18 + rng() * 0.22 : 0.94 + rng() * 0.18).toFixed(2));
  const prize = wonTitle ? 6500 : 1400;
  const fansDelta = wonTitle ? 4500 : 900;
  const repDelta = wonTitle ? 10 : 3;

  const pickedTeamDef = getEraTeams(state.year).find((t) => t.name === offer.teamName);
  const teamTier = (pickedTeamDef?.tier ?? 2) as 1 | 2 | 3;
  const tierRule = TIER_CONTRACT_RULES[teamTier];
  const eraRange = getEraScaledSalaryRange(tierRule.salaryRange, state.year);
  const directOffer =
    wonTitle && pickedTeamDef
      ? {
          teamName: pickedTeamDef.name,
          tier: teamTier,
          country: pickedTeamDef.country,
          salary: clamp(Math.round((eraRange[0] + eraRange[1]) * 0.6), eraRange[0], eraRange[1]),
          months: 12,
          expiresMonthKey: `${state.year}-${String(state.month + 1).padStart(2, "0")}`
        }
      : state.incomingOffer;

  let nextState: PlayerState = {
    ...state,
    ap: state.ap - 1,
    rngStep: (state.rngStep ?? 0) + 1,
    pendingStandIn: null,
    lastStandInMonthKey: offer.monthKey,
    standInChampionCount: (state.standInChampionCount ?? 0) + (wonTitle ? 1 : 0),
    sTierWins: state.sTierWins + (wonTitle && teamTier === 1 ? 1 : 0),
    money: Math.round((state.money + prize) * 100) / 100,
    totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
    fans: state.fans + fansDelta,
    incomingOffer: directOffer,
    stats: {
      ...state.stats,
      rep: clamp(state.stats.rep + repDelta),
      energy: clamp(state.stats.energy - 14)
    }
  };

  if (wonTitle) {
    nextState = recordCareerHighlight(nextState, {
      kind: "Stand-in Champion",
      label: `🦸 Stand-in Trophy (${offer.teamName} • ${offer.eventName})`,
      rating,
      year: state.year
    });
  }

  return {
    ok: true,
    next: nextState,
    wonTitle,
    msg: wonTitle
      ? pickLang(lang, {
          fr: `🦸 STAND-IN CHAMPION avec ${offer.teamName} (${offer.eventName}) ! +${formatMoney(prize, lang)}, +${repDelta} Rép, offre T${teamTier} reçue !`,
          en: `🦸 STAND-IN CHAMPION with ${offer.teamName} (${offer.eventName})! +${formatMoney(prize, lang)}, +${repDelta} Rep, T${teamTier} offer received!`,
          es: `🦸 ¡CAMPEÓN STAND-IN con ${offer.teamName} (${offer.eventName})! +${formatMoney(prize, lang)}, +${repDelta} Rep, oferta T${teamTier} recibida!`,
          pt: `🦸 CAMPEÃO STAND-IN com ${offer.teamName} (${offer.eventName})! +${formatMoney(prize, lang)}, +${repDelta} Rep, proposta T${teamTier} recebida!`,
          ru: `🦸 ЧЕМПИОН STAND-IN с ${offer.teamName} (${offer.eventName})! +${formatMoney(prize, lang)}, +${repDelta} Реп., оффер T${teamTier}!`,
          de: `🦸 STAND-IN-CHAMPION mit ${offer.teamName} (${offer.eventName})! +${formatMoney(prize, lang)}, +${repDelta} Ruf, T${teamTier}-Angebot erhalten!`
        })
      : pickLang(lang, {
          fr: `Stand-in honorable avec ${offer.teamName} (${rating} R • +${formatMoney(prize, lang)}, +${fansDelta} fans)`,
          en: `Solid stand-in run with ${offer.teamName} (${rating} R • +${formatMoney(prize, lang)}, +${fansDelta} fans)`,
          es: `Buen Stand-in con ${offer.teamName} (${rating} R • +${formatMoney(prize, lang)}, +${fansDelta} fans)`,
          pt: `Bom Stand-in com ${offer.teamName} (${rating} R • +${formatMoney(prize, lang)}, +${fansDelta} fãs)`,
          ru: `Достойный Stand-in за ${offer.teamName} (${rating} R • +${formatMoney(prize, lang)}, +${fansDelta} фанатов)`,
          de: `Starker Stand-in mit ${offer.teamName} (${rating} R • +${formatMoney(prize, lang)}, +${fansDelta} Fans)`
        })
  };
}

// ── LOT CW — Historical Era Team Derbies & Classicos ─────────────────────────
export interface DerbyMatchupDef {
  id: string;
  teamA: string;
  teamB: string;
  label: string;
  minYear: number;
  maxYear: number;
}

export const ERA_DERBIES: readonly DerbyMatchupDef[] = [
  { id: "nip_fnatic", teamA: "Ninjas in Pyjamas", teamB: "FNATIC", label: "Swedish Classico (NiP vs FNATIC)", minYear: 2013, maxYear: 2017 },
  { id: "vg_nip", teamA: "VeryGames", teamB: "Ninjas in Pyjamas", label: "Classic FR-SE Rivalry", minYear: 2013, maxYear: 2015 },
  { id: "astralis_liquid", teamA: "Astralis", teamB: "Team Liquid", label: "Grand Slam Duel (Astralis vs Liquid)", minYear: 2018, maxYear: 2020 },
  { id: "navi_faze", teamA: "NAVI", teamB: "FaZe Clan", label: "El Classico CS (NAVI vs FaZe)", minYear: 2020, maxYear: 2035 },
  { id: "g2_navi", teamA: "G2 Esports", teamB: "NAVI", label: "NiKo vs s1mple Rivalry", minYear: 2021, maxYear: 2035 },
  { id: "vitality_spirit", teamA: "Team Vitality", teamB: "Team Spirit", label: "New Era Clash (Vitality vs Spirit)", minYear: 2024, maxYear: 2035 }
];

export function findActiveDerby(
  playerTeam: string | undefined,
  opponentTeam: string | undefined,
  year: number
): DerbyMatchupDef | null {
  if (!playerTeam || !opponentTeam) return null;
  return (
    ERA_DERBIES.find(
      (d) =>
        year >= d.minYear &&
        year <= d.maxYear &&
        ((d.teamA === playerTeam && d.teamB === opponentTeam) ||
          (d.teamB === playerTeam && d.teamA === opponentTeam))
    ) ?? null
  );
}

export function getDerbyRivalForTeam(teamName: string | undefined, year: number): string | null {
  if (!teamName) return null;
  const hit = ERA_DERBIES.find((d) => year >= d.minYear && year <= d.maxYear && (d.teamA === teamName || d.teamB === teamName));
  if (!hit) return null;
  return hit.teamA === teamName ? hit.teamB : hit.teamA;
}

export function applyDerbyOutcome(
  state: PlayerState,
  derbyLabel: string,
  won: boolean,
  lang: LangCode = "fr"
): PlayerState {
  const post: SocialPost = {
    id: `derby-${state.year}-${state.month}-${state.matchesPlayed}-${state.fans}-${state.seasonDerbyWins ?? 0}`,
    author: "HLTV Confirmed",
    handle: "@HLTVorg",
    role: "journalist",
    verified: true,
    category: "results",
    text: won
      ? pickLang(lang, {
          fr: `🔥 CLASSICO REMPORTÉ : ${state.name} brille lors du derby ${derbyLabel} (Fanbase ×2) !`,
          en: `🔥 CLASSICO WON: ${state.name} shines in the ${derbyLabel} derby (Fanbase ×2)!`,
          es: `🔥 CLÁSICO GANADO: ¡${state.name} brilla en el derbi ${derbyLabel} (Fans ×2)!`,
          pt: `🔥 CLÁSSICO VENCIDO: ${state.name} brilha no dérbi ${derbyLabel} (Fãs ×2)!`,
          ru: `🔥 КЛАССИКО ВЫИГРАНО: ${state.name} блистает в дерби ${derbyLabel} (Фанаты ×2)!`,
          de: `🔥 CLASSICO GEWONNEN: ${state.name} glänzt im Derby ${derbyLabel} (Fans ×2)!`
        })
      : pickLang(lang, {
          fr: `⚔️ Derby intense sur ${derbyLabel} — défaite courte pour ${state.name}.`,
          en: `⚔️ Intense derby in ${derbyLabel} — narrow loss for ${state.name}.`,
          es: `⚔️ Derbi intenso en ${derbyLabel} — derrota ajustada de ${state.name}.`,
          pt: `⚔️ Dérbi intenso em ${derbyLabel} — derrota apertada de ${state.name}.`,
          ru: `⚔️ Напряжённое дерби ${derbyLabel} — обидное поражение для ${state.name}.`,
          de: `⚔️ Intensives Derby in ${derbyLabel} — knappe Niederlage für ${state.name}.`
        }),
    likes: won ? 1450 : 620,
    retweets: won ? 310 : 95,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };
  const socialFeed = appendSocialPosts(state.socialFeed, [post]);
  return {
    ...state,
    socialFeed,
    seasonDerbyWins: (state.seasonDerbyWins ?? 0) + (won ? 1 : 0),
    fans: state.fans + (won ? 1800 : 300),
    stats: { ...state.stats, rep: clamp(state.stats.rep + (won ? 3 : 0)) }
  };
}

// ── LOT CX — Genuine Valve Pins, Role Comparator & Top 3 Highlights ──────────
export interface GenuinePinDef {
  id: string;
  name: string;
  icon: string;
  rarity: "rare" | "mythic" | "gold";
}

export const GENUINE_PIN_DEFS: readonly GenuinePinDef[] = [
  { id: "guardian_elite", name: "Genuine Guardian Elite", icon: "🛡️", rarity: "gold" },
  { id: "howl", name: "Genuine Howl Pin", icon: "🐺", rarity: "mythic" },
  { id: "dust2", name: "Genuine Dust II Pin", icon: "🏜️", rarity: "gold" },
  { id: "inferno", name: "Genuine Inferno Pin", icon: "🔥", rarity: "rare" },
  { id: "aces_high", name: "Genuine Aces High", icon: "♠️", rarity: "gold" },
  { id: "alyx", name: "Genuine Half-Life Alyx", icon: "🕶️", rarity: "mythic" }
];

export function openGenuinePinCapsule(
  state: PlayerState,
  customRng?: () => number,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; pin?: GenuinePinDef; duplicateRefund?: number; msg: string } {
  const cost = 25;
  if (state.money < cost) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `${formatMoney(cost, lang)} requis pour une Capsule Genuine Pin.`,
        en: `${formatMoney(cost, lang)} required for a Genuine Pin Capsule.`,
        es: `${formatMoney(cost, lang)} requeridos para una Cápsula Genuine Pin.`,
        pt: `${formatMoney(cost, lang)} necessários para uma Cápsula Genuine Pin.`,
        ru: `Требуется ${formatMoney(cost, lang)} для капсулы Genuine Pin.`,
        de: `${formatMoney(cost, lang)} für eine Genuine-Pin-Kapsel erforderlich.`
      })
    };
  }
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + (state.genuinePins?.length ?? 0) * 7 + state.month);
  const picked = GENUINE_PIN_DEFS[randIntWithRng(rng, 0, GENUINE_PIN_DEFS.length - 1)]!;
  const owned = state.genuinePins ?? [];
  const isDup = owned.some((p) => p.id === picked.id);
  const refund = isDup ? 12 : 0;

  return {
    ok: true,
    pin: picked,
    duplicateRefund: refund,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      money: Math.round((state.money - cost + refund) * 100) / 100,
      genuinePins: isDup ? owned : [...owned, picked],
      stats: { ...state.stats, rep: clamp(state.stats.rep + (isDup ? 0 : 1)) }
    },
    msg: isDup
      ? pickLang(lang, {
          fr: `${picked.icon} Doublon ${picked.name} recyclé (+${formatMoney(refund, lang)} remboursés)`,
          en: `${picked.icon} Duplicate ${picked.name} recycled (+${formatMoney(refund, lang)} refunded)`,
          es: `${picked.icon} Duplicado ${picked.name} reciclado (+${formatMoney(refund, lang)} devueltos)`,
          pt: `${picked.icon} Duplicata ${picked.name} reciclada (+${formatMoney(refund, lang)} reembolsados)`,
          ru: `${picked.icon} Дубликат ${picked.name} переработан (+${formatMoney(refund, lang)})`,
          de: `${picked.icon} Duplikat ${picked.name} recycelt (+${formatMoney(refund, lang)} erstattet)`
        })
      : pickLang(lang, {
          fr: `📌 Nouveau Pin obtenu : ${picked.icon} ${picked.name} !`,
          en: `📌 New Pin unlocked: ${picked.icon} ${picked.name}!`,
          es: `📌 Nuevo Pin obtenido: ${picked.icon} ${picked.name}!`,
          pt: `📌 Novo Pin obtido: ${picked.icon} ${picked.name}!`,
          ru: `📌 Получен новый пин: ${picked.icon} ${picked.name}!`,
          de: `📌 Neuer Pin erhalten: ${picked.icon} ${picked.name}!`
        })
  };
}

export function getRoleHeadToHeadComparison(state: PlayerState, lang: LangCode = "fr"): {
  role: string;
  legendName: string;
  legendFlag: string;
  legendTeam: string;
  legendRating: number;
  legendKd: number;
  legendMajors: number;
  playerRating: number;
  playerKd: number;
  playerMajors: number;
  beatsLegend: boolean;
} {
  const sameRoleEra = PRO_PLAYERS.filter(
    (p) => isRealHltvPro(p) && p.role === state.role && state.year >= p.eraStart && state.year <= p.eraEnd
  ).sort((a, b) => b.baseRating - a.baseRating);
  const legend = sameRoleEra[0] ?? PRO_PLAYERS.find((p) => isRealHltvPro(p) && p.role === state.role) ?? PRO_PLAYERS.find(isRealHltvPro) ?? PRO_PLAYERS[0]!;
  const playerRating = getCareerRating(state);
  const playerKd = Number(clamp(0.75 + (playerRating - 0.85) * 0.9, 0.65, 1.55).toFixed(2));
  const legendKd = Number(clamp(0.75 + (legend.baseRating - 0.85) * 0.9, 0.8, 1.48).toFixed(2));
  const legendMajors = getPlayerSnapshotForYear(legend.name, state.year, false).majors.length;
  const resolved = resolvePlayerEraState(legend.name, legend.team, state.year, (state.startYear ?? state.year) < 2027);
  const eraTeamNames = new Set(getEraTeams(state.year).map((t) => t.name));
  const fallbackHistoric = resolved.snapshot.timeline[resolved.snapshot.timeline.length - 1]?.team;
  const eraSafeTeam =
    eraTeamNames.has(resolved.displayTeam) || resolved.displayTeam === "OG"
      ? resolved.displayTeam
      : fallbackHistoric && eraTeamNames.has(fallbackHistoric)
        ? fallbackHistoric
        : pickLang(lang, {
            fr: "Free / Scène Pro",
            en: "Free Agent / Pro Scene",
            es: "Agente libre / Escena Pro",
            pt: "Agente livre / Cena Pro",
            ru: "Свободный агент / Про-сцена",
            de: "Free Agent / Pro-Szene"
          });
  const retiredTag = pickLang(lang, {
    fr: "Retraité",
    en: "Retired",
    es: "Retirado",
    pt: "Aposentado",
    ru: "На пенсии",
    de: "Im Ruhestand"
  });
  const legendTeam = resolved.retired ? `${eraSafeTeam} (${retiredTag})` : eraSafeTeam;
  return {
    role: state.role,
    legendName: legend.name,
    legendFlag: legend.flag,
    legendTeam,
    legendRating: legend.baseRating,
    legendKd,
    legendMajors,
    playerRating: Number(playerRating.toFixed(2)),
    playerKd,
    playerMajors: state.majorsWon,
    beatsLegend: playerRating > legend.baseRating
  };
}

export function recordCareerHighlight(
  state: PlayerState,
  entry: { kind: string; label: string; rating: number; year: number; map?: string }
): PlayerState {
  const prev = state.careerHighlights ?? [];
  const merged = [entry, ...prev.filter((h) => !(h.label === entry.label && h.year === entry.year))]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3);
  return {
    ...state,
    careerHighlights: merged
  };
}
