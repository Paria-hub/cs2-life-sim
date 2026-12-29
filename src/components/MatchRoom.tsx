import { useEffect, useRef, useState } from "react";
import { Crosshair } from "lucide-react";
import { buildMatchBriefing } from "../engine/matchBriefingEngine";
import { buildBroadcastDesk } from "../engine/broadcastDeskEngine";
import { MatchRoomBriefingCard } from "./match/MatchRoomBriefingCard";
import { BroadcastDeskCard } from "./match/BroadcastDeskCard";
import { MatchReplay2D } from "./match/MatchReplay2D";
import { MatchRoomBreakdownCard } from "./match/MatchRoomBreakdownCard";
import { recordTacticalCallStat, type TacticalCallStats } from "../engine/historyFilterEngine";
import { pickLang } from "../i18n/uiText";
import { localizeMatchScenario, translateChemistryStatus } from "../i18n/matchScenariosText";
import { MAP_SIDE_BIAS_EXT, type OfficialMap } from "../data/mapPoolsByEra";
import { pickMatchScenario, type MatchScenarioDef, type ScenarioChoice } from "../data/roleScenarios";
import { applyNemesisRivalryOutcome, findActiveNemesisRivalry } from "../engine/captainAndTryoutEngine";
import { computeTeamChemistryV2 } from "../engine/chemistryAndAttitudeEngine";
import { canUseCheatToggle, type BanReasonType, type CheatMatchContext } from "../engine/integrityEngine";
import { computeMapPoolWinrates } from "../engine/realismMissionsExportEngine";
import { clamp } from "../engine/utils";
import { isSoundEnabled, playArenaCue, playCsfx, playWeaponSfx, toggleSound, triggerHaptic } from "../engine/sound";
import { getLossBonusAmount, type BuyType } from "../engine/matchEconAndHardeningEngine";
import {
  applyHeadlessVetoBan,
  buildPreMatchPressOutcome,
  createHeadlessMatchState,
  isPistolWindowAvailable,
  resolveHeadlessMatchRound,
  resolveHeadlessPistolRound,
  simulateHeadlessMatchToEnd,
  type HeadlessMatchState,
  type PistolStrategy,
  type PreMatchPressOutcome,
  type PreMatchStance,
  type RoundHighlight
} from "../engine/matchRoomEngine";
import {
  buildFaceitEloBreakdown,
  computeFaceitStreak,
  computeSideRatings,
  createInitialScoreboard5v5,
  filterFaceitMatches,
  getPlayerMvp,
  resolveTacticalCallOutcome,
  TACTICAL_CALLS_BY_SIDE,
  tickScoreboardRound,
  type LiveScoreboardRow,
  type TacticalCallDef,
  type TacticalOutcomeKind
} from "../engine/matchRoomV4Engine";
import {
  buildRoundKillfeed,
  estimateEnemyEconomy,
  getUtilityBonusForSide,
  getWeaponBonusForRole,
  resolveEffectiveUtility,
  stepEnemyEconomy,
  UTILITY_KITS,
  WEAPON_LOADOUTS,
  type KillfeedLine,
  type UtilityKitId,
  type WeaponLoadoutId
} from "../engine/matchRoom2Engine";
import { stepSeededRng } from "../engine/seedRngEngine";
import type { LangCode, MatchRecord, PlayerState, SocialPost } from "../types/game";

function formatHighlightLabel(h: RoundHighlight, lang: LangCode): string {
  if (h.kind === "Eco Win") {
    const isForce = /Force-Buy/i.test(h.label);
    return pickLang(lang, isForce ? {
      fr: "💸 Force-Buy Win décisif",
      en: "💸 Clutch Force-Buy Win",
      es: "💸 Victoria decisiva en Force-Buy",
      pt: "💸 Vitória decisiva em Force-Buy",
      ru: "💸 Решающая победа на форс-бае",
      de: "💸 Entscheidender Force-Buy-Sieg"
    } : {
      fr: "💸 Eco Win héroïque (Deagle/P250)",
      en: "💸 Heroic Eco Win (Deagle/P250)",
      es: "💸 Eco Win heroica (Deagle/P250)",
      pt: "💸 Eco Win heroica (Deagle/P250)",
      ru: "💸 Героический эко-раунд (Deagle/P250)",
      de: "💸 Heldenhafter Eco-Sieg (Deagle/P250)"
    });
  }
  if (h.kind === "Clutch 1v3") {
    return pickLang(lang, {
      fr: "⚡ Clutch 1v3 sous haute pression",
      en: "⚡ High-pressure 1v3 Clutch",
      es: "⚡ Clutch 1v3 bajo presión",
      pt: "⚡ Clutch 1v3 sob pressão",
      ru: "⚡ Клатч 1v3 под давлением",
      de: "⚡ 1v3-Clutch unter Hochdruck"
    });
  }
  if (h.kind === "Clutch 1v4") {
    return pickLang(lang, {
      fr: "🔥 Clutch 1v4 monumental",
      en: "🔥 Monster 1v4 Clutch",
      es: "🔥 Clutch 1v4 monumental",
      pt: "🔥 Clutch 1v4 monumental",
      ru: "🔥 Невероятный клатч 1v4",
      de: "🔥 Überragender 1v4-Clutch"
    });
  }
  if (h.kind === "Ace") {
    return pickLang(lang, {
      fr: "💥 ACE (5K) dévastateur !",
      en: "💥 Devastating ACE (5K)!",
      es: "💥 ¡ACE (5K) devastador!",
      pt: "💥 ACE (5K) devastador!",
      ru: "💥 Сокрушительный ЭЙС (5K)!",
      de: "💥 Vernichtendes ACE (5K)!"
    });
  }
  return pickLang(lang, {
    fr: "🥷 Ninja Defuse dans la smoke !",
    en: "🥷 Ninja Defuse in the smoke!",
    es: "🥷 ¡Ninja Defuse en el humo!",
    pt: "🥷 Ninja Defuse na smoke!",
    ru: "🥷 Ниндзя-дефуз в дыму!",
    de: "🥷 Ninja-Defuse im Smoke!"
  });
}

interface Props {
  state: PlayerState;
  lang?: LangCode;
  context?: CheatMatchContext;
  oppOverrideName?: string;
  isFiveStack?: boolean;
  competition?: "faceit" | "esea" | "esea_playoff";
  cancelSubmitRef?: { current: boolean };
  onCancel: () => void;
  onCheatTick?: (suspDelta: number, hackDelta: number, mentalDelta: number) => void;
  onBanned?: (banType: BanReasonType, summary: string) => void;
  onComplete: (result: {
    record: MatchRecord;
    eloDelta: number;
    won: boolean;
    rating: number;
    replayTrace?: PlayerState["lastMatchTrace"];
    highlights?: RoundHighlight[];
    derbyLabel?: string;
    cheatSuspicionDelta?: number;
    cheatHackDelta?: number;
    cheatMentalDelta?: number;
    scenarioRepDelta?: number;
    scenarioFanDelta?: number;
    nemesisSocialPost?: SocialPost;
    pressOutcome?: PreMatchPressOutcome;
    interviewFx: { mental?: number; rep?: number; form?: number; attitudeDelta?: number };
  }) => void;
}

const SERVERS = [
  { id: "paris", label: "🇫🇷 Paris", ping: "18ms" },
  { id: "frankfurt", label: "🇩🇪 Frankfurt", ping: "26ms" },
  { id: "stockholm", label: "🇸🇪 Stockholm", ping: "39ms" }
] as const;

const SERVER_CONNECT_CMD = "connect 185.242.11.4:27015";

