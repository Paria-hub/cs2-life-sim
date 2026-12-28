import { getActiveMapPoolForDate, getMatchRulesForDate, MAP_SIDE_BIAS_EXT, type OfficialMap } from "../data/mapPoolsByEra";
import { ESEA_OFFICIAL_RANKS } from "../data/gameData";
import { pickLang } from "../i18n/uiText";
import { computeNemesisSummary } from "./r110InsightsEngine";
import { computeTeamChemistryV2 } from "./chemistryAndAttitudeEngine";
import { computeCheatRoundImpact, type BanReasonType, type CheatMatchContext } from "./integrityEngine";
import { computeNextTeamCash, getBuyTypeWinBonus, type BuyType } from "./matchEconAndHardeningEngine";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { findActiveDerby, getDerbyRivalForTeam } from "./standInDerbyPinsEngine";
import { calcOfficialFaceitElo, clamp } from "./utils";
import type { LangCode, MatchRecord, PlayerState, SocialPost } from "../types/game";

export type PreMatchStance = "respectful" | "confident" | "trashtalk";

export interface PreMatchPressOutcome {
  stance: PreMatchStance;
  repDelta: number;
  fanDelta: number;
  mentalDelta: number;
  formDelta: number;
  attitudeDelta: number;
  post: SocialPost;
}

export function buildPreMatchPressOutcome(
  player: PlayerState,
  stance: PreMatchStance,
  oppTeamName: string,
  won: boolean,
  mapName: string,
  score: string,
  lang: LangCode = "fr"
): PreMatchPressOutcome {
  const dateStr = `${player.day}/${String(player.month + 1).padStart(2, "0")}/${player.year}`;
  const opp = oppTeamName.trim() || "Rival";
  const fx =
    stance === "respectful"
      ? { repDelta: 1, fanDelta: won ? 150 : 50, mentalDelta: 2, formDelta: 0, attitudeDelta: 2 }
      : stance === "confident"
        ? won
          ? { repDelta: 3, fanDelta: 400, mentalDelta: 0, formDelta: 2, attitudeDelta: 1 }
          : { repDelta: -1, fanDelta: 0, mentalDelta: -1, formDelta: 0, attitudeDelta: 0 }
        : won
          ? { repDelta: 8, fanDelta: 900, mentalDelta: 0, formDelta: 1, attitudeDelta: -4 }
          : { repDelta: -4, fanDelta: -150, mentalDelta: -6, formDelta: 0, attitudeDelta: -4 };

  const text =
    stance === "respectful"
      ? lang === "en"
        ? `🎙️ Respectful presser from ${player.name} before ${opp} (${mapName} ${score}). Solid team spirit.`
        : lang === "es"
          ? `🎙️ Rueda respetuosa de ${player.name} ante ${opp} (${mapName} ${score}). Buen espíritu de equipo.`
          : lang === "pt"
            ? `🎙️ Coletiva respeitosa de ${player.name} contra ${opp} (${mapName} ${score}). Bom espírito de equipe.`
            : lang === "ru"
              ? `🎙️ Уважительная пресс-конференция ${player.name} перед матчем с ${opp} (${mapName} ${score}). Отличный командный дух.`
              : lang === "de"
                ? `🎙️ Respektvolle PK von ${player.name} vor ${opp} (${mapName} ${score}). Starker Teamgeist.`
                : `🎙️ Conférence respectueuse de ${player.name} avant ${opp} (${mapName} ${score}). Esprit sain.`
      : stance === "confident"
        ? won
          ? lang === "en"
            ? `🎙️ ${player.name} called the win vs ${opp} and backed it up on ${mapName} (${score})!`
            : lang === "es"
              ? `🎙️ ¡${player.name} prometió la victoria ante ${opp} y cumplió en ${mapName} (${score})!`
              : lang === "pt"
                ? `🎙️ ${player.name} prometeu a vitória contra ${opp} e cumpriu em ${mapName} (${score})!`
                : lang === "ru"
                  ? `🎙️ ${player.name} пообещал победу над ${opp} и доказал на ${mapName} (${score})!`
                  : lang === "de"
                    ? `🎙️ ${player.name} sagte den Sieg gegen ${opp} voraus und lieferte auf ${mapName} (${score})!`
                    : `🎙️ ${player.name} l'avait annoncé face à ${opp} et assume sur ${mapName} (${score}) !`
          : lang === "en"
            ? `🎙️ ${player.name} talked big pre-match, ${opp} answered on ${mapName} (${score}).`
            : lang === "es"
              ? `🎙️ ${player.name} habló alto en la previa, ${opp} respondió en ${mapName} (${score}).`
              : lang === "pt"
                ? `🎙️ ${player.name} falou forte antes do jogo, ${opp} respondeu em ${mapName} (${score}).`
                : lang === "ru"
                  ? `🎙️ ${player.name} был уверен до матча, но ${opp} ответил на ${mapName} (${score}).`
                  : lang === "de"
                    ? `🎙️ ${player.name} gab sich vorab selbstbewusst, ${opp} konterte auf ${mapName} (${score}).`
                    : `🎙️ ${player.name} s'est montré confiant avant le match, ${opp} a répondu sur ${mapName} (${score}).`
        : won
          ? lang === "en"
            ? `🔥 MIC DROP! ${player.name} trash-talked ${opp} pre-match and closed ${mapName} (${score})!`
            : lang === "es"
              ? `🔥 ¡MIC DROP! ${player.name} provocó a ${opp} en la previa y cerró ${mapName} (${score})!`
              : lang === "pt"
                ? `🔥 MIC DROP! ${player.name} provocou ${opp} antes do jogo e fechou ${mapName} (${score})!`
                : lang === "ru"
                  ? `🔥 МИКРОФОН НА ПОЛ! ${player.name} жестко задел ${opp} и закрыл ${mapName} (${score})!`
                  : lang === "de"
                    ? `🔥 MIC DROP! ${player.name} trash-talkte ${opp} vorab und holte ${mapName} (${score})!`
                    : `🔥 MIC DROP ! ${player.name} avait trash-talk ${opp} en conf et clôt ${mapName} (${score}) !`
          : lang === "en"
            ? `💀 BACKFIRE! ${player.name} trash-talked ${opp} pre-match and fell ${score} on ${mapName}.`
            : lang === "es"
              ? `💀 ¡BOOMERANG! ${player.name} provocó a ${opp} y cayó ${score} en ${mapName}.`
              : lang === "pt"
                ? `💀 TIRO NO PÉ! ${player.name} provocou ${opp} e caiu ${score} em ${mapName}.`
                : lang === "ru"
                  ? `💀 БУМЕРАНГ! ${player.name} задел ${opp} и проиграл ${score} на ${mapName}.`
                  : lang === "de"
                    ? `💀 EIGENTOR! ${player.name} trash-talkte ${opp} und verlor ${score} auf ${mapName}.`
                    : `💀 RETOUR DE FLAMME ! ${player.name} avait trash-talk ${opp} et s'incline ${score} sur ${mapName}.`;

  return {
    stance,
    ...fx,
    post: {
      id: `press-${player.year}-${player.month}-${player.matchesPlayed}-${stance}`,
      author: "HLTV Press Desk",
      handle: "@HLTVPress",
      role: "journalist",
      verified: true,
      category: "results",
      date: dateStr,
      text,
      likes: stance === "trashtalk" ? (won ? 3800 : 5100) : stance === "confident" ? 1600 : 750,
      retweets: stance === "trashtalk" ? (won ? 920 : 1450) : stance === "confident" ? 340 : 120
    }
  };
}

