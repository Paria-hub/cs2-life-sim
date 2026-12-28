export type LangCode = "fr" | "en" | "es" | "pt" | "ru" | "de";
export type CompetitiveRegion = "EU" | "NA" | "SA" | "CIS" | "ASIA";
export type Difficulty = "normal" | "hard";
export type RoleId = "AWPer" | "Entry" | "IGL" | "Lurker" | "Support";
export type TabId =
  | "play" | "faceit" | "esea" | "comps" | "academy" | "contracts"
  | "seek" | "proteam" | "structure" | "hltv" | "youtube" | "social" | "relations"
  | "shop" | "cases" | "dark" | "hof";

export interface SocialPost {
  id: string;
  author: string;
  handle: string;
  role: "insider" | "journalist" | "analyst" | "fan" | "hater" | "org";
  verified: boolean;
  category: "mercato" | "drama" | "goat" | "results";
  date: string;
  text: string;
  likes: number;
  retweets: number;
  liked?: boolean;
  replied?: "humble" | "pro" | "trash";
  poll?: { options: string[]; votes: number[]; votedIdx?: number };
}

export interface Stats {
  aim: number;
  sense: number;
  mental: number;
  clutch: number;
  energy: number;
  health: number;
  form: number;
  rep: number;
}

export interface Teammate {
  id: string;
  name: string;
  flag: string;
  role: RoleId;
  age: number;
  affinity: number;
  rating: number;
}

export interface Contract {
  teamName: string;
  tier: 1 | 2 | 3;
  country: string;
  salary: number;
  yearsTotal: number;
  monthsLeft: number;
  monthsPlayed: number;
  matchesInTeam: number;
  trust: number;
  benched: boolean;
  isTop5: boolean;
  minRating: number;
  minMatches: number;
  minPrac: number;
  minChemistry: number;
  majorsAtSign: number;
  buyoutClause?: number;
  negotiated?: boolean;
  agentCutPct?: number;
  mvpBonus?: number;
  antiPoach?: boolean;
  lastContractNegKey?: string;
  replaced5Star?: {
    name: string;
    stars: number;
    majorsAtSign: number;
    mvpsAtSign: number;
  };
  teammates: Teammate[];
}

export interface AcademyContract {
  id: string;
  name: string;
  parentTeam: string;
  parentTier: 1 | 2 | 3;
  level: "local" | "eu" | "elite";
  country: string;
  allowance: number;
  monthsLeft: number;
  monthsPlayed: number;
  renewed: boolean;
  trust: number;
  promoElo: number;
  youthWins: number;
  teammates: Teammate[];
}

export interface RivalDM {
  id: string;
  name: string;
  teamName: string;
  stars: number;
  text: string;
  resolved: boolean;
}

export interface MatchRecord {
  date: string;
  enemy: string;
  map: string;
  score: string;
  won: boolean;
  rating: number;
  eloDelta: number;
  side: "CT" | "T";
  ctRating?: number;
  tRating?: number;
  adr?: number;
  hsPct?: number;
  mvpName?: string;
  openingWon?: number;
  openingLost?: number;
  competition?: "faceit" | "esea" | "esea_playoff";
  eloBreakdown?: { base: number; streakBonus: number; lobbyBonus: number; mvpBonus: number; cappedAt5000?: boolean };
}

export interface LogEntry {
  date: string;
  text: string;
  kind: "normal" | "good" | "bad" | "major" | "leak";
}

