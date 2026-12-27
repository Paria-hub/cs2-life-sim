import { useEffect, useMemo, useState } from "react";
import { getRuPluralForm, pickLang } from "../../i18n/uiText";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS } from "../../data/gameData";
import { getActiveMapPoolForDate } from "../../data/mapPoolsByEra";
import { getTeamRosterForYear } from "../../data/rostersByEra";
import { getDefunctOrgs, getTeamTrophiesForYear, resolvePlayerEraState } from "../../data/teamHistory";
import { getArchivedBansForYear, getBanTypeLabel, getProBanStatus } from "../../data/bannedPros";
import { getFullYearEvents, getUpcomingEvents, ORGANIZER_BADGE } from "../../data/eventCalendar";
import { computeMajorInvites, getPlayerMajorEntryPool } from "../../engine/majorQualification";
import { applyMatchResultToWorld, ensureWorldState, getSortedWorldTeams } from "../../engine/worldSim";
import { calcMaxBetStake } from "../../engine/balanceEngine";
import { FANTASY_BUDGET, getFantasyMarket, resolveFantasyLeague, submitFantasyRoster, type FantasyProOption } from "../../engine/fantasyEngine";
import { broadcastDeskMatch, joinCasterDesk } from "../../engine/marketAndDeskEngine";
import { TrophySprite } from "../TrophySprite";
import {
  clamp,
  formatMoney,
  splitStars,
  getMarketValueByStars,
  getPlayerStars,
  rand
} from "../../engine/utils";
import type { LangCode, PlayerState, ProPlayerDef, TeamDef } from "../../types/game";
import { ProPortrait } from "../ProPortrait";
import { TeamLogo } from "../TeamLogo";
import { HltvDefunctMuseumCard } from "./hltv/HltvDefunctMuseumCard";
import { HltvCalendarModal } from "./hltv/HltvCalendarModal";
import { HltvTop20Card } from "./hltv/HltvTop20Card";
import { PickemCoin } from "../PickemCoin";
import { buildCareerStatsCsv, buildCareerStatsJson, computeMapPoolWinrates } from "../../engine/realismMissionsExportEngine";
import { computeAdvancedCareerMetrics } from "../../engine/coachRosterMgmtEngine";
import { filterRecentMatches } from "../../engine/merchAndFanClubEngine";
import { getNationalEloRank } from "../../engine/mentalCoachEngine";
import { getDerbyRivalForTeam, getRoleHeadToHeadComparison } from "../../engine/standInDerbyPinsEngine";
import { buildHltvYearTop20, getMajorCoinProgress } from "../../engine/signatureAndAwardsEngine";
import { buildProMarketProfile, buildRealHltvMercatoFeed, getTeamCapSnapshot } from "../../engine/mercatoEngine";

interface HltvTabProps {
  state: PlayerState;
  lang?: LangCode;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  onOpenPickem: () => void;
  onOpenAwards?: () => void;
}

interface SimulatedMatch {
  id: string;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  map: string;
  event: string;
  mvp: string;
  isLiveBet?: boolean;
}

interface DetailedPlayer {
  id: string;
  name: string;
  team: string;
  flag: string;
  role: ProPlayerDef["role"];
  rating: number;
  adr: number;
  kast: number;
  kd: number;
  stars: number;
  marketValue: number;
  eraStart?: number;
  eraEnd?: number;
}

function getIemFlagshipEvent(year: number): string {
  return year >= 2026 ? "IEM Kraków" : year === 2015 ? "ESL One Katowice" : year === 2014 ? "EMS One Katowice" : year <= 2013 ? "DreamHack Winter" : "IEM Katowice";
}

function getEventsPoolForYear(year: number): readonly string[] {
  if (year <= 2013) return ["DreamHack Winter", "SLTV StarSeries", "ESEA Invite", "RaidCall EMS"];
  if (year === 2014) return ["DreamHack Winter", "EMS One Katowice", "ESL One Cologne", "SLTV StarSeries"];
  if (year <= 2015) return ["ESL One Katowice", "ESL One Cologne", "DreamHack Cluj-Napoca", "FACEIT League"];
  if (year === 2016) return ["IEM Katowice", "ESL One Cologne", "MLG Columbus", "ESL Pro League"];
  if (year <= 2019) return ["IEM Katowice", "ESL One Cologne", "BLAST Pro Series", "ESL Pro League"];
  if (year === 2020) return ["IEM Katowice", "ESL One Cologne", "BLAST Premier", "ESL Pro League"];
  if (year <= 2024) return ["IEM Katowice", "IEM Cologne", "BLAST Premier", "ESL Pro League"];
  if (year === 2025) return ["IEM Katowice", "BLAST Bounty", "ESL Pro League", "PGL Cluj-Napoca"];
  return ["IEM Kraków", "BLAST Bounty", "ESL Pro League", "PGL Bucharest"];
}

function buildDetailedPlayer(p: ProPlayerDef): DetailedPlayer {
  const rating = p.baseRating;
  const stars = getPlayerStars(rating);
  const marketValue = getMarketValueByStars(stars);
  const roleAdrBonus = p.role === "Entry" ? 6 : p.role === "AWPer" ? 2 : p.role === "IGL" ? -7 : 0;
  const adr = clamp(Math.round(rating * 68 + roleAdrBonus), 55, 102);
  const kast = Number(clamp(62 + (rating - 0.85) * 28, 61, 82).toFixed(1));
  const kd = Number(Math.max(0.75, rating + (p.role === "AWPer" ? 0.11 : p.role === "IGL" ? -0.08 : 0.02)).toFixed(2));
  return {
    id: p.id,
    name: p.name,
    team: p.team,
    flag: p.flag,
    role: p.role,
    rating,
    adr,
    kast,
    kd,
    stars,
    marketValue,
    eraStart: p.eraStart,
    eraEnd: p.eraEnd
  };
}

function getTeamRoster(team: TeamDef, year: number): DetailedPlayer[] {
  const eraRoster = getTeamRosterForYear(team.name, year);
  if (eraRoster && eraRoster.length >= 5) {
    return eraRoster.map((p, idx) => {
      const rating = Number(p.rating.toFixed(2));
      const stars = getPlayerStars(rating);
      return {
        id: `${team.short.toLowerCase()}-${year}-${idx}-${p.name.toLowerCase()}`,
        name: p.name,
        team: team.name,
        flag: p.flag,
        role: p.role,
        rating,
        adr: clamp(Math.round(rating * 66), 56, 96),
        kast: Number(clamp(64 + (rating - 0.85) * 24, 61, 80).toFixed(1)),
        kd: Number(Math.max(0.8, rating + (p.role === "AWPer" ? 0.08 : -0.02)).toFixed(2)),
        stars,
        marketValue: getMarketValueByStars(stars)
      };
    });
  }

  const realPros = PRO_PLAYERS.filter(
    (p) => isRealHltvPro(p) && p.team === team.name && year >= p.eraStart && year <= p.eraEnd
  ).map(buildDetailedPlayer);
  return realPros;
}

function createSimulatedMatch(indexSeed: number, poolTeams: TeamDef[], year: number): SimulatedMatch {
  const pool = poolTeams.slice(0, 12);
  const idxA = rand(0, pool.length - 1);
  let idxB = rand(0, pool.length - 1);
  if (idxA === idxB) idxB = (idxB + 1) % pool.length;
  const teamA = pool[idxA]!;
  const teamB = pool[idxB]!;

  const isMr12 = year >= 2024;
  const aWins = Math.random() < clamp(0.5 + (teamA.elo - teamB.elo) / 900, 0.25, 0.75);
  const ot = Math.random() < 0.16;
  const winScore = ot ? (isMr12 ? 16 : 19) : (isMr12 ? 13 : 16);
  const loseScore = ot ? (isMr12 ? rand(12, 14) : rand(15, 17)) : (isMr12 ? rand(5, 11) : rand(7, 14));
  const scoreA = aWins ? winScore : loseScore;
  const scoreB = aWins ? loseScore : winScore;
  const winnerName = aWins ? teamA.name : teamB.name;

  const winnerPros = PRO_PLAYERS.filter(
    (p) => isRealHltvPro(p) && p.team === winnerName && year >= p.eraStart && year <= p.eraEnd
  );
  const mvp = winnerPros.length > 0
    ? (winnerPros[rand(0, winnerPros.length - 1)]?.name ?? `${(aWins ? teamA : teamB).short} Star`)
    : `${(aWins ? teamA : teamB).short} Star`;

  const activePool = getActiveMapPoolForDate(year, 0);
  const evPool = getEventsPoolForYear(year);
  return {
    id: `m-${Date.now()}-${indexSeed}-${rand(10, 999)}`,
    teamA: teamA.name,
    teamB: teamB.name,
    scoreA,
    scoreB,
    map: activePool[rand(0, activePool.length - 1)] ?? "Mirage",
    event: evPool[rand(0, evPool.length - 1)] ?? getIemFlagshipEvent(year),
    mvp
  };
}

function getInitialMatches(year: number): SimulatedMatch[] {
  const era = getEraTeams(year);
  const t = (i: number) => era[i % era.length]?.name ?? era[0]!.name;
  const isMr12 = year >= 2024;
  const win1 = isMr12 ? 13 : 16;
  const lose1 = isMr12 ? 9 : 12;
  const win2 = isMr12 ? 13 : 16;
  const lose2 = isMr12 ? 10 : 13;
  const win3 = isMr12 ? 16 : 16;
  const lose3 = isMr12 ? 14 : 11;
  const pickMvp = (teamName: string) => {
    const ros = getTeamRosterForYear(teamName, year);
    return ros && ros.length > 0 ? ros[0]!.name : `${teamName.slice(0, 3).toUpperCase()} Star`;
  };
  const eventLabel = year <= 2014 ? "DreamHack Winter" : year <= 2018 ? "ESL One Cologne" : getIemFlagshipEvent(year);
  return [
    {
      id: "init-1",
      teamA: t(0),
      teamB: t(1),
      scoreA: win1,
      scoreB: lose1,
      map: "Inferno",
      event: eventLabel,
      mvp: pickMvp(t(0))
    },
    {
      id: "init-2",
      teamA: t(2),
      teamB: t(3),
      scoreA: win2,
      scoreB: lose2,
      map: "Mirage",
      event: year <= 2014 ? "SLTV StarSeries" : "ESL Pro League",
      mvp: pickMvp(t(2))
    },
    {
      id: "init-3",
      teamA: t(4),
      teamB: t(5),
      scoreA: lose3,
      scoreB: win3,
      map: "Nuke",
      event: year >= 2025 ? "BLAST Bounty" : year >= 2020 ? "BLAST Premier" : "StarSeries LAN",
      mvp: pickMvp(t(5))
    }
  ];
}

function findPlayerInWorldRosters(
  playerName: string,
  rosters: Record<string, Array<{ name: string }>> | undefined
): string | null {
  if (!rosters) return null;
  for (const [teamName, list] of Object.entries(rosters)) {
    if (list.some((p) => p.name === playerName)) return teamName;
  }
  return null;
}

interface UpcomingFixture {
  id: string;
  teamA: string;
  teamB: string;
  event: string;
  bo: "BO1" | "BO3";
}

function calcMatchOdds(ptsA: number, ptsB: number): { oddsA: number; oddsB: number; probA: number } {
  const probA = clamp(1 / (1 + Math.pow(10, (ptsB - ptsA) / 420)), 0.16, 0.84);
  const probB = 1 - probA;
  // ~6% sportsbook vig, clamped to sane odds
  const oddsA = Number(clamp((1 / probA) * 0.94, 1.12, 5.2).toFixed(2));
  const oddsB = Number(clamp((1 / probB) * 0.94, 1.12, 5.2).toFixed(2));
  return { oddsA, oddsB, probA };
}

function generateFixtures(poolTeams: TeamDef[], year: number, seqSeed = 0): UpcomingFixture[] {
  const pool = poolTeams.slice(0, 12);
  if (pool.length < 4) return [];
  const evPool = getEventsPoolForYear(year);
  const used = new Set<number>();
  const out: UpcomingFixture[] = [];
  for (let i = 0; i < 4; i++) {
    let a = (i * 2 + seqSeed) % pool.length;
    while (used.has(a)) a = (a + 1) % pool.length;
    used.add(a);
    let b = (a + 1 + ((i + seqSeed) % 3)) % pool.length;
    while (used.has(b) || b === a) b = (b + 1) % pool.length;
    used.add(b);
    const tA = pool[a]!;
    const tB = pool[b]!;
    out.push({
      id: `fix-${year}-${seqSeed}-${i}-${tA.short}-${tB.short}`,
      teamA: tA.name,
      teamB: tB.name,
      event: evPool[i % evPool.length]!,
      bo: i < 2 ? "BO3" : "BO1"
    });
  }
  return out;
}