export interface LobbyPlayer {
  name: string;
  flag: string;
  elo: number;
  isYou?: boolean;
  k?: number;
  d?: number;
  rating?: number;
}

export type MatchReplayTrace = NonNullable<PlayerState["lastMatchTrace"]>;
export type MatchReplayTraceRound = MatchReplayTrace["rounds"][number];
export type RoundHighlightKind = "Clutch 1v3" | "Clutch 1v4" | "Ace" | "Ninja Defuse" | "Eco Win";
export type RoundHighlight = NonNullable<MatchReplayTraceRound["highlight"]>;

export interface HeadlessMatchState {
  phase: "veto" | "knife" | "play" | "interview";
  eraRules: ReturnType<typeof getMatchRulesForDate>;
  remainingMaps: string[];
  pickedMap: string;
  side: "CT" | "T";
  startSide?: "CT" | "T";
  halftimeScore?: string;
  knifeWon?: boolean;
  halftimeSwapped?: boolean;
  overtimeActive?: boolean;
  otRoundsPlayed?: number;
  oppElo: number;
  oppTeamName?: string;
  derbyLabel?: string;
  chemBonusPct: number;
  allies: LobbyPlayer[];
  opps: LobbyPlayer[];
  teamCash: number;
  lossStreak: number;
  us: number;
  them: number;
  pistolR1Done?: boolean;
  pistolR13Done?: boolean;
  highlights: RoundHighlight[];
  rounds: MatchReplayTraceRound[];
  finalScoreboard: LobbyPlayer[];
  trace?: MatchReplayTrace;
}

export type PistolStrategy = "dualies_rush" | "usp_kevlar";

function willFinalizeScore(
  nUs: number,
  nThem: number,
  eraRules: ReturnType<typeof getMatchRulesForDate>,
  overtimeActive = false
): boolean {
  const rWin = eraRules.roundsToWin;
  const otStart = eraRules.otStart;
  if (overtimeActive) {
    const otWin = otStart + 4;
    const cap = otStart + 10;
    return ((nUs >= otWin || nThem >= otWin) && Math.abs(nUs - nThem) >= 2) || Math.max(nUs, nThem) >= cap;
  }
  return (nUs >= rWin && nUs > nThem) || (nThem >= rWin && nThem > nUs);
}

function tryFinalizeRound(
  updated: HeadlessMatchState,
  prevRounds: MatchReplayTraceRound[],
  traceRound: MatchReplayTraceRound,
  player: PlayerState,
  won: boolean,
  rng: () => number
): { finalUs: number; finalThem: number; fin: ReturnType<typeof finalizeHeadlessMatch> } | null {
  if (!willFinalizeScore(updated.us, updated.them, updated.eraRules, updated.overtimeActive)) return null;
  const rWin = updated.eraRules.roundsToWin;
  const nUs = updated.us;
  const nThem = updated.them;
  let finalUs: number | null = null;
  let finalThem: number | null = null;
  if (updated.overtimeActive) {
    const maxS = Math.max(nUs, nThem);
    if (nUs === nThem) {
      finalUs = won ? maxS + 1 : maxS;
      finalThem = won ? maxS : maxS + 1;
    } else {
      finalUs = nUs;
      finalThem = nThem;
    }
  } else if (nUs >= rWin && nUs > nThem) {
    finalUs = rWin;
    finalThem = Math.min(rWin - 2, nThem);
  } else if (nThem >= rWin && nThem > nUs) {
    finalUs = Math.min(rWin - 2, nUs);
    finalThem = rWin;
  }
  if (finalUs === null || finalThem === null) return null;
  const synced: HeadlessMatchState = {
    ...updated,
    rounds: [...prevRounds.slice(-11), { ...traceRound, us: finalUs, them: finalThem }]
  };
  return { finalUs, finalThem, fin: finalizeHeadlessMatch(synced, player, finalUs, finalThem, rng) };
}

export function isPistolWindowAvailable(m: HeadlessMatchState): "R1" | "R13" | "R16" | null {
  if (m.phase !== "play") return null;
  if (m.overtimeActive || (m.us >= m.eraRules.otStart && m.them >= m.eraRules.otStart)) return null;
  if (m.us >= m.eraRules.roundsToWin || m.them >= m.eraRules.roundsToWin) return null;
  if (m.us === 0 && m.them === 0 && !m.pistolR1Done) return "R1";
  const halfTrigger = Math.max(10, m.eraRules.roundsToWin - 1);
  if (m.us + m.them >= halfTrigger && !m.pistolR13Done) {
    return m.eraRules.roundsToWin <= 13 ? "R13" : "R16";
  }
  return null;
}

