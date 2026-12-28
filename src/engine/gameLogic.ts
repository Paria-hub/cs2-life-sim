import { isRealHltvPro, ORIGINS, PRO_PLAYERS } from "../data/gameData";
import { CREATOR_ROLES, type FamilyOriginDef, type TraitDef } from "../data/creatorData";
import type { Difficulty, LangCode, PlayerState, RoleId, Teammate } from "../types/game";
import { pickLang } from "../i18n/uiText";
import { clamp, getFaceitLvl, pingGlobalStatRpc, rand } from "./utils";
import { isTelemetryEnabled } from "./telemetry";
import { isProNicknameTaken } from "./nicknameGuard";
import { loadUnlockedPerks } from "./prestigePerksEngine";
import { initWorldState } from "./worldSim";

export function generateTeammates(isAcademy: boolean): Teammate[] {
  const roles: RoleId[] = ["IGL", "AWPer", "Entry", "Support"];
  const names = ["Vexy", "Kiro", "Nox", "Soren", "Lukas", "Dax", "Zeko", "Ryn"];
  const flags = ["🇫🇷", "🇩🇰", "🇸🇪", "🇷🇺", "🇺🇦", "🇵🇱", "🇩🇪", "🇫🇮"];
  return roles.map((role, i) => ({
    id: `tm_${Date.now()}_${i}`,
    name: `${names[(rand(0, names.length - 1) + i) % names.length]}${rand(10, 99)}`,
    flag: flags[rand(0, flags.length - 1)] ?? "🇫🇷",
    role,
    age: isAcademy ? rand(15, 18) : rand(19, 27),
    affinity: rand(52, 74),
    rating: Number((isAcademy ? 0.94 + Math.random() * 0.24 : 0.98 + Math.random() * 0.26).toFixed(2))
  }));
}

