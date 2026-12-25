import { getActiveMapPoolForDate, getMatchRulesForDate, MAP_SIDE_BIAS_EXT, type OfficialMap } from "../data/mapPoolsByEra";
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
  knifeWon?: boolean;
  halftimeSwapped?: boolean;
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
  eraRules: ReturnType<typeof getMatchRulesForDate>
): boolean {
  const rWin = eraRules.roundsToWin;
  const otStart = eraRules.otStart;
  return (nUs >= rWin && nUs > nThem) || (nThem >= rWin && nThem > nUs) || (nUs >= otStart && nThem >= otStart);
}

function tryFinalizeRound(
  updated: HeadlessMatchState,
  prevRounds: MatchReplayTraceRound[],
  traceRound: MatchReplayTraceRound,
  player: PlayerState,
  won: boolean,
  rng: () => number
): { finalUs: number; finalThem: number; fin: ReturnType<typeof finalizeHeadlessMatch> } | null {
  if (!willFinalizeScore(updated.us, updated.them, updated.eraRules)) return null;
  const rWin = updated.eraRules.roundsToWin;
  const otStart = updated.eraRules.otStart;
  const nUs = updated.us;
  const nThem = updated.them;
  let finalUs: number | null = null;
  let finalThem: number | null = null;
  if (nUs >= rWin && nUs > nThem) {
    finalUs = rWin;
    finalThem = Math.min(rWin - 2, nThem);
  } else if (nThem >= rWin && nThem > nUs) {
    finalUs = Math.min(rWin - 2, nUs);
    finalThem = rWin;
  } else if (nUs >= otStart && nThem >= otStart) {
    const otWin = otStart + 4;
    const otLose = otStart + 2;
    finalUs = won ? otWin : otLose;
    finalThem = won ? otLose : otWin;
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
  const rawUs = m.us + (won ? 2 : 0);
  const rawThem = m.them + (won ? 0 : 2);
  const nUs = Math.min(rawUs, rWin + 4);
  const nThem = Math.min(rawThem, rWin + 4);
  const wouldFinish = willFinalizeScore(nUs, nThem, m.eraRules);
  const shouldSwapHere = tag !== "R1" && !m.halftimeSwapped && !wouldFinish;
  const nextSide: "CT" | "T" = shouldSwapHere ? (m.side === "CT" ? "T" : "CT") : m.side;
  const halftimeSwap = shouldSwapHere ? { from: m.side, to: nextSide } : undefined;
  const baseCash = shouldSwapHere ? 800 : m.teamCash;
  const nextCash = clamp(baseCash + (won ? 1800 : -900), 800, 16000);
  const stratLabel = strategy === "dualies_rush" ? "Pistol Dualies Rush" : "Pistol Kevlar Hold";
  const traceRound: MatchReplayTraceRound = {
    roundIdx: m.rounds.length + 1,
    won,
    buyType: won ? "full" : "eco",
    pct,
    us: nUs,
    them: nThem,
    label: `${tag} ${stratLabel}`
  };
  const updated: HeadlessMatchState = {
    ...m,
    side: nextSide,
    halftimeSwapped: m.halftimeSwapped || shouldSwapHere,
    lossStreak: shouldSwapHere ? 0 : m.lossStreak,
    us: nUs,
    them: nThem,
    teamCash: nextCash,
    pistolR1Done: tag === "R1" ? true : m.pistolR1Done,
    pistolR13Done: tag !== "R1" ? true : m.pistolR13Done,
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

export function createHeadlessMatchState(player: PlayerState, rng?: () => number): HeadlessMatchState {
  const prng = rng ?? stepSeededRng(player.runSeed, (player.rngStep ?? 0) + player.matchesPlayed * 37 + player.month * 7);
  const nextInt = (min: number, max: number) => randIntWithRng(prng, min, max);
  const eraRules = getMatchRulesForDate(player.year, player.month);
  const eraPool = getActiveMapPoolForDate(player.year, player.month);
  const oppElo = Math.max(500, player.elo + nextInt(-140, 140));
  const rivalTeam = getDerbyRivalForTeam(player.contract?.teamName, player.year);
  const activeDerby =
    rivalTeam && prng() < 0.35
      ? findActiveDerby(player.contract?.teamName, rivalTeam, player.year)
      : null;
  const chemV2 = computeTeamChemistryV2(player);

  return {
    phase: "veto",
    eraRules,
    remainingMaps: [...eraPool],
    pickedMap: eraPool[0] ?? "Mirage",
    side: "CT",
    oppElo,
    chemBonusPct: chemV2.matchBonusPct,
    ...(activeDerby && rivalTeam ? { oppTeamName: rivalTeam, derbyLabel: activeDerby.label } : {}),
    allies: [
      { name: player.name, flag: player.originFlag, elo: player.elo, isYou: true },
      { name: "Kairo12", flag: "🇫🇷", elo: Math.max(500, player.elo + nextInt(-80, 80)) },
      { name: "Soren77", flag: "🇩🇰", elo: Math.max(500, player.elo + nextInt(-80, 80)) },
      { name: "Trixy09", flag: "🇸🇪", elo: Math.max(500, player.elo + nextInt(-80, 80)) },
      { name: "Valk31", flag: "🇵🇱", elo: Math.max(500, player.elo + nextInt(-80, 80)) }
    ],
    opps: [
      { name: "Daxen44", flag: "🇷🇺", elo: Math.max(500, oppElo + nextInt(-80, 80)) },
      { name: "Nylz88", flag: "🇺🇦", elo: Math.max(500, oppElo + nextInt(-80, 80)) },
      { name: "Brax23", flag: "🇩🇪", elo: Math.max(500, oppElo + nextInt(-80, 80)) },
      { name: "Mavik55", flag: "🇫🇮", elo: Math.max(500, oppElo + nextInt(-80, 80)) },
      { name: "PyroX19", flag: "🇪🇸", elo: Math.max(500, oppElo + nextInt(-80, 80)) }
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
  return { ...m, pickedMap, remainingMaps, phase: "knife", knifeWon, side: playerSide };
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
  rng: () => number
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
      label: buyType === "eco" ? "💸 Eco Win héroïque (Deagle/P250)" : "💸 Force-Buy Win décisif"
    };
  }
  if (roll < 0.28) {
    return { kind: "Clutch 1v3", label: "⚡ Clutch 1v3 sous haute pression" };
  }
  if (roll < 0.5) {
    return { kind: "Clutch 1v4", label: "🔥 Clutch 1v4 monumental" };
  }
  if (roll < 0.78) {
    return { kind: "Ace", label: "💥 ACE (5K) dévastateur !" };
  }
  return { kind: "Ninja Defuse", label: "🥷 Ninja Defuse dans la smoke !" };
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
  },
  rng: () => number
): {
  next: HeadlessMatchState;
  wonRound: boolean;
  pct: number;
  highlight?: RoundHighlight;
  halftimeSwap?: { from: "CT" | "T"; to: "CT" | "T" };
  finished?: ReturnType<typeof finalizeHeadlessMatch>;
  cheatImpact?: ReturnType<typeof computeCheatRoundImpact>;
  banTriggered?: { banType: BanReasonType; summary: string };
} {
  const cheatImpact = opts.cheatActive
    ? computeCheatRoundImpact(player.bmOwned.length, opts.context, player.suspicion, player.hackusations ?? 0)
    : undefined;
  if (cheatImpact?.instantBan && cheatImpact.banType) {
    const summary =
      cheatImpact.banType === "ADMIN LAN BAN"
        ? `Contrôle admin LAN en plein match sur ${m.pickedMap} — matériel suspect détecté. Disqualification & ban définitif.`
        : `Déconnexion serveur anti-cheat en plein match sur ${m.pickedMap} — comportement illégal détecté.`;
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
        opts.bonus
    ),
    15,
    88
  );

  const wonRound = rng() * 100 < pct;
  const highlight = detectRoundHighlight(player, opts.buyType, wonRound, rng);
  const nextStreak = wonRound ? 0 : Math.min(4, m.lossStreak + 1);
  const teamCash = computeNextTeamCash(m.teamCash, opts.buyType, wonRound, nextStreak);
  const gain = randIntWithRng(rng, 2, 4);
  const nUs = wonRound ? m.us + gain : m.us + Math.max(0, gain - 2);
  const nThem = wonRound ? m.them + Math.max(0, gain - 2) : m.them + gain;
  const traceRound: MatchReplayTraceRound = {
    roundIdx: m.rounds.length + 1,
    won: wonRound,
    buyType: opts.buyType,
    pct,
    us: nUs,
    them: nThem,
    label: opts.label,
    ...(highlight ? { highlight } : {})
  };
  const halfTrigger = Math.max(10, m.eraRules.roundsToWin - 1);
  const wouldFinish = willFinalizeScore(nUs, nThem, m.eraRules);
  const shouldSwap = !m.halftimeSwapped && !wouldFinish && nUs + nThem >= halfTrigger;
  const nextSide: "CT" | "T" = shouldSwap ? (m.side === "CT" ? "T" : "CT") : m.side;
  const halftimeSwap = shouldSwap ? { from: m.side, to: nextSide } : undefined;
  const nextHighlights = highlight ? [...(m.highlights ?? []), highlight].slice(0, 6) : (m.highlights ?? []);

  const updated: HeadlessMatchState = {
    ...m,
    side: nextSide,
    halftimeSwapped: m.halftimeSwapped || shouldSwap,
    chemBonusPct: chemV2.matchBonusPct,
    us: nUs,
    them: nThem,
    teamCash: shouldSwap ? 800 : teamCash,
    lossStreak: shouldSwap ? 0 : nextStreak,
    highlights: nextHighlights,
    rounds: [...m.rounds.slice(-11), traceRound]
  };

  const done = tryFinalizeRound(updated, m.rounds, traceRound, player, wonRound, rng);
  if (done) {
    return { next: done.fin.next, wonRound, pct, ...(highlight ? { highlight } : {}), halftimeSwap, finished: done.fin, cheatImpact };
  }
  return { next: updated, wonRound, pct, ...(highlight ? { highlight } : {}), halftimeSwap, cheatImpact };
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
  const leadBias = (m.us - m.them) * 2.5;
  const won = rng() * 100 < clamp(50 + (player.stats.aim + player.stats.sense - 90) * 0.4 - player.tiltLevel * 0.2 + leadBias, 20, 85);
  const fUs = won
    ? Math.max(rWin, m.us + 1)
    : clamp(Math.max(m.us, randIntWithRng(rng, 5, rWin - 2)), 0, Math.max(rWin - 2, m.us));
  const fThem = won
    ? clamp(Math.max(m.them, randIntWithRng(rng, 5, rWin - 2)), 0, Math.max(rWin - 2, m.them))
    : Math.max(rWin, m.them + 1);
  const winUs = won ? Math.max(rWin, fThem + 2) : Math.min(fUs, fThem - 2);
  const winThem = won ? fThem : Math.max(rWin, fUs + 2);
  const seededState: HeadlessMatchState = {
    ...m,
    rounds: [
      ...m.rounds.slice(-11),
      {
        roundIdx: m.rounds.length + 1,
        won,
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