export function resolveHeadlessPistolRound(
  m: HeadlessMatchState,
  player: PlayerState,
  strategy: PistolStrategy,
  rng: () => number
): {
  next: HeadlessMatchState;
  tag: "R1" | "R13" | "R16" | null;
  won: boolean;
  halftimeSwap?: { from: "CT" | "T"; to: "CT" | "T" };
  log: string;
  finished?: ReturnType<typeof finalizeHeadlessMatch>;
} {
  const tag = isPistolWindowAvailable(m);
  if (!tag) {
    return { next: m, tag: null, won: false, log: "Pistol round indisponible." };
  }
  const roleBoost =
    strategy === "dualies_rush"
      ? (player.role === "Entry" ? 9 : 4)
      : (player.role === "AWPer" || player.role === "Support" ? 9 : 5);
  const pct = clamp(Math.round(48 + (player.stats.aim - 50) * 0.4 + roleBoost), 22, 85);
  const won = rng() * 100 < pct;
  const rWin = m.eraRules.roundsToWin;
  const otStart = m.eraRules.otStart;
  const rawUs = m.us + (won ? 2 : 0);
  const rawThem = m.them + (won ? 0 : 2);
  let nUs = Math.min(rawUs, rWin + 4);
  let nThem = Math.min(rawThem, rWin + 4);
  const enterOtOnPistol = !m.overtimeActive && nUs >= otStart && nThem >= otStart && Math.abs(nUs - nThem) <= 1;
  if (enterOtOnPistol) {
    nUs = otStart;
    nThem = otStart;
  }
  const overtimeActive = Boolean(m.overtimeActive) || enterOtOnPistol;
  const wouldFinish = willFinalizeScore(nUs, nThem, m.eraRules, overtimeActive);
  const shouldSwapHere = tag !== "R1" && !m.halftimeSwapped && !wouldFinish && !enterOtOnPistol;
  const nextSide: "CT" | "T" = shouldSwapHere ? (m.side === "CT" ? "T" : "CT") : m.side;
  const halftimeSwap = shouldSwapHere ? { from: m.side, to: nextSide } : undefined;
  const nextHalftimeScore = shouldSwapHere ? `${m.us}-${m.them}` : m.halftimeScore;
  const baseCash = shouldSwapHere ? 800 : m.teamCash;
  const nextCash = enterOtOnPistol ? 10_000 : clamp(baseCash + (won ? 1800 : -900), 800, 16000);
  const stratLabel = strategy === "dualies_rush" ? "Pistol Dualies Rush" : "Pistol Kevlar Hold";
  const traceRound: MatchReplayTraceRound = {
    roundIdx: m.rounds.length + 1,
    won,
    buyType: won ? "full" : "eco",
    pct,
    us: nUs,
    them: nThem,
    label: enterOtOnPistol ? `OT ${otStart}-${otStart}` : `${tag} ${stratLabel}`
  };
  const updated: HeadlessMatchState = {
    ...m,
    side: nextSide,
    halftimeSwapped: m.halftimeSwapped || shouldSwapHere,
    ...(nextHalftimeScore ? { halftimeScore: nextHalftimeScore } : {}),
    overtimeActive,
    otRoundsPlayed: enterOtOnPistol ? 0 : m.otRoundsPlayed,
    lossStreak: shouldSwapHere || enterOtOnPistol ? 0 : m.lossStreak,
    us: nUs,
    them: nThem,
    teamCash: nextCash,
    pistolR1Done: tag === "R1" ? true : m.pistolR1Done,
    pistolR13Done: tag !== "R1" || enterOtOnPistol ? true : m.pistolR13Done,
    rounds: [...m.rounds.slice(-11), traceRound]
  };
  const done = tryFinalizeRound(updated, m.rounds, traceRound, player, won, rng);
  if (done) {
    return {
      tag,
      won,
      halftimeSwap,
      log: `${won ? "✅" : "❌"} ${tag} ${stratLabel} (${pct}%) → ${done.finalUs}-${done.finalThem}`,
      next: done.fin.next,
      finished: done.fin
    };
  }
  return {
    tag,
    won,
    halftimeSwap,
    log: `${won ? "✅" : "❌"} ${tag} ${stratLabel} (${pct}%) → ${nUs}-${nThem}`,
    next: updated
  };
}

export function createHeadlessMatchState(
  player: PlayerState,
  rng?: () => number,
  oppOverrideName?: string
): HeadlessMatchState {
  const prng = rng ?? stepSeededRng(player.runSeed, (player.rngStep ?? 0) + player.matchesPlayed * 37 + player.month * 7);
  const nextInt = (min: number, max: number) => randIntWithRng(prng, min, max);
  const eraRules = getMatchRulesForDate(player.year, player.month);
  const eraPool = getActiveMapPoolForDate(player.year, player.month);
  const oppElo = Math.max(100, Math.min(5000, player.elo + nextInt(-140, 140)));
  const rivalTeam = getDerbyRivalForTeam(player.contract?.teamName, player.year);
  const activeDerby =
    !oppOverrideName && rivalTeam && prng() < 0.35
      ? findActiveDerby(player.contract?.teamName, rivalTeam, player.year)
      : null;
  const chemV2 = computeTeamChemistryV2(player);
  const resolvedOppName = oppOverrideName?.trim() || (activeDerby && rivalTeam ? rivalTeam : undefined);

  return {
    phase: "veto",
    eraRules,
    remainingMaps: [...eraPool],
    pickedMap: eraPool[0] ?? "Mirage",
    side: "CT",
    oppElo,
    chemBonusPct: chemV2.matchBonusPct,
    ...(resolvedOppName ? { oppTeamName: resolvedOppName } : {}),
    ...(activeDerby && rivalTeam ? { derbyLabel: activeDerby.label } : {}),
    allies: [
      { name: player.name, flag: player.originFlag, elo: player.elo, isYou: true },
      { name: "Luka7", flag: "🇫🇷", elo: Math.max(100, Math.min(5000, player.elo + nextInt(-80, 80))) },
      { name: "MikkelDK", flag: "🇩🇰", elo: Math.max(100, Math.min(5000, player.elo + nextInt(-80, 80))) },
      { name: "RamiroBR", flag: "🇧🇷", elo: Math.max(100, Math.min(5000, player.elo + nextInt(-80, 80))) },
      { name: "NoxPL", flag: "🇵🇱", elo: Math.max(100, Math.min(5000, player.elo + nextInt(-80, 80))) }
    ],
    opps: [
      { name: "Vexen", flag: "🇷🇺", elo: Math.max(100, Math.min(5000, oppElo + nextInt(-80, 80))) },
      { name: "Kolden", flag: "🇺🇦", elo: Math.max(100, Math.min(5000, oppElo + nextInt(-80, 80))) },
      { name: "TaroJP", flag: "🇯🇵", elo: Math.max(100, Math.min(5000, oppElo + nextInt(-80, 80))) },
      { name: "JarekPL", flag: "🇵🇱", elo: Math.max(100, Math.min(5000, oppElo + nextInt(-80, 80))) },
      { name: "SantiAR", flag: "🇦🇷", elo: Math.max(100, Math.min(5000, oppElo + nextInt(-80, 80))) }
    ],
    teamCash: 4200,
    lossStreak: 0,
    us: 0,
    them: 0,
    highlights: [],
    rounds: [],
    finalScoreboard: []
  };
}