export interface PlayerState {
  version: "20.0";
  name: string;
  origin: string;
  originFlag: string;
  role: RoleId;
  isCoach?: boolean;
  familyName?: string;
  traits?: Array<{ id: string; name: string; rarity: string }>;
  birthDay?: number;
  birthMonth?: number;
  age: number;
  day: number;
  month: number;
  year: number;
  startYear?: number;
  displacedPros?: Record<string, string>;
  worldState?: WorldRankingState;
  difficulty: Difficulty;
  elo: number;
  money: number;
  totalEarned: number;
  fans: number;
  ytSubs: number;
  twitchSubs: number;
  pracLevel: number;
  ap: number;
  apMax: number;
  workedToday: number;
  dailyQ: { kovaak: number; dm: number; stream: number; nap: number; demos?: number };
  weeklySportLeft: number;
  skipAp: { week: number; month: number; year: number };
  lastFaceitLvlForSkipAp: number;
  tiltLevel: number;
  badStreak: number;
  matchesPlayed: number;
  wins: number;
  ratingSum: number;
  majorsWon: number;
  mvps: number;
  sTierWins: number;
  lansPlayed: number;
  eseaRankIdx: number;
  completedSponsors: string[];
  academyHypeBonus: number;
  academyCupWins: string[];
  academyCooldowns: Record<string, number>;
  scrimMainDoneMonth: boolean;
  stats: Stats;
  contract: Contract | null;
  academy: AcademyContract | null;
  rivalDMs: RivalDM[];
  recentMatches: MatchRecord[];
  logs: LogEntry[];
  drinks: number;
  internetTier: number;
  pcBuild: Record<string, number>;
  skins: Array<{
    id: string;
    name: string;
    rarity: string;
    value: number;
    float?: number;
    wear?: "FN" | "MW" | "FT" | "WW" | "BS";
    statTrak?: boolean;
    kills?: number;
  }>;
  customTeam: { name: string; tag: string; members: Teammate[] };
  bmOwned: string[];
  suspicion: number;
  ended: boolean;
  countedInGlobalStats?: boolean;
  activeCoachId?: string | null;
  doneCollabs?: string[];
  affinities?: Record<string, number>;
  mediaQuota?: { monthKey: string; videos: number; streams: number };
  hltvQuota?: { monthKey: string; bets: number; sims: number };
  resolvedBets?: Array<{ id: string; teamA: string; teamB: string; pick: string; odds: number; stake: number; won: boolean; delta: number; score: string }>;
  faceitPremiumMonthKey?: string;
  coachProposals?: CoachProposal[];
  coachProposalMonthKey?: string;
  coachDueThisMonth?: number;
  pendingEventId?: string;
  proStaffMonthKey?: string;
  negotiationResults?: Record<string, "won" | "lost">;
  orgLedger?: OrgLedgerEntry[];
  recentProMatches?: Array<{ id: string; teamA: string; teamB: string; scoreA: number; scoreB: number; map: string; event: string; mvp: string; isLiveBet?: boolean }>;
  injuryMonthsLeft?: number;
  ownTeam?: OwnTeamState | null;
  betrayedTeams?: BetrayedTeamEntry[];
  loyaltyScore?: number;
  metPros?: Record<string, { metAt: string; source: "faceit" | "esea" | "prac" | "lan" | "tournoi"; lastActionMonthKey?: string }>;
  friendPool?: Array<{
    id: string;
    name: string;
    flag: string;
    role: RoleId;
    elo: number;
    source: "faceit" | "esea";
    affinity: number;
    lastActionMonthKey?: string;
    added: boolean;
  }>;
  hackusations?: number;
  povMonthKey?: string;
  accountUsername?: string;
  mapStats?: Record<string, { wins: number; losses: number }>;
  socialFeed?: SocialPost[];
  socialRefreshMonthKey?: string;
  banType?: "VAC BAN" | "ESIC 322" | "ADMIN LAN BAN";
  awardsHistory?: Array<{ year: number; rank: number | null; awper: boolean; igl: boolean; rookie: boolean }>;
  mapPool?: Record<string, number>;
  pickemMedals?: Array<{ year: number; medal: string }>;
  eseaState?: {
    passPlan: "none" | "monthly" | "season";
    passMonthsLeft: number;
    rankProgress: number;
    seasonNumber: number;
    standings: Array<{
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
    }>;
    playoffs?: {
      seasonNumber: number;
      stage: "semi" | "final" | "champion" | "eliminated";
      semiOpponent: { id: string; name: string; flag: string; rating: number };
      finalOpponent: { id: string; name: string; flag: string; rating: number };
      semiScore?: string;
      finalScore?: string;
      championReward?: number;
      promotedApplied?: boolean;
    } | null;
    divisionTrophies?: string[];
  };
  _savedAt?: number;
  agentTier?: 0 | 1 | 2 | 3;
  lastSponsorNegKey?: string;
  activeBrandSponsors?: BrandSponsorContract[];
  majorStickers?: MajorStickerEntry[];
  rosterManiaLog?: Array<{ date: string; summary: string }>;
  bootcampPrep?: { eventName: string; targetTeam: string; maps: string[]; bonusRating: number; monthKey: string } | null;
  lanTravelState?: { jetlagPenalty: number; visaIssue: boolean; prepPaid: boolean; monthKey: string } | null;
  fplInvited?: boolean;
  fplRankSJoined?: boolean;
  fplWeeklyPoints?: number;
  fplSeasonWins?: number;
  fplMatchesThisMonth?: number;
  fplMonthKey?: string;
  rivalryRecords?: Record<string, { wins: number; losses: number; lastDate: string }>;
  pendingInterview?: { opponent: string; eventName: string; won: boolean } | null;
  fatigueScore?: number;
  cloudSyncedAt?: number;
  activeMajorBracket?: MajorBracketState | null;
  equippedLoadout?: { knifeId?: string; glovesId?: string; rifleId?: string; awpId?: string };
  stratbook?: Array<{ id: string; name: string; map: string; level: number }>;
  duoPartnerId?: string | null;
  exclusiveStreamDeal?: { platform: "Twitch" | "Kick"; monthlyCash: number; monthsLeft: number } | null;
  challengeId?: "save_titan" | "prodigy_19" | "academy_t1" | "last_dance" | "zero_owner" | null;
  challengeStatus?: "active" | "won" | "failed" | null;
  careerTimeline?: Array<{ year: number; month: number; title: string; kind: "start" | "transfer" | "major" | "award" | "ban" | "org" }>;
  openQualifierState?: { id: string; halfYearKey: string; wins: number; losses: number; qualified: boolean; eliminated: boolean } | null;
  mediaDayMonthKey?: string;
  fantasyTeam?: {
    eventKey: string;
    players: Array<{ name: string; team: string; cost: number; role: RoleId }>;
    captainName: string;
    score?: number;
    resolved?: boolean;
  } | null;
  ownedRealEstate?: Array<"apartment" | "gaming_house" | "cybercafe">;
  eloHistory?: Array<{ year: number; month: number; elo: number; rating: number }>;
  competitiveRegion?: CompetitiveRegion;
  languageBarrierMonths?: number;
  newgenPool?: Array<{ id: string; name: string; flag: string; role: RoleId; age: number; potential: number; elo: number; region: CompetitiveRegion }>;
  proConfig?: { dpi: number; sens: number; res: "4:3 Stretched" | "16:9 Native" | "16:10"; hz: 60 | 144 | 240 | 360 | 540; gearOwned: string[] };
  coachAwards?: number;
  liveCoachMatch?: { mapNames: string[]; mapIndex: number; scoreUs: number; scoreThem: number; momentum: number; timeoutsLeft: number; finished: boolean; won: boolean } | null;
  pendingLockerDrama?: { id: string; title: string; desc: string; choices: Array<{ label: string; chemDelta: number; trustDelta: number; repDelta: number }> } | null;
  runSeed?: string;
  prRedemptionMonthKey?: string;
  mentorPerks?: string[];
  incomingOffer?: { teamName: string; tier: 1 | 2 | 3; country: string; salary: number; months: number; expiresMonthKey: string } | null;
  teamStickersOwned?: Array<{ id: string; team: string; rarity: "Paper" | "Holo" | "Gold"; value: number }>;
  careerRecords?: { bestMatchRating: number; bestWinStreak: number; currentWinStreak: number; biggestPrize: number; youngestMajorAge: number | null };
  allStarMonthKey?: string;
  skinMarketIndex?: number;
  casterDesk?: { active: boolean; role: "Analyst" | "Caster"; salary: number; broadcastsMonth: number; monthKey: string } | null;
  academyLoan?: { teamName: string; tier: 2; monthsLeft: number; salary: number } | null;
  coachKpi?: { id: string; monthKey: string; kind: "rating" | "matches" | "prac" | "wins"; target: number; startMatches: number; startWins: number; startRatingSum: number; rewardCash: number; trustDelta: number; status: "active" | "achieved" | "failed" } | null;
  insiderCredibility?: number;
  insiderLeaks?: Array<{ id: string; headline: string; targetTeam: string; targetPlayer: string; confidence: "verified" | "risky"; monthKey: string; status: "pending" | "confirmed" | "busted" }>;
  workshopProgress?: Record<string, number>;
  dailyMissions?: {
    dayKey: string;
    missions: Array<{
      id: string;
      kind: "match" | "workshop" | "train";
      label: string;
      progress: number;
      target: number;
      claimed: boolean;
      rewardCash: number;
      rewardFans: number;
    }>;
    streak: number;
  } | null;
  intlBootcamp?: { region: "EU" | "NA" | "ASIA"; cost: number; jetlagShield: number; chemBoost: number; monthKey: string } | null;
  gearSponsor?: { id: "zowie" | "logitech" | "razer" | "wooting"; name: string; monthlyPay: number; majorBonus: number } | null;
  gearSponsorClaimed?: string[];
  podcastMonthKey?: string;
  claimedBounties?: string[];
  claimedSeasonObjectives?: string[];
  mentalCampMonthKey?: string;
  overgrindMonthKey?: string;
  overwatchMonthKey?: string;
  gamingHouseUpgrades?: string[];
  merchMonthKey?: string;
  vipFanClub?: boolean;
  academyBonusMonthKey?: string;
  charityYear?: number;
  mentalResetMonthKey?: string;
  replayAnalyzedDayKey?: string;
  twitchPartnerMonthKey?: string;
  rngStep?: number;
  schemaVersion?: number;
  grandSlamProgress?: Array<{ year: number; month: number; eventName: string; teamName: string; won: boolean }>;
  grandSlamWins?: number;
  activeCareerArc?: {
    id: string;
    kind: "bench_revenge" | "igl_star_clash" | "transfer_saga" | "post_major_press" | "rookie_breakout" | "visa_crisis";
    episode: 1 | 2 | 3;
    opponentOrTeam?: string;
    momentum: number;
    startedMonthKey: string;
  } | null;
  careerArcCooldownMonthKey?: string;
  namedMvpMedals?: Array<{ year: number; eventName: string; rating: number }>;
  franchiseTeam?: string;
  seasonFatigue?: number;
  fatigueSkipMonthKey?: string;
  majorRosterLockedUntil?: string;
  pendingStandIn?: { teamName: string; eventName: string; monthKey: string } | null;
  lastStandInMonthKey?: string;
  standInChampionCount?: number;
  seasonDerbyWins?: number;
  genuinePins?: Array<{ id: string; name: string; icon: string; rarity: "rare" | "mythic" | "gold" }>;
  careerHighlights?: Array<{ kind: string; label: string; rating: number; year: number; map?: string }>;
  signatureDrop?: {
    itemName: string;
    kind: "mousepad" | "jersey" | "mouse";
    launchYear: number;
    launchMonth: number;
    baseMonthlyPay: number;
    lastSpikeEvent?: string;
  } | null;
  lastChemistryActionMonthKey?: string;
  teamBootcampBuff?: { targetEvent: string; bonusPct: number; expiresMonthKey: string } | null;
  attitudeScore?: number;
  lockerWarnings?: number;
  benchReason?: "performance" | "behavior" | null;
  captainRank?: boolean;
  redemptionRequired?: boolean;
  pendingCriticalDialogue?: {
    id: string;
    speaker: string;
    title: string;
    prompt: string;
    kind: "post_match" | "locker_crisis" | "ultimatum" | "captain_offer" | "discipline";
    choices: Array<{
      id: string;
      label: string;
      tone: "leader" | "neutral" | "toxic";
      attitudeDelta: number;
      chemDelta: number;
      trustDelta: number;
      repDelta: number;
      fanDelta?: number;
      salaryBumpPct?: number;
      summary: string;
    }>;
  } | null;
  playerAutographs?: Array<{ id: string; majorName: string; year: number; rarity: "Paper" | "Holo" | "Gold"; value: number }>;
  souvenirTokens?: number;
  pendingTryout?: {
    teamName: string;
    tier: 1 | 2;
    country: string;
    baseSalary: number;
    matchesPlayed: number;
    wins: number;
    ratingSum: number;
    monthKey: string;
  } | null;
  loyaltyBonusYear?: number;
  watchPartyMonthKey?: string;
  lastCaptainMoveKey?: string;
  captainMovesCount?: number;
  nemesisNames?: string[];
  teamCoachName?: string;
  lastTryoutMonthKey?: string;
  orgBudget?: number;
  proMarket?: Record<string, {
    name: string;
    teamName: string;
    role: RoleId;
    age: number;
    rating: number;
    potential: number;
    peakAge: number;
    declineAge: number;
    formTrend: "rising" | "prime" | "declining";
    contractMonthsLeft: number;
    salary: number;
    buyout: number;
    stars: number;
  }>;
  pendingMercatoProposal?: {
    id: string;
    mode: "2team" | "3team";
    initiatorTeam: string;
    thirdTeam?: string;
    giveToPlayerName: string;
    giveToPlayerTeam: string;
    giveToPlayerRole: RoleId;
    giveToPlayerStars: number;
    giveToPlayerMonthsLeft: number;
    giveToPlayerSalary: number;
    askFromPlayerIds: string[];
    askFromPlayerNames: string[];
    cashDelta: number;
    summary: string;
    reason: string;
    createdMonthKey: string;
  } | null;
  mercatoHistory?: Array<{
    id: string;
    year: number;
    month: number;
    mode: "buyout" | "sell" | "2team" | "3team" | "ai_trade" | "counter";
    summary: string;
    cashDelta?: number;
  }>;
  netMercatoBalance?: number;
  pendingInstallmentDebt?: number;
  lastRenegotiationKey?: string;
  careerPeakSalary?: number;
  biggestBuyoutPaid?: number;
  totalOrgPrizeMoney?: number;
  sellOnEarnedTotal?: number;
  deadlineDealsCount?: number;
  agentGoalClaimedYear?: number;
  pendingBiddingWar?: {
    rivalTeam: string;
    targetName: string;
    baseCash: number;
    matchCash: number;
    dealType: "full" | "installment" | "resale_clause";
    sellOnPct: 10 | 15 | 25;
    sellIds: string[];
    boostPct: number;
  } | null;
  eraInflationShownYears?: number[];
  sellOnClauses?: Record<string, { club: string; pct: number }>;
  incomingSellOnClauses?: Record<string, { buyerClub: string; pct: number }>;
  onTradeBlock?: boolean;
  pendingMercatoDrama?: {
    kind: "big_buyout" | "star_exit" | "loan_option" | "salary_dump" | "trade_block";
    title: string;
    detail: string;
    targetName?: string;
  } | null;
  duoPactActive?: boolean;
  captainRosterGoal?: {
    kind: "chem" | "rating" | "matches";
    target: number;
    baselineMatches?: number;
    monthKey: string;
    claimed: boolean;
  } | null;
  captainGoalsCompleted?: number;
  scoutedPlayerNames?: string[];
  deadlineDayUsedKey?: string;
  activeLoans?: Array<{
    playerName: string;
    fromTeam: string;
    toTeam: string;
    monthsLeft: number;
    originalRole: RoleId;
    originalRating: number;
    fillerName?: string;
    originalFlag?: string;
    originalAffinity?: number;
    buyOptionPrice?: number;
  }>;
  pendingLoanBuyOption?: {
    playerName: string;
    fromTeam: string;
    toTeam: string;
    price: number;
    fillerName?: string;
    originalRole: RoleId;
    originalRating: number;
    originalFlag?: string;
    originalAffinity?: number;
  } | null;
  lastMatchTrace?: {
    map: string;
    side: "CT" | "T";
    startSide?: "CT" | "T";
    halftimeScore?: string;
    overtimePlayed?: boolean;
    finalScore: string;
    won: boolean;
    eloDelta: number;
    rating: number;
    ctRating?: number;
    tRating?: number;
    adr?: number;
    hsPct?: number;
    mvpName?: string;
    openingWon?: number;
    openingLost?: number;
    competition?: "faceit" | "esea" | "esea_playoff";
    scoreboard?: Array<{
      name: string;
      flag: string;
      role: RoleId;
      isYou: boolean;
      isAlly: boolean;
      kills: number;
      deaths: number;
      assists: number;
      adr: number;
      hsPct: number;
      openingWon: number;
      openingLost: number;
      clutches: number;
      rating: number;
    }>;
    highlights?: Array<{ kind: "Clutch 1v3" | "Clutch 1v4" | "Ace" | "Ninja Defuse" | "Eco Win"; label: string }>;
    rounds: Array<{
      roundIdx: number;
      won: boolean;
      buyType: "full" | "force" | "eco" | "save";
      pct: number;
      us: number;
      them: number;
      label: string;
      highlight?: { kind: "Clutch 1v3" | "Clutch 1v4" | "Ace" | "Ninja Defuse" | "Eco Win"; label: string };
    }>;
  };
}