export function createNewCareer(opts: {
  name: string;
  originId: string;
  role: RoleId | "Coach";
  startYear: number;
  birthYear: number;
  birthDay?: number;
  birthMonth?: number;
  difficulty: Difficulty;
  accountUsername?: string;
  family?: FamilyOriginDef;
  traits?: TraitDef[];
  challengeId?: string | null;
  runSeed?: string;
  lang?: LangCode;
}): PlayerState {
  const cleanedName = opts.name.trim().slice(0, 24) || "Kovax";
  const safeName = isProNicknameTaken(cleanedName) ? "Rookie" : cleanedName;
  const origin = ORIGINS.find((o) => o.id === opts.originId) ?? ORIGINS[0]!;
  const roleDef = CREATOR_ROLES.find((r) => r.id === opts.role) ?? CREATOR_ROLES[0]!;
  const maxStartAge = opts.challengeId === "last_dance" ? 32 : 30;
  const age = Math.max(14, Math.min(maxStartAge, opts.startYear - opts.birthYear));
  const stats = {
    aim: 42,
    sense: 38,
    mental: 48,
    clutch: 46,
    energy: 92,
    health: 88,
    form: 55,
    rep: 6
  };
  let startMoney = 280;
  const apply = (fx?: Partial<{ aim: number; sense: number; mental: number; rep: number; money: number; energy: number }>) => {
    if (!fx) return;
    if (fx.money) startMoney += fx.money;
    if (fx.aim) stats.aim = clamp(stats.aim + fx.aim);
    if (fx.sense) stats.sense = clamp(stats.sense + fx.sense);
    if (fx.mental) stats.mental = clamp(stats.mental + fx.mental);
    if (fx.rep) stats.rep = clamp(stats.rep + fx.rep);
    if (fx.energy) stats.energy = clamp(stats.energy + fx.energy);
  };
  apply(origin.bonus);
  apply(roleDef.bonus);
  apply(opts.family?.fx);
  (opts.traits ?? []).forEach((tr) => apply(tr.fx));
  const unlockedPerks = loadUnlockedPerks();
  if (unlockedPerks.includes("perk_aim")) stats.aim = clamp(stats.aim + 2);
  if (unlockedPerks.includes("perk_clutch")) stats.clutch = clamp(stats.clutch + 2);
  const startFans = unlockedPerks.includes("perk_media") ? Math.round(120 * 1.15) : 120;

  void pingGlobalStatRpc("increment_total_careers");
  const normalizedRole: RoleId = opts.role === "Coach" ? "IGL" : opts.role;
  const isCoach = opts.role === "Coach";
  const birthMonth = Math.max(0, Math.min(11, Math.round(opts.birthMonth ?? 0)));
  const maxBirthDay = new Date(opts.birthYear, birthMonth + 1, 0).getDate();
  const birthDay = Math.max(1, Math.min(maxBirthDay, Math.round(opts.birthDay ?? 14)));
  return {
    version: "20.0",
    name: safeName,
    accountUsername: opts.accountUsername,
    origin: origin.id,
    originFlag: origin.flag,
    role: normalizedRole,
    isCoach,
    familyName: opts.family?.name,
    traits: (opts.traits ?? []).map((tr) => ({ id: tr.id, name: tr.name, rarity: tr.rarity })),
    birthDay,
    birthMonth,
    age,
    day: 1,
    month: 0,
    year: opts.startYear,
    startYear: opts.startYear,
    displacedPros: {},
    worldState: initWorldState(opts.startYear, 0),
    metPros: {
      duo_fr: { metAt: `1/01/${opts.startYear}`, source: "faceit" }
    },
    friendPool: [],
    difficulty: opts.difficulty === "hard" ? "hard" : "normal",
    elo: 1000,
    money: startMoney,
    totalEarned: startMoney,
    fans: startFans,
    ytSubs: 80,
    twitchSubs: 5,
    pracLevel: isCoach ? 20 : 0,
    ap: 6,
    apMax: 6,
    workedToday: 0,
    dailyQ: { kovaak: 1, dm: 2, stream: 1, nap: 1, demos: 1 },
    weeklySportLeft: 3,
    skipAp: { week: 1, month: 1, year: 1 },
    lastFaceitLvlForSkipAp: getFaceitLvl(1000),
    tiltLevel: 0,
    badStreak: 0,
    matchesPlayed: 0,
    wins: 0,
    ratingSum: 0,
    majorsWon: 0,
    mvps: 0,
    sTierWins: 0,
    lansPlayed: 0,
    eseaRankIdx: 2,
    completedSponsors: [],
    academyHypeBonus: 0,
    academyCupWins: [],
    academyCooldowns: {},
    scrimMainDoneMonth: false,
    stats,
    contract: null,
    academy: null,
    rivalDMs: [],
    recentMatches: [],
    logs: [{
      date: `1/01/${opts.startYear}`,
      text: pickLang(opts.lang ?? "fr", {
        fr: "Début de carrière v0.0.1 !",
        en: "Career started (v0.0.1)!",
        es: "¡Inicio de carrera v0.0.1!",
        pt: "Início de carreira v0.0.1!",
        ru: "Старт карьеры v0.0.1!",
        de: "Karrierestart v0.0.1!"
      }),
      kind: "major"
    }],
    drinks: 2,
    internetTier: 0,
    pcBuild: {},
    skins: [],
    customTeam: { name: "Mon Stack", tag: "MIX", members: [] },
    bmOwned: [],
    suspicion: 0,
    ended: false,
    countedInGlobalStats: isTelemetryEnabled(),
    runSeed: opts.runSeed ?? `CS2-${opts.startYear}-${normalizedRole}-${safeName.toUpperCase().slice(0, 6)}`,
    rngStep: 0,
    schemaVersion: 11,
    seasonFatigue: 0,
    attitudeScore: 78,
    lockerWarnings: 0,
    souvenirTokens: 0,
    captainMovesCount: 0,
    nemesisNames: []
  };
}

export function pickRivalPro(year: number) {
  const pool = PRO_PLAYERS.filter((p) => isRealHltvPro(p) && year >= p.eraStart && year <= p.eraEnd);
  return pool[rand(0, Math.max(0, pool.length - 1))] ?? PRO_PLAYERS.find(isRealHltvPro) ?? PRO_PLAYERS[0];
}