export function resolveKnifeRoundEntry(
  m: HeadlessMatchState,
  pickedMap: string,
  remainingMaps: string[],
  rng: () => number
): HeadlessMatchState {
  const knifeWon = rng() < 0.5;
  const bias = MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced";
  const oppSide: "CT" | "T" = bias === "CT" ? "CT" : bias === "T" ? "T" : (rng() < 0.5 ? "CT" : "T");
  const playerSide: "CT" | "T" = knifeWon ? "CT" : (oppSide === "CT" ? "T" : "CT");
  return { ...m, pickedMap, remainingMaps, phase: "knife", knifeWon, side: playerSide, startSide: playerSide };
}

export function applyHeadlessVetoBan(
  m: HeadlessMatchState,
  mapName: string,
  rng: () => number
): HeadlessMatchState {
  const next = m.remainingMaps.filter((x) => x !== mapName);
  if (next.length > 1) {
    const botBan = next[randIntWithRng(rng, 0, next.length - 1)];
    const after = next.filter((x) => x !== botBan);
    if (after.length === 1) {
      return resolveKnifeRoundEntry(m, after[0] ?? mapName, after, rng);
    }
    return { ...m, remainingMaps: after };
  }
  if (next.length === 1) {
    return resolveKnifeRoundEntry(m, next[0] ?? mapName, next, rng);
  }
  return m;
}

export function detectRoundHighlight(
  player: PlayerState,
  buyType: BuyType,
  wonRound: boolean,
  rng: () => number,
  lang: LangCode = "fr"
): RoundHighlight | undefined {
  if (!wonRound) return undefined;
  const utilityScore = clamp(
    player.stats.clutch * 0.65 +
      (player.workshopProgress?.refrag_utility ?? 0) * 0.25 +
      (player.role === "Support" || player.role === "IGL" ? 8 : 0),
    0,
    100
  );
  const prob = clamp(
    0.06 +
      (player.stats.aim + player.stats.sense + utilityScore - 135) * 0.0013 +
      (buyType === "eco" || buyType === "force" ? 0.04 : 0),
    0.05,
    0.26
  );
  if (rng() >= prob) return undefined;

  const roll = rng();
  if ((buyType === "eco" || buyType === "force") && roll < 0.42) {
    return {
      kind: "Eco Win",
      label:
        buyType === "eco"
          ? pickLang(lang, {
              fr: "💸 Eco Win héroïque (Deagle/P250)",
              en: "💸 Heroic Eco Win (Deagle/P250)",
              es: "💸 Eco Win heroica (Deagle/P250)",
              pt: "💸 Eco Win heroica (Deagle/P250)",
              ru: "💸 Героический эко-раунд (Deagle/P250)",
              de: "💸 Heroischer Eco-Win (Deagle/P250)"
            })
          : pickLang(lang, {
              fr: "💸 Force-Buy Win décisif",
              en: "💸 Crucial Force-Buy Win",
              es: "💸 Force-Buy Win decisivo",
              pt: "💸 Force-Buy Win decisivo",
              ru: "💸 Решающий форс-бай раунд",
              de: "💸 Entscheidender Force-Buy-Win"
            })
    };
  }
  if (roll < 0.28) {
    return {
      kind: "Clutch 1v3",
      label: pickLang(lang, {
        fr: "⚡ Clutch 1v3 sous haute pression",
        en: "⚡ High-pressure 1v3 clutch",
        es: "⚡ Clutch 1v3 bajo presión",
        pt: "⚡ Clutch 1v3 sob pressão",
        ru: "⚡ Клатч 1v3 под давлением",
        de: "⚡ 1v3-Clutch unter Druck"
      })
    };
  }
  if (roll < 0.5) {
    return {
      kind: "Clutch 1v4",
      label: pickLang(lang, {
        fr: "🔥 Clutch 1v4 monumental",
        en: "🔥 Monumental 1v4 clutch",
        es: "🔥 Clutch 1v4 monumental",
        pt: "🔥 Clutch 1v4 monumental",
        ru: "🔥 Монументальный клатч 1v4",
        de: "🔥 Monumentaler 1v4-Clutch"
      })
    };
  }
  if (roll < 0.78) {
    return {
      kind: "Ace",
      label: pickLang(lang, {
        fr: "💥 ACE (5K) dévastateur !",
        en: "💥 Devastating ACE (5K)!",
        es: "💥 ¡ACE (5K) devastador!",
        pt: "💥 ACE (5K) devastador!",
        ru: "💥 Сокрушительный ЭЙС (5K)!",
        de: "💥 Vernichtendes ACE (5K)!"
      })
    };
  }
  return {
    kind: "Ninja Defuse",
    label: pickLang(lang, {
      fr: "🥷 Ninja Defuse dans la smoke !",
      en: "🥷 Ninja Defuse in the smoke!",
      es: "🥷 ¡Ninja Defuse en el humo!",
      pt: "🥷 Ninja Defuse na smoke!",
      ru: "🥷 Ниндзя-дефьюз в смоке!",
      de: "🥷 Ninja-Defuse im Smoke!"
    })
  };
}