const MAX_MONTHLY_BETS = 6;
const MAX_MONTHLY_SIMS = 6;
const BET_STAKES = [50, 100, 250, 500] as const;

export function HltvTab({ state, lang = "fr", onUpdate, notify, onOpenPickem, onOpenAwards }: HltvTabProps) {
  const [selectedTeam, setSelectedTeam] = useState<TeamDef | null>(null);
  const [capCrunchOnly, setCapCrunchOnly] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<DetailedPlayer | null>(null);
  const [matches, setMatches] = useState<SimulatedMatch[]>(() =>
    state.recentProMatches && state.recentProMatches.length > 0
      ? state.recentProMatches
      : getInitialMatches(state.year)
  );
  const [rumorSeed, setRumorSeed] = useState(0);
  const mercato = useMemo(() => buildRealHltvMercatoFeed(state, rumorSeed), [state, rumorSeed]);
  const [betStake, setBetStake] = useState<number>(100);
  const [fixtureSeq, setFixtureSeq] = useState<number>(0);

  useEffect(() => {
    if (!state.recentProMatches || state.recentProMatches.length === 0) {
      setMatches(getInitialMatches(state.year));
    }
  }, [state.year, state.recentProMatches]);
  const [onlyCurrentEra, setOnlyCurrentEra] = useState(true);
  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const [calendarYear, setCalendarYear] = useState<number | null>(null);
  useEffect(() => {
    if (!selectedTeam && !selectedPlayer && !showFullCalendar) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selectedPlayer) setSelectedPlayer(null);
      else if (selectedTeam) setSelectedTeam(null);
      else if (showFullCalendar) { setShowFullCalendar(false); setCalendarYear(null); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTeam, selectedPlayer, showFullCalendar]);
  const maxBetStake = calcMaxBetStake(state.money);
  const currentMonthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const hltvQuota = state.hltvQuota?.monthKey === currentMonthKey
    ? state.hltvQuota
    : { monthKey: currentMonthKey, bets: 0, sims: 0 };
  const resolvedBets = state.resolvedBets ?? [];

  const simulateMercatoTick = () => {
    setRumorSeed((s) => s + 1);
    notify(pickLang(lang, {
      fr: `Rumeurs mercato ${state.year} actualisées (seuls les vrais deals sont marqués OFFICIEL).`,
      en: `${state.year} transfer rumors refreshed (only real moves show as OFFICIAL).`,
      es: `Rumores ${state.year} actualizados (solo fichajes reales son OFICIAL).`,
      pt: `Rumores ${state.year} atualizados (apenas negócios reais são OFICIAL).`,
      ru: `Слухи ${state.year} обновлены (только реальные трансферы — ОФИЦ.).`,
      de: `Gerüchte ${state.year} aktualisiert (nur echte Deals sind OFFIZIELL).`
    }));
  };

  const detailedPros = useMemo(() => {
    const displaced = state.displacedPros ?? {};
    const alt = (state.startYear ?? state.year) < 2026;
    const eraTeamNames = new Set(getEraTeams(state.year).map((t) => t.name));
    const worldRosters = state.worldState?.rosters;
    const base = PRO_PLAYERS.filter(isRealHltvPro).map((p) => {
      const built = buildDetailedPlayer(p);
      const fromDisplaced = displaced[p.name];
      const fromWorld = findPlayerInWorldRosters(p.name, worldRosters);
      const eraState = resolvePlayerEraState(p.name, fromDisplaced ?? fromWorld ?? built.team, state.year, alt);
      const resolvedTeam = fromDisplaced ?? fromWorld ?? eraState.displayTeam;
      const safeTeam = eraTeamNames.has(resolvedTeam)
        ? resolvedTeam
        : eraState.displayTeam !== built.team
          ? eraState.displayTeam
          : (eraState.retired ? pickLang(lang, { fr: "Légende (Retraité)", en: "Legend (Retired)", es: "Leyenda (Retirado)", pt: "Lenda (Aposentado)", ru: "Легенда (на пенсии)", de: "Legende (Ruhestand)" }) : "Free Agent");
      return { ...built, team: safeTeam };
    });
    if (onlyCurrentEra) {
      return base.filter(
        (p) => (p.eraStart ?? 2013) <= state.year && (p.eraEnd ?? 2026) >= state.year
      );
    }
    return base;
  }, [onlyCurrentEra, state.year, state.startYear, state.displacedPros, state.worldState]);

  const defunctOrgs = useMemo(() => getDefunctOrgs(state.year), [state.year]);
  const archivedBans = useMemo(
    () => getArchivedBansForYear(state.year, state.month),
    [state.year, state.month]
  );
  const isAltHistory = (state.startYear ?? state.year) < 2026;
  const upcomingEvents = useMemo(
    () => getUpcomingEvents(state.year, state.month, state.day, 5),
    [state.year, state.month, state.day]
  );
  const nextMajorEvent = useMemo(
    () => getUpcomingEvents(state.year, state.month, state.day, 12).find((e) => e.category === "major") ?? null,
    [state.year, state.month, state.day]
  );
  const activeCalendarYear = calendarYear ?? state.year;
  const fullYearEvents = useMemo(() => getFullYearEvents(activeCalendarYear), [activeCalendarYear]);
  const MONTH_SHORT = pickLang(lang, {
    fr: ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."],
    en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    es: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
    pt: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
    ru: ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"],
    de: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]
  }) as readonly string[];

  const liveWorld = useMemo(
    () => ensureWorldState(state.worldState, state.year, state.month),
    [state.worldState, state.year, state.month]
  );

  const [rankingYear, setRankingYear] = useState<number>(state.year);
  useEffect(() => { setRankingYear(state.year); }, [state.year]);

  const startYear = state.startYear ?? state.year;
  const [top20Year, setTop20Year] = useState<number>(state.year);
  useEffect(() => { setTop20Year(state.year); }, [state.year]);
  const effectiveTop20Year =
    top20Year < startYear || top20Year > state.year ? state.year : top20Year;
  const top20Data = useMemo(
    () => buildHltvYearTop20(state, effectiveTop20Year),
    [state, effectiveTop20Year]
  );
  const majorCoin = useMemo(() => getMajorCoinProgress(state), [state]);

  const eraTeams = useMemo(
    () => getSortedWorldTeams(liveWorld, state.year),
    [liveWorld, state.year]
  );
  const displayedRankingTeams = useMemo(() => {
    const baseList =
      rankingYear === state.year
        ? eraTeams
        : getEraTeams(rankingYear).map((t) => ({
            ...t,
            rankDelta: 0,
            form: [] as Array<"W" | "L">,
            streak: 0
          }));
    if (!capCrunchOnly || rankingYear !== state.year) return baseList;
    const marketOnce = buildProMarketProfile(state);
    return baseList.filter((t) => getTeamCapSnapshot(state, t.name, marketOnce).capStatus === "crunch");
  }, [rankingYear, state, eraTeams, capCrunchOnly]);
  const fixtures = useMemo(
    () => generateFixtures(eraTeams, state.year, fixtureSeq),
    [eraTeams, state.year, fixtureSeq]
  );
  const teamByName = useMemo(() => new Map(eraTeams.map((t) => [t.name, t])), [eraTeams]);
  const majorInvites = useMemo(
    () => computeMajorInvites(liveWorld, state.year),
    [liveWorld, state.year]
  );
  const playerMajorEntry = useMemo(
    () => getPlayerMajorEntryPool(state.contract?.teamName, majorInvites),
    [state.contract?.teamName, majorInvites]
  );

  const handleSimulateMatch = () => {
    if (hltvQuota.sims >= MAX_MONTHLY_SIMS) {
      notify(pickLang(lang, {
        fr: `Quota mensuel atteint (${MAX_MONTHLY_SIMS} simulations/mois). Passe au mois suivant !`,
        en: `Monthly limit reached (${MAX_MONTHLY_SIMS} sims/mo). Advance to next month!`,
        es: `Límite mensual alcanzado (${MAX_MONTHLY_SIMS} sim./mes).`,
        pt: `Limite mensal atingido (${MAX_MONTHLY_SIMS} sim./mês).`,
        ru: `Месячный лимит (${MAX_MONTHLY_SIMS} симуляций/мес).`,
        de: `Monatslimit erreicht (${MAX_MONTHLY_SIMS} Sim./Mon.).`
      }));
      return;
    }
    const nextMatch = createSimulatedMatch(matches.length, eraTeams, state.year);
    const winner = nextMatch.scoreA > nextMatch.scoreB ? nextMatch.teamA : nextMatch.teamB;
    const nextWorld = applyMatchResultToWorld(liveWorld, nextMatch.teamA, nextMatch.teamB, winner, "lan");
    const nextMatches = [nextMatch, ...matches].slice(0, 10);
    setMatches(nextMatches);
    onUpdate(
      {
        ...state,
        worldState: nextWorld,
        recentProMatches: nextMatches,
        hltvQuota: { ...hltvQuota, sims: hltvQuota.sims + 1 }
      },
      pickLang(lang, {
        fr: `📊 Match HLTV : ${nextMatch.teamA} ${nextMatch.scoreA}-${nextMatch.scoreB} ${nextMatch.teamB} (classement mis à jour)`,
        en: `📊 HLTV Match: ${nextMatch.teamA} ${nextMatch.scoreA}-${nextMatch.scoreB} ${nextMatch.teamB} (ranking updated)`,
        es: `📊 Partido HLTV: ${nextMatch.teamA} ${nextMatch.scoreA}-${nextMatch.scoreB} ${nextMatch.teamB} (ranking actualizado)`,
        pt: `📊 Jogo HLTV: ${nextMatch.teamA} ${nextMatch.scoreA}-${nextMatch.scoreB} ${nextMatch.teamB} (ranking atualizado)`,
        ru: `📊 Матч HLTV: ${nextMatch.teamA} ${nextMatch.scoreA}-${nextMatch.scoreB} ${nextMatch.teamB} (рейтинг обновлён)`,
        de: `📊 HLTV-Match: ${nextMatch.teamA} ${nextMatch.scoreA}-${nextMatch.scoreB} ${nextMatch.teamB} (Ranking aktualisiert)`
      })
    );
    notify(`${nextMatch.teamA} ${nextMatch.scoreA}-${nextMatch.scoreB} ${nextMatch.teamB}`);
  };

  const handleFixtureBet = (fixture: UpcomingFixture, pick: string) => {
    if (hltvQuota.bets >= MAX_MONTHLY_BETS) {
      notify(pickLang(lang, {
        fr: `Limite mensuelle atteinte (${MAX_MONTHLY_BETS} paris/mois).`,
        en: `Monthly limit reached (${MAX_MONTHLY_BETS} bets/mo).`,
        es: `Límite mensual alcanzado (${MAX_MONTHLY_BETS} apuestas/mes).`,
        pt: `Limite mensal atingido (${MAX_MONTHLY_BETS} apostas/mês).`,
        ru: `Месячный лимит (${MAX_MONTHLY_BETS} ставок/мес).`,
        de: `Monatslimit erreicht (${MAX_MONTHLY_BETS} Wetten/Mon.).`
      }));
      return;
    }
    // ESIC Integrity Rule: strictly prohibit betting on your own team's match
    if (state.contract && (fixture.teamA === state.contract.teamName || fixture.teamB === state.contract.teamName)) {
      notify(pickLang(lang, {
        fr: `🚫 Règle d'intégrité ESIC : interdit de parier sur un match de ${state.contract.teamName} !`,
        en: `🚫 ESIC Integrity Rule: betting on ${state.contract.teamName} matches is forbidden!`,
        es: `🚫 Regla ESIC: ¡prohibido apostar en partidos de ${state.contract.teamName}!`,
        pt: `🚫 Regra ESIC: proibido apostar em jogos da ${state.contract.teamName}!`,
        ru: `🚫 Правило ESIC: нельзя ставить на матчи ${state.contract.teamName}!`,
        de: `🚫 ESIC-Regel: Wetten auf ${state.contract.teamName}-Matches sind verboten!`
      }));
      onUpdate(
        { ...state, suspicion: clamp(state.suspicion + 10) },
        pickLang(lang, {
          fr: `⚠️ Alerte ESIC : tentative de pari sur son propre match (${fixture.teamA} vs ${fixture.teamB}) — +10% suspicion.`,
          en: `⚠️ ESIC Alert: attempted bet on own match (${fixture.teamA} vs ${fixture.teamB}) — +10% suspicion.`,
          es: `⚠️ Alerta ESIC: intento de apuesta en partido propio (${fixture.teamA} vs ${fixture.teamB}) — +10% sospecha.`,
          pt: `⚠️ Alerta ESIC: tentativa de aposta no próprio jogo (${fixture.teamA} vs ${fixture.teamB}) — +10% suspeita.`,
          ru: `⚠️ Тревога ESIC: попытка ставки на свой матч (${fixture.teamA} vs ${fixture.teamB}) — +10% подозр.`,
          de: `⚠️ ESIC-Warnung: Wettversuch aufs eigene Match (${fixture.teamA} vs ${fixture.teamB}) — +10% Verdacht.`
        })
      );
      return;
    }
    if (betStake > maxBetStake || state.money < betStake) {
      notify(pickLang(lang, {
        fr: `Mise invalide (max autorisé selon bankroll : ${formatMoney(maxBetStake, lang)}).`,
        en: `Invalid stake (bankroll max: ${formatMoney(maxBetStake, lang)}).`,
        es: `Apuesta inválida (máx.: ${formatMoney(maxBetStake, lang)}).`,
        pt: `Aposta inválida (máx.: ${formatMoney(maxBetStake, lang)}).`,
        ru: `Неверная ставка (макс.: ${formatMoney(maxBetStake, lang)}).`,
        de: `Ungültiger Einsatz (Max.: ${formatMoney(maxBetStake, lang)}).`
      }));
      return;
    }
    const tA = teamByName.get(fixture.teamA);
    const tB = teamByName.get(fixture.teamB);
    if (!tA || !tB) return;

    const { oddsA, oddsB, probA } = calcMatchOdds(tA.hltvPoints ?? 100, tB.hltvPoints ?? 100);
    const chosenOdds = pick === tA.name ? oddsA : oddsB;
    const aWins = Math.random() < probA;
    const winner = aWins ? tA.name : tB.name;
    const won = pick === winner;
    const profit = Math.round((betStake * chosenOdds - betStake) * 100) / 100;
    const delta = won ? profit : -betStake;
    const nextMoney = Math.round((state.money + delta) * 100) / 100;

    const regWin = state.year >= 2024 ? 13 : 16;
    const regLoseMax = state.year >= 2024 ? 11 : 14;
    const scoreA = fixture.bo === "BO3" ? (aWins ? 2 : rand(0, 1)) : (aWins ? regWin : rand(5, regLoseMax));
    const scoreB = fixture.bo === "BO3" ? (aWins ? rand(0, 1) : 2) : (aWins ? rand(5, regLoseMax) : regWin);
    const scoreStr = `${scoreA}-${scoreB}`;
    const livePool = getActiveMapPoolForDate(state.year, state.month);
    const map = fixture.bo === "BO3" ? "BO3" : (livePool[rand(0, livePool.length - 1)] ?? "Mirage");

    const betMatch: SimulatedMatch = {
      id: `bet-${Date.now()}-${rand(10, 999)}`,
      teamA: tA.name,
      teamB: tB.name,
      scoreA,
      scoreB,
      map,
      event: `Pari • ${fixture.event}`,
      mvp: won ? `${(pick === tA.name ? tA : tB).short} Carry` : `${(pick === tA.name ? tB : tA).short} Carry`,
      isLiveBet: true
    };

    const nextBet = {
      id: betMatch.id,
      teamA: tA.name,
      teamB: tB.name,
      pick,
      odds: chosenOdds,
      stake: betStake,
      won,
      delta,
      score: scoreStr
    };

    const nextMatches = [betMatch, ...matches].slice(0, 10);
    setMatches(nextMatches);
    setFixtureSeq((s) => s + 1);

    const logMsg = won
      ? pickLang(lang, {
          fr: `🎰 Pari gagné (${tA.name} ${scoreStr} ${tB.name}) sur ${pick} x${chosenOdds.toFixed(2)} : +${formatMoney(profit, lang)}`,
          en: `🎰 Bet won (${tA.name} ${scoreStr} ${tB.name}) on ${pick} x${chosenOdds.toFixed(2)}: +${formatMoney(profit, lang)}`,
          es: `🎰 Apuesta ganada (${tA.name} ${scoreStr} ${tB.name}) x${chosenOdds.toFixed(2)}: +${formatMoney(profit, lang)}`,
          pt: `🎰 Aposta ganha (${tA.name} ${scoreStr} ${tB.name}) x${chosenOdds.toFixed(2)}: +${formatMoney(profit, lang)}`,
          ru: `🎰 Ставка зашла (${tA.name} ${scoreStr} ${tB.name}) x${chosenOdds.toFixed(2)}: +${formatMoney(profit, lang)}`,
          de: `🎰 Wette gewonnen (${tA.name} ${scoreStr} ${tB.name}) x${chosenOdds.toFixed(2)}: +${formatMoney(profit, lang)}`
        })
      : pickLang(lang, {
          fr: `🎰 Pari perdu (${tA.name} ${scoreStr} ${tB.name}) sur ${pick} x${chosenOdds.toFixed(2)} : -${formatMoney(betStake, lang)}`,
          en: `🎰 Bet lost (${tA.name} ${scoreStr} ${tB.name}) on ${pick} x${chosenOdds.toFixed(2)}: -${formatMoney(betStake, lang)}`,
          es: `🎰 Apuesta perdida (${tA.name} ${scoreStr} ${tB.name}) x${chosenOdds.toFixed(2)}: -${formatMoney(betStake, lang)}`,
          pt: `🎰 Aposta perdida (${tA.name} ${scoreStr} ${tB.name}) x${chosenOdds.toFixed(2)}: -${formatMoney(betStake, lang)}`,
          ru: `🎰 Ставка проиграна (${tA.name} ${scoreStr} ${tB.name}) x${chosenOdds.toFixed(2)}: -${formatMoney(betStake, lang)}`,
          de: `🎰 Wette verloren (${tA.name} ${scoreStr} ${tB.name}) x${chosenOdds.toFixed(2)}: -${formatMoney(betStake, lang)}`
        });

    const nextWorld = applyMatchResultToWorld(liveWorld, tA.name, tB.name, winner, "lan");
    onUpdate(
      {
        ...state,
        money: nextMoney,
        worldState: nextWorld,
        recentProMatches: nextMatches,
        hltvQuota: { ...hltvQuota, bets: hltvQuota.bets + 1 },
        resolvedBets: [nextBet, ...resolvedBets].slice(0, 8)
      },
      logMsg
    );
    notify(won
      ? `✅ ${tA.short} ${scoreStr} ${tB.short} (+${formatMoney(profit, lang)})`
      : `❌ ${tA.short} ${scoreStr} ${tB.short} (-${formatMoney(betStake, lang)})`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Header */}
      <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="badge"><span className="dot" />HLTV.ORG</span>
            <span className="tag">{pickLang(lang, { fr: "Saison", en: "Season", es: "Temporada", pt: "Temporada", ru: "Сезон", de: "Saison" })} {state.year}</span>
          </div>
          <h2 style={{ marginTop: 6 }}>{pickLang(lang, { fr: "Classement Mondial, Pros & Paris", en: "World Ranking, Pros & Betting", es: "Ranking Mundial, Pros y Apuestas", pt: "Ranking Mundial, Pros e Apostas", ru: "Мировой рейтинг, Про и Ставки", de: "Weltrangliste, Pros & Wetten" })}</h2>
          <div className="muted">{pickLang(lang, { fr: "Cliquez sur une équipe ou un joueur pour ouvrir la fiche détaillée.", en: "Click any team or player to open their detailed profile.", es: "Haz clic en un equipo o jugador para abrir su ficha.", pt: "Clica numa equipa ou jogador para abrir a ficha.", ru: "Нажми на команду или игрока, чтобы открыть профиль.", de: "Klicke auf ein Team oder einen Spieler für Details." })}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span className="pill">💰 {formatMoney(state.money, lang)}</span>
          {nextMajorEvent && (
            <button
              type="button"
              className={`tag ${nextMajorEvent.isOngoing ? "tag-ok" : "tag-gold"}`}
              style={{ cursor: "pointer" }}
              title={pickLang(lang, {
                fr: `Ouvrir le calendrier HLTV ${nextMajorEvent.year}`,
                en: `Open HLTV ${nextMajorEvent.year} calendar`,
                es: `Abrir calendario HLTV ${nextMajorEvent.year}`,
                pt: `Abrir calendário HLTV ${nextMajorEvent.year}`,
                ru: `Открыть календарь HLTV ${nextMajorEvent.year}`,
                de: `HLTV-Kalender ${nextMajorEvent.year} öffnen`
              })}
              aria-label={`${nextMajorEvent.name} (${nextMajorEvent.year})`}
              onClick={() => {
                setCalendarYear(nextMajorEvent.year);
                setShowFullCalendar(true);
              }}
            >
              🏆 {nextMajorEvent.name} • {nextMajorEvent.isOngoing ? pickLang(lang, { fr: "EN COURS", en: "LIVE", es: "EN VIVO", pt: "AO VIVO", ru: "ИДЁТ", de: "LIVE" }) : pickLang(lang, { fr: `J-${nextMajorEvent.daysUntil}`, en: `D-${nextMajorEvent.daysUntil}`, es: `D-${nextMajorEvent.daysUntil}`, pt: `D-${nextMajorEvent.daysUntil}`, ru: `Д-${nextMajorEvent.daysUntil}`, de: `T-${nextMajorEvent.daysUntil}` })}
            </button>
          )}
          <button className="btn btn-primary" onClick={onOpenPickem}>
            Pick&apos;Em Major {state.year}
          </button>
          {onOpenAwards && (
            <button className="btn" onClick={onOpenAwards}>
              Awards &amp; Top 20
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const blob = new Blob([buildCareerStatsCsv(state)], { type: "text/csv;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              const safeName = state.name.replace(/[^a-zA-Z0-9_-]+/g, "") || "player";
              a.download = `${safeName}_cs2_stats.csv`;
              a.click();
              URL.revokeObjectURL(url);
              notify(pickLang(lang, { fr: "Stats exportées en CSV !", en: "Stats exported as CSV!", es: "¡Stats exportadas en CSV!", pt: "Stats exportadas em CSV!", ru: "Статистика сохранена в CSV!", de: "Stats als CSV exportiert!" }));
            }}
          >
            📥 CSV
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const blob = new Blob([buildCareerStatsJson(state)], { type: "application/json;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `${state.name}_cs2_stats.json`;
              a.click();
              URL.revokeObjectURL(url);
              notify(pickLang(lang, { fr: "Stats exportées en JSON !", en: "Stats exported as JSON!", es: "¡Stats exportadas en JSON!", pt: "Stats exportadas em JSON!", ru: "Статистика сохранена в JSON!", de: "Stats als JSON exportiert!" }));
            }}
          >
            📥 JSON
          </button>
        </div>
      </div>

      {/* Active Duty Map Pool Winrates */}
      <div className="card" style={{ padding: "12px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
          <strong style={{ fontSize: 12, color: "var(--accent)", textTransform: "uppercase" }}>
            🗺️ {pickLang(lang, { fr: "Map Pool Active Duty (Winrate)", en: "Active Duty Map Pool (Winrate)", es: "Map Pool Active Duty", pt: "Map Pool Active Duty", ru: "Мап-пул Active Duty", de: "Active Duty Map-Pool" })}
          </strong>
          {(() => {
            const adv = computeAdvancedCareerMetrics(state);
            const nat = getNationalEloRank(state);
            const winsRecent = filterRecentMatches(state, "W").length;
            const lossesRecent = filterRecentMatches(state, "L").length;
            return (
              <span className="muted" style={{ fontSize: 11 }}>
                {nat.country} {nat.rankLabel} • {state.matchesPlayed} {pickLang(lang, { fr: "matchs", en: "matches", es: "partidos", pt: "partidas", ru: "матчей", de: "Spiele" })} • {pickLang(lang, { fr: "Winrate", en: "Winrate", es: "Winrate", pt: "Winrate", ru: "Винрейт", de: "Winrate" })} {adv.winratePct}% ({winsRecent}W/{lossesRecent}L {pickLang(lang, { fr: "récents", en: "recent", es: "recientes", pt: "recentes", ru: "послед.", de: "zuletzt" })}) • ΔElo {adv.avgEloDelta >= 0 ? `+${adv.avgEloDelta}` : adv.avgEloDelta} • {pickLang(lang, { fr: "Meilleure série", en: "Best Streak", es: "Mejor racha", pt: "Melhor sequência", ru: "Лучшая серия", de: "Beste Serie" })} {adv.bestStreak}
              </span>
            );
          })()}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
          {computeMapPoolWinrates(state).map((mp) => {
            const scrim = state.mapPool?.[mp.map] ?? 42;
            const fillPct = mp.total > 0 ? mp.winrate : scrim;
            return (
              <div key={mp.map} style={{ padding: "6px 8px", borderRadius: 6, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5 }}>
                  <strong>{mp.map}</strong>
                  <span>{mp.total > 0 ? `${mp.winrate}% • S:${scrim}%` : `S:${scrim}%`}</span>
                </div>
                <div style={{ height: 4, borderRadius: 99, background: "rgba(255,255,255,0.08)", marginTop: 4, overflow: "hidden" }}>
                  <div style={{ width: `${fillPct}%`, height: "100%", background: fillPct >= 55 ? "var(--green)" : "var(--gold)" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Duel de Poste, Classico, Pins & Career Highlights */}
      {(() => {
        const h2h = getRoleHeadToHeadComparison(state);
        const currentTeamName = state.contract?.teamName ?? state.ownTeam?.name ?? state.academy?.parentTeam;
        const derbyRival = getDerbyRivalForTeam(currentTeamName, state.year);
        const pins = state.genuinePins ?? [];
        const highlights = state.careerHighlights ?? [];
        return (
          <div className="card" style={{ padding: "12px 16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <strong style={{ fontSize: 12, color: "var(--accent)", textTransform: "uppercase" }}>
                ⚔️ {pickLang(lang, { fr: `Duel de Poste (${h2h.role}) & Pins / Highlights`, en: `Role Duel (${h2h.role}) & Pins / Highlights`, es: `Duelo de Rol (${h2h.role})`, pt: `Duelo de Função (${h2h.role})`, ru: `Дуэль по роли (${h2h.role})`, de: `Rollen-Duell (${h2h.role})` })}
              </strong>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {derbyRival && currentTeamName && (
                  <span className="tag tag-gold">
                    ⚔️ {pickLang(lang, { fr: "Rival Classico :", en: "Derby Rival:", es: "Rival Clásico:", pt: "Rival Clássico:", ru: "Соперник дерби:", de: "Derby-Rivale:" })} {derbyRival} ({currentTeamName}
                    {(state.seasonDerbyWins ?? 0) > 0 ? ` • ${state.seasonDerbyWins}W` : ""})
                  </span>
                )}
                <span className={`tag ${h2h.beatsLegend ? "tag-ok" : ""}`}>
                  {h2h.beatsLegend ? `👑 ${pickLang(lang, { fr: "Devant", en: "Ahead of", es: "Delante de", pt: "À frente de", ru: "Впереди", de: "Vor" })} ${h2h.legendName}` : `🎯 ${pickLang(lang, { fr: "Chasse à", en: "Chasing", es: "Caza de", pt: "Caça a", ru: "Погоня за", de: "Jagd auf" })} ${h2h.legendName}`}
                </span>
                <span
                  className={`tag ${(state.attitudeScore ?? 78) >= 70 ? "tag-ok" : (state.attitudeScore ?? 78) < 45 ? "tag-ko" : ""}`}
                  title={pickLang(lang, { fr: "Attitude vestiaire", en: "Locker room attitude", es: "Actitud en vestuario", pt: "Atitude no vestiário", ru: "Атмосфера в команде", de: "Kabinen-Einstellung" })}
                >
                  🤝 {pickLang(lang, { fr: "Attitude", en: "Attitude", es: "Actitud", pt: "Atitude", ru: "Настрой", de: "Einstellung" })} {state.attitudeScore ?? 78}%
                </span>
                {(state.playerAutographs?.length ?? 0) > 0 && (() => {
                  const ac = state.playerAutographs!.length;
                  const ruAuto = getRuPluralForm(ac, "Автограф", "Автографа", "Автографов");
                  return (
                    <span className="tag tag-gold" title={pickLang(lang, { fr: "Autographes Joueur gravés en Major", en: "Player autographs engraved at Majors", es: "Autógrafos grabados en Major", pt: "Autógrafos gravados em Major", ru: "Автографы игрока с Мейджора", de: "Major-Autogramme des Spielers" })}>
                      ✍️ {ac} {pickLang(lang, { fr: `Autographe${ac > 1 ? "s" : ""}`, en: `Autograph${ac > 1 ? "s" : ""}`, es: `Autógrafo${ac > 1 ? "s" : ""}`, pt: `Autógrafo${ac > 1 ? "s" : ""}`, ru: ruAuto, de: ac > 1 ? "Autogramme" : "Autogramm" })}
                    </span>
                  );
                })()}
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              <div style={{ padding: "8px 10px", borderRadius: 6, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 4, gap: 6 }}>
                  <span><strong>{state.originFlag} {state.name}</strong></span>
                  <span className="muted">vs</span>
                  <span><strong>{h2h.legendFlag} {h2h.legendName}</strong> ({h2h.legendTeam})</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, fontFamily: "var(--mono)" }}>
                  <span>R {h2h.playerRating.toFixed(2)} • K/D {h2h.playerKd.toFixed(2)} • {h2h.playerMajors}🏆</span>
                  <span>R {h2h.legendRating.toFixed(2)} • K/D {h2h.legendKd.toFixed(2)} • {h2h.legendMajors}🏆</span>
                </div>
              </div>
              <div style={{ padding: "8px 10px", borderRadius: 6, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 11.5, marginBottom: 4 }}>
                  <strong>📌 Genuine Pins ({pins.length})</strong>
                </div>
                {pins.length === 0 ? (
                  <div className="muted" style={{ fontSize: 11.5 }}>{pickLang(lang, { fr: "Aucun pin débloqué.", en: "No pins unlocked yet.", es: "Sin pins.", pt: "Sem pins.", ru: "Пинов пока нет.", de: "Noch keine Pins." })}</div>
                ) : (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {pins.map((pin) => (
                      <span
                        key={pin.id}
                        className={`tag ${pin.rarity === "gold" ? "tag-gold" : pin.rarity === "mythic" ? "tag-ok" : ""}`}
                        style={{ fontSize: 10.5 }}
                      >
                        {pin.icon} {pin.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ padding: "8px 10px", borderRadius: 6, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 11.5, marginBottom: 4 }}>
                  <strong>🌟 Career Highlights ({highlights.length}/3)</strong>
                </div>
                {highlights.length === 0 ? (
                  <div className="muted" style={{ fontSize: 11.5 }}>{pickLang(lang, { fr: "Aucun highlight enregistré.", en: "No highlights recorded yet.", es: "Sin highlights.", pt: "Sem highlights.", ru: "Хайлайтов пока нет.", de: "Noch keine Highlights." })}</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 11.5 }}>
                    {highlights.map((hl, idx) => (
                      <div key={`${hl.label}-${hl.year}-${idx}`} style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                        <span>{hl.label} ({hl.year}{hl.map ? ` • ${hl.map}` : ""})</span>
                        <strong style={{ fontFamily: "var(--mono)" }}>{hl.rating.toFixed(2)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Calendrier S-Tier / Major & Médailles Pick'Em */}
      <div className="card" style={{ padding: "12px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <strong style={{ fontSize: 12, color: "var(--accent)", textTransform: "uppercase" }}>📅 S-Tier {state.year}</strong>
            {getFullYearEvents(state.year)
              .filter((ev) => ev.category === "major" || ev.category === "stier")
              .slice(0, 5)
              .map((ev) => (
                <span key={ev.id} className={`tag ${ev.category === "major" ? "tag-gold" : ""}`}>
                  {ev.category === "major" ? "🏆 " : ""}{ev.name}
                </span>
              ))}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <strong style={{ fontSize: 11.5, color: "var(--gold)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Pick&apos;Em Coins</strong>
            <span className="tag tag-gold" title={majorCoin.nextHint}>
              🪙 Coin {majorCoin.tier} ({majorCoin.pct}%)
            </span>
            {(state.pickemMedals ?? []).length === 0 ? (
              <span className="muted" style={{ fontSize: 12 }}>{pickLang(lang, { fr: "Aucune médaille", en: "No medals", es: "Sin medallas", pt: "Sem medalhas", ru: "Нет медалей", de: "Keine Medaillen" })}</span>
            ) : (
              (state.pickemMedals ?? []).map((pm) => (
                <span key={pm.year} style={{ display: "inline-flex", alignItems: "center", gap: 5 }} title={`Major ${pm.year} — ${pm.medal}`}>
                  <PickemCoin year={pm.year} medal={pm.medal} size={28} />
                  <span className="tag tag-gold" style={{ fontSize: 10 }}>{pm.year}</span>
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* HLTV Top 20 Players of the Year (Era-Bounded) */}
      <HltvTop20Card
        year={top20Data.year}
        currentYear={state.year}
        startYear={startYear}
        effectiveTop20Year={effectiveTop20Year}
        playerRank={top20Data.playerRank}
        deltaToTop1={top20Data.deltaToTop1}
        entries={top20Data.entries}
        lang={lang}
        onSelectYear={setTop20Year}
      />

      {/* Main 2-column grid */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Left: Top 32 World Ranking (live or historical December archive) */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0 }}>{pickLang(lang, { fr: "Top 32 Mondial", en: "Global Top 32", es: "Top 32 Mundial", pt: "Top 32 Mundial", ru: "Мировой Топ-32", de: "Globale Top 32" })}</h3>
              <select
                className="select"
                style={{ padding: "3px 8px", fontSize: 11.5 }}
                value={rankingYear}
                onChange={(e) => setRankingYear(Number(e.target.value))}
                aria-label="Archive Year"
              >
                {Array.from({ length: Math.max(1, state.year - 2013 + 1) }, (_, idx) => state.year - idx).map((y) => (
                  <option key={y} value={y}>
                    {y === state.year
                      ? `${y} (${pickLang(lang, { fr: "Live", en: "Live", es: "En vivo", pt: "Ao vivo", ru: "Текущий", de: "Live" })})`
                      : `${y} (${pickLang(lang, { fr: "Déc. HLTV", en: "Dec. HLTV", es: "Dic. HLTV", pt: "Dez. HLTV", ru: "Дек. HLTV", de: "Dez. HLTV" })})`}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={`btn btn-sm ${capCrunchOnly && rankingYear === state.year ? "btn-primary" : ""}`}
                style={{ padding: "3px 8px", fontSize: 11 }}
                disabled={rankingYear !== state.year}
                onClick={() => setCapCrunchOnly((v) => !v)}
              >
                {pickLang(lang, {
                  fr: "💸 Cap Crunch",
                  en: "💸 Cap Crunch",
                  es: "💸 Cap Crunch",
                  pt: "💸 Cap Crunch",
                  ru: "💸 Кризис кэпа",
                  de: "💸 Cap Crunch"
                })}
              </button>
            </div>
            <span className="tag">T1: #1–15 • T2: #16–26 • T3: #27–32</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 540, overflowY: "auto", paddingRight: 2 }}>
            {displayedRankingTeams.length === 0 && (
              <div className="muted" style={{ fontSize: 12, padding: 8 }}>
                {pickLang(lang, {
                  fr: "Aucun club en Cap Crunch actuellement.",
                  en: "No clubs currently in Cap Crunch.",
                  es: "Ningún club en Cap Crunch ahora.",
                  pt: "Nenhum clube em Cap Crunch agora.",
                  ru: "Нет клубов в кризисе кэпа.",
                  de: "Derzeit kein Team im Cap Crunch."
                })}
              </div>
            )}
            {displayedRankingTeams.map((team) => {
              const displayRank = team.rank;
              const tierClass = team.tier === 1 ? "tag-gold" : team.tier === 2 ? "tag-ok" : "";
              return (
                <button
                  key={team.name}
                  type="button"
                  onClick={() => setSelectedTeam(team)}
                  className="row"
                  style={{
                    width: "100%",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "var(--text)",
                    borderColor: displayRank <= 3 ? "rgba(250, 204, 21, 0.32)" : "var(--border)"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        width: 28,
                        fontFamily: "var(--mono)",
                        fontWeight: 900,
                        fontSize: 12.5,
                        color: displayRank === 1 ? "var(--gold)" : displayRank <= 5 ? "var(--accent)" : "var(--muted)"
                      }}
                    >
                      #{displayRank}
                    </span>
                    <TeamLogo teamName={team.name} size={24} year={rankingYear} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>
                        {team.country} {team.name}{" "}
                        {team.streak >= 4 && <span title={pickLang(lang, { fr: `Série de ${team.streak} victoires`, en: `${team.streak}-win streak`, es: `Racha de ${team.streak} victorias`, pt: `Sequência de ${team.streak} vitórias`, ru: `Серия побед: ${team.streak}`, de: `${team.streak} Siege in Folge` })}>🔥</span>}
                      </div>
                      <div className="muted" style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                        <span>{team.short} • <strong style={{ color: "var(--text)" }}>{team.hltvPoints ?? 0} pts</strong></span>
                        {team.rankDelta !== 0 && (
                          <span style={{ color: team.rankDelta > 0 ? "var(--green)" : "var(--red)", fontFamily: "var(--mono)", fontWeight: 700, fontSize: 10 }}>
                            {team.rankDelta > 0 ? `▲+${team.rankDelta}` : `▼${team.rankDelta}`}
                          </span>
                        )}
                        {team.form.length > 0 && (
                          <span style={{ display: "inline-flex", gap: 2 }}>
                            {team.form.slice(0, 5).map((r, fi) => (
                              <span
                                key={fi}
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: 2,
                                  background: r === "W" ? "var(--green)" : "var(--red)"
                                }}
                                title={r === "W" ? pickLang(lang, { fr: "Victoire", en: "Win", es: "Victoria", pt: "Vitória", ru: "Победа", de: "Sieg" }) : pickLang(lang, { fr: "Défaite", en: "Loss", es: "Derrota", pt: "Derrota", ru: "Поражение", de: "Niederlage" })}
                              />
                            ))}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span className={`tag ${tierClass}`}>T{team.tier}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right column: HLTV Events Countdown + Betting + Simulated Matches + Mercato */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* HLTV-style EVENTS countdown widget */}
          <div className="card" style={{ padding: "12px 14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontFamily: "var(--mono)", fontSize: 10.5, fontWeight: 800, letterSpacing: "0.08em", color: "var(--muted)" }}>
                {pickLang(lang, { fr: "ÉVÉNEMENTS", en: "EVENTS", es: "EVENTOS", pt: "EVENTOS", ru: "СОБЫТИЯ", de: "EVENTS" })} • {state.year}
              </span>
              <span className="muted" style={{ fontSize: 10.5 }}>
                {pickLang(lang, { fr: "MàJ", en: "UPD", es: "ACT", pt: "ATZ", ru: "ОБН", de: "AKT" })} {state.day} {MONTH_SHORT[state.month]}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 1, borderRadius: 6, overflow: "hidden", border: "1px solid var(--border)" }}>
              {upcomingEvents.map((ev) => {
                const badge = ORGANIZER_BADGE[ev.organizer];
                return (
                  <div
                    key={`${ev.id}-${ev.year}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "8px 10px",
                      background: ev.isOngoing ? "rgba(250, 204, 21, 0.08)" : "var(--surface-2)",
                      borderBottom: "1px solid var(--border)"
                    }}
                  >
                    <span
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 4,
                        background: badge.bg,
                        color: badge.fg,
                        fontFamily: "var(--mono)",
                        fontSize: 9.5,
                        fontWeight: 900,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        border: "1px solid rgba(255,255,255,0.08)"
                      }}
                    >
                      {badge.short}
                    </span>
                    <div style={{ flex: 1, minWidth: 0, lineHeight: 1.25 }}>
                      <div style={{ fontWeight: 800, fontSize: 12.5, display: "flex", alignItems: "center", gap: 5, color: "var(--text)" }}>
                        <span>{ev.name}{ev.year !== state.year ? ` (${ev.year})` : ""}</span>
                        {ev.category === "major" && <span className="tag tag-gold" style={{ fontSize: 9 }}>MAJOR</span>}
                      </div>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {ev.isOngoing
                          ? pickLang(lang, { fr: "EN COURS", en: "LIVE", es: "EN VIVO", pt: "AO VIVO", ru: "ИДЁТ", de: "LIVE" })
                          : ev.daysUntil === 0
                            ? pickLang(lang, { fr: "Aujourd'hui", en: "Today", es: "Hoy", pt: "Hoje", ru: "Сегодня", de: "Heute" })
                            : ev.daysUntil === 1
                              ? pickLang(lang, { fr: "1 jour", en: "1 day", es: "1 día", pt: "1 dia", ru: "1 день", de: "1 Tag" })
                              : pickLang(lang, { fr: `${ev.daysUntil} jours`, en: `${ev.daysUntil} days`, es: `${ev.daysUntil} días`, pt: `${ev.daysUntil} dias`, ru: `${ev.daysUntil} дн.`, de: `${ev.daysUntil} Tage` })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: "100%", marginTop: 8, justifyContent: "center" }}
              onClick={() => { setCalendarYear(state.year); setShowFullCalendar(true); }}
            >
              {pickLang(lang, { fr: "Calendrier", en: "Event calendar", es: "Calendario", pt: "Calendário", ru: "Календарь", de: "Kalender" })} ({state.year})
            </button>
          </div>

          {/* Matchs à venir & Paris (Team A vs Team B) */}
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 6, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ margin: 0 }}>
                  {pickLang(lang, {
                    fr: "Matchs à venir & Paris",
                    en: "Upcoming Matches & Betting",
                    es: "Próximos partidos y apuestas",
                    pt: "Próximas partidas e apostas",
                    ru: "Ближайшие матчи и ставки",
                    de: "Nächste Matches & Wetten"
                  })}
                </h3>
                <div className="muted" style={{ fontSize: 11 }}>
                  {pickLang(lang, {
                    fr: `Cotes calculées depuis les points HLTV live • ${hltvQuota.bets}/${MAX_MONTHLY_BETS} paris ce mois`,
                    en: `Odds from live HLTV points • ${hltvQuota.bets}/${MAX_MONTHLY_BETS} bets this month`,
                    es: `Cuotas según puntos HLTV en vivo • ${hltvQuota.bets}/${MAX_MONTHLY_BETS} apuestas`,
                    pt: `Odds por pontos HLTV ao vivo • ${hltvQuota.bets}/${MAX_MONTHLY_BETS} apostas`,
                    ru: `Кэфы по живым очкам HLTV • ${hltvQuota.bets}/${MAX_MONTHLY_BETS} ставок`,
                    de: `Quoten aus Live-HLTV-Punkten • ${hltvQuota.bets}/${MAX_MONTHLY_BETS} Wetten`
                  })}
                </div>
              </div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                {BET_STAKES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={st > maxBetStake}
                    className={`btn btn-sm ${betStake === st ? "btn-primary" : ""}`}
                    style={{ padding: "2px 7px", fontSize: 11 }}
                    onClick={() => setBetStake(st)}
                    title={st > maxBetStake ? `Plafond bankroll : ${formatMoney(maxBetStake, lang)}` : `Miser ${st} $`}
                  >
                    {st} $
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {fixtures.map((fx) => {
                const tA = teamByName.get(fx.teamA);
                const tB = teamByName.get(fx.teamB);
                if (!tA || !tB) return null;
                const { oddsA, oddsB } = calcMatchOdds(tA.hltvPoints ?? 100, tB.hltvPoints ?? 100);
                const canBet = state.money >= betStake && hltvQuota.bets < MAX_MONTHLY_BETS;
                return (
                  <div key={fx.id} className="schedule-box" style={{ marginBottom: 0, padding: "9px 10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10.5, marginBottom: 6 }}>
                      <span className="muted">{fx.event}</span>
                      <span className="tag" style={{ fontSize: 9.5 }}>{fx.bo}</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 6, alignItems: "center" }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={!canBet}
                        onClick={() => handleFixtureBet(fx, tA.name)}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, padding: "6px 8px" }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                          <TeamLogo teamName={tA.name} size={18} year={state.year} />
                          <span style={{ fontWeight: 800, fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            #{tA.rank} {tA.short}
                          </span>
                        </span>
                        <span style={{ color: "var(--gold)", fontFamily: "var(--mono)", fontWeight: 800, fontSize: 11 }}>x{oddsA.toFixed(2)}</span>
                      </button>
                      <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 10, fontWeight: 800 }}>VS</span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={!canBet}
                        onClick={() => handleFixtureBet(fx, tB.name)}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, padding: "6px 8px" }}
                      >
                        <span style={{ color: "var(--gold)", fontFamily: "var(--mono)", fontWeight: 800, fontSize: 11 }}>x{oddsB.toFixed(2)}</span>
                        <span style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                          <span style={{ fontWeight: 800, fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {tB.short} #{tB.rank}
                          </span>
                          <TeamLogo teamName={tB.name} size={18} year={state.year} />
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {resolvedBets.length > 0 && (
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 5 }}>
                {resolvedBets.slice(0, 6).map((b) => (
                  <span key={b.id} className={`tag ${b.won ? "tag-ok" : "tag-ko"}`} style={{ fontSize: 10.5 }}>
                    {b.pick} ({b.score}) x{b.odds.toFixed(2)} {b.won ? `+${formatMoney(b.delta, lang)}` : formatMoney(b.delta, lang)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Simulated Pro Matches Feed */}
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8, flexWrap: "wrap" }}>
              <h3>{pickLang(lang, { fr: "Matchs Pro Simulés", en: "Simulated Pro Matches", es: "Partidos Pro Simulados", pt: "Partidas Pro Simuladas", ru: "Симулированные матчи", de: "Simulierte Pro-Matches" })}</h3>
              <button className="btn btn-sm" disabled={hltvQuota.sims >= MAX_MONTHLY_SIMS} onClick={handleSimulateMatch}>
                🎲 {pickLang(lang, { fr: "Simuler", en: "Simulate", es: "Simular", pt: "Simular", ru: "Симул.", de: "Simulieren" })} ({hltvQuota.sims}/{MAX_MONTHLY_SIMS})
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 7, maxHeight: 240, overflowY: "auto" }}>
              {matches.map((m) => {
                const aWon = m.scoreA > m.scoreB;
                return (
                  <div
                    key={m.id}
                    className="row"
                    style={{ borderColor: m.isLiveBet ? "rgba(229, 155, 44, 0.45)" : "var(--border)" }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, minWidth: 180 }}>
                      <TeamLogo teamName={m.teamA} size={20} year={state.year} />
                      <span style={{ fontWeight: aWon ? 800 : 600, fontSize: 12.5 }}>{m.teamA}</span>
                      <span className="pill" style={{ padding: "2px 7px", fontSize: 11.5 }}>
                        <span style={{ color: aWon ? "var(--green)" : "var(--muted)" }}>{m.scoreA}</span>
                        {" : "}
                        <span style={{ color: !aWon ? "var(--green)" : "var(--muted)" }}>{m.scoreB}</span>
                      </span>
                      <span style={{ fontWeight: !aWon ? 800 : 600, fontSize: 12.5 }}>{m.teamB}</span>
                      <TeamLogo teamName={m.teamB} size={20} year={state.year} />
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span className="tag">{m.map}</span>
                      <span className="tag tag-gold">MVP {m.mvp}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mercato / Transfers Feed */}
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ margin: 0 }}>
                  {pickLang(lang, {
                    fr: `Mercato & Transferts (${state.year})`,
                    en: `Transfers & Rumors (${state.year})`,
                    es: `Mercato y Fichajes (${state.year})`,
                    pt: `Mercato e Transferências (${state.year})`,
                    ru: `Трансферы и слухи (${state.year})`,
                    de: `Transfers & Gerüchte (${state.year})`
                  })}
                </h3>
                <div className="muted" style={{ fontSize: 11 }}>
                  {pickLang(lang, {
                    fr: "Vrais transferts officiels de la sauvegarde + rumeurs non confirmées sans doublon.",
                    en: "Real confirmed moves from your save + deduplicated unconfirmed rumors.",
                    es: "Fichajes reales de tu partida + rumores sin duplicados.",
                    pt: "Transferências reais da partida + rumores sem duplicatas.",
                    ru: "Реальные сделки сохранения + слухи без дублей.",
                    de: "Echte Deals deines Spielstands + Gerüchte ohne Duplikate."
                  })}
                </div>
              </div>
              <button type="button" className="btn btn-sm" onClick={simulateMercatoTick}>
                {pickLang(lang, {
                  fr: "Actualiser rumeurs",
                  en: "Refresh rumors",
                  es: "Actualizar rumores",
                  pt: "Atualizar rumores",
                  ru: "Обновить слухи",
                  de: "Gerüchte aktualisieren"
                })}
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 7, maxHeight: 340, overflowY: "auto" }}>
              {mercato.map((tr) => {
                const tagClass =
                  tr.tag === "OFFICIEL" ? "tag-ok" : tr.tag === "PRÊT" ? "tag-gold" : tr.tag === "TRIAL" ? "" : "tag-gold";
                return (
                  <div key={tr.id} className="schedule-box" style={{ marginBottom: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 13 }}>
                        {tr.player === state.name && <span className="tag tag-gold" style={{ marginRight: 6, fontSize: 9.5 }}>{pickLang(lang, { fr: "TOI", en: "YOU", es: "TÚ", pt: "VC", ru: "ВЫ", de: "DU" })}</span>}
                        {tr.isReal && tr.tag === "OFFICIEL" ? tr.to : `${tr.player} : ${tr.from} → ${tr.to}`}
                      </strong>
                      <span className={`tag ${tagClass}`}>{tr.tag}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>{tr.note}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Pro Players Grid */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <div>
            <h3>{pickLang(lang, { fr: "Joueurs Pros & Légendes HLTV", en: "HLTV Pro Players & Legends", es: "Pros y Leyendas HLTV", pt: "Pros e Lendas HLTV", ru: "Про-игроки и легенды HLTV", de: "HLTV-Profis & Legenden" })}</h3>
            <div className="muted">{pickLang(lang, { fr: "Portraits studio, étoiles et valeur marchande estimée.", en: "Studio portraits, star ratings, and estimated market value.", es: "Retratos, estrellas y valor estimado.", pt: "Retratos, estrelas e valor estimado.", ru: "Портреты, звёзды и оценка стоимости.", de: "Porträts, Sterne & Marktwert." })}</div>
          </div>
          <button
            className={`btn btn-sm ${onlyCurrentEra ? "btn-primary" : ""}`}
            onClick={() => setOnlyCurrentEra((v) => !v)}
          >
            {onlyCurrentEra ? `${pickLang(lang, { fr: "Filtre : Ère", en: "Filter: Era", es: "Filtro: Era", pt: "Filtro: Era", ru: "Фильтр: Эра", de: "Filter: Ära" })} ${state.year} ✓` : `${pickLang(lang, { fr: "Tous les pros", en: "All pros", es: "Todos los pros", pt: "Todos os pros", ru: "Все про", de: "Alle Profis" })} (${PRO_PLAYERS.filter(isRealHltvPro).length})`}
          </button>
        </div>

        <div className="grid-auto">
          {detailedPros.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPlayer(p)}
              className="schedule-box"
              style={{
                marginBottom: 0,
                display: "flex",
                alignItems: "center",
                gap: 12,
                textAlign: "left",
                cursor: "pointer",
                color: "var(--text)",
                width: "100%"
              }}
            >
              <ProPortrait name={p.name} flag={p.flag} rating={p.rating} size={56} teamName={p.team} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "space-between" }}>
                  <strong style={{ fontSize: 14 }}>
                    {p.flag} {p.name}
                  </strong>
                  <span className="tag">{p.role}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3 }}>
                  <TeamLogo teamName={p.team} size={16} year={state.year} />
                  <span className="muted" style={{ fontSize: 12 }}>{p.team}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, fontSize: 12 }}>
                  <span style={{ letterSpacing: 1 }}>
                    {(() => {
                      const sp = splitStars(p.stars);
                      return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                    })()}
                  </span>
                  <span style={{ fontFamily: "var(--mono)", fontWeight: 700, color: "var(--green)" }}>
                    {formatMoney(p.marketValue, lang)}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Qualification Major (VRS / RMR / Classic GSL) */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
          <div>
            <h3 style={{ margin: 0 }}>🌍 {pickLang(lang, { fr: `Qualification Major ${state.year}`, en: `Major Qualification ${state.year}`, es: `Clasificación Major ${state.year}`, pt: `Classificação Major ${state.year}`, ru: `Квалификация Major ${state.year}`, de: `Major-Qualifikation ${state.year}` })} — {majorInvites.format.label}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Seeding calculé en direct depuis les points HLTV / VRS • Roster Lock 3/5 • ", en: "Live seeding from HLTV / VRS points (non-academy only) • Roster Lock 3/5 • ", es: "Seeding en vivo HLTV / VRS • Roster Lock 3/5 • ", pt: "Seeding ao vivo HLTV / VRS • Roster Lock 3/5 • ", ru: "Посев по очкам HLTV / VRS • Roster Lock 3/5 • ", de: "Live-Seeding nach HLTV / VRS • Roster Lock 3/5 • " })}
              EU: <strong>{majorInvites.regionalCounts.EU}</strong> •{" "}
              Americas: <strong>{majorInvites.regionalCounts.Americas}</strong> •{" "}
              APAC: <strong>{majorInvites.regionalCounts.APAC}</strong>
            </div>
          </div>
          {state.contract && (
            <span className={`tag ${playerMajorEntry.qualified ? "tag-gold" : ""}`}>
              {pickLang(lang, { fr: "TOI", en: "YOU", es: "TÚ", pt: "VC", ru: "ВЫ", de: "DU" })}: {playerMajorEntry.poolLabel}
            </span>
          )}
        </div>
        <div className="grid-auto" style={{ alignItems: "start" }}>
          {majorInvites.pools.map((pool) => (
            <div key={pool.id} className="schedule-box" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <strong style={{ fontSize: 12.5 }}>{pool.label}</strong>
                <span className="tag">{pool.teams.length} {pickLang(lang, { fr: "éq.", en: "teams", es: "eq.", pt: "times", ru: "ком.", de: "Teams" })}</span>
              </div>
              <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>{pool.note}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {pool.teams.map((tm) => {
                  const isMine = state.contract?.teamName === tm.name;
                  return (
                    <div
                      key={tm.name}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                        padding: "3px 6px",
                        borderRadius: 5,
                        background: isMine ? "var(--accent-soft)" : "rgba(255,255,255,0.02)",
                        border: isMine ? "1px solid var(--gold)" : "1px solid transparent",
                        fontSize: 11.5
                      }}
                    >
                      <span style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                        <span className="muted" style={{ fontFamily: "var(--mono)", width: 22 }}>#{tm.rank}</span>
                        <TeamLogo teamName={tm.name} size={14} year={state.year} />
                        <strong style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {tm.name}
                        </strong>
                      </span>
                      <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 10.5, flexShrink: 0 }}>
                        {tm.hltvPoints} pts
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Archives des Bans & Scandales (Zero-Spoiler Temporal Bounding) */}
      {archivedBans.length > 0 && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
            <div>
              <h3 style={{ margin: 0 }}>🚨 {pickLang(lang, { fr: `Archives des Bans & Scandales (≤ ${state.year})`, en: `Bans & Scandals Archive (≤ ${state.year})`, es: `Archivo de Bans y Escándalos (≤ ${state.year})`, pt: `Arquivo de Bans e Escândalos (≤ ${state.year})`, ru: `Архив банов и скандалов (≤ ${state.year})`, de: `Bann- & Skandal-Archiv (≤ ${state.year})` })}</h3>
              <div className="muted" style={{ fontSize: 12 }}>{pickLang(lang, { fr: "Sanctions historiques VAC, Match-Fixing, LAN Cheat & Coach Bug (zéro spoiler avant la date du ban).", en: "Historical VAC, match-fixing, LAN cheat & coach bug sanctions (zero spoilers).", es: "Sanciones históricas (sin spoilers).", pt: "Sanções históricas (sem spoilers).", ru: "Исторические санкции (без спойлеров).", de: "Historische Sperren (ohne Spoiler)." })}</div>
            </div>
            <span className="tag tag-ko">{archivedBans.length} sanctions</span>
          </div>
          <div className="grid-auto">
            {archivedBans.map((bp) => {
              const status = getProBanStatus(bp, state.year, state.month);
              const isRehab = status === "rehabilitated";
              return (
                <div
                  key={bp.id}
                  className="schedule-box"
                  style={{ marginBottom: 0, display: "flex", gap: 10, alignItems: "flex-start" }}
                >
                  <ProPortrait name={bp.name} flag={bp.flag} rating={1.0} size={42} teamName={bp.team} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                      <strong>{bp.flag} {bp.name}</strong>
                      <span className="tag tag-ko" style={{ fontSize: 9.5 }}>{getBanTypeLabel(bp.banType)}</span>
                      <span className={`tag ${isRehab ? "tag-ok" : "tag-gold"}`} style={{ fontSize: 9.5 }}>
                        {status === "scandal_now" ? "BREAKING" : isRehab ? pickLang(lang, { fr: "ÉLIGIBLE", en: "ELIGIBLE", es: "ELEGIBLE", pt: "ELEGÍVEL", ru: "ДОПУЩЕН", de: "FREIGEGEBEN" }) : pickLang(lang, { fr: "BANNI", en: "BANNED", es: "BANEADO", pt: "BANIDO", ru: "БАН", de: "GESPERRT" })}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 2, fontSize: 11.5 }}>
                      <TeamLogo teamName={bp.team} size={14} year={bp.banYear} />
                      <span className="muted">{bp.team} • {bp.banMonth + 1}/{bp.banYear} • {bp.duration}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>{bp.summary}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Musée des Équipes Disparues / Rebrandées */}
      <HltvDefunctMuseumCard year={state.year} defunctOrgs={defunctOrgs} lang={lang} />

      {/* Full Year Event Calendar Modal */}
      {showFullCalendar && (
        <HltvCalendarModal
          year={activeCalendarYear}
          events={fullYearEvents}
          monthShort={MONTH_SHORT}
          lang={lang}
          onClose={() => { setShowFullCalendar(false); setCalendarYear(null); }}
        />
      )}

      {/* Team Detail Modal */}
      {selectedTeam && (
        <div
          className="modal-bg"
          onClick={() => setSelectedTeam(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedTeam.name}
        >
          <div className="card modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <TeamLogo teamName={selectedTeam.name} size={52} year={state.year} />
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span className="tag tag-gold">#{selectedTeam.rank} HLTV</span>
                    <span className={`tag ${selectedTeam.tier === 1 ? "tag-ok" : ""}`}>Tier {selectedTeam.tier}</span>
                    <span className="tag">{selectedTeam.hltvPoints ?? 0} pts HLTV</span>
                    {(() => {
                      const capSnap = getTeamCapSnapshot(state, selectedTeam.name);
                      return (
                        <span className={`tag ${capSnap.capStatus === "crunch" ? "tag-ko" : capSnap.capStatus === "luxury" ? "tag-gold" : "tag-ok"}`}>
                          {pickLang(lang, {
                            fr: `Cap : ${capSnap.capUsagePct}%`,
                            en: `Cap: ${capSnap.capUsagePct}%`,
                            es: `Cap: ${capSnap.capUsagePct}%`,
                            pt: `Cap: ${capSnap.capUsagePct}%`,
                            ru: `Кэп: ${capSnap.capUsagePct}%`,
                            de: `Cap: ${capSnap.capUsagePct}%`
                          })}
                        </span>
                      );
                    })()}
                    {(() => {
                      const nemNames = (state.nemesisNames ?? []).map((n) => n.toLowerCase());
                      const seedNames = (getTeamRosterForYear(selectedTeam.name, state.year) ?? []).map((p) => p.name.toLowerCase());
                      const liveNames = (liveWorld.rosters[selectedTeam.name] ?? []).map((p) => p.name.toLowerCase());
                      const activeNames = liveNames.length > 0 ? liveNames : seedNames;
                      const hasNemesis = nemNames.some((n) => activeNames.includes(n));
                      return hasNemesis ? (
                        <span className="tag" style={{ background: "rgba(239,68,68,0.18)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.45)" }}>
                          ⚔️ {pickLang(lang, { fr: "Rivalité Active", en: "Active Rivalry", es: "Rivalidad Activa", pt: "Rivalidade Ativa", ru: "Активное соперничество", de: "Aktive Rivalität" })}
                        </span>
                      ) : null;
                    })()}
                  </div>
                  <h2 style={{ marginTop: 4 }}>
                    {selectedTeam.country} {selectedTeam.name}
                  </h2>
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => setSelectedTeam(null)}>✕</button>
            </div>

            <h3 style={{ marginBottom: 8 }}>{pickLang(lang, { fr: `Roster actif (${state.year})`, en: `Active Roster (${state.year})`, es: `Plantilla activa (${state.year})`, pt: `Elenco ativo (${state.year})`, ru: `Активный состав (${state.year})`, de: `Aktives Roster (${state.year})` })}</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(() => {
                const seedRoster = getTeamRosterForYear(selectedTeam.name, state.year) ?? [];
                const seedNames = new Set(seedRoster.map((s) => s.name));
                const liveRoster = liveWorld.rosters[selectedTeam.name];
                const players: Array<DetailedPlayer & { transferred?: boolean }> =
                  liveRoster && liveRoster.length >= 5
                    ? liveRoster.map((p, idx) => {
                        const rating = Number(p.rating.toFixed(2));
                        const stars = getPlayerStars(rating);
                        const transferred = seedNames.size > 0 && !seedNames.has(p.name);
                        return {
                          id: `${selectedTeam.short.toLowerCase()}-live-${idx}-${p.name.toLowerCase()}`,
                          name: p.name,
                          team: selectedTeam.name,
                          flag: p.flag,
                          role: p.role,
                          rating,
                          adr: clamp(Math.round(rating * 66), 56, 96),
                          kast: Number(clamp(64 + (rating - 0.85) * 24, 61, 80).toFixed(1)),
                          kd: Number(Math.max(0.8, rating + (p.role === "AWPer" ? 0.08 : -0.02)).toFixed(2)),
                          stars,
                          marketValue: getMarketValueByStars(stars),
                          transferred
                        };
                      })
                    : getTeamRoster(selectedTeam, state.year);
                return players;
              })().map((rp) => (
                <button
                  key={rp.id}
                  type="button"
                  className="row"
                  style={{ width: "100%", textAlign: "left", cursor: "pointer", color: "var(--text)" }}
                  onClick={() => setSelectedPlayer(rp)}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <ProPortrait name={rp.name} flag={rp.flag} rating={rp.rating} size={42} teamName={rp.team} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13.5, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                        <span>{rp.flag} {rp.name}</span>
                        <span className="tag">{rp.role}</span>
                        {rp.name.startsWith("Academy ") && <span className="tag" style={{ fontSize: 9.5, background: "rgba(56,189,248,0.16)", color: "#7dd3fc" }}>ACAD</span>}
                        {rp.transferred && <span className="tag tag-gold" style={{ fontSize: 9.5 }}>Transfert</span>}
                      </div>
                      <div style={{ fontSize: 11.5 }}>
                        {(() => {
                          const sp = splitStars(rp.stars);
                          return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                        })()} • <span className="muted">{formatMoney(rp.marketValue, lang)}</span>
                      </div>
                    </div>
                  </div>
                  <span className="pill">Rating {rp.rating.toFixed(2)}</span>
                </button>
              ))}
            </div>

            {(() => {
              const histTrophies = getTeamTrophiesForYear(selectedTeam.name, state.year);
              const simTrophies = liveWorld.simulatedTrophies.filter((t) => t.winnerTeam === selectedTeam.name);
              const allTrophies = [
                ...histTrophies.map((t) => ({ ...t, sim: false })),
                ...simTrophies.map((t) => ({ year: t.year, event: t.event, kind: t.kind, sim: true }))
              ];
              return (
                <div className="schedule-box" style={{ marginTop: 14, marginBottom: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <strong style={{ fontSize: 12.5 }}>🏆 {pickLang(lang, { fr: `Trophées de l'équipe (≤ ${state.year})`, en: `Team Trophies (≤ ${state.year})`, es: `Trofeos del equipo (≤ ${state.year})`, pt: `Troféus do time (≤ ${state.year})`, ru: `Трофеи команды (≤ ${state.year})`, de: `Team-Trophäen (≤ ${state.year})` })}</strong>
                    <span className="tag tag-gold">{allTrophies.length} 🏆</span>
                  </div>
                  {allTrophies.length === 0 ? (
                    <div className="muted" style={{ fontSize: 12 }}>{pickLang(lang, { fr: `Aucun trophée majeur recensé jusqu'à ${state.year}.`, en: `No major trophies recorded through ${state.year}.`, es: `Sin trofeos mayores hasta ${state.year}.`, pt: `Sem troféus principais até ${state.year}.`, ru: `Крупных трофеев до ${state.year} нет.`, de: `Keine großen Titel bis ${state.year}.` })}</div>
                  ) : (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {allTrophies.map((tr, ti) => (
                        <div
                          key={`${tr.year}-${tr.event}-${ti}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "3px 7px 3px 4px",
                            borderRadius: 6,
                            border: tr.sim ? "1px solid var(--gold)" : "1px solid var(--border)",
                            background: "rgba(255,255,255,0.03)",
                            fontSize: 11
                          }}
                          title={`${tr.year} • ${tr.event}${tr.sim ? ` (${pickLang(lang, { fr: "Simulé", en: "Simulated", es: "Simulado", pt: "Simulado", ru: "Сим.", de: "Sim." })})` : ""}`}
                        >
                          <TrophySprite kind={tr.kind} size={20} label={tr.event} />
                          <span><strong>{tr.year}</strong> {tr.event}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {(() => {
              const outLoans = (state.activeLoans ?? []).filter((l) => l.fromTeam === selectedTeam.name);
              const inLoans = (state.activeLoans ?? []).filter((l) => l.toTeam === selectedTeam.name);
              const pendingOpt =
                state.pendingLoanBuyOption &&
                (state.pendingLoanBuyOption.fromTeam === selectedTeam.name || state.pendingLoanBuyOption.toTeam === selectedTeam.name)
                  ? state.pendingLoanBuyOption
                  : null;
              if (outLoans.length === 0 && inLoans.length === 0 && !pendingOpt) return null;
              return (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                  <div className="muted" style={{ fontSize: 11, textTransform: "uppercase", marginBottom: 6 }}>
                    {pickLang(lang, {
                      fr: `📤📥 Prêts actifs (${selectedTeam.name})`,
                      en: `📤📥 Active loans (${selectedTeam.name})`,
                      es: `📤📥 Préstamos activos (${selectedTeam.name})`,
                      pt: `📤📥 Empréstimos ativos (${selectedTeam.name})`,
                      ru: `📤📥 Активные аренды (${selectedTeam.name})`,
                      de: `📤📥 Aktive Leihen (${selectedTeam.name})`
                    })}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {outLoans.map((l) => (
                      <div key={`out-${l.playerName}`} style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>
                        📤 <strong>{l.playerName}</strong> → {l.toTeam} ({l.monthsLeft}m{l.buyOptionPrice ? ` • Option ${formatMoney(l.buyOptionPrice, lang)}` : ""})
                      </div>
                    ))}
                    {inLoans.map((l) => (
                      <div key={`in-${l.playerName}`} style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>
                        📥 <strong>{l.playerName}</strong> ← {l.fromTeam} ({l.monthsLeft}m{l.buyOptionPrice ? ` • Option ${formatMoney(l.buyOptionPrice, lang)}` : ""})
                      </div>
                    ))}
                    {pendingOpt && (
                      <div style={{ fontSize: 11.5, color: "var(--gold)", overflowWrap: "anywhere" }}>
                        💰 <strong>{pendingOpt.playerName}</strong> ({pendingOpt.fromTeam} → {pendingOpt.toTeam}, {formatMoney(pendingOpt.price, lang)})
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {(() => {
              const escaped = selectedTeam.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              const teamRe = new RegExp(`\\b${escaped}\\b`, "i");
              const teamMoves = (state.mercatoHistory ?? []).filter((m) => teamRe.test(m.summary)).slice(0, 4);
              if (teamMoves.length === 0) return null;
              return (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                  <div className="muted" style={{ fontSize: 11, textTransform: "uppercase", marginBottom: 6 }}>
                    🔄 {pickLang(lang, { fr: "Transferts récents", en: "Recent transfers", es: "Fichajes recientes", pt: "Transferências recentes", ru: "Недавние трансферы", de: "Letzte Transfers" })} ({selectedTeam.name})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {teamMoves.map((mv) => (
                      <div key={mv.id} style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>
                        <strong>[{mv.year}]</strong> {mv.summary}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button className="btn" onClick={() => setSelectedTeam(null)}>{pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}</button>
            </div>
          </div>
        </div>
      )}

      {/* Player Detail Modal */}
      {selectedPlayer && ((player) => {
        const eraState = resolvePlayerEraState(player.name, player.team, state.year, isAltHistory);
        const snap = eraState.snapshot;
        const mvpItems = [
          ...snap.majors.filter((m) => m.mvp).map((m) => ({ year: m.year, event: m.event })),
          ...snap.bigEvents.filter((e) => e.mvp).map((e) => ({ year: e.year, event: e.event }))
        ];
        return (
        <div
          className="modal-bg"
          style={{ zIndex: 110 }}
          onClick={() => setSelectedPlayer(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Profil ${player.name}`}
        >
          <div className="card modal-box" style={{ maxWidth: 500, maxHeight: "88vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <ProPortrait
                  name={player.name}
                  flag={player.flag}
                  rating={player.rating}
                  size={84}
                  teamName={eraState.displayTeam}
                />
                <div>
                  <h2 style={{ fontSize: 22 }}>
                    {player.flag} {player.name}
                  </h2>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                    <TeamLogo teamName={eraState.displayTeam} size={18} year={state.year} />
                    <span className="muted">{eraState.displayTeam}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                    <span className="tag">{player.role}</span>
                    {eraState.hasOfficialJersey && <span className="tag tag-ok">{pickLang(lang, { fr: "Maillot officiel", en: "Official jersey", es: "Camiseta oficial", pt: "Camisa oficial", ru: "Офиц. джерси", de: "Offiz. Trikot" })}</span>}
                    <span className={`tag ${eraState.retired ? "tag-ko" : "tag-ok"}`}>
                      {eraState.retired ? pickLang(lang, { fr: "Retraité", en: "Retired", es: "Retirado", pt: "Aposentado", ru: "На пенсии", de: "Im Ruhestand" }) : pickLang(lang, { fr: "Actif", en: "Active", es: "Activo", pt: "Ativo", ru: "Активен", de: "Aktiv" })}
                    </span>
                    {player.eraStart && player.eraEnd && (
                      <span className="tag">{player.eraStart}–{player.eraEnd}</span>
                    )}
                  </div>
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => setSelectedPlayer(null)}>✕</button>
            </div>

            <div className="row" style={{ marginTop: 14 }}>
              <div>
                <div className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Étoiles HLTV", en: "HLTV Stars", es: "Estrellas HLTV", pt: "Estrelas HLTV", ru: "Звёзды HLTV", de: "HLTV-Sterne" })}</div>
                <div style={{ fontSize: 16, letterSpacing: 1.5 }}>
                  {(() => {
                    const sp = splitStars(player.stars);
                    return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                  })()}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="muted" style={{ fontSize: 11 }}>Valeur marchande</div>
                <div style={{ fontFamily: "var(--mono)", fontWeight: 900, fontSize: 16, color: "var(--green)" }}>
                  {formatMoney(player.marketValue, lang)}
                </div>
              </div>
            </div>

            <div className="grid-2" style={{ marginTop: 12 }}>
              <div className="schedule-box" style={{ marginBottom: 0 }}>
                <div className="muted" style={{ fontSize: 11 }}>Rating 2.1</div>
                <div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 900, color: player.rating >= 1.2 ? "var(--gold)" : "var(--green)" }}>
                  {player.rating.toFixed(2)}
                </div>
              </div>
              <div className="schedule-box pm" style={{ marginBottom: 0 }}>
                <div className="muted" style={{ fontSize: 11 }}>ADR</div>
                <div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 900 }}>
                  {player.adr}
                </div>
              </div>
              <div className="schedule-box ev" style={{ marginBottom: 0 }}>
                <div className="muted" style={{ fontSize: 11 }}>KAST</div>
                <div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 900 }}>
                  {player.kast}%
                </div>
              </div>
              <div className="schedule-box" style={{ marginBottom: 0 }}>
                <div className="muted" style={{ fontSize: 11 }}>K/D Ratio</div>
                <div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 900 }}>
                  {player.kd.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Pixel Art HLTV Trophy Shelf (era-bounded, never spoils future years) */}
            <div className="schedule-box" style={{ marginTop: 12, marginBottom: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 12.5 }}>🏆 {pickLang(lang, { fr: `Trophies & Medals — arrêtés à ${state.year}`, en: `Trophies & Medals — through ${state.year}`, es: `Trofeos y Medallas — hasta ${state.year}`, pt: `Troféus e Medalhas — até ${state.year}`, ru: `Трофеи и медали — до ${state.year}`, de: `Trophäen & Medaillen — bis ${state.year}` })}</strong>
                {isAltHistory && <span className="tag">{pickLang(lang, { fr: "Histoire alternative", en: "Alt. History", es: "Historia alt.", pt: "História alt.", ru: "Альт. история", de: "Alt. Geschichte" })}</span>}
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                <span className="tag tag-gold">Majors : {snap.majors.length}</span>
                <span className="tag">Big Events : {snap.bigEvents.length}</span>
                <span className="tag">MVPs : {snap.mvps}</span>
                <span className="tag">Top 20 : {snap.top20.length}×</span>
                {snap.hltvAwards.length > 0 && <span className="tag tag-ok">Awards : {snap.hltvAwards.length}</span>}
              </div>

              {/* Majors */}
              {snap.majors.length > 0 && (
                <div style={{ marginBottom: 8 }}>
                  <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Majors</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {snap.majors.map((m) => (
                      <TrophySprite
                        key={`maj-${m.year}-${m.event}`}
                        kind="major"
                        size={26}
                        label={`${m.year} • ${m.event}${m.mvp ? " (MVP)" : ""}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Big Events / S-Tier LANs */}
              {snap.bigEvents.length > 0 && (
                <div style={{ marginBottom: 8 }}>
                  <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Big Events / LAN</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {snap.bigEvents.map((e) => (
                      <TrophySprite
                        key={`lan-${e.year}-${e.event}`}
                        kind="lan"
                        size={22}
                        label={`${e.year} • ${e.event}${e.mvp ? " (MVP)" : ""}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* MVP Medals */}
              {mvpItems.length > 0 && (
                <div style={{ marginBottom: 8 }}>
                  <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>HLTV MVP Medals</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {mvpItems.map((m) => (
                      <TrophySprite
                        key={`mvp-${m.year}-${m.event}`}
                        kind="mvp"
                        size={22}
                        label={`MVP • ${m.year} ${m.event}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Top 20 HLTV Plaques */}
              {snap.top20.length > 0 && (
                <div style={{ marginBottom: 8 }}>
                  <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Top 20 HLTV</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {snap.top20.map((t) => {
                      const tier = t.rank === 1 ? "gold" : t.rank <= 5 ? "silver" : "bronze";
                      return (
                        <div key={`t20-${t.year}`} style={{ display: "inline-flex", alignItems: "center", gap: 4, paddingRight: 6, borderRadius: 6, border: "1px solid var(--border)", background: "rgba(255,255,255,0.02)" }} title={`HLTV Top 20 • ${t.year} (#${t.rank})`}>
                          <TrophySprite kind="top20" tier={tier} size={20} label={`HLTV #${t.rank} (${t.year})`} />
                          <span style={{ fontSize: 10.5, fontFamily: "var(--mono)", fontWeight: 700 }}>#{t.rank} <span className="muted">{t.year}</span></span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* HLTV Panel Awards */}
              {snap.hltvAwards.length > 0 && (
                <div style={{ marginBottom: 8 }}>
                  <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>HLTV Panel Awards</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {snap.hltvAwards.map((aw) => (
                      <div key={`aw-${aw.year}-${aw.label}`} style={{ display: "inline-flex", alignItems: "center", gap: 4, paddingRight: 7, borderRadius: 6, border: "1px solid var(--border)", background: "rgba(255,255,255,0.02)" }} title={`${aw.year} • ${aw.label}`}>
                        <TrophySprite kind="award" size={20} label={`${aw.year} • ${aw.label}`} />
                        <span style={{ fontSize: 10.5, fontWeight: 700 }}>{aw.year} {aw.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Team timeline */}
              {snap.timeline.length > 0 && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 3 }}>
                  {snap.timeline.map((seg) => (
                    <div key={`${seg.years}-${seg.team}`} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5 }}>
                      <span className="muted" style={{ fontFamily: "var(--mono)", minWidth: 74 }}>{seg.years}</span>
                      <TeamLogo teamName={seg.team} size={14} year={state.year} />
                      <strong>{seg.team}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button className="btn btn-primary" onClick={() => setSelectedPlayer(null)}>{pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}</button>
            </div>
          </div>
        </div>
        );
      })(selectedPlayer)}
      {/* HLTV Fantasy League */}
      <div className="card" style={{ marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>🏅 {pickLang(lang, { fr: "HLTV Fantasy League (Budget 1 000 000 $)", en: "HLTV Fantasy League ($1,000,000 Budget)", es: "HLTV Fantasy League ($1,000,000)", pt: "HLTV Fantasy League ($1,000,000)", ru: "HLTV Fantasy League ($1,000,000)", de: "HLTV Fantasy League ($1,000,000)" })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: `Auto-draft 5 pros de l'ère ${state.year} et joue le classement Fantasy du mois.`, en: `Auto-draft 5 ${state.year} era pros and compete on the monthly Fantasy ladder.`, es: `Auto-draft de 5 pros de ${state.year}.`, pt: `Auto-draft de 5 pros de ${state.year}.`, ru: `Автодрафт 5 про-игроков ${state.year}.`, de: `Auto-Draft von 5 Profis (${state.year}).` })}
            </div>
          </div>
          {!state.fantasyTeam || state.fantasyTeam.eventKey !== `${state.year}-${String(state.month + 1).padStart(2, "0")}` ? (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const market = getFantasyMarket(state).sort((a, b) => a.cost - b.cost);
                const pick: FantasyProOption[] = [];
                let budget = FANTASY_BUDGET;
                for (const p of market) {
                  if (pick.length < 5 && p.cost <= budget) {
                    pick.push(p);
                    budget -= p.cost;
                  }
                }
                const res = submitFantasyRoster(state, pick, pick[0]?.name ?? "");
                if (!res.ok) { notify(res.reason ?? "Error"); return; }
                onUpdate(res.next, pickLang(lang, { fr: "🏅 Équipe HLTV Fantasy validée !", en: "🏅 HLTV Fantasy roster locked!", es: "🏅 ¡Equipo HLTV Fantasy confirmado!", pt: "🏅 Time HLTV Fantasy confirmado!", ru: "🏅 Состав HLTV Fantasy сохранён!", de: "🏅 HLTV-Fantasy-Roster bestätigt!" }));
                notify(pickLang(lang, { fr: "Roster Fantasy drafté !", en: "Fantasy roster drafted!", es: "¡Roster Fantasy drafteado!", pt: "Roster Fantasy montado!", ru: "Фэнтези-состав собран!", de: "Fantasy-Roster gedraftet!" }));
              }}
            >
              ⚡ Auto-Draft 5 Pros
            </button>
          ) : !state.fantasyTeam.resolved ? (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const res = resolveFantasyLeague(state);
                if (!res.ok) { notify(res.reason ?? "Error"); return; }
                onUpdate(res.next, `🏅 HLTV Fantasy: ${res.score} pts (+${formatMoney(res.prize, lang)})`);
                notify(`Fantasy: ${res.score} pts (+${formatMoney(res.prize, lang)})`);
              }}
            >
              ▶ {pickLang(lang, { fr: "Simuler Score Fantasy", en: "Sim Fantasy Score", es: "Simular Fantasy", pt: "Simular Fantasy", ru: "Сим. Fantasy", de: "Fantasy simulieren" })}
            </button>
          ) : (
            <span className="tag tag-gold">✓ {state.fantasyTeam.score ?? 0} pts</span>
          )}
        </div>
        {state.fantasyTeam && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {state.fantasyTeam.players.map((p) => (
              <span key={p.name} className="tag">
                {p.name === state.fantasyTeam?.captainName ? "👑 " : ""}{p.name} ({p.team})
              </span>
            ))}
          </div>
        )}
      </div>
      {/* Desk Analyste / Caster HLTV */}
      <div className="card" style={{ marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>🎙️ {pickLang(lang, { fr: "Desk Analyste / Caster HLTV", en: "HLTV Analyst / Caster Desk", es: "Mesa Analista / Caster HLTV", pt: "Bancada Analista / Caster HLTV", ru: "Студия аналитики / Кастер HLTV", de: "HLTV Analysten- / Caster-Desk" })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Reconversion médias (26+ ans, 1 Major ou 15k fans) • jusqu'à 3 broadcasts/mois.", en: "Media career (26+ y/o, 1 Major or 15k fans) • up to 3 broadcasts/mo.", es: "Carrera en medios (26+ años, 1 Major o 15k fans) • hasta 3/mes.", pt: "Carreira de mídia (26+ anos, 1 Major ou 15k fans) • até 3/mês.", ru: "Медиа-карьера (26+ лет, 1 Major или 15k фан.) • до 3/мес.", de: "Medienkarriere (26+ J., 1 Major oder 15k Fans) • bis 3/Monat." })}
            </div>
          </div>
          {!state.casterDesk?.active ? (() => {
            const deskOk = state.age >= 26 || state.majorsWon >= 1 || state.fans >= 15000;
            return (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  className="btn btn-sm"
                  disabled={!deskOk}
                  onClick={() => {
                    const res = joinCasterDesk(state, "Analyst");
                    if (!res.ok) { notify(res.reason ?? "Error"); return; }
                    onUpdate(res.next, pickLang(lang, { fr: "🎙️ Tu as rejoint le Desk HLTV en tant qu'Analyste !", en: "🎙️ Joined HLTV Desk as Analyst!", es: "🎙️ ¡Te uniste a HLTV Desk como Analista!", pt: "🎙️ Entrou na HLTV Desk como Analista!", ru: "🎙️ Ты стал аналитиком HLTV!", de: "🎙️ Als Analyst dem HLTV-Desk beigetreten!" }));
                  }}
                >
                  {deskOk ? "" : "🔒 "}{pickLang(lang, { fr: "Rejoindre Analyste", en: "Join as Analyst", es: "Unirse Analista", pt: "Entrar Analista", ru: "Аналитик", de: "Als Analyst beitreten" })}
                </button>
                <button
                  className={`btn btn-sm ${deskOk ? "btn-primary" : ""}`}
                  disabled={!deskOk}
                  onClick={() => {
                    const res = joinCasterDesk(state, "Caster");
                    if (!res.ok) { notify(res.reason ?? "Error"); return; }
                    onUpdate(res.next, pickLang(lang, { fr: "🎙️ Tu as rejoint le Desk HLTV en tant que Caster !", en: "🎙️ Joined HLTV Desk as Caster!", es: "🎙️ ¡Te uniste a HLTV Desk como Caster!", pt: "🎙️ Entrou na HLTV Desk como Caster!", ru: "🎙️ Ты стал кастером HLTV!", de: "🎙️ Als Caster dem HLTV-Desk beigetreten!" }));
                  }}
                >
                  {deskOk ? "" : "🔒 "}{pickLang(lang, { fr: "Rejoindre Caster", en: "Join as Caster", es: "Unirse Caster", pt: "Entrar Caster", ru: "Кастер", de: "Als Caster beitreten" })}
                </button>
              </div>
            );
          })() : (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const res = broadcastDeskMatch(state);
                if (!res.ok) { notify(res.reason ?? "Error"); return; }
                onUpdate(res.next, `🎙️ Broadcast ${state.casterDesk?.role} (+${formatMoney(res.cash, lang)})`);
                notify(`+${formatMoney(res.cash, lang)} (${state.casterDesk?.role})`);
              }}
            >
              🎙️ {pickLang(lang, { fr: "Commenter Match (-1 AP)", en: "Cast Match (-1 AP)", es: "Comentar Partido (-1 AP)", pt: "Comentar Jogo (-1 AP)", ru: "Комментировать (-1 AP)", de: "Match casten (-1 AP)" })} ({state.casterDesk.monthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}` ? state.casterDesk.broadcastsMonth : 0}/3)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