export function MatchRoom({ state, lang = "fr", context = "online", oppOverrideName, isFiveStack = false, competition, cancelSubmitRef, onCancel, onCheatTick, onBanned, onComplete }: Props) {
  const effectiveCompetition: "faceit" | "esea" | "esea_playoff" = competition ?? (oppOverrideName ? "esea" : "faceit");
  const roundLockRef = useRef(false);
  const scenarioResolvedRef = useRef(false);
  const matchRngRef = useRef<(() => number) | null>(null);
  const getRng = () => {
    if (!matchRngRef.current) {
      matchRngRef.current = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.matchesPlayed * 37 + state.month * 7);
    }
    return matchRngRef.current;
  };

  const [hm, setHm] = useState<HeadlessMatchState>(() => createHeadlessMatchState(state, getRng(), oppOverrideName));
  const [arenaAudio, setArenaAudio] = useState(() => isSoundEnabled());
  const [buyType, setBuyType] = useState<BuyType>("full");
  const hasCheatGear = canUseCheatToggle(state);
  const [cheatActive, setCheatActive] = useState(false);
  const [accumSusp, setAccumSusp] = useState(0);
  const [accumHack, setAccumHack] = useState(0);
  const [accumMental, setAccumMental] = useState(0);
  const [accumRep, setAccumRep] = useState(0);
  const [accumFans, setAccumFans] = useState(0);
  const [activeScenario, setActiveScenario] = useState<MatchScenarioDef | null>(null);
  const [scenarioShown, setScenarioShown] = useState(false);
  const [serverId, setServerId] = useState<typeof SERVERS[number]["id"]>("paris");
  const [ipToast, setIpToast] = useState<string | null>(null);
  const [timeoutUsed, setTimeoutUsed] = useState(false);
  const [timeoutRounds, setTimeoutRounds] = useState(0);
  const [liveHighlight, setLiveHighlight] = useState<RoundHighlight | null>(null);
  const [halftimeBanner, setHalftimeBanner] = useState<string | null>(null);
  const [overtimeBanner, setOvertimeBanner] = useState<string | null>(null);
  const [rivalryTaunt, setRivalryTaunt] = useState<string | null>(null);
  const [pressStance, setPressStance] = useState<PreMatchStance | null>(null);
  const pressStanceRef = useRef<PreMatchStance | null>(null);
  const pressLockedRef = useRef(false);
  const [showLiveBoard, setShowLiveBoard] = useState(false);
  const [lastCallInfo, setLastCallInfo] = useState<{ text: string; outcome: TacticalOutcomeKind } | null>(null);
  const [tacticalStats, setTacticalStats] = useState<TacticalCallStats>({ reads: 0, countered: 0, total: 0 });
  const [lastCallId, setLastCallId] = useState<string | null>(null);
  const [sameCallStreak, setSameCallStreak] = useState(0);
  const [shootCooling, setShootCooling] = useState(false);
  const [safeStreak, setSafeStreak] = useState(0);
  const [pushCooldown, setPushCooldown] = useState(false);
  const shootCoolTimerRef = useRef<number | null>(null);
  const [weaponId, setWeaponId] = useState<WeaponLoadoutId>("rifle");
  const [utilityId, setUtilityId] = useState<UtilityKitId>("none");
  const [enemyCash, setEnemyCash] = useState(800);
  const [enemyLossStreak, setEnemyLossStreak] = useState(0);
  const [killfeed, setKillfeed] = useState<KillfeedLine[]>([]);
  const [roundFlash, setRoundFlash] = useState<"win" | "loss" | null>(null);
  const [shotFeedback, setShotFeedback] = useState<"hit" | "miss" | null>(null);
  const [roundStreak, setRoundStreak] = useState(0);
  const flashTimerRef = useRef<number | null>(null);
  const shotTimerRef = useRef<number | null>(null);
  const lockTimerRef = useRef<number | null>(null);
  const triggerRoundFlash = (won: boolean) => {
    setRoundFlash(won ? "win" : "loss");
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setRoundFlash(null), 520);
  };
  const triggerShotFeedback = (hit: boolean) => {
    setShotFeedback(hit ? "hit" : "miss");
    if (hit) triggerHaptic(18);
    if (shotTimerRef.current) window.clearTimeout(shotTimerRef.current);
    shotTimerRef.current = window.setTimeout(() => setShotFeedback(null), 380);
  };
  useEffect(() => () => {
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    if (shotTimerRef.current) window.clearTimeout(shotTimerRef.current);
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
  }, []);
  const liveBoardRef = useRef<LiveScoreboardRow[] | null>(null);
  if (liveBoardRef.current === null) {
    liveBoardRef.current = createInitialScoreboard5v5(hm.allies, hm.opps, state.role);
  }
  const [liveBoard, setLiveBoard] = useState<LiveScoreboardRow[]>(() => liveBoardRef.current!);
  const roundSidesRef = useRef<Array<{ side: "CT" | "T"; won: boolean }>>([]);
  const [log, setLog] = useState<string[]>([]);
  const activeRivalry = findActiveNemesisRivalry(state, hm.oppTeamName);
  const mapStats = new Map(computeMapPoolWinrates(state).map((m) => [m.map, m]));

  // Mini-jeu timing
  const [cursor, setCursor] = useState(10);
  const dirRef = useRef(1);
  const zoneWidth = Math.max(8, 22 - Math.round(state.tiltLevel * 0.12));
  const zoneLeft = 50 - zoneWidth / 2;

  const submittedRef = useRef(false);
  const pendingResultRef = useRef<Parameters<Props["onComplete"]>[0] | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const cancelSubmitRefHolder = useRef(cancelSubmitRef);
  cancelSubmitRefHolder.current = cancelSubmitRef;

  useEffect(() => {
    return () => {
      if (!submittedRef.current && pendingResultRef.current && !cancelSubmitRefHolder.current?.current) {
        submittedRef.current = true;
        onCompleteRef.current(pendingResultRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (hm.phase !== "play") return;
    const id = window.setInterval(() => {
      setCursor((prev) => {
        let next = prev + dirRef.current * 2.8;
        if (next >= 96) { dirRef.current = -1; next = 96; }
        if (next <= 2) { dirRef.current = 1; next = 2; }
        return next;
      });
    }, 28);
    return () => window.clearInterval(id);
  }, [hm.phase]);

  const enrichOutcome = (
    record: MatchRecord,
    trace: PlayerState["lastMatchTrace"],
    fallbackRating: number,
    won: boolean
  ) => {
    const board = liveBoardRef.current!;
    const me = board.find((r) => r.isYou);
    const finalRating = Number(((me && me._rounds > 0 ? me.rating : fallbackRating)).toFixed(2));
    const sideStats = computeSideRatings(roundSidesRef.current, finalRating);
    const mvp = getPlayerMvp(board, won);
    const isMvp = Boolean(mvp?.isYou);
    const prevStreak = computeFaceitStreak(filterFaceitMatches(state.recentMatches));
    const eloBd =
      effectiveCompetition === "faceit"
        ? buildFaceitEloBreakdown(state.elo, hm.oppElo, won, {
            streak: prevStreak,
            isFiveStack: Boolean(isFiveStack),
            isMvp,
            rating: finalRating
          })
        : effectiveCompetition === "esea"
          ? buildFaceitEloBreakdown(state.elo, hm.oppElo, won)
          : null;
    const finalEloDelta =
      effectiveCompetition === "faceit"
        ? eloBd!.total
        : effectiveCompetition === "esea"
          ? clamp(state.elo + Math.round(eloBd!.base * 0.4), 100, 5000) - state.elo
          : 0;
    const nextRecord: MatchRecord = {
      ...record,
      rating: finalRating,
      eloDelta: finalEloDelta,
      competition: effectiveCompetition,
      ctRating: sideStats.ctRating,
      tRating: sideStats.tRating,
      adr: me?.adr ?? Math.round(58 + finalRating * 22),
      hsPct: me?.hsPct ?? 0,
      mvpName: mvp?.name ?? state.name,
      openingWon: me?.openingWon ?? 0,
      openingLost: me?.openingLost ?? 0,
      ...(effectiveCompetition === "faceit" && eloBd
        ? {
            eloBreakdown: {
              base: eloBd.base,
              streakBonus: eloBd.streakBonus,
              lobbyBonus: eloBd.lobbyBonus,
              mvpBonus: eloBd.mvpBonus,
              ...(eloBd.cappedAt5000 ? { cappedAt5000: true } : {})
            }
          }
        : {})
    };
    const nextTrace: PlayerState["lastMatchTrace"] = trace
      ? {
          ...trace,
          rating: finalRating,
          eloDelta: finalEloDelta,
          competition: effectiveCompetition,
          ctRating: sideStats.ctRating,
          tRating: sideStats.tRating,
          adr: nextRecord.adr,
          hsPct: nextRecord.hsPct,
          mvpName: nextRecord.mvpName,
          openingWon: nextRecord.openingWon,
          openingLost: nextRecord.openingLost,
          scoreboard: board.map(({ _dmg: _d, _hsKills: _h, _rounds: _r, ...pub }) => pub)
        }
      : undefined;
    return { nextRecord, nextTrace, finalRating, finalEloDelta };
  };

  const queuePendingCompletion = (
    record: MatchRecord,
    _eloDelta: number,
    won: boolean,
    rating: number,
    trace: PlayerState["lastMatchTrace"],
    suspDelta = accumSusp,
    hackDelta = accumHack,
    mentalDelta = accumMental,
    derbyLabel = hm.derbyLabel,
    highlights = trace?.highlights ?? hm.highlights
  ) => {
    const { nextRecord, nextTrace, finalRating, finalEloDelta } = enrichOutcome(record, trace, rating, won);
    const nemOutcome = activeRivalry
      ? applyNemesisRivalryOutcome(state, activeRivalry.rivalName, won, lang)
      : null;
    const nemRepDelta = nemOutcome ? nemOutcome.next.stats.rep - state.stats.rep : 0;
    const nemFanDelta = nemOutcome ? nemOutcome.next.fans - state.fans : 0;
    if (nemOutcome) {
      setRivalryTaunt(nemOutcome.taunt);
      setLog((prev) => [nemOutcome.taunt, ...prev].slice(0, 6));
    }
    const pressOutcome = pressStanceRef.current
      ? buildPreMatchPressOutcome(state, pressStanceRef.current, hm.oppTeamName ?? "Rival", won, nextRecord.map, nextRecord.score, lang)
      : undefined;
    pendingResultRef.current = {
      won,
      eloDelta: finalEloDelta,
      rating: finalRating,
      replayTrace: nextTrace,
      highlights,
      derbyLabel,
      cheatSuspicionDelta: onCheatTick ? 0 : suspDelta,
      cheatHackDelta: onCheatTick ? 0 : hackDelta,
      cheatMentalDelta: onCheatTick ? 0 : mentalDelta,
      scenarioRepDelta: accumRep + nemRepDelta,
      scenarioFanDelta: accumFans + nemFanDelta,
      nemesisSocialPost: nemOutcome?.next.socialFeed?.[0],
      pressOutcome,
      interviewFx: {},
      record: nextRecord
    };
  };

  const banMap = (m: string) => setHm((prev) => applyHeadlessVetoBan(prev, m, getRng()));

  const copyServerIp = () => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(SERVER_CONNECT_CMD).catch(() => {});
    }
    setIpToast(pickLang(lang, {
      fr: `Copié : ${SERVER_CONNECT_CMD}`,
      en: `Copied: ${SERVER_CONNECT_CMD}`,
      es: `Copiado: ${SERVER_CONNECT_CMD}`,
      pt: `Copiado: ${SERVER_CONNECT_CMD}`,
      ru: `Скопировано: ${SERVER_CONNECT_CMD}`,
      de: `Kopiert: ${SERVER_CONNECT_CMD}`
    }));
    setLog((prev) => [`📋 ${SERVER_CONNECT_CMD}`, ...prev].slice(0, 6));
    window.setTimeout(() => setIpToast(null), 2600);
  };

  const callTimeout = () => {
    if (timeoutUsed) return;
    setTimeoutUsed(true);
    setTimeoutRounds(2);
    setLog((prev) => [pickLang(lang, {
      fr: "⏸ Timeout tactique activé (+6% morale/round pendant 2 rounds)",
      en: "⏸ Tactical timeout called (+6% morale/round for 2 rounds)",
      es: "⏸ Timeout táctico activado (+6% moral/ronda durante 2 rondas)",
      pt: "⏸ Timeout tático ativado (+6% moral/round por 2 rounds)",
      ru: "⏸ Тактический таймаут (+6% мораль/раунд на 2 раунда)",
      de: "⏸ Taktisches Timeout aktiviert (+6% Moral/Runde für 2 Runden)"
    }), ...prev].slice(0, 6));
  };

  const formatHalftimeMsg = (swap?: { from: "CT" | "T"; to: "CT" | "T" }) =>
    swap
      ? pickLang(lang, {
          fr: `🔄 MI-TEMPS — Changement de side : ${swap.from} → ${swap.to}`,
          en: `🔄 HALFTIME — Side swap: ${swap.from} → ${swap.to}`,
          es: `🔄 DESCANSO — Cambio de lado: ${swap.from} → ${swap.to}`,
          pt: `🔄 INTERVALO — Troca de lado: ${swap.from} → ${swap.to}`,
          ru: `🔄 СМЕНА СТОРОН: ${swap.from} → ${swap.to}`,
          de: `🔄 HALBZEIT — Seitenwechsel: ${swap.from} → ${swap.to}`
        })
      : null;

  const isSaveDisabledNow = hm.teamCash < 400 || hm.rounds.length === 0 || isPistolWindowAvailable(hm) !== null;

  const playRound = (bonus: number, label: string) => {
    if (roundLockRef.current) return;
    roundLockRef.current = true;
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(() => { roundLockRef.current = false; }, 120);

    const timeoutBonus = timeoutRounds > 0 ? 6 : 0;
    if (timeoutRounds > 0) setTimeoutRounds((r) => Math.max(0, r - 1));

    const safeBuyType: BuyType =
      buyType === "save" && isSaveDisabledNow ? "full" : buyType;
    const isPistolNow = isPistolWindowAvailable(hm) !== null;
    const activeWepDef = WEAPON_LOADOUTS.find((w) => w.id === weaponId);
    const effectiveWeapon: WeaponLoadoutId = isPistolNow
      ? "pistol"
      : (activeWepDef && hm.teamCash >= activeWepDef.minCash ? weaponId : "pistol");
    const wepBonus = isPistolNow ? 0 : getWeaponBonusForRole(effectiveWeapon, state.role);
    const effectiveUtil = resolveEffectiveUtility(utilityId, hm.side, hm.teamCash, isPistolNow);
    const utilBonus = effectiveUtil.id === "none" ? 0 : getUtilityBonusForSide(effectiveUtil.id, hm.side);
    const res = resolveHeadlessMatchRound(
      hm,
      state,
      { bonus: bonus + wepBonus + utilBonus, label, buyType: safeBuyType, cheatActive, context, timeoutBonus, lang },
      getRng()
    );

    if (res.banTriggered) {
      submittedRef.current = true;
      onBanned?.(res.banTriggered.banType, res.banTriggered.summary);
      return;
    }

    let nextSusp = accumSusp;
    let nextHack = accumHack;
    let nextMental = accumMental;
    if (res.cheatImpact) {
      nextSusp += res.cheatImpact.suspicionDelta;
      nextHack += res.cheatImpact.hackusationDelta;
      nextMental += res.cheatImpact.mentalDelta;
      setAccumSusp(nextSusp);
      setAccumHack(nextHack);
      setAccumMental(nextMental);
      if (onCheatTick) onCheatTick(res.cheatImpact.suspicionDelta, res.cheatImpact.hackusationDelta, res.cheatImpact.mentalDelta);
    }

    if (res.highlight) {
      setLiveHighlight(res.highlight);
      if (res.highlight.kind === "Ace" || res.highlight.kind === "Ninja Defuse") {
        playCsfx("major_win");
      } else {
        playWeaponSfx("clutch_win");
      }
    }

    const nextStreak = res.wonRound ? Math.max(1, roundStreak + 1) : Math.min(-1, roundStreak - 1);
    setRoundStreak(nextStreak);
    const swapMsg = formatHalftimeMsg(res.halftimeSwap);
    if (swapMsg) {
      setHalftimeBanner(swapMsg);
      playArenaCue("halftime");
    } else if (!res.highlight) {
      if (res.wonRound && nextStreak >= 3) {
        playWeaponSfx("streak");
      } else {
        playArenaCue(res.wonRound ? "round_win" : "round_loss");
      }
    }
    triggerRoundFlash(res.wonRound);
    const otMsg = res.overtimeStarted
      ? pickLang(lang, {
          fr: `🔥 PROLONGATIONS (OT MR3) — Budget $10,000 !`,
          en: `🔥 OVERTIME (OT MR3) — $10,000 cash reset!`,
          es: `🔥 PRÓRROGA (OT MR3) — ¡$10,000!`,
          pt: `🔥 PRORROGAÇÃO (OT MR3) — $10,000!`,
          ru: `🔥 ОВЕРТАЙМ (OT MR3) — бюджет $10,000!`,
          de: `🔥 VERLÄNGERUNG (OT MR3) — $10,000 Budget!`
        })
      : res.overtimeSwap
        ? pickLang(lang, {
            fr: `🔥 OT — Changement de side : ${res.overtimeSwap.from} → ${res.overtimeSwap.to} ($10,000)`,
            en: `🔥 OT — Side swap: ${res.overtimeSwap.from} → ${res.overtimeSwap.to} ($10,000)`,
            es: `🔥 OT — Cambio de lado: ${res.overtimeSwap.from} → ${res.overtimeSwap.to} ($10,000)`,
            pt: `🔥 OT — Troca de lado: ${res.overtimeSwap.from} → ${res.overtimeSwap.to} ($10,000)`,
            ru: `🔥 OT — Смена сторон: ${res.overtimeSwap.from} → ${res.overtimeSwap.to} ($10,000)`,
            de: `🔥 OT — Seitenwechsel: ${res.overtimeSwap.from} → ${res.overtimeSwap.to} ($10,000)`
          })
        : null;
    if (otMsg) setOvertimeBanner(otMsg);
    roundSidesRef.current.push({ side: hm.side, won: res.wonRound });
    liveBoardRef.current = tickScoreboardRound(liveBoardRef.current!, res.wonRound, getRng());
    setLiveBoard(liveBoardRef.current);
    const kfLines = buildRoundKillfeed(liveBoardRef.current, res.wonRound, res.next.us + res.next.them, effectiveWeapon, getRng());
    if (kfLines.length > 0) setKillfeed((prev) => [...kfLines, ...prev].slice(0, 6));
    if (res.halftimeSwap) {
      setEnemyCash(800);
      setEnemyLossStreak(0);
      setUtilityId("none");
    } else if (res.overtimeStarted || res.overtimeSwap) {
      setEnemyCash(10000);
      setEnemyLossStreak(0);
      setUtilityId("none");
    } else {
      const nextEco = stepEnemyEconomy(enemyCash, enemyLossStreak, !res.wonRound);
      setEnemyCash(nextEco.cash);
      setEnemyLossStreak(nextEco.lossStreak);
    }
    const nextHm: HeadlessMatchState =
      effectiveUtil.cost > 0 && !res.halftimeSwap && !res.overtimeStarted && !res.overtimeSwap
        ? { ...res.next, teamCash: Math.max(0, res.next.teamCash - effectiveUtil.cost) }
        : res.next;
    if (utilityId !== "none" && !res.halftimeSwap && !res.overtimeStarted && !res.overtimeSwap) {
      const nextDef = UTILITY_KITS.find((u) => u.id === utilityId);
      if (!nextDef || (nextDef.ctOnly && nextHm.side !== "CT") || !Number.isFinite(nextHm.teamCash) || nextHm.teamCash < nextDef.cost) {
        setUtilityId("none");
      }
    }
    setHm(nextHm);
    const utilTag = effectiveUtil.id !== "none" ? ` [${effectiveUtil.icon} ${effectiveUtil.label[lang]}]` : "";
    setLog((prev) => [
      ...(otMsg ? [otMsg] : []),
      ...(swapMsg ? [swapMsg] : []),
      ...(res.highlight ? [`🌟 ${pickLang(lang, { fr: "HIGHLIGHT", en: "HIGHLIGHT", es: "JUGADA", pt: "DESTAQUE", ru: "ХАЙЛАЙТ", de: "HIGHLIGHT" })} [${res.highlight.kind}] : ${formatHighlightLabel(res.highlight, lang)}`] : []),
      `${res.wonRound ? "✅" : "❌"} ${label}${utilTag}${cheatActive ? " [TOGGLE]" : ""}${timeoutBonus > 0 ? " [TO +6%]" : ""} (${res.pct}%) → ${nextHm.us}-${nextHm.them}`,
      ...prev
    ].slice(0, 6));

    if (res.finished) {
      const f = res.finished;
      queuePendingCompletion(
        f.record,
        f.eloDelta,
        f.record.won,
        f.rating,
        f.trace,
        nextSusp,
        nextHack,
        nextMental,
        f.derbyLabel,
        f.highlights ?? f.trace.highlights ?? res.next.highlights
      );
      return;
    }

    if (!scenarioShown && !activeScenario && res.next.us + res.next.them >= 4) {
      setScenarioShown(true);
      setActiveScenario(pickMatchScenario(state.role, res.next.pickedMap, getRng()));
    }
  };

  const resolveScenarioChoice = (choice: ScenarioChoice) => {
    if (scenarioResolvedRef.current) return;
    scenarioResolvedRef.current = true;
    setActiveScenario(null);
    if (choice.mentalDelta) setAccumMental((v) => v + choice.mentalDelta!);
    if (choice.repDelta) setAccumRep((v) => v + choice.repDelta!);
    if (choice.fanDelta) setAccumFans((v) => v + choice.fanDelta!);
    if (choice.hackDelta) {
      setAccumHack((v) => v + choice.hackDelta!);
      if (onCheatTick) onCheatTick(0, choice.hackDelta, choice.mentalDelta ?? 0);
    } else if (choice.mentalDelta && onCheatTick) {
      onCheatTick(0, 0, choice.mentalDelta);
    }
    playRound(choice.winBonus, `🎭 ${choice.summary}`);
  };

  const triggerActionLock = () => {
    setShootCooling(true);
    if (shootCoolTimerRef.current) window.clearTimeout(shootCoolTimerRef.current);
    shootCoolTimerRef.current = window.setTimeout(() => setShootCooling(false), 320);
  };

  const shootTiming = () => {
    if (shootCooling || roundLockRef.current) return;
    triggerActionLock();
    setSafeStreak(0);
    setPushCooldown(false);
    const grace = 2; // Promptcade input buffering / timing window extension for web & mobile
    const hit = cursor >= zoneLeft - grace && cursor <= zoneLeft + zoneWidth + grace;
    triggerShotFeedback(hit);
    if (hit) playWeaponSfx("headshot");
    const msg = hit
      ? pickLang(lang, { fr: "🎯 Tir parfait !", en: "🎯 Perfect shot!", es: "🎯 ¡Tiro perfecto!", pt: "🎯 Tiro perfeito!", ru: "🎯 Идеальный выстрел!", de: "🎯 Perfekter Schuss!" })
      : pickLang(lang, { fr: "😬 Tir manqué", en: "😬 Shot missed", es: "😬 Tiro fallado", pt: "😬 Tiro errado", ru: "😬 Промах", de: "😬 Daneben" });
    playRound(hit ? 20 : -12, msg);
  };

  const shootTimingRef = useRef(shootTiming);
  shootTimingRef.current = shootTiming;
  const saveLockedNow = isSaveDisabledNow;
  const saveLockedRef = useRef(saveLockedNow);
  saveLockedRef.current = saveLockedNow;
  const activeScenarioRef = useRef(activeScenario);
  activeScenarioRef.current = activeScenario;

  useEffect(() => {
    if (hm.phase !== "play") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || target?.isContentEditable || target?.closest?.('[data-replay-box="true"]')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "1") setBuyType("full");
      else if (e.key === "2") setBuyType("force");
      else if (e.key === "3") setBuyType("eco");
      else if (e.key === "4") {
        if (!saveLockedRef.current) setBuyType("save");
      } else if (e.key === " ") {
        if (!activeScenarioRef.current) {
          e.preventDefault();
          shootTimingRef.current();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hm.phase]);

  const playPistol = (strategy: PistolStrategy) => {
    if (roundLockRef.current) return;
    roundLockRef.current = true;
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(() => { roundLockRef.current = false; }, 120);
    const res = resolveHeadlessPistolRound(hm, state, strategy, getRng());
    const pistolWon = res.next.us > hm.us;
    const nextStreak = pistolWon ? Math.max(1, roundStreak + 1) : Math.min(-1, roundStreak - 1);
    setRoundStreak(nextStreak);
    const swapMsg = formatHalftimeMsg(res.halftimeSwap);
    if (swapMsg) {
      setHalftimeBanner(swapMsg);
      playArenaCue("halftime");
    } else if (pistolWon && nextStreak >= 3) {
      playWeaponSfx("streak");
    } else {
      playArenaCue(pistolWon ? "round_win" : "round_loss");
    }
    triggerRoundFlash(pistolWon);
    if (res.halftimeSwap) {
      setEnemyCash(800);
      setEnemyLossStreak(0);
      setUtilityId("none");
    } else if (res.next.overtimeActive && !hm.overtimeActive) {
      setEnemyCash(10000);
      setEnemyLossStreak(0);
      setUtilityId("none");
    } else {
      const nextEco = stepEnemyEconomy(enemyCash, enemyLossStreak, !pistolWon);
      setEnemyCash(nextEco.cash);
      setEnemyLossStreak(nextEco.lossStreak);
    }
    const otMsg = res.next.overtimeActive && !hm.overtimeActive
      ? pickLang(lang, {
          fr: `🔥 PROLONGATION (OT MR3) — ${res.next.eraRules.otStart}-${res.next.eraRules.otStart} • Budget $10,000`,
          en: `🔥 OVERTIME (MR3) — ${res.next.eraRules.otStart}-${res.next.eraRules.otStart} • $10,000 budget`,
          es: `🔥 PRÓRROGA (OT MR3) — ${res.next.eraRules.otStart}-${res.next.eraRules.otStart} • $10,000`,
          pt: `🔥 PRORROGAÇÃO (OT MR3) — ${res.next.eraRules.otStart}-${res.next.eraRules.otStart} • $10,000`,
          ru: `🔥 ОВЕРТАЙМ (MR3) — ${res.next.eraRules.otStart}-${res.next.eraRules.otStart} • $10,000`,
          de: `🔥 VERLÄNGERUNG (MR3) — ${res.next.eraRules.otStart}-${res.next.eraRules.otStart} • $10,000`
        })
      : null;
    if (otMsg) setOvertimeBanner(otMsg);
    roundSidesRef.current.push({ side: hm.side, won: pistolWon });
    liveBoardRef.current = tickScoreboardRound(liveBoardRef.current!, pistolWon, getRng());
    setLiveBoard(liveBoardRef.current);
    setHm(res.next);
    setLog((prev) => [...(otMsg ? [otMsg] : []), ...(swapMsg ? [swapMsg] : []), res.log, ...prev].slice(0, 6));
    if (res.finished) {
      const f = res.finished;
      queuePendingCompletion(f.record, f.eloDelta, f.record.won, f.rating, f.trace, accumSusp, accumHack, accumMental, f.derbyLabel, f.highlights ?? f.trace.highlights ?? res.next.highlights);
    }
  };

  const quickSim = () => {
    if (cheatActive || accumSusp > 0) return;
    const prevUs = hm.us;
    const prevThem = hm.them;
    const rng = getRng();
    const fin = simulateHeadlessMatchToEnd(hm, state, rng);
    const remWins = Math.max(0, fin.next.us - prevUs);
    const remLosses = Math.max(0, fin.next.them - prevThem);
    const halfSwap = hm.eraRules.otStart;
    const otStartTotal = hm.eraRules.otStart * 2;
    let totalPlayed = prevUs + prevThem;
    let curSide: "CT" | "T" = hm.side;
    let swappedHalf = Boolean(hm.halftimeSwapped);
    const seq: boolean[] = [
      ...Array.from({ length: remWins }, () => true),
      ...Array.from({ length: remLosses }, () => false)
    ];
    for (let i = seq.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = seq[i]!;
      seq[i] = seq[j]!;
      seq[j] = tmp;
    }
    for (let i = 0; i < seq.length; i++) {
      if (!swappedHalf && totalPlayed >= halfSwap) {
        curSide = curSide === "CT" ? "T" : "CT";
        swappedHalf = true;
      } else if (totalPlayed > otStartTotal && (totalPlayed - otStartTotal) % 3 === 0) {
        curSide = curSide === "CT" ? "T" : "CT";
      }
      const rw = seq[i]!;
      roundSidesRef.current.push({ side: curSide, won: rw });
      liveBoardRef.current = tickScoreboardRound(liveBoardRef.current!, rw, rng);
      totalPlayed += 1;
    }
    setLiveBoard(liveBoardRef.current!);
    setHm(fin.next);
    queuePendingCompletion(fin.record, fin.eloDelta, fin.record.won, fin.rating, fin.trace, accumSusp, accumHack, accumMental, fin.derbyLabel, fin.highlights ?? fin.trace.highlights ?? fin.next.highlights);
  };

  const completeWithInterview = (tone: "humble" | "confident" | "trash") => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const prev = pendingResultRef.current;
    const fx =
      tone === "humble"
        ? { mental: 4, rep: 3, attitudeDelta: 4 }
        : tone === "confident"
          ? { rep: 7, form: 4, attitudeDelta: 1 }
          : { rep: 12, mental: -3, attitudeDelta: -8 };
    if (prev) {
      onComplete({
        ...prev,
        highlights: prev.highlights ?? hm.highlights,
        cheatSuspicionDelta: onCheatTick ? 0 : accumSusp,
        cheatHackDelta: onCheatTick ? 0 : accumHack,
        cheatMentalDelta: onCheatTick ? 0 : accumMental,
        scenarioRepDelta: prev.scenarioRepDelta ?? accumRep,
        scenarioFanDelta: prev.scenarioFanDelta ?? accumFans,
        interviewFx: fx
      });
      return;
    }
    const fin = simulateHeadlessMatchToEnd(hm, state, getRng());
    const nemOutcome = activeRivalry
      ? applyNemesisRivalryOutcome(state, activeRivalry.rivalName, fin.record.won, lang)
      : null;
    const nemRepDelta = nemOutcome ? nemOutcome.next.stats.rep - state.stats.rep : 0;
    const nemFanDelta = nemOutcome ? nemOutcome.next.fans - state.fans : 0;
    const pressOutcome = pressStanceRef.current
      ? buildPreMatchPressOutcome(state, pressStanceRef.current, hm.oppTeamName ?? "Rival", fin.record.won, fin.record.map, fin.record.score, lang)
      : undefined;
    const { nextRecord, nextTrace, finalRating, finalEloDelta } = enrichOutcome(fin.record, fin.trace, fin.rating, fin.record.won);
    onComplete({
      won: nextRecord.won,
      eloDelta: finalEloDelta,
      rating: finalRating,
      replayTrace: nextTrace,
      highlights: fin.highlights ?? nextTrace?.highlights ?? hm.highlights,
      derbyLabel: fin.derbyLabel,
      cheatSuspicionDelta: onCheatTick ? 0 : accumSusp,
      cheatHackDelta: onCheatTick ? 0 : accumHack,
      cheatMentalDelta: onCheatTick ? 0 : accumMental,
      scenarioRepDelta: accumRep + nemRepDelta,
      scenarioFanDelta: accumFans + nemFanDelta,
      nemesisSocialPost: nemOutcome?.next.socialFeed?.[0],
      pressOutcome,
      interviewFx: fx,
      record: nextRecord
    });
  };

  const { eraRules, pickedMap, side, us, them, allies, opps, remainingMaps, phase, teamCash, lossStreak, finalScoreboard, derbyLabel, highlights } = hm;
  const chemV2 = computeTeamChemistryV2(state);
  const currentMonthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const activeBootcamp = state.teamBootcampBuff?.expiresMonthKey === currentMonthKey ? state.teamBootcampBuff : null;
  const chemBonusText =
    chemV2.matchBonusPct > 0
      ? ` +${chemV2.matchBonusPct}%`
      : chemV2.matchBonusPct < 0
        ? ` ${chemV2.matchBonusPct}%`
        : ` (${chemV2.score}%)`;

  return (
    <div className="schedule-box" style={{ borderColor: "var(--accent)", marginBottom: 14 }}>
      {activeRivalry && (
        <div
          className="row"
          style={{
            marginBottom: 8,
            padding: "5px 10px",
            fontSize: 12,
            borderColor: "var(--red)",
            background: "rgba(239, 68, 68, 0.12)"
          }}
          role="status"
        >
          <strong>
            ⚔️{" "}
            {pickLang(lang, {
              fr: `RIVALITÉ ACTIVE : vs ${activeRivalry.rivalName} (+2 Rép / +400 Fans si victoire)`,
              en: `ACTIVE RIVALRY: vs ${activeRivalry.rivalName} (+2 Rep / +400 Fans on win)`,
              es: `RIVALIDAD ACTIVA: vs ${activeRivalry.rivalName} (+2 Rep / +400 Fans si ganas)`,
              pt: `RIVALIDADE ATIVA: vs ${activeRivalry.rivalName} (+2 Rep / +400 Fãs na vitória)`,
              ru: `АКТИВНОЕ СОПЕРНИЧЕСТВО: vs ${activeRivalry.rivalName} (+2 Реп / +400 Фан. за победу)`,
              de: `AKTIVE RIVALITÄT: vs ${activeRivalry.rivalName} (+2 Rep / +400 Fans bei Sieg)`
            })}
          </strong>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <strong>🎮 MATCH ROOM 5v5 [{eraRules.engineLabel} {eraRules.format}] — {pickedMap} ({side}) • {us} : {them}</strong>
          <span className="tag" style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}>
            {effectiveCompetition === "esea_playoff" ? "ESEA PO" : effectiveCompetition === "esea" ? "ESEA" : "FACEIT"}
          </span>
          <span
            className={`tag ${chemV2.matchBonusPct > 0 ? "tag-ok" : chemV2.matchBonusPct < 0 ? "tag-ko" : ""}`}
            style={{ fontSize: 11, borderColor: chemV2.statusColor, color: chemV2.statusColor }}
            title={`Team Chemistry V2: ${chemV2.score}/100 • Tilt Shield: ${chemV2.tiltShieldPct}%`}
          >
            🤝 {translateChemistryStatus(chemV2.statusLabel, lang)}{chemBonusText}
          </span>
          {activeBootcamp && (
            <span className="tag tag-ok" style={{ fontSize: 11 }}>
              🏕️ Bootcamp +{activeBootcamp.bonusPct}%
            </span>
          )}
          {derbyLabel && (
            <span className="tag tag-gold" style={{ fontSize: 11 }}>
              ⚔️ {pickLang(lang, { fr: "DERBY", en: "DERBY", es: "DERBI", pt: "DÉRBI", ru: "ДЕРБИ", de: "DERBY" })} : {derbyLabel}
            </span>
          )}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <select
            className="select"
            value={serverId}
            onChange={(e) => setServerId(e.target.value as typeof SERVERS[number]["id"])}
            aria-label={pickLang(lang, { fr: "Serveur", en: "Server", es: "Servidor", pt: "Servidor", ru: "Сервер", de: "Server" })}
          >
            {SERVERS.map((s) => (
              <option key={s.id} value={s.id}>{s.label} ({s.ping})</option>
            ))}
          </select>
          <button className="btn btn-sm" onClick={copyServerIp} title={SERVER_CONNECT_CMD}>📋 IP</button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const next = toggleSound();
              setArenaAudio(next);
              if (next) playArenaCue("crowd");
            }}
            title={pickLang(lang, {
              fr: "Audio arène LAN",
              en: "LAN Arena Audio",
              es: "Audio Arena LAN",
              pt: "Áudio Arena LAN",
              ru: "Звук LAN-арены",
              de: "LAN-Arena-Audio"
            })}
          >
            {arenaAudio
              ? `🎧 ${pickLang(lang, { fr: "Arène ON", en: "Arena ON", es: "Arena ON", pt: "Arena ON", ru: "Арена ВКЛ", de: "Arena AN" })}`
              : `🔇 ${pickLang(lang, { fr: "Arène OFF", en: "Arena OFF", es: "Arena OFF", pt: "Arena OFF", ru: "Арена ВЫКЛ", de: "Arena AUS" })}`}
          </button>
          {arenaAudio && (
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => playArenaCue("clutch")}
                title={pickLang(lang, { fr: "Son Clutch 1v3", en: "Clutch 1v3 cue", es: "Sonido Clutch 1v3", pt: "Som Clutch 1v3", ru: "Звук клатча 1v3", de: "Clutch-1v3-Sound" })}
              >
                ⚡
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => playArenaCue("c4")}
                title={pickLang(lang, { fr: "Bip C4", en: "C4 Beep", es: "Pitido C4", pt: "Bipe C4", ru: "Сигнал C4", de: "C4-Piepton" })}
              >
                💣
              </button>
            </>
          )}
          {phase === "play" && (
            <button
              className="btn btn-sm"
              disabled={cheatActive || accumSusp > 0}
              title={
                cheatActive || accumSusp > 0
                  ? pickLang(lang, {
                      fr: "Désactivé après activation du Toggle",
                      en: "Disabled after Toggle activation",
                      es: "Desactivado tras activar el Toggle",
                      pt: "Desativado após ativar o Toggle",
                      ru: "Отключено после активации Toggle",
                      de: "Nach Aktivierung des Toggle gesperrt"
                    })
                  : pickLang(lang, {
                      fr: "Simuler la fin du match",
                      en: "Simulate to end",
                      es: "Simular hasta el final",
                      pt: "Simular até o fim",
                      ru: "Симулировать до конца",
                      de: "Bis zum Ende simulieren"
                    })
              }
              onClick={quickSim}
            >
              {pickLang(lang, {
                fr: "⚡ Simuler la fin",
                en: "⚡ Sim to End",
                es: "⚡ Simular final",
                pt: "⚡ Simular fim",
                ru: "⚡ До конца",
                de: "⚡ Ende simulieren"
              })}
            </button>
          )}
          {phase !== "interview" && (
            <button className="btn btn-danger btn-sm" onClick={onCancel}>
              {pickLang(lang, { fr: "Quitter", en: "Leave", es: "Salir", pt: "Sair", ru: "Выйти", de: "Verlassen" })}
            </button>
          )}
        </div>
      </div>

      {phase === "play" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            marginBottom: 8,
            borderRadius: 8,
            padding: "6px 8px",
            boxSizing: "border-box",
            transition: "box-shadow 0.28s ease",
            boxShadow:
              roundFlash === "win"
                ? "0 0 0 2px rgba(34,197,94,0.55)"
                : roundFlash === "loss"
                  ? "0 0 0 2px rgba(239,68,68,0.55)"
                  : undefined
          }}
        >
          <div className="row" style={{ fontSize: 12, gap: 6, flexWrap: "wrap", marginBottom: 0 }}>
            <span>
              💰 ${teamCash} •{" "}
              {pickLang(lang, {
                fr: "Bonus défaite",
                en: "Loss Bonus",
                es: "Bono derrota",
                pt: "Bônus derrota",
                ru: "Бонус поражения",
                de: "Loss-Bonus"
              })}
              : ${getLossBonusAmount(lossStreak)}
            </span>
            {(() => {
              const eRead = estimateEnemyEconomy(enemyCash, enemyLossStreak);
              const totalEco = Math.max(1, teamCash + eRead.cash);
              const allyShare = Math.max(12, Math.min(88, Math.round((teamCash / totalEco) * 100)));
              return (
                <>
                  <span
                    className="tag"
                    style={{ fontSize: 10.5, borderColor: eRead.color, color: eRead.color, fontFamily: "var(--mono)" }}
                    title={`${pickLang(lang, {
                      fr: "Bonus défaite adverse",
                      en: "Enemy loss bonus",
                      es: "Bono derrota rival",
                      pt: "Bônus derrota rival",
                      ru: "Бонус поражения врага",
                      de: "Gegner-Loss-Bonus"
                    })}: $${eRead.lossBonus}`}
                  >
                    👁️ {pickLang(lang, { fr: "Éco adv.", en: "Opp Eco", es: "Eco rival", pt: "Eco rival", ru: "Эко врага", de: "Gegner-Eco" })}: {eRead.label[lang]} (~${eRead.cash})
                  </span>
                  <div
                    aria-label={pickLang(lang, { fr: "Comparaison économie", en: "Economy comparison", es: "Comparación de economía", pt: "Comparação econômica", ru: "Сравнение экономики", de: "Wirtschaftsvergleich" })}
                    style={{ width: "100%", height: 5, borderRadius: 99, background: "rgba(239,68,68,0.38)", overflow: "hidden", order: 10 }}
                  >
                    <div
                      style={{
                        width: `${allyShare}%`,
                        height: "100%",
                        background: teamCash >= 3800 ? "var(--green)" : "var(--gold)",
                        transition: "width 0.3s ease"
                      }}
                    />
                  </div>
                </>
              );
            })()}
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {(["full", "force", "eco", "save"] as const).map((bt) => {
                const saveLocked = bt === "save" && isSaveDisabledNow;
                return (
                  <button
                    key={bt}
                    type="button"
                    disabled={saveLocked}
                    title={saveLocked ? pickLang(lang, {
                      fr: "Verrouillé en pistol round (R1/R13/R16) ou sans ≥ $400 / 1+ round joué",
                      en: "Locked during pistol rounds (R1/R13/R16) or without ≥ $400 / 1+ round played",
                      es: "Bloqueado en pistol rounds (R1/R13/R16) o sin ≥ $400 / 1+ ronda jugada",
                      pt: "Bloqueado em pistol rounds (R1/R13/R16) ou sem ≥ $400 / 1+ round jogado",
                      ru: "Недоступно в пистолетных раундах (R1/R13/R16) или без ≥ $400 / 1+ раунда",
                      de: "Gesperrt in Pistol-Rounds (R1/R13/R16) oder ohne ≥ $400 / 1+ Runde"
                    }) : undefined}
                    className={`btn btn-sm ${buyType === bt && !saveLocked ? "btn-primary" : ""}`}
                    onClick={() => setBuyType(bt)}
                  >
                    {bt === "full" ? "Full Buy" : bt === "force" ? "Force" : bt === "eco" ? "Eco" : "Save AWP"}
                  </button>
                );
              })}
            </div>
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
            <span className="muted" style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}>
              {pickLang(lang, { fr: "Arme:", en: "Loadout:", es: "Arma:", pt: "Arma:", ru: "Оружие:", de: "Waffe:" })}
            </span>
            {WEAPON_LOADOUTS.map((w) => {
              const isPistol = isPistolWindowAvailable(hm) !== null;
              const locked = (isPistol && !w.pistolAllowed) || (!isPistol && teamCash < w.minCash);
              const bonus = getWeaponBonusForRole(w.id, state.role);
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={locked}
                  className={`btn btn-sm ${weaponId === w.id && !locked ? "btn-primary" : ""}`}
                  style={{ fontSize: 10.5, padding: "3px 7px" }}
                  onClick={() => setWeaponId(w.id)}
                  title={`Min $${w.minCash} • ${bonus >= 0 ? `+${bonus}` : bonus}%`}
                >
                  {w.icon} {w.label[lang]}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }} role="group" aria-label={pickLang(lang, {
            fr: "Kit utilitaire",
            en: "Utility kit",
            es: "Kit de utilidad",
            pt: "Kit de utilitários",
            ru: "Граната / набор",
            de: "Utility-Kit"
          })}>
            <span className="muted" style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}>
              {pickLang(lang, { fr: "Util.:", en: "Util:", es: "Util.:", pt: "Util.:", ru: "Утил.:", de: "Util:" })}
            </span>
            {UTILITY_KITS.map((u) => {
              const isPistol = isPistolWindowAvailable(hm) !== null;
              const sideBlocked = Boolean(u.ctOnly && side !== "CT");
              const cashBlocked = !isPistol && (!Number.isFinite(teamCash) || teamCash < u.cost);
              const locked = u.id !== "none" && (isPistol || sideBlocked || cashBlocked);
              const uBonus = getUtilityBonusForSide(u.id, side);
              const isSelected = utilityId === u.id && !locked;
              const tip = sideBlocked
                ? pickLang(lang, {
                    fr: "Réservé au side CT",
                    en: "CT side only",
                    es: "Solo lado CT",
                    pt: "Apenas lado CT",
                    ru: "Только за CT",
                    de: "Nur CT-Seite"
                  })
                : u.id === "none"
                  ? u.label[lang]
                  : `$${u.cost} • ${uBonus >= 0 ? `+${uBonus}` : uBonus}%`;
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={locked || Boolean(activeScenario)}
                  aria-pressed={isSelected}
                  className={`btn btn-sm ${isSelected ? "btn-primary" : ""}`}
                  style={{ fontSize: 10.5, padding: "3px 7px" }}
                  onClick={() => {
                    setUtilityId(u.id);
                    if (u.sfx) playWeaponSfx(u.sfx);
                  }}
                  title={tip}
                >
                  {u.icon} {u.label[lang]}{u.cost > 0 ? ` $${u.cost}` : ""}
                </button>
              );
            })}
          </div>
          {(() => {
            const pistolTag = isPistolWindowAvailable(hm);
            if (!pistolTag) return null;
            return (
              <div className="row" style={{ marginBottom: 0, fontSize: 12, borderColor: "var(--gold)", background: "rgba(250,204,21,0.08)" }}>
                <span>🔫 <strong>Pistol Round {pistolTag}</strong></span>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(activeScenario)} onClick={() => playPistol("dualies_rush")}>
                    ⚡ Dualies Rush
                  </button>
                  <button type="button" className="btn btn-sm" disabled={Boolean(activeScenario)} onClick={() => playPistol("usp_kevlar")}>
                    🛡️ USP + Kevlar
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {ipToast && (
        <div className="tag tag-ok" style={{ marginBottom: 8, display: "inline-block" }}>
          {ipToast}
        </div>
      )}

      {hasCheatGear && phase !== "interview" && (
        <div
          className="row"
          style={{
            marginBottom: 8,
            borderColor: cheatActive ? "var(--red)" : "rgba(239, 68, 68, 0.35)",
            background: cheatActive ? "rgba(239, 68, 68, 0.14)" : undefined
          }}
        >
          <span style={{ fontSize: 12 }}>
            <strong>
              ⚙️{" "}
              {pickLang(lang, {
                fr: `Équipement Marché Noir (${state.bmOwned.length})`,
                en: `Black Market Gear (${state.bmOwned.length})`,
                es: `Equipo Mercado Negro (${state.bmOwned.length})`,
                pt: `Equipamento Mercado Negro (${state.bmOwned.length})`,
                ru: `Софт тёмного рынка (${state.bmOwned.length})`,
                de: `Schwarzmarkt-Gear (${state.bmOwned.length})`
              })}
            </strong>
            <span className="muted" style={{ marginLeft: 6 }}>
              {them - us >= 3
                ? pickLang(lang, {
                    fr: "Tu es mené — toggle tentant mais risque de ban élevé !",
                    en: "You are behind — tempting toggle, high ban risk!",
                    es: "Vas perdiendo — tentador, ¡pero alto riesgo de ban!",
                    pt: "Você está atrás — tentador, mas alto risco de ban!",
                    ru: "Ты проигрываешь — соблазн велик, но риск бана высокий!",
                    de: "Du liegst hinten — verlockend, aber hohes Ban-Risiko!"
                  })
                : `${pickLang(lang, { fr: "Risque", en: "Risk", es: "Riesgo", pt: "Risco", ru: "Риск", de: "Risiko" })} ${context === "lan" ? "LAN 2.2×" : context === "esea" ? "ESEA 1.35×" : "Online 1.0×"}`}
            </span>
          </span>
          <button
            type="button"
            className={`btn btn-sm ${cheatActive ? "btn-danger" : ""}`}
            onClick={() => setCheatActive((v) => !v)}
          >
            {cheatActive
              ? `🔴 ${pickLang(lang, { fr: "Désactiver Toggle", en: "Disable Toggle", es: "Desactivar Toggle", pt: "Desativar Toggle", ru: "Выкл. Toggle", de: "Toggle deaktivieren" })}`
              : `⚠️ ${pickLang(lang, { fr: "Activer Toggle", en: "Enable Toggle", es: "Activar Toggle", pt: "Ativar Toggle", ru: "Вкл. Toggle", de: "Toggle aktivieren" })}`}
          </button>
        </div>
      )}

      <div className="grid-2" style={{ marginBottom: 10 }}>
        <div>{allies.map((p) => <div key={p.name} className="muted" style={{ fontSize: 11.5 }}>{p.flag} <strong style={{ color: p.isYou ? "var(--gold)" : "var(--text)" }}>{p.name}</strong>{effectiveCompetition === "faceit" ? ` • ${p.elo}` : ""}</div>)}</div>
        <div>{opps.map((p) => <div key={p.name} className="muted" style={{ fontSize: 11.5 }}>{p.flag} <strong>{p.name}</strong>{effectiveCompetition === "faceit" ? ` • ${p.elo}` : ""}</div>)}</div>
      </div>

      {(phase === "veto" || phase === "knife") && (
        <>
          <MatchRoomBriefingCard
            briefing={buildMatchBriefing({ state, hm, mapStats, oppOverrideName })}
            lang={lang}
            derbyLabel={derbyLabel}
            rivalryName={activeRivalry?.rivalName}
          />
          <BroadcastDeskCard
            desk={buildBroadcastDesk({
              state,
              enemyName: (oppOverrideName?.trim() || hm.oppTeamName?.trim()) ?? "Mix",
              mapName: hm.pickedMap ?? "",
              mapWinRatePct: hm.pickedMap ? mapStats.get(hm.pickedMap)?.winrate : undefined,
              isMajor: Boolean(state.activeMajorBracket),
              isDerby: Boolean(derbyLabel),
              isRivalry: Boolean(activeRivalry),
              lang
            })}
            usLabel={state.contract?.teamName ?? state.name}
            enemyLabel={oppOverrideName?.trim() || hm.oppTeamName?.trim() || "Mix"}
            lang={lang}
          />
        </>
      )}

      {(phase === "veto" || phase === "knife") && (
        <div
          className="row"
          style={{
            marginBottom: 8,
            padding: "6px 10px",
            fontSize: 11.5,
            flexWrap: "wrap",
            gap: 6,
            alignItems: "center",
            borderColor: pressStance ? "var(--gold)" : "var(--border)"
          }}
        >
          <span>
            🎙️{" "}
            <strong>
              {pickLang(lang, {
                fr: "Conférence pré-match :",
                en: "Pre-match press:",
                es: "Rueda previa:",
                pt: "Coletiva pré-jogo:",
                ru: "Пресс-конференция:",
                de: "Pre-Match-PK:"
              })}
            </strong>
          </span>
          {pressStance ? (
            <span className="tag tag-gold" style={{ fontSize: 10.5 }}>
              ✓{" "}
              {pressStance === "respectful"
                ? pickLang(lang, { fr: "Respectueux", en: "Respectful", es: "Respetuoso", pt: "Respeitoso", ru: "Уважительно", de: "Respektvoll" })
                : pressStance === "confident"
                  ? pickLang(lang, { fr: "Confiant", en: "Confident", es: "Confiado", pt: "Confiante", ru: "Уверенно", de: "Selbstbewusst" })
                  : pickLang(lang, { fr: "Trash-talk", en: "Trash-talk", es: "Trash-talk", pt: "Trash-talk", ru: "Трэш-ток", de: "Trash-Talk" })}
            </span>
          ) : (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {([
                ["respectful", { fr: "Respectueux", en: "Respectful", es: "Respetuoso", pt: "Respeitoso", ru: "Уважительно", de: "Respektvoll" }, ""],
                ["confident", { fr: "Confiant", en: "Confident", es: "Confiado", pt: "Confiante", ru: "Уверенно", de: "Selbstbewusst" }, "btn-primary"],
                ["trashtalk", { fr: "Trash-talk", en: "Trash-talk", es: "Trash-talk", pt: "Trash-talk", ru: "Трэш-ток", de: "Trash-Talk" }, "btn-danger"]
              ] as const).map(([key, labels, cls]) => (
                <button
                  key={key}
                  type="button"
                  className={`btn btn-sm ${cls}`}
                  onClick={() => {
                    if (pressLockedRef.current) return;
                    pressLockedRef.current = true;
                    pressStanceRef.current = key;
                    setPressStance(key);
                  }}
                >
                  {pickLang(lang, labels)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {phase === "veto" && (
        <div>
          <div className="muted" style={{ marginBottom: 6 }}>
            <strong>Veto Lobby King</strong> —{" "}
            {pickLang(lang, {
              fr: "clique sur une map à bannir :",
              en: "click a map to ban:",
              es: "haz clic en un mapa para vetar:",
              pt: "clique em um mapa para banir:",
              ru: "нажми на карту для бана:",
              de: "klicke auf eine Map zum Bannen:"
            })}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {remainingMaps.map((m) => {
              const stats = mapStats.get(m);
              const hasStats = Boolean(stats && stats.total > 0);
              return (
                <button
                  key={m}
                  className="btn btn-danger btn-sm"
                  style={{ whiteSpace: "normal" }}
                  onClick={() => banMap(m)}
                >
                  BAN {m}{hasStats ? ` (${stats!.winrate}%)` : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {phase === "knife" && (
        <div>
          {hm.knifeWon !== false ? (
            <>
              <div className="muted" style={{ marginBottom: 6 }}>
                🔪 <strong>{pickLang(lang, {
                  fr: `Knife Round gagné sur ${pickedMap}`,
                  en: `Knife Round won on ${pickedMap}`,
                  es: `Knife Round ganado en ${pickedMap}`,
                  pt: `Knife Round vencido em ${pickedMap}`,
                  ru: `Ножевой раунд выигран на ${pickedMap}`,
                  de: `Messerrunde gewonnen auf ${pickedMap}`
                })}</strong> ({pickLang(lang, { fr: "tendance officielle", en: "official bias", es: "tendencia", pt: "tendência", ru: "перекос", de: "Tendenz" })} : <strong>{MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced"}</strong>) — {pickLang(lang, { fr: "choisis ton side :", en: "pick your side:", es: "elige lado:", pt: "escolha seu lado:", ru: "выбери сторону:", de: "wähle deine Seite:" })}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn btn-primary btn-sm" onClick={() => setHm((prev) => (prev.phase !== "knife" ? prev : { ...prev, side: "CT", startSide: "CT", phase: "play" }))}>🛡️ CT (!stay)</button>
                <button className="btn btn-primary btn-sm" onClick={() => setHm((prev) => (prev.phase !== "knife" ? prev : { ...prev, side: "T", startSide: "T", phase: "play" }))}>💣 T (!switch)</button>
              </div>
            </>
          ) : (
            <>
              <div className="muted" style={{ marginBottom: 6 }}>
                🔪 <strong>{pickLang(lang, {
                  fr: `Knife Round perdu sur ${pickedMap}`,
                  en: `Knife Round lost on ${pickedMap}`,
                  es: `Knife Round perdido en ${pickedMap}`,
                  pt: `Knife Round perdido em ${pickedMap}`,
                  ru: `Ножевой раунд проигран на ${pickedMap}`,
                  de: `Messerrunde verloren auf ${pickedMap}`
                })}</strong> — {pickLang(lang, {
                  fr: `l'adversaire choisit ${side === "CT" ? "T" : "CT"} (tendance : ${MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced"}). Tu démarres ${side}.`,
                  en: `opponent picked ${side === "CT" ? "T" : "CT"} (bias: ${MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced"}). You start ${side}.`,
                  es: `el rival eligió ${side === "CT" ? "T" : "CT"} (tendencia: ${MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced"}). Empiezas ${side}.`,
                  pt: `o rival escolheu ${side === "CT" ? "T" : "CT"} (tendência: ${MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced"}). Você começa ${side}.`,
                  ru: `соперник выбрал ${side === "CT" ? "T" : "CT"} (перекос: ${MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced"}). Старт за ${side}.`,
                  de: `Gegner wählt ${side === "CT" ? "T" : "CT"} (Tendenz: ${MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced"}). Du startest ${side}.`
                })}
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => setHm((prev) => (prev.phase !== "knife" ? prev : { ...prev, startSide: prev.side, phase: "play" }))}>
                ▶️ {pickLang(lang, { fr: `Commencer (${side})`, en: `Start (${side})`, es: `Empezar (${side})`, pt: `Começar (${side})`, ru: `Начать (${side})`, de: `Starten (${side})` })}
              </button>
            </>
          )}
        </div>
      )}

      {phase === "play" && (
        <div>
          <MatchReplay2D
            mapName={pickedMap || "Mirage"}
            roundNumber={Math.max(1, hm.us + hm.them)}
            side={side}
            won={hm.us >= hm.them}
            seed={state.runSeed ?? "match"}
            lang={lang}
          />
          {halftimeBanner && (
            <div className="row" style={{ marginBottom: 8, padding: "5px 10px", fontSize: 12, borderColor: "var(--gold)", background: "rgba(250,204,21,0.12)" }} role="status">
              <strong>{halftimeBanner}</strong>
            </div>
          )}
          {overtimeBanner && (
            <div className="row" style={{ marginBottom: 8, padding: "5px 10px", fontSize: 12, borderColor: "var(--red)", background: "rgba(239,68,68,0.14)" }} role="status">
              <strong>{overtimeBanner}</strong>
            </div>
          )}
          {liveHighlight && (
            <div className="match-highlight-banner" role="status">
              <span className="tag tag-gold">
                🌟 {pickLang(lang, {
                  fr: "HIGHLIGHT LIVE",
                  en: "LIVE HIGHLIGHT",
                  es: "JUGADA EN VIVO",
                  pt: "DESTAQUE AO VIVO",
                  ru: "ХАЙЛАЙТ LIVE",
                  de: "LIVE-HIGHLIGHT"
                })} • {liveHighlight.kind}
              </span>
              <strong>{formatHighlightLabel(liveHighlight, lang)}</strong>
            </div>
          )}
          {highlights.length > 0 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
              {highlights.map((hl, idx) => (
                <span key={`${hl.kind}-${idx}`} className="tag tag-gold" style={{ fontSize: 10.5 }}>
                  🎬 {hl.kind}
                </span>
              ))}
            </div>
          )}
          {activeScenario && (() => {
            const locSc = localizeMatchScenario(activeScenario, lang);
            return (
              <div className="schedule-box" style={{ borderLeftColor: "var(--gold)", marginBottom: 10, background: "rgba(250, 204, 21, 0.08)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 4 }}>
                  <strong style={{ color: "var(--gold)" }}>🎭 {locSc.title}</strong>
                  <span className="tag tag-gold" style={{ fontSize: 9.5 }}>
                    {locSc.scope === "map" ? `MAP • ${locSc.map}` : `${pickLang(lang, { fr: "RÔLE", en: "ROLE", es: "ROL", pt: "FUNÇÃO", ru: "РОЛЬ", de: "ROLLE" })} • ${locSc.role}`}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, marginBottom: 8 }}>{locSc.prompt}</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {locSc.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => resolveScenarioChoice(ch)}
                    >
                      {ch.label} (+{ch.winBonus}%)
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
          <div className="muted" style={{ marginBottom: 6, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span className="tag" style={{ fontSize: 10, fontFamily: "var(--mono)" }}>
                {side === "CT" ? "🛡️ CT" : "💣 T"} • {isPistolWindowAvailable(hm) !== null ? "PISTOL" : buyType.toUpperCase()}
              </span>
              <span
                title={pickLang(lang, {
                  fr: "Taille de la zone dorée selon ton Aim, Forme, Énergie et Tilt",
                  en: "Gold zone width scales with your Aim, Form, Energy, and Tilt",
                  es: "Tamaño según Aim, Forma, Energía y Tilt",
                  pt: "Tamanho conforme Aim, Forma, Energia e Tilt",
                  ru: "Ширина зависит от Aim, формы, энергии и тильта",
                  de: "Größe hängt von Aim, Form, Energie und Tilt ab"
                })}
                style={{ cursor: "help" }}
              >
              🎯{" "}
              {pickLang(lang, {
                fr: "Mini-jeu de timing (zone dorée :",
                en: "Timing minigame (gold zone:",
                es: "Minijuego de timing (zona dorada:",
                pt: "Minijogo de timing (zona dourada:",
                ru: "Мини-игра тайминга (золотая зона:",
                de: "Timing-Minispiel (Goldzone:"
              })}{" "}
              <strong>{zoneWidth}%</strong>
              {state.tiltLevel > 0 ? ` • Tilt ${state.tiltLevel}%` : ""}
              {` • ${pickLang(lang, { fr: "Moral", en: "Morale", es: "Moral", pt: "Moral", ru: "Мораль", de: "Moral" })} ${us >= them ? "🔥" : "❄️"} ${clamp(50 + (us - them) * 8, 10, 95)}%`}
              {roundStreak >= 2 && (
                <span className="tag tag-ok cs2-round-badge-pop" style={{ marginLeft: 6, fontSize: 10, fontFamily: "var(--mono)" }}>
                  🔥 ×{roundStreak}
                </span>
              )}
              {roundStreak <= -2 && (
                <span className="tag tag-ko cs2-round-badge-pop" style={{ marginLeft: 6, fontSize: 10, fontFamily: "var(--mono)" }}>
                  ❄️ ×{Math.abs(roundStreak)}
                </span>
              )}
              </span>
            </span>
            {roundFlash && (
              <span
                role="status"
                aria-live="polite"
                className={`tag cs2-round-badge-pop ${roundFlash === "win" ? "tag-ok" : "tag-ko"}`}
                style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}
              >
                {shotFeedback && (
                  <span style={{ marginRight: 5 }}>
                    {shotFeedback === "hit"
                      ? `🎯 ${pickLang(lang, { fr: "TOUCHÉ", en: "HIT", es: "IMPACTO", pt: "ACERTO", ru: "ПОПАЛ", de: "TREFFER" })} •`
                      : `✕ ${pickLang(lang, { fr: "RATÉ", en: "MISS", es: "FALLO", pt: "ERRO", ru: "ПРОМАХ", de: "DANEBEN" })} •`}
                  </span>
                )}
                {roundFlash === "win"
                  ? `✓ ${pickLang(lang, { fr: "ROUND GAGNÉ", en: "ROUND WON", es: "RONDA GANADA", pt: "ROUND VENCIDO", ru: "РАУНД ВЗЯТ", de: "RUNDE GEWONNEN" })}`
                  : `✕ ${pickLang(lang, { fr: "ROUND PERDU", en: "ROUND LOST", es: "RONDA PERDIDA", pt: "ROUND PERDIDO", ru: "РАУНД ПРОИГРАН", de: "RUNDE VERLOREN" })}`}
              </span>
            )}
          </div>
          <div style={{ position: "relative", height: 22, background: "#0b0e14", border: `1px solid ${shotFeedback === "hit" ? "var(--gold)" : shotFeedback === "miss" ? "var(--red)" : "var(--border)"}`, boxShadow: shotFeedback === "hit" ? "0 0 12px rgba(250,204,21,0.45)" : undefined, borderRadius: 8, overflow: "hidden", marginBottom: 4, transition: "border-color 0.14s ease, box-shadow 0.14s ease" }}>
            <div style={{ position: "absolute", left: `${zoneLeft}%`, width: `${zoneWidth}%`, top: 0, bottom: 0, background: "rgba(250,204,21,0.45)", borderLeft: "2px solid var(--gold)", borderRight: "2px solid var(--gold)" }} />
            <div style={{ position: "absolute", left: `${cursor}%`, top: 0, bottom: 0, width: 4, background: "#fff", boxShadow: "0 0 8px #fff" }} />
          </div>
          <div className="muted" style={{ fontSize: 10.5, marginBottom: 8, textAlign: "right", opacity: 0.78 }}>
            {pickLang(lang, {
              fr: "[1-4] Buy • [Espace] Tir",
              en: "[1-4] Buy • [Space] Shoot",
              es: "[1-4] Compra • [Espacio] Disparar",
              pt: "[1-4] Compra • [Espaço] Atirar",
              ru: "[1-4] Закуп • [Пробел] Выстрел",
              de: "[1-4] Kauf • [Leertaste] Schuss"
            })}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <button className="btn btn-primary btn-sm" disabled={Boolean(activeScenario) || shootCooling} onClick={shootTiming}>
                {pickLang(lang, { fr: "🎯 TIRER !", en: "🎯 SHOOT!", es: "🎯 ¡DISPARAR!", pt: "🎯 ATIRAR!", ru: "🎯 ВЫСТРЕЛ!", de: "🎯 SCHIESSEN!" })}
              </button>
              <button
                className="btn btn-sm"
                disabled={Boolean(activeScenario) || shootCooling}
                title={safeStreak >= 2
                  ? pickLang(lang, { fr: "⚠️ Jeu trop passif répété : -4% de bonus", en: "⚠️ Passive play repeated: -4% penalty", es: "⚠️ Pasivo repetido: -4%", pt: "⚠️ Passivo repetido: -4%", ru: "⚠️ Слишком пассивно: -4%", de: "⚠️ Zu passiv: -4%" })
                  : pickLang(lang, { fr: "Option prudente (+6% • répétée 3× = -4%)", en: "Safe option (+6% • repeated 3× = -4%)", es: "Opción segura (+6%)", pt: "Opção segura (+6%)", ru: "Надёжно (+6%)", de: "Sicher (+6%)" })}
                onClick={() => {
                  if (shootCooling || roundLockRef.current) return;
                  triggerActionLock();
                  const nextSafe = safeStreak + 1;
                  setSafeStreak(nextSafe);
                  setPushCooldown(false);
                  const passivePen = nextSafe >= 3 ? -4 : 0;
                  playRound(
                    6 + passivePen,
                    passivePen < 0
                      ? pickLang(lang, { fr: "Clutch sécurisé (prévisible -4%)", en: "Safe clutch (predictable -4%)", es: "Clutch seguro (predecible -4%)", pt: "Clutch seguro (previsível -4%)", ru: "Сейв-клатч (предсказуемо -4%)", de: "Sicherer Clutch (vorhersehbar -4%)" })
                      : pickLang(lang, { fr: "Clutch sécurisé", en: "Safe clutch", es: "Clutch seguro", pt: "Clutch seguro", ru: "Надёжный клатч", de: "Sicherer Clutch" })
                  );
                }}
              >
                {pickLang(lang, { fr: "Jouer safe", en: "Play Safe", es: "Jugar seguro", pt: "Jogar seguro", ru: "Играть сейв", de: "Sicher spielen" })}{safeStreak >= 2 ? " ⚠️" : ""}
              </button>
              <button
                className="btn btn-sm"
                disabled={Boolean(activeScenario) || shootCooling || pushCooldown}
                title={pushCooldown
                  ? pickLang(lang, { fr: "En recharge (1 round après un push agressif)", en: "On cooldown (1 round after pushing)", es: "En recarga (1 ronda)", pt: "Em recarga (1 round)", ru: "Перезарядка (1 раунд)", de: "Abklingzeit (1 Runde)" })
                  : pickLang(lang, { fr: "Haut risque (+10% • 1 round de recharge ensuite)", en: "High risk (+10% • 1-round cooldown after)", es: "Alto riesgo (+10% • 1 ronda de recarga)", pt: "Alto risco (+10% • recarga 1 round)", ru: "Риск (+10% • откат 1 раунд)", de: "Hohes Risiko (+10% • 1 Runde Cooldown)" })}
                onClick={() => {
                  if (shootCooling || pushCooldown || roundLockRef.current) return;
                  triggerActionLock();
                  setPushCooldown(true);
                  setSafeStreak(0);
                  playRound(10, pickLang(lang, { fr: "Entry agressif", en: "Aggressive entry", es: "Entry agresivo", pt: "Entry agressivo", ru: "Агрессивный энтри", de: "Aggressiver Entry" }));
                }}
              >
                {pushCooldown
                  ? pickLang(lang, { fr: "Push (recharge)", en: "Push (cooldown)", es: "Push (recarga)", pt: "Push (recarga)", ru: "Пуш (откат)", de: "Push (Pause)" })
                  : pickLang(lang, { fr: "Push agressif", en: "Aggressive Push", es: "Push agresivo", pt: "Push agressivo", ru: "Агрессивный пуш", de: "Aggressiver Push" })}
              </button>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <button className="btn btn-sm" disabled={timeoutUsed} onClick={callTimeout}>
                {timeoutUsed
                  ? (timeoutRounds > 0 ? `⏸ Timeout (${timeoutRounds})` : `⏸ ${pickLang(lang, { fr: "Timeout (0/1)", en: "Timeout (0/1)", es: "Timeout (0/1)", pt: "Timeout (0/1)", ru: "Таймаут (0/1)", de: "Timeout (0/1)" })}`)
                  : "⏸ Timeout (1/1)"}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${showLiveBoard ? "btn-primary" : ""}`}
                onClick={() => setShowLiveBoard((v) => !v)}
              >
                📊 {pickLang(lang, { fr: "Scoreboard", en: "Scoreboard", es: "Marcador", pt: "Placar", ru: "Таблица", de: "Scoreboard" })}
              </button>
            </div>
          </div>
          {/* LOT IZ — Side-Specific Tactical Playbook (CT <-> T Mindgames) */}
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 8, paddingTop: 8, borderTop: "1px solid var(--border)", alignItems: "center" }}>
            <span className="tag" style={{ fontSize: 10.5, fontFamily: "var(--mono)", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Crosshair size={11} aria-hidden="true" />
              {side === "CT" ? "🛡️ CT" : "💣 T"} CALLS
            </span>
            {tacticalStats.total > 0 && (
              <span
                className={`tag ${tacticalStats.reads > tacticalStats.countered ? "tag-ok" : tacticalStats.countered > tacticalStats.reads ? "tag-ko" : ""}`}
                style={{ fontSize: 10, fontFamily: "var(--mono)" }}
                title={pickLang(lang, {
                  fr: "Efficacité des calls tactiques ce match (lus / contrés)",
                  en: "Tactical call efficiency this match (reads / countered)",
                  es: "Eficacia de llamadas tácticas (leídas / contrarrestadas)",
                  pt: "Eficácia das calls táticas (lidas / anuladas)",
                  ru: "Эффективность коллов (прочитано / контр)",
                  de: "Taktik-Call-Bilanz (gelesen / gekontert)"
                })}
              >
                ✓{tacticalStats.reads} / ✕{tacticalStats.countered} ({tacticalStats.total})
              </span>
            )}
            {TACTICAL_CALLS_BY_SIDE[side].map((call: TacticalCallDef) => {
              const awpLocked = call.id === "double_awp" && (isPistolWindowAvailable(hm) !== null || hm.teamCash < 3800);
              const isSpammed = lastCallId === call.id && sameCallStreak >= 1;
              return (
                <button
                  key={call.id}
                  type="button"
                  className="btn btn-sm"
                  disabled={awpLocked || Boolean(activeScenario) || shootCooling}
                  title={awpLocked
                    ? pickLang(lang, { fr: "Double AWP indisponible en pistol/éco ($3,800+)", en: "Double AWP unavailable on pistol/eco ($3,800+)", es: "Doble AWP no disponible en pistol/eco", pt: "Dupla AWP indisponível no pistol/eco", ru: "Дабл AWP недоступен в пистол/эко", de: "Doppel-AWP nicht in Pistol/Eco" })
                    : isSpammed
                      ? pickLang(lang, { fr: "⚠️ Répété : l'adversaire s'adapte (malus -6% à -12%)", en: "⚠️ Repeated: enemy adapts (-6% to -12% penalty)", es: "⚠️ Repetido: el rival se adapta (-6% a -12%)", pt: "⚠️ Repetido: rival se adapta (-6% a -12%)", ru: "⚠️ Повтор: враг адаптируется (-6% до -12%)", de: "⚠️ Wiederholt: Gegner passt sich an (-6% bis -12%)" })
                      : undefined}
                  style={{ fontSize: 11.5, padding: "4px 8px", borderColor: isSpammed ? "rgba(248,113,113,0.55)" : undefined }}
                  onClick={() => {
                    if (shootCooling || roundLockRef.current) return;
                    triggerActionLock();
                    setSafeStreak(0);
                    setPushCooldown(false);
                    const nextStreak = lastCallId === call.id ? sameCallStreak + 1 : 1;
                    setLastCallId(call.id);
                    setSameCallStreak(nextStreak);
                    const adaptPenalty = nextStreak >= 3 ? -12 : nextStreak === 2 ? -6 : 0;
                    const res = resolveTacticalCallOutcome(side, call.id, state.role, getRng(), undefined, lang);
                    const finalBonus = res.bonusPct + adaptPenalty;
                    if (call.id.includes("smoke") || call.id.includes("exec") || call.id.includes("default")) {
                      playWeaponSfx("smoke");
                    } else if (call.id.includes("flash") || call.id.includes("rush")) {
                      playWeaponSfx("flash");
                    }
                    const adaptTag = adaptPenalty < 0
                      ? ` • ⚠️ ${pickLang(lang, { fr: "Lu", en: "Read", es: "Leído", pt: "Lido", ru: "Прочитано", de: "Gelesen" })} ${adaptPenalty}%`
                      : "";
                    const detail = `${call.label[lang]} vs ${res.enemyCallLabel}${res.badge ? ` → ${res.badge}` : ` (${finalBonus >= 0 ? `+${finalBonus}` : finalBonus}%)`}${adaptTag}`;
                    setLastCallInfo({ text: detail, outcome: adaptPenalty < 0 ? "countered" : res.outcome });
                    setTacticalStats((prev) => recordTacticalCallStat(prev, res.outcome));
                    playRound(finalBonus, `${call.icon} ${detail}`);
                  }}
                >
                  {call.icon} {call.label[lang]}{isSpammed ? " ⚠️" : ""}
                </button>
              );
            })}
            {lastCallInfo && (
              <span className={`tag ${lastCallInfo.outcome === "read" ? "tag-ok" : lastCallInfo.outcome === "countered" ? "tag-ko" : ""}`} style={{ fontSize: 10.5 }}>
                {lastCallInfo.text}
              </span>
            )}
          </div>
          {showLiveBoard && (
            <div style={{ overflowX: "auto", marginBottom: 8, border: "1px solid var(--border)", borderRadius: 6, padding: 6 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, fontFamily: "var(--mono)" }}>
                <thead>
                  <tr style={{ color: "var(--muted)", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                    <th style={{ padding: "3px 4px", whiteSpace: "nowrap" }}>5v5</th>
                    <th style={{ padding: "3px 4px", textAlign: "right", whiteSpace: "nowrap" }}>K/D/A</th>
                    <th style={{ padding: "3px 4px", textAlign: "right", whiteSpace: "nowrap" }}>ADR</th>
                    <th style={{ padding: "3px 4px", textAlign: "right", whiteSpace: "nowrap" }}>HS%</th>
                    <th style={{ padding: "3px 4px", textAlign: "right", whiteSpace: "nowrap" }}>OP</th>
                    <th style={{ padding: "3px 4px", textAlign: "right", whiteSpace: "nowrap" }}>Cl</th>
                    <th style={{ padding: "3px 4px", textAlign: "right", whiteSpace: "nowrap" }}>R</th>
                  </tr>
                </thead>
                <tbody>
                  {[...liveBoard]
                    .sort((a, b) => Number(b.isAlly) - Number(a.isAlly) || b.rating - a.rating)
                    .map((p) => (
                      <tr key={`${p.isAlly ? "a" : "o"}-${p.name}`} style={{ color: p.isYou ? "var(--gold)" : p.isAlly ? "var(--text)" : "var(--muted)" }}>
                        <td style={{ padding: "2px 4px", whiteSpace: "nowrap" }}>{p.flag} {p.name} <span style={{ fontSize: 9.5, opacity: 0.7 }}>({p.role})</span></td>
                        <td style={{ padding: "2px 4px", textAlign: "right", whiteSpace: "nowrap" }}>{p.kills}/{p.deaths}/{p.assists}</td>
                        <td style={{ padding: "2px 4px", textAlign: "right", whiteSpace: "nowrap" }}>{p.adr}</td>
                        <td style={{ padding: "2px 4px", textAlign: "right", whiteSpace: "nowrap" }}>{p.hsPct}%</td>
                        <td style={{ padding: "2px 4px", textAlign: "right", whiteSpace: "nowrap" }}>{p.openingWon}/{p.openingLost}</td>
                        <td style={{ padding: "2px 4px", textAlign: "right", whiteSpace: "nowrap" }}>{p.clutches}</td>
                        <td style={{ padding: "2px 4px", textAlign: "right", whiteSpace: "nowrap" }}>{p.rating.toFixed(2)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
          {killfeed.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 8, padding: "5px 8px", background: "rgba(0,0,0,0.28)", borderRadius: 6, border: "1px solid var(--border)", fontFamily: "var(--mono)", fontSize: 10.5 }}>
              {killfeed.slice(0, 4).map((kf) => (
                <div key={kf.id} style={{ display: "flex", justifyContent: "space-between", gap: 6, flexWrap: "wrap", color: kf.youInvolved ? "var(--gold)" : kf.allyKill ? "var(--text)" : "var(--muted)" }}>
                  <span>R{kf.round} · <strong>{kf.killer}</strong></span>
                  <span style={{ opacity: 0.8 }}>[{kf.weapon}{kf.hs ? " HS" : ""}] → {kf.victim}</span>
                </div>
              ))}
            </div>
          )}
          <div className="log-list" style={{ maxHeight: 100 }}>
            {log.map((l, i) => <div key={i} className="log-item">{l}</div>)}
          </div>
        </div>
      )}

      {phase === "interview" && (
        <div>
          <strong style={{ color: us > them ? "var(--green)" : "var(--red)" }}>
            {us > them
              ? pickLang(lang, { fr: "🏆 VICTOIRE", en: "🏆 VICTORY", es: "🏆 VICTORIA", pt: "🏆 VITÓRIA", ru: "🏆 ПОБЕДА", de: "🏆 SIEG" })
              : pickLang(lang, { fr: "💔 DÉFAITE", en: "💔 DEFEAT", es: "💔 DERROTA", pt: "💔 DERROTA", ru: "💔 ПОРАЖЕНИЕ", de: "💔 NIEDERLAGE" })}{" "}
            {us} – {them} ({pickedMap})
          </strong>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
            <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
              {hm.startSide ?? side} → {side}
            </span>
            {hm.halftimeScore && (
              <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                HT {hm.halftimeScore}
              </span>
            )}
            {hm.overtimeActive && (
              <span className="tag tag-gold" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                🔥 OT
              </span>
            )}
          </div>
          {rivalryTaunt && (
            <div
              className="row"
              style={{
                marginTop: 6,
                padding: "5px 10px",
                fontSize: 12,
                borderColor: "var(--red)",
                background: "rgba(239, 68, 68, 0.1)"
              }}
            >
              {rivalryTaunt}
            </div>
          )}
          {highlights.length > 0 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {highlights.map((hl, idx) => (
                <span key={`fin-hl-${hl.kind}-${idx}`} className="tag tag-gold" style={{ fontSize: 11 }}>
                  🎬 {formatHighlightLabel(hl, lang)}
                </span>
              ))}
            </div>
          )}
          {(() => {
            const mvp = getPlayerMvp(liveBoard, us > them);
            const me = liveBoard.find((r) => r.isYou);
            const sides = computeSideRatings(roundSidesRef.current, me?.rating ?? 1.0);
            return (
              <>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                  {mvp && <span className="tag tag-gold" style={{ fontSize: 10.5 }}>⭐ MVP: {mvp.name} ({mvp.rating.toFixed(2)} R)</span>}
                  <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>CT {sides.ctRating.toFixed(2)} R • T {sides.tRating.toFixed(2)} R</span>
                  {me && <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>{me.adr} ADR • {me.hsPct}% HS • {me.openingWon}W/{me.openingLost}L OP</span>}
                </div>
                <MatchRoomBreakdownCard
                  ctRating={sides.ctRating}
                  tRating={sides.tRating}
                  openingWon={me?.openingWon ?? 0}
                  openingLost={me?.openingLost ?? 0}
                  tacticalStats={tacticalStats}
                  highlightLabel={
                    highlights[0]
                      ? formatHighlightLabel(highlights[0], lang)
                      : me && me.kills >= 20
                        ? pickLang(lang, {
                            fr: `Top Fragger (${me.kills}K)`,
                            en: `Top Fragger (${me.kills}K)`,
                            es: `Top Fragger (${me.kills}K)`,
                            pt: `Top Fragger (${me.kills}K)`,
                            ru: `Топ-фрагер (${me.kills}K)`,
                            de: `Top-Fragger (${me.kills}K)`
                          })
                        : undefined
                  }
                  lang={lang}
                />
              </>
            );
          })()}
          <div style={{ display: "flex", flexDirection: "column", gap: 4, margin: "8px 0" }}>
            {liveBoard.filter((p) => p.isAlly).length === 5
              ? [...liveBoard]
                  .filter((p) => p.isAlly)
                  .sort((a, b) => b.rating - a.rating)
                  .map((p) => (
                    <div key={p.name} className="row" style={{ padding: "4px 8px", fontSize: 11.5, flexWrap: "wrap", gap: 4 }}>
                      <span style={{ color: p.isYou ? "var(--gold)" : undefined }}>{p.flag} <strong>{p.name}</strong> <span className="muted">({p.role})</span></span>
                      <span className="tag" style={{ fontFamily: "var(--mono)" }}>{p.kills}/{p.deaths}/{p.assists} • {p.adr} ADR • {p.rating.toFixed(2)} R</span>
                    </div>
                  ))
              : finalScoreboard.map((p) => (
                  <div key={p.name} className="row" style={{ padding: "4px 8px", fontSize: 12 }}>
                    <span style={{ color: p.isYou ? "var(--gold)" : undefined }}>{p.flag} <strong>{p.name}</strong></span>
                    <span className="tag">{p.k}/{p.d} • {p.rating} R</span>
                  </div>
                ))}
          </div>
          <div className="muted" style={{ marginBottom: 6 }}>
            {pickLang(lang, {
              fr: "Interview d'après-match :",
              en: "Post-match interview:",
              es: "Entrevista postpartido:",
              pt: "Entrevista pós-jogo:",
              ru: "Интервью после матча:",
              de: "Interview nach dem Match:"
            })}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button className="btn btn-sm" onClick={() => completeWithInterview("humble")}>
              {pickLang(lang, {
                fr: "Humble (+Mental, +Rep, +4 Attitude)",
                en: "Humble (+Mental, +Rep, +4 Attitude)",
                es: "Humilde (+Mental, +Rep, +4 Actitud)",
                pt: "Humilde (+Mental, +Rep, +4 Atitude)",
                ru: "Скромно (+Ментал, +Реп, +4 Настрой)",
                de: "Bescheiden (+Mental, +Rep, +4 Einstellung)"
              })}
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => completeWithInterview("confident")}>
              {pickLang(lang, {
                fr: "Confiant (+Rep, +Forme, +1 Attitude)",
                en: "Confident (+Rep, +Form, +1 Attitude)",
                es: "Seguro (+Rep, +Forma, +1 Actitud)",
                pt: "Confiante (+Rep, +Forma, +1 Atitude)",
                ru: "Уверенно (+Реп, +Форма, +1 Настрой)",
                de: "Selbstbewusst (+Rep, +Form, +1 Einstellung)"
              })}
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => completeWithInterview("trash")}>
              {pickLang(lang, {
                fr: "Trash talk (+12 Rep, -Mental, -8 Attitude)",
                en: "Trash talk (+12 Rep, -Mental, -8 Attitude)",
                es: "Provocar (+12 Rep, -Mental, -8 Actitud)",
                pt: "Provocar (+12 Rep, -Mental, -8 Atitude)",
                ru: "Трэш-ток (+12 Реп, -Ментал, -8 Настрой)",
                de: "Trash Talk (+12 Rep, -Mental, -8 Einstellung)"
              })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