export function finalizeHeadlessMatch(
  m: HeadlessMatchState,
  player: PlayerState,
  finalUs: number,
  finalThem: number,
  rng: () => number
): {
  next: HeadlessMatchState;
  record: MatchRecord;
  eloDelta: number;
  rating: number;
  trace: MatchReplayTrace;
  highlights?: RoundHighlight[];
  derbyLabel?: string;
} {
  const won = finalUs > finalThem;
  const rating = Number((won ? 1.08 + rng() * 0.42 : 0.72 + rng() * 0.34).toFixed(2));
  const finalScoreboard = m.allies
    .map((p) => ({
      ...p,
      k: p.isYou ? Math.round(11 + rating * 10) : randIntWithRng(rng, 9, 22),
      d: p.isYou ? Math.max(7, Math.round(21 - rating * 5)) : randIntWithRng(rng, 10, 20),
      rating: p.isYou ? rating : Number((0.76 + rng() * 0.56).toFixed(2))
    }))
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

  const eloDelta = calcOfficialFaceitElo(player.elo, m.oppElo, won);
  const roundHighlights = m.rounds.filter((r) => Boolean(r.highlight)).map((r) => r.highlight!);
  const accumulatedHighlights = (m.highlights && m.highlights.length > 0 ? m.highlights : roundHighlights).slice(0, 6);
  const trace: MatchReplayTrace = {
    map: m.pickedMap,
    side: m.side,
    startSide: m.startSide ?? m.side,
    ...(m.halftimeScore ? { halftimeScore: m.halftimeScore } : {}),
    ...(m.overtimeActive ? { overtimePlayed: true } : {}),
    finalScore: `${finalUs}-${finalThem}`,
    won,
    eloDelta,
    rating,
    highlights: accumulatedHighlights,
    rounds: m.rounds.slice(-12)
  };
  const record: MatchRecord = {
    date: `${player.day}/${String(player.month + 1).padStart(2, "0")}/${player.year}`,
    enemy: m.oppTeamName ?? `Mix ${m.oppElo}`,
    map: m.pickedMap,
    score: `${finalUs}-${finalThem}`,
    won,
    rating,
    eloDelta,
    side: m.side
  };
  return {
    next: { ...m, us: finalUs, them: finalThem, phase: "interview", highlights: accumulatedHighlights, finalScoreboard, trace },
    record,
    eloDelta,
    rating,
    trace,
    highlights: accumulatedHighlights,
    derbyLabel: m.derbyLabel
  };
}

export function resolveHeadlessMatchRound(
  m: HeadlessMatchState,
  player: PlayerState,
  opts: {
    bonus: number;
    label: string;
    buyType: BuyType;
    cheatActive: boolean;
    context: CheatMatchContext;
    timeoutBonus: number;
    lang?: LangCode;
  },
  rng: () => number
): {
  next: HeadlessMatchState;
  wonRound: boolean;
  pct: number;
  highlight?: RoundHighlight;
  halftimeSwap?: { from: "CT" | "T"; to: "CT" | "T" };
  overtimeStarted?: boolean;
  overtimeSwap?: { from: "CT" | "T"; to: "CT" | "T" };
  finished?: ReturnType<typeof finalizeHeadlessMatch>;
  cheatImpact?: ReturnType<typeof computeCheatRoundImpact>;
  banTriggered?: { banType: BanReasonType; summary: string };
} {
  const cheatImpact = opts.cheatActive
    ? computeCheatRoundImpact(player.bmOwned.length, opts.context, player.suspicion, player.hackusations ?? 0)
    : undefined;
  if (cheatImpact?.instantBan && cheatImpact.banType) {
    const lang = opts.lang ?? "fr";
    const summary =
      cheatImpact.banType === "ADMIN LAN BAN"
        ? pickLang(lang, {
            fr: `Contrôle admin LAN en plein match sur ${m.pickedMap} — matériel suspect détecté. Disqualification & ban définitif.`,
            en: `LAN admin check mid-match on ${m.pickedMap} — suspicious hardware detected. Disqualification & permanent ban.`,
            es: `Control admin LAN en ${m.pickedMap} — hardware sospechoso detectado. Descalificación y baneo permanente.`,
            pt: `Checagem admin LAN em ${m.pickedMap} — hardware suspeito detectado. Desclassificação e ban permanente.`,
            ru: `Проверка админов LAN на ${m.pickedMap} — найдено подозрительное ПО/железо. Дисквалификация и пермабан.`,
            de: `LAN-Admin-Kontrolle auf ${m.pickedMap} — verdächtige Hardware erkannt. Disqualifikation & permanenter Bann.`
          })
        : pickLang(lang, {
            fr: `Déconnexion serveur anti-cheat en plein match sur ${m.pickedMap} — comportement illégal détecté.`,
            en: `Anti-cheat server kick mid-match on ${m.pickedMap} — unauthorized behavior detected.`,
            es: `Desconexión anti-cheat en ${m.pickedMap} — comportamiento ilegal detectado.`,
            pt: `Desconexão anti-cheat em ${m.pickedMap} — comportamento ilegal detectado.`,
            ru: `Отключение античита на ${m.pickedMap} — обнаружено запрещённое поведение.`,
            de: `Anti-Cheat-Kick auf ${m.pickedMap} — unerlaubtes Verhalten erkannt.`
          });
    return { next: m, wonRound: false, pct: 0, cheatImpact, banTriggered: { banType: cheatImpact.banType, summary } };
  }

  const chemV2 = computeTeamChemistryV2(player);
  const currentMonthKey = `${player.year}-${String(player.month + 1).padStart(2, "0")}`;
  const bootcampBonus =
    player.teamBootcampBuff?.expiresMonthKey === currentMonthKey
      ? player.teamBootcampBuff.bonusPct
      : 0;
  const tiltMultiplier = clamp(1 - chemV2.tiltShieldPct / 100, 0.25, 1.5);
  const tiltPenalty = player.tiltLevel * 0.2 * tiltMultiplier;

  const bias = MAP_SIDE_BIAS_EXT[m.pickedMap as OfficialMap] ?? "Balanced";
  const sideBonus = bias === m.side ? 4 : bias === "Balanced" ? 0 : -2;
  const mapScrimBonus = clamp(Math.round(((player.mapPool?.[m.pickedMap] ?? 42) - 42) * 0.14), 0, 8);
  const fatiguePenalty = Math.round((player.seasonFatigue ?? 0) * 0.08);
  const buyBonus = getBuyTypeWinBonus(opts.buyType);
  const cheatBonus = cheatImpact?.winBoost ?? 0;
  const derbyBonus = m.derbyLabel ? 4 : 0;
  const duoPactBonus = player.duoPactActive ? 3 : 0;
  const nemesis = computeNemesisSummary(player, opts.lang ?? "fr");
  const nemesisBonus = nemesis && m.oppTeamName === nemesis.opponent ? 2 : 0;
  const pct = clamp(
    Math.round(
      50 +
        (player.stats.aim + player.stats.sense - 90) * 0.35 +
        (player.stats.form - 50) * 0.2 +
        (player.stats.health < 50 ? -8 : 0) -
        tiltPenalty +
        sideBonus +
        mapScrimBonus -
        fatiguePenalty +
        chemV2.matchBonusPct +
        bootcampBonus +
        opts.timeoutBonus +
        buyBonus +
        cheatBonus +
        derbyBonus +
        duoPactBonus +
        nemesisBonus +
        opts.bonus
    ),
    15,
    88
  );

  const wonRound = rng() * 100 < pct;
  const highlight = detectRoundHighlight(player, opts.buyType, wonRound, rng, opts.lang ?? "fr");
  const nextStreak = wonRound ? 0 : Math.min(4, m.lossStreak + 1);
  const teamCash = computeNextTeamCash(m.teamCash, opts.buyType, wonRound, nextStreak);
  const otStart = m.eraRules.otStart;
  let nUs: number;
  let nThem: number;
  let overtimeActive = Boolean(m.overtimeActive);
  let otRoundsPlayed = m.otRoundsPlayed ?? 0;
  let overtimeStarted = false;
  let overtimeSwap: { from: "CT" | "T"; to: "CT" | "T" } | undefined;

  if (overtimeActive) {
    nUs = wonRound ? m.us + 1 : m.us;
    nThem = wonRound ? m.them : m.them + 1;
    otRoundsPlayed += 1;
  } else {
    const gain = randIntWithRng(rng, 2, 4);
    nUs = wonRound ? m.us + gain : m.us + Math.max(0, gain - 2);
    nThem = wonRound ? m.them + Math.max(0, gain - 2) : m.them + gain;
    if (nUs >= otStart && nThem >= otStart && Math.abs(nUs - nThem) <= 1) {
      nUs = otStart;
      nThem = otStart;
      overtimeActive = true;
      overtimeStarted = true;
      otRoundsPlayed = 0;
    }
  }

  const traceRound: MatchReplayTraceRound = {
    roundIdx: m.rounds.length + 1,
    won: wonRound,
    buyType: opts.buyType,
    pct,
    us: nUs,
    them: nThem,
    label: overtimeStarted ? `OT ${otStart}-${otStart}` : opts.label,
    ...(highlight ? { highlight } : {})
  };
  const halfTrigger = Math.max(10, m.eraRules.roundsToWin - 1);
  const wouldFinish = willFinalizeScore(nUs, nThem, m.eraRules, overtimeActive);
  const shouldSwap = !overtimeActive && !m.halftimeSwapped && !wouldFinish && nUs + nThem >= halfTrigger;
  const shouldOtSwap = overtimeActive && !overtimeStarted && !wouldFinish && otRoundsPlayed > 0 && otRoundsPlayed % 3 === 0;
  const activeSwap = shouldSwap || shouldOtSwap;
  const nextSide: "CT" | "T" = activeSwap ? (m.side === "CT" ? "T" : "CT") : m.side;
  const halftimeSwap = shouldSwap ? { from: m.side, to: nextSide } : undefined;
  if (shouldOtSwap) overtimeSwap = { from: m.side, to: nextSide };
  const nextHalftimeScore = shouldSwap ? `${nUs}-${nThem}` : m.halftimeScore;
  const nextCash = overtimeStarted || shouldOtSwap ? 10_000 : shouldSwap ? 800 : teamCash;
  const nextHighlights = highlight ? [...(m.highlights ?? []), highlight].slice(0, 6) : (m.highlights ?? []);

  const updated: HeadlessMatchState = {
    ...m,
    side: nextSide,
    halftimeSwapped: m.halftimeSwapped || shouldSwap,
    ...(nextHalftimeScore ? { halftimeScore: nextHalftimeScore } : {}),
    overtimeActive,
    otRoundsPlayed,
    pistolR13Done: m.halftimeSwapped || overtimeStarted ? true : m.pistolR13Done,
    chemBonusPct: chemV2.matchBonusPct,
    us: nUs,
    them: nThem,
    teamCash: nextCash,
    lossStreak: activeSwap || overtimeStarted ? 0 : nextStreak,
    highlights: nextHighlights,
    rounds: [...m.rounds.slice(-11), traceRound]
  };

  const done = tryFinalizeRound(updated, m.rounds, traceRound, player, wonRound, rng);
  if (done) {
    return { next: done.fin.next, wonRound, pct, ...(highlight ? { highlight } : {}), halftimeSwap, ...(overtimeStarted ? { overtimeStarted } : {}), ...(overtimeSwap ? { overtimeSwap } : {}), finished: done.fin, cheatImpact };
  }
  return { next: updated, wonRound, pct, ...(highlight ? { highlight } : {}), halftimeSwap, ...(overtimeStarted ? { overtimeStarted } : {}), ...(overtimeSwap ? { overtimeSwap } : {}), cheatImpact };
}