export interface SaveSlotSummary {
  slot: number;
  name: string;
  originFlag: string;
  age: number;
  year: number;
  elo: number;
  money: number;
  team: string;
  savedAt: number | null;
}

export interface TeamDef {
  name: string;
  short: string;
  tier: 1 | 2 | 3;
  country: string;
  elo: number;
  hltvPoints?: number;
  rank: number;
  /** First active year in CS:GO/CS2 (used to filter impossible future teams from old eras) */
  activeFrom?: number;
  /** Last active year in CS:GO/CS2 (used to remove disbanded orgs from modern eras) */
  activeTo?: number;
  logo: { bg: string; fg: string; txt: string; shape: "hex" | "diamond" | "circle" | "slash" | "shield" };
}

export interface AcademyDef {
  id: string;
  name: string;
  parentTeam: string;
  parentTier: 1 | 2 | 3;
  level: "local" | "eu" | "elite";
  minYear: number;
  maxYear: number;
  country: string;
  minElo: number;
  minHype: number;
  minFans: number;
  salaryRange: [number, number];
  promoElo: number;
  spots: number;
}

export interface AcademyTournamentDef {
  id: string;
  name: string;
  level: "local" | "eu" | "elite";
  prize: number;
  fans: number;
  prac: number;
  diff: number;
  desc: string;
}