export function resolveIglCallBonus(role: PlayerState["role"], kind: "a_split" | "force_eco", rng: () => number): number {
  if (kind === "a_split") return rng() < (role === "IGL" ? 0.68 : 0.56) ? 12 : -5;
  return rng() < (role === "IGL" ? 0.62 : 0.50) ? 11 : -6;
}

export function simulateHeadlessMatchToEnd(
  m: HeadlessMatchState,
  player: PlayerState,
  rng: () => number
) {
  const rWin = m.eraRules.roundsToWin;
  const otStart = m.eraRules.otStart;
  const otCap = otStart + 10;
  const leadBias = (m.us - m.them) * 2.5;
  const won = rng() * 100 < clamp(50 + (player.stats.aim + player.stats.sense - 90) * 0.4 - player.tiltLevel * 0.2 + leadBias, 20, 85);

  let winUs = m.us;
  let winThem = m.them;
  let overtimeActive = Boolean(m.overtimeActive);
  let otRoundsPlayed = m.otRoundsPlayed ?? 0;

  if (overtimeActive || (winUs >= otStart && winThem >= otStart)) {
    overtimeActive = true;
    let safety = 0;
    while (!willFinalizeScore(winUs, winThem, m.eraRules, true) && safety < 40) {
      safety += 1;
      if (won) {
        if (winThem < winUs && winThem + 1 < otCap && rng() < 0.35) {
          winThem += 1;
        } else {
          winUs += 1;
        }
      } else if (winUs < winThem && winUs + 1 < otCap && rng() < 0.35) {
        winUs += 1;
      } else {
        winThem += 1;
      }
      otRoundsPlayed += 1;
    }
  } else {
    const loserMax = Math.max(0, rWin - 2);
    if (won) {
      if (m.them >= otStart) {
        overtimeActive = true;
        winUs = Math.min(otCap, Math.max(otStart + 4, m.us + 2, m.them + 2));
        winThem = m.them;
        otRoundsPlayed = Math.max(otRoundsPlayed, (winUs - otStart) + (winThem - otStart));
      } else {
        winUs = Math.max(rWin, m.us + 1);
        winThem = clamp(Math.max(m.them, randIntWithRng(rng, 5, loserMax)), m.them, loserMax);
      }
    } else if (m.us >= otStart) {
      overtimeActive = true;
      winThem = Math.min(otCap, Math.max(otStart + 4, m.them + 2, m.us + 2));
      winUs = m.us;
      otRoundsPlayed = Math.max(otRoundsPlayed, (winUs - otStart) + (winThem - otStart));
    } else {
      winThem = Math.max(rWin, m.them + 1);
      winUs = clamp(Math.max(m.us, randIntWithRng(rng, 5, loserMax)), m.us, loserMax);
    }
  }

  const seededState: HeadlessMatchState = {
    ...m,
    overtimeActive,
    otRoundsPlayed,
    rounds: [
      ...m.rounds.slice(-11),
      {
        roundIdx: m.rounds.length + 1,
        won: winUs > winThem,
        buyType: "full",
        pct: 50,
        us: winUs,
        them: winThem,
        label: "Sim to End"
      }
    ]
  };
  return finalizeHeadlessMatch(seededState, player, winUs, winThem, rng);
}