export interface SponsorDef {
  id: string;
  name: string;
  minRep: number;
  minFans: number;
  cash: number;
  fansGain: number;
  desc: string;
}

export interface StreamerDef {
  id: string;
  name: string;
  region: string;
  rep: number;
  fans: number;
  ytSubs: number;
  twitchSubs: number;
  elo: number;
  lans: number;
  maxTier: 1 | 2 | null;
  cash: number;
  fansGain: number;
  desc: string;
}

export interface WorldTeamState {
  points: number;
  /** HLTV 3-pillar breakdown: Achievements (0–500) + Form (0–200) + Recent LANs (0–300) */
  achievements?: number;
  formPts?: number;
  lanPts?: number;
  prevRank: number;
  rank: number;
  form: Array<"W" | "L">;
  streak: number;
}

export interface SimulatedTrophy {
  year: number;
  event: string;
  winnerTeam: string;
  mvpName: string;
  kind: "major" | "lan";
}

export interface WorldRankingState {
  teams: Record<string, WorldTeamState>;
  rosters: Record<string, Array<{ name: string; flag: string; role: RoleId; rating: number }>>;
  simulatedTrophies: SimulatedTrophy[];
  lastUpdatedMonth: number;
  lastUpdatedYear: number;
}

export type EseaTeamDiv = "Open" | "Intermediate" | "Main" | "Advanced" | "Premier";

export interface OwnTeamState {
  name: string;
  tag: string;
  /** 0 = Mix Amateur, 3 = T3, 2 = T2, 1 = T1 */
  tier: 0 | 3 | 2 | 1;
  members: Array<{ id: string; name: string; flag: string; role: RoleId; elo: number }>;
  coach?: { name: string; bonus: number; salary: number };
  org?: { name: string; treasury: number; revenueSplit: number; prestige: number };
  localLanWins: number;
  eseaDiv: EseaTeamDiv;
  eseaWins: number;
  createdAt: string;
}

export interface BetrayedTeamEntry {
  name: string;
  tag: string;
  tier: 3 | 2 | 1;
  rage: number;
  betrayedAt: string;
  members: string[];
}

export interface ProPlayerDef {
  id: string;
  name: string;
  team: string;
  flag: string;
  role: RoleId;
  baseRating: number;
  eraStart: number;
  eraEnd: number;
}

export interface CoachProposal {
  id: string;
  eventName: string;
  location: string;
  country: string;
  format: "ONLINE" | "LAN";
  tier: "AMATEUR" | "T3" | "T2" | "T1" | "MAJOR_QUAL" | "MAJOR";
  minReqLabel: string;
  entryFee: number;
  travelCost: number;
  prize: number;
  fans: number;
  winBonus: number;
  status: "pending" | "accepted" | "declined" | "won" | "lost";
  createdAt: string;
}

export interface OrgLedgerEntry {
  id: string;
  date: string;
  label: string;
  amount: number;
  kind: "prize" | "travel" | "salary" | "entry" | "sponsor";
}

export interface BrandSponsorContract {
  id: string;
  name: string;
  monthlyCash: number;
  minStreams: number;
  minRank: number | null;
  isRisky: boolean;
  monthsLeft: number;
}

export interface MajorStickerEntry {
  year: number;
  majorName: string;
  team: string;
  rarity: "Paper" | "Holo" | "Gold";
  passiveIncome: number;
  monthsLeft: number;
}

export interface MajorBracketMatch {
  roundLabel: string;
  opponent: string;
  scoreUs: number;
  scoreThem: number;
  overtimes: number;
  won: boolean;
  rating: number;
  adr: number;
  kast: number;
  clutches: number;
}

export interface MajorBracketState {
  id: string;
  halfYearKey?: string;
  majorName: string;
  year: number;
  stage: "swiss" | "qf" | "sf" | "final" | "done";
  swissWins: number;
  swissLosses: number;
  eliminated: boolean;
  champion: boolean;
  mvpEarned: boolean;
  evpEarned: boolean;
  timeoutUsed?: boolean;
  matches: MajorBracketMatch[];
}