export interface EseaStandingRow {
  id: string;
  name: string;
  tag: string;
  flag: string;
  region: "EU" | "NA";
  rating: number;
  wins: number;
  losses: number;
  rd: number;
  isPlayer: boolean;
}

export function applyEseaLeagueResult(
  state: PlayerState,
  opts: {
    oppId: string;
    oppName: string;
    oppFlag: string;
    map: string;
    myRounds: number;
    oppRounds: number;
    rating: number;
    eloDelta: number;
    side: "CT" | "T";
    skipCoreStats?: boolean;
    simulated?: boolean;
    lang?: "fr" | "en" | "es" | "pt" | "ru" | "de";
    rng?: () => number;
  }
): { next: PlayerState; log: string; won: boolean; promotedText: string; demotedText: string } {
  const rng = opts.rng ?? Math.random;
  const lg = opts.lang ?? "fr";
  const L = (m: { fr: string; en: string; es: string; pt: string; ru: string; de: string }) => m[lg] ?? m.fr;
  const won = opts.myRounds > opts.oppRounds;
  const roundDiff = opts.myRounds - opts.oppRounds;
  const playerTeamName =
    state.contract?.teamName ||
    state.academy?.name ||
    (state.customTeam.name ? state.customTeam.name : `${state.name} Stack`);
  const esea = state.eseaState;
  const existingPlayerRow = esea?.standings?.find((t) => t.isPlayer);
  if (existingPlayerRow && existingPlayerRow.wins + existingPlayerRow.losses >= 14) {
    return {
      next: state,
      won: false,
      promotedText: "",
      demotedText: "",
      log: L({
        fr: "Saison ESEA déjà terminée (14/14 matchs).",
        en: "ESEA season already finished (14/14 matches).",
        es: "Temporada ESEA terminada (14/14 partidos).",
        pt: "Temporada ESEA encerrada (14/14 jogos).",
        ru: "Сезон ESEA завершён (14/14 матчей).",
        de: "ESEA-Saison bereits beendet (14/14 Matches)."
      })
    };
  }
  const passPlan = esea?.passPlan ?? "none";
  const passMonthsLeft = esea?.passMonthsLeft ?? 0;
  if (passPlan === "none" || passMonthsLeft <= 0) {
    return {
      next: state,
      won: false,
      promotedText: "",
      demotedText: "",
      log: L({
        fr: "Pass ESEA expiré ou inactif.",
        en: "ESEA Pass expired or inactive.",
        es: "Pase ESEA caducado o inactivo.",
        pt: "Passe ESEA expirado ou inativo.",
        ru: "Пропуск ESEA истёк или неактивен.",
        de: "ESEA-Pass abgelaufen oder inaktiv."
      })
    };
  }
  const seasonNumber = esea?.seasonNumber ?? 1;
  const rankIdx = clamp(state.eseaRankIdx, 0, ESEA_OFFICIAL_RANKS.length - 1);
  let rankProgress = esea?.rankProgress ?? 0;
  let nextRankIdx = rankIdx;
  const passBonus = passPlan === "season" ? 10 : 0;

  if (won) {
    rankProgress += randIntWithRng(rng, 45, 65) + passBonus;
    if (rankProgress >= 100) {
      if (nextRankIdx < ESEA_OFFICIAL_RANKS.length - 1) {
        nextRankIdx += 1;
        rankProgress -= 100;
      } else {
        rankProgress = 100;
      }
    }
  } else {
    rankProgress -= randIntWithRng(rng, 30, 48);
    if (rankProgress < 0) {
      if (nextRankIdx > 0) {
        nextRankIdx -= 1;
        rankProgress = 60;
      } else {
        rankProgress = 0;
      }
    }
  }

  const baseStandings: EseaStandingRow[] =
    esea?.standings && esea.standings.length > 0
      ? esea.standings
      : [
          { id: "player_team", name: playerTeamName, tag: playerTeamName.slice(0, 3).toUpperCase(), flag: state.originFlag, region: "EU", rating: 54, wins: 0, losses: 0, rd: 0, isPlayer: true },
          { id: "opp_1", name: "Nordic Wolves", tag: "NW", flag: "🇸🇪", region: "EU", rating: 58, wins: 0, losses: 0, rd: 0, isPlayer: false },
          { id: "opp_2", name: "Berlin Five", tag: "B5", flag: "🇩🇪", region: "EU", rating: 55, wins: 0, losses: 0, rd: 0, isPlayer: false },
          { id: "opp_3", name: "Paris Pulse", tag: "PP", flag: "🇫🇷", region: "EU", rating: 52, wins: 0, losses: 0, rd: 0, isPlayer: false },
          { id: "opp_4", name: "Warsaw Strikers", tag: "WS", flag: "🇵🇱", region: "EU", rating: 50, wins: 0, losses: 0, rd: 0, isPlayer: false },
          { id: "opp_5", name: "Dallas Outlaws", tag: "DO", flag: "🇺🇸", region: "NA", rating: 49, wins: 0, losses: 0, rd: 0, isPlayer: false },
          { id: "opp_6", name: "Toronto Frost", tag: "TF", flag: "🇨🇦", region: "NA", rating: 47, wins: 0, losses: 0, rd: 0, isPlayer: false },
          { id: "opp_7", name: "Madrid Kings", tag: "MK", flag: "🇪🇸", region: "EU", rating: 45, wins: 0, losses: 0, rd: 0, isPlayer: false }
        ];

  const otherOpps = baseStandings.filter((t) => !t.isPlayer && t.id !== opts.oppId);
  const shuffled = [...otherOpps].sort(() => rng() - 0.5);
  const pairResults = new Map<string, { w: number; l: number; rd: number }>();
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    const a = shuffled[i]!;
    const b = shuffled[i + 1]!;
    const aWins = rng() * 100 < clamp(50 + (a.rating - b.rating) * 2, 25, 75);
    const margin = randIntWithRng(rng, 2, 9);
    pairResults.set(a.id, { w: aWins ? 1 : 0, l: aWins ? 0 : 1, rd: aWins ? margin : -margin });
    pairResults.set(b.id, { w: aWins ? 0 : 1, l: aWins ? 1 : 0, rd: aWins ? -margin : margin });
  }

  const nextStandings = baseStandings.map((team) => {
    if (team.isPlayer) {
      return { ...team, name: playerTeamName, wins: team.wins + (won ? 1 : 0), losses: team.losses + (won ? 0 : 1), rd: team.rd + roundDiff };
    }
    if (team.id === opts.oppId) {
      return { ...team, wins: team.wins + (won ? 0 : 1), losses: team.losses + (won ? 1 : 0), rd: team.rd - roundDiff };
    }
    const sim = pairResults.get(team.id);
    if (!sim) return team;
    return { ...team, wins: team.wins + sim.w, losses: team.losses + sim.l, rd: team.rd + sim.rd };
  });

  const promotedText = nextRankIdx > rankIdx
    ? L({
        fr: ` • 📈 Promotion ${ESEA_OFFICIAL_RANKS[nextRankIdx]} !`,
        en: ` • 📈 Promoted to ${ESEA_OFFICIAL_RANKS[nextRankIdx]}!`,
        es: ` • 📈 Ascenso a ${ESEA_OFFICIAL_RANKS[nextRankIdx]}!`,
        pt: ` • 📈 Promoção para ${ESEA_OFFICIAL_RANKS[nextRankIdx]}!`,
        ru: ` • 📈 Повышение до ${ESEA_OFFICIAL_RANKS[nextRankIdx]}!`,
        de: ` • 📈 Aufstieg in ${ESEA_OFFICIAL_RANKS[nextRankIdx]}!`
      })
    : "";
  const demotedText = nextRankIdx < rankIdx
    ? L({
        fr: ` • 📉 Descente ${ESEA_OFFICIAL_RANKS[nextRankIdx]}`,
        en: ` • 📉 Relegated to ${ESEA_OFFICIAL_RANKS[nextRankIdx]}`,
        es: ` • 📉 Descenso a ${ESEA_OFFICIAL_RANKS[nextRankIdx]}`,
        pt: ` • 📉 Rebaixamento para ${ESEA_OFFICIAL_RANKS[nextRankIdx]}`,
        ru: ` • 📉 Понижение до ${ESEA_OFFICIAL_RANKS[nextRankIdx]}`,
        de: ` • 📉 Abstieg in ${ESEA_OFFICIAL_RANKS[nextRankIdx]}`
      })
    : "";
  const cashBonus = won ? randIntWithRng(rng, 18, 45) : 0;
  const fansGain = won ? randIntWithRng(rng, 35, 95) : randIntWithRng(rng, 5, 20);
  const modeTag = opts.skipCoreStats
    ? "ESEA LIVE"
    : opts.simulated
      ? "SIM"
      : L({ fr: "LIGUE", en: "LEAGUE", es: "LIGA", pt: "LIGA", ru: "ЛИГА", de: "LIGA" });
  const appliedEloDelta = opts.skipCoreStats
    ? clamp(state.elo + opts.eloDelta, 100, 5000) - state.elo
    : clamp(state.elo + Math.round(opts.eloDelta * 0.4), 100, 5000) - state.elo;
  const matchRecord: MatchRecord = {
    date: `${String(state.day).padStart(2, "0")}/${String(state.month + 1).padStart(2, "0")}/${state.year}`,
    enemy: `${opts.oppFlag} ${opts.oppName}`,
    map: opts.map,
    score: `${opts.myRounds}-${opts.oppRounds}`,
    won,
    rating: opts.rating,
    eloDelta: appliedEloDelta,
    side: opts.side,
    competition: "esea"
  };

  const next: PlayerState = {
    ...state,
    ...(opts.skipCoreStats
      ? {}
      : {
          ap: Math.max(0, state.ap - 1),
          matchesPlayed: state.matchesPlayed + 1,
          wins: state.wins + (won ? 1 : 0),
          ratingSum: Number((state.ratingSum + opts.rating).toFixed(2)),
          elo: clamp(state.elo + appliedEloDelta, 100, 5000),
          recentMatches: [matchRecord, ...state.recentMatches].slice(0, 40),
          stats: {
            ...state.stats,
            energy: clamp(state.stats.energy - (opts.simulated ? 6 : 12)),
            mental: clamp(state.stats.mental + (won ? 2 : -1)),
            form: clamp(state.stats.form + (won ? 2 : -1)),
            rep: clamp(state.stats.rep + (won ? 1 : 0))
          }
        }),
    eseaRankIdx: nextRankIdx,
    money: Math.min(100_000_000, Math.round((state.money + cashBonus) * 100) / 100),
    totalEarned: Math.min(500_000_000, state.totalEarned + cashBonus),
    fans: state.fans + fansGain,
    eseaState: {
      passPlan,
      passMonthsLeft,
      rankProgress,
      seasonNumber,
      standings: nextStandings,
      ...(esea?.playoffs ? { playoffs: esea.playoffs } : {}),
      ...(esea?.divisionTrophies && esea.divisionTrophies.length > 0 ? { divisionTrophies: esea.divisionTrophies } : {})
    }
  };
  return {
    next,
    won,
    promotedText,
    demotedText,
    log: `[${modeTag}] ESEA vs ${opts.oppName} (${opts.map}) ${opts.myRounds}-${opts.oppRounds} • ${opts.rating.toFixed(2)} rating${promotedText}${demotedText}`
  };
}
