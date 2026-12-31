import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CAREER_JOBS, getAvailableJobs } from "./data/gameData";
import type { FamilyOriginDef, TraitDef } from "./data/creatorData";
import { createNewCareer } from "./engine/gameLogic";
import { deleteSlot, getActiveSlot, listSaveSlots, loadFromSlot, saveToSlot, setActiveSlot, syncSingleSlotToCloud } from "./engine/saveManager";
import { isSoundEnabled, playBeep, toggleSound } from "./engine/sound";
import { clamp, formatMoney, formatStars, getFaceitLvl, getPlayerStars, rand } from "./engine/utils";
import { getInitialLang, getTranslations, persistLang } from "./i18n";
import { pickLang, tr } from "./i18n/uiText";
import { TeamLogo } from "./components/TeamLogo";
import { TrophySprite } from "./components/TrophySprite";
import { StartScreen } from "./components/StartScreen";
import { RadarChartSvg } from "./components/RadarChartSvg";
import { PreMonthChecklistCard } from "./components/PreMonthChecklistCard";
import { SeasonObjectivesCard } from "./components/SeasonObjectivesCard";
import { FirstStepsGuide } from "./components/FirstStepsGuide";
import {
  applyMonthlyVrsMomentumTick,
  claimSeasonObjectiveReward,
  runMentalCampSink,
  runOvergrindRiskReward
} from "./engine/r110InsightsEngine";
import { computePlayerRadarAxes } from "./engine/em26InsightsEngine";
const MatchRoom = lazy(() => import("./components/MatchRoom").then((m) => ({ default: m.MatchRoom })));
const FaceitTab = lazy(() => import("./components/tabs/FaceitTab").then((m) => ({ default: m.FaceitTab })));
const RelationsTab = lazy(() => import("./components/tabs/RelationsTab").then((m) => ({ default: m.RelationsTab })));
const CompsTab = lazy(() => import("./components/tabs/CompsTab").then((m) => ({ default: m.CompsTab })));
const AcademyTab = lazy(() => import("./components/tabs/AcademyTab").then((m) => ({ default: m.AcademyTab })));
const ContractsTab = lazy(() => import("./components/tabs/ContractsTab").then((m) => ({ default: m.ContractsTab })));
const EseaTab = lazy(() => import("./components/tabs/EseaTab").then((m) => ({ default: m.EseaTab })));
const HltvTab = lazy(() => import("./components/tabs/HltvTab").then((m) => ({ default: m.HltvTab })));
const YoutubeTab = lazy(() => import("./components/tabs/YoutubeTab").then((m) => ({ default: m.YoutubeTab })));
const SocialFeedTab = lazy(() => import("./components/tabs/SocialFeedTab").then((m) => ({ default: m.SocialFeedTab })));
const CareerArcCard = lazy(() => import("./components/CareerArcCard").then((m) => ({ default: m.CareerArcCard })));
const TrainingMinigameModal = lazy(() => import("./components/TrainingMinigameModal").then((m) => ({ default: m.TrainingMinigameModal })));
import { LazyErrorBoundary } from "./components/LazyErrorBoundary";
import { stepSeededRng } from "./engine/seedRngEngine";
import { advanceCareerArc, maybeRollCareerArc } from "./engine/careerArcsEngine";
import { applyTrainingMinigameResult, type TrainingMinigameKind } from "./engine/trainingMinigamesEngine";
import { getActiveMapPoolForDate } from "./data/mapPoolsByEra";
import { getHackusationStage, getPovCleanupDelta, recordBannedCareerInShame } from "./engine/integrityEngine";
import { applyEseaLeagueResult } from "./engine/matchRoomEngine";
import { resolveEseaPlayoffResult } from "./engine/matchRoomV4Engine";
import { isPlayerRosterIncomplete } from "./engine/mercatoEngine";
import { appendSocialPosts, generateSocialPulse } from "./engine/socialFeedEngine";
const AdminModal = lazy(() => import("./components/modals/AdminModal").then((m) => ({ default: m.AdminModal })));
const AuthModal = lazy(() => import("./components/modals/AuthModal").then((m) => ({ default: m.AuthModal })));
const InboxDrawer = lazy(() => import("./components/modals/InboxDrawer").then((m) => ({ default: m.InboxDrawer })));
import { buildUnifiedInbox, countUnreadInbox } from "./engine/inboxEngine";
import { fetchMyProfile, getStoredSession, submitHofScoreToSupabase, type AuthSession, type UserProfile } from "./engine/auth";
const AwardsModal = lazy(() => import("./components/modals/AwardsModal").then((m) => ({ default: m.AwardsModal })));
const EventModal = lazy(() => import("./components/modals/EventModal").then((m) => ({ default: m.EventModal })));
const PickemModal = lazy(() => import("./components/modals/PickemModal").then((m) => ({ default: m.PickemModal })));
const FeedbackModal = lazy(() => import("./components/modals/FeedbackModal").then((m) => ({ default: m.FeedbackModal })));
const CriticalDialogueModal = lazy(() => import("./components/modals/CriticalDialogueModal").then((m) => ({ default: m.CriticalDialogueModal })));
import { UpdateBanner, PatchNotesModal } from "./components/AppUpdateOverlays";
import { PATCH_REVISION } from "./data/patchNotes";
import { fetchLiveRevision } from "./engine/supabaseStats";
import { getEraHistoricalEvents } from "./data/teamHistory";
import { getActiveScandalsForMonth, getBanTypeLabel, getIntegrityRuleEventsForMonth } from "./data/bannedPros";
import { getUpcomingEvents } from "./data/eventCalendar";
import { applyMonthlyWorldDecay, ensureWorldState } from "./engine/worldSim";
import {
  applyMonthlyFatigueAndHealth,
  checkMidSeasonBuyoutAndBench,
  runRosterManiaIfBreak,
  tickMonthlyBrandSponsors,
  tickMonthlyStickers
} from "./engine/proCareerEngine";
import { tickOrgMonthlyPayroll } from "./engine/orgOwnerEngine";
import { tickExclusiveStreamDeal } from "./engine/tacticsAndMediaEngine";
import { evaluateChallengeStatus, validateHofSubmission } from "./engine/challengesEngine";
import { tickRealEstateMonthly } from "./engine/rmrAndInvestmentsEngine";
import { generateNewgensForYear, inferRegionFromOrigin } from "./engine/regionalAndNewgenEngine";
import { generateRunSeed, rollLockerDramaIfContract } from "./engine/coachLiveAndGearEngine";
import { getHardcoreLegacyMultiplier } from "./engine/hardcoreAndPrEngine";
import { rollIncomingTeamOffer, updateCareerRecords } from "./engine/mentorsAndCraftEngine";
import { tickAcademyLoanMonthly, tickSkinMarketMonthly } from "./engine/marketAndDeskEngine";
import { evaluateCoachKpiMonthly, getWorkshopTier, resolveInsiderLeaksMonthly, trainWorkshopMap, WORKSHOP_MAPS } from "./engine/coachKpiInsiderEngine";
import { claimDailyMission, ensureDailyMissions, progressDailyMission } from "./engine/realismMissionsExportEngine";
import { runHeadCoachPrep, tickGearSponsorMonthly } from "./engine/coachGearPodcastEngine";
import { runMentalResetSession } from "./engine/mentalCoachEngine";
import { runPostMajorMercatoTransfer } from "./engine/matchEconAndHardeningEngine";
import { tickGamingHouseUpgradesMonthly } from "./engine/overwatchAndUpgradesEngine";
import { tickVipFanClubMonthly } from "./engine/merchAndFanClubEngine";
import { applyDerbyOutcome, recordCareerHighlight } from "./engine/standInDerbyPinsEngine";
import { evaluateBehaviorConsequences, rollCriticalDialogue } from "./engine/chemistryAndAttitudeEngine";
import { applyClubChangeReset, tickAutonomousAiMercato } from "./engine/mercatoEngine";
import { tickSignatureDropMonthly } from "./engine/signatureAndAwardsEngine";
import { getCareerRating } from "./engine/utils";
import {
  applyYearlyAgeDecline,
  clampStatsToAgeCaps,
  clampStatsToEloCap,
  getAgeStatCaps,
  getEloStatCap,
  getMonthlyLivingCost,
  getRoleTrainingBonus
} from "./engine/balanceEngine";
import { rollPostMatchEncounter } from "./engine/socialEngine";
const EndScreen = lazy(() => import("./components/EndScreen").then((m) => ({ default: m.EndScreen })));
import { NARRATIVE_EVENTS, pickRandomEvent, type EventChoiceFx, type NarrativeEventDef } from "./data/eventsData";
const ShopTab = lazy(() => import("./components/tabs/ShopTab").then((m) => ({ default: m.ShopTab })));
const CasesTab = lazy(() => import("./components/tabs/CasesTab").then((m) => ({ default: m.CasesTab })));
const ProTeamTab = lazy(() => import("./components/tabs/ProTeamTab").then((m) => ({ default: m.ProTeamTab })));
const StructureTab = lazy(() => import("./components/tabs/StructureTab").then((m) => ({ default: m.StructureTab })));
import { getActiveCoachDef } from "./data/tournamentsData";
const DarkMarketTab = lazy(() => import("./components/tabs/DarkMarketTab").then((m) => ({ default: m.DarkMarketTab })));
const SeekTeamTab = lazy(() => import("./components/tabs/SeekTeamTab").then((m) => ({ default: m.SeekTeamTab })));
import { HofTab } from "./components/tabs/HofTab";
import type { Difficulty, LangCode, PlayerState, RoleId, SocialPost, TabId } from "./types/game";

type LogFilter = "all" | "matches" | "pro_money" | "drama";

function matchesLogFilter(entry: PlayerState["logs"][number], filter: LogFilter): boolean {
  if (filter === "all") return true;
  const txt = entry.text.toLowerCase();
  if (filter === "matches") {
    return (
      /^(w|l)\s+\d+-\d+/i.test(entry.text) ||
      txt.includes("elo") ||
      txt.includes("faceit") ||
      txt.includes("esea") ||
      txt.includes("fpl") ||
      txt.includes("match") ||
      txt.includes("derby") ||
      txt.includes("classico") ||
      txt.includes("replay") ||
      txt.includes("highlight") ||
      txt.includes("clutch") ||
      txt.includes("ace")
    );
  }
  if (filter === "drama") {
    return (
      entry.kind === "bad" ||
      entry.kind === "leak" ||
      txt.includes("drama") ||
      txt.includes("bench") ||
      txt.includes("kick") ||
      txt.includes("avertissement") ||
      txt.includes("attitude") ||
      txt.includes("scandal") ||
      txt.includes("ban") ||
      txt.includes("hackusation") ||
      txt.includes("pov") ||
      txt.includes("tilt") ||
      txt.includes("leak") ||
      txt.includes("trahison") ||
      txt.includes("mutiny") ||
      txt.includes("burnout") ||
      txt.includes("tendinite") ||
      txt.includes("merde") ||
      txt.includes("vestiaire") ||
      txt.includes("tension") ||
      txt.includes("clash") ||
      txt.includes("ultimatum") ||
      txt.includes("toxique")
    );
  }
  return (
    entry.kind === "major" ||
    txt.includes("$") ||
    txt.includes("contrat") ||
    txt.includes("salaire") ||
    txt.includes("royalties") ||
    txt.includes("sponsor") ||
    txt.includes("mercato") ||
    txt.includes("transfert") ||
    txt.includes("coach") ||
    txt.includes("bootcamp") ||
    txt.includes("capitaine") ||
    txt.includes("académie") ||
    txt.includes("academy") ||
    txt.includes("stand-in") ||
    txt.includes("major") ||
    txt.includes("s-tier") ||
    txt.includes("drop") ||
    txt.includes("bounty") ||
    txt.includes("partenaire")
  );
}

export function App() {
  const [lang, setLang] = useState<LangCode>(() => getInitialLang());
  const t = getTranslations(lang);

  const [slot, setSlot] = useState<number>(() => getActiveSlot());
  const [slots, setSlots] = useState(() => listSaveSlots());
  const [state, setState] = useState<PlayerState | null>(() => {
    try {
      const resumeRaw = sessionStorage.getItem("cs2_life_sim_resume_slot");
      if (resumeRaw) {
        sessionStorage.removeItem("cs2_life_sim_resume_slot");
        const n = parseInt(resumeRaw, 10);
        if (Number.isFinite(n) && n >= 1 && n <= 4) {
          return loadFromSlot(n);
        }
      }
    } catch { /* ignore */ }
    return null;
  });
  const [tab, setTab] = useState<TabId>("play");
  const [toast, setToast] = useState<string | null>(null);
  const [showPatchNotes, setShowPatchNotes] = useState(false);
  const [trainingGame, setTrainingGame] = useState<TrainingMinigameKind | null>(null);
  const [remoteRevision, setRemoteRevision] = useState<string | null>(null);
  const [showUpdateBanner, setShowUpdateBanner] = useState(() => {
    try {
      const seen = localStorage.getItem("cs2_life_sim_seen_revision");
      if (!seen) {
        localStorage.setItem("cs2_life_sim_seen_revision", PATCH_REVISION);
        return false;
      }
      return seen !== PATCH_REVISION;
    } catch {
      return false;
    }
  });

  // Live update detection without requiring F5: poll public/version.json every 30s & on tab focus
  useEffect(() => {
    let alive = true;
    const checkVersion = async () => {
      const rev = await fetchLiveRevision();
      if (alive && rev && rev !== PATCH_REVISION) {
        setRemoteRevision(rev);
        setShowUpdateBanner(true);
      }
    };
    void checkVersion();
    const onVisible = () => { if (document.visibilityState === "visible") void checkVersion(); };
    const id = window.setInterval(() => { void checkVersion(); }, 30_000);
    window.addEventListener("focus", checkVersion);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.removeEventListener("focus", checkVersion);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const activeRevision = remoteRevision ?? PATCH_REVISION;

  const dismissUpdateBanner = () => {
    setShowUpdateBanner(false);
    try {
      localStorage.setItem("cs2_life_sim_seen_revision", activeRevision);
    } catch { /* ignore */ }
  };

  const applyUpdateRefresh = async () => {
    try {
      localStorage.setItem("cs2_life_sim_seen_revision", activeRevision);
      if (state) {
        saveToSlot(slot, state);
        sessionStorage.setItem("cs2_life_sim_resume_slot", String(slot));
      }
    } catch { /* ignore */ }
    try {
      if ("caches" in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      }
    } catch { /* ignore */ }
    window.location.reload();
  };

  const openPatchNotesFromBanner = () => {
    dismissUpdateBanner();
    setShowPatchNotes(true);
  };

  const updateBannerNode = showUpdateBanner ? (
    <UpdateBanner
      lang={lang}
      activeRevision={activeRevision}
      onRefresh={applyUpdateRefresh}
      onOpenPatchNotes={openPatchNotesFromBanner}
    />
  ) : null;

  const patchNotesModalNode = showPatchNotes ? (
    <PatchNotesModal lang={lang} onClose={() => setShowPatchNotes(false)} />
  ) : null;

  // Active Match Room & Modals
  const [matchOpen, setMatchOpen] = useState(false);
  const [pendingEseaOpp, setPendingEseaOpp] = useState<{ id: string; name: string; flag: string; playoffStage?: "semi" | "final" } | null>(null);
  const [pendingFiveStack, setPendingFiveStack] = useState(false);
  const cancelMatchSubmitRef = useRef(false);
  const [showPickem, setShowPickem] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showAwards, setShowAwards] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => getStoredSession());
  const [authProfile, setAuthProfile] = useState<UserProfile | null>(null);
  const [showInbox, setShowInbox] = useState(false);
  const [inboxReadIds, setInboxReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("cs2_life_sim_inbox_read_v1");
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(-120) : [];
    } catch {
      return [];
    }
  });
  const markInboxRead = (ids: string[]) => {
    setInboxReadIds((prev) => {
      const next = Array.from(new Set([...prev, ...ids])).slice(-120);
      try { localStorage.setItem("cs2_life_sim_inbox_read_v1", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const [activeEvent, setActiveEvent] = useState<NarrativeEventDef | null>(null);
  const [endInfo, setEndInfo] = useState<{ badge: string; summary: string } | null>(null);
  const [caffeine, setCaffeine] = useState(0);
  const [logFilter, setLogFilter] = useState<LogFilter>("all");
  const [autoFocus, setAutoFocus] = useState<"balanced" | "aim" | "sense" | "stream" | "rest">("balanced");
  const [workMode, setWorkMode] = useState<"part" | "full">("part");
  // Strict RBAC: ?admin=1 works ONLY on local DEV server, never in production!
  const isDevAdminShortcut = Boolean(import.meta.env.DEV) && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("admin") === "1";
  const canOpenAdmin = Boolean(authProfile?.isAdmin) || isDevAdminShortcut;
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem("cs2_life_sim_theme") !== "light"; } catch { return true; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    try { localStorage.setItem("cs2_life_sim_theme", darkMode ? "dark" : "light"); } catch { /* ignore */ }
  }, [darkMode]);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  useEffect(() => {
    if (!authSession) { setAuthProfile(null); return; }
    let cancelled = false;
    void fetchMyProfile(authSession.accessToken, authSession.userId).then((prof) => {
      if (!cancelled) setAuthProfile(prof);
    });
    return () => { cancelled = true; };
  }, [authSession]);

  useEffect(() => {
    if (!showPatchNotes) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowPatchNotes(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showPatchNotes]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const notify = (msg: string) => setToast(msg);

  const commit = (
    next: PlayerState,
    log?: { text: string; kind: PlayerState["logs"][number]["kind"] },
    skipClubReset = false
  ) => {
    const resetNext = skipClubReset ? next : applyClubChangeReset(state?.contract?.teamName, next);
    const prevPeakSafe = typeof resetNext.careerPeakSalary === "number" && Number.isFinite(resetNext.careerPeakSalary) && resetNext.careerPeakSalary > 0 ? resetNext.careerPeakSalary : 0;
    const curSalSafe = typeof resetNext.contract?.salary === "number" && Number.isFinite(resetNext.contract.salary) && resetNext.contract.salary > 0 ? resetNext.contract.salary : 0;
    const nextPeakSal = Math.max(prevPeakSafe, curSalSafe);
    const cappedNext: PlayerState = {
      ...resetNext,
      ...(nextPeakSal > 0 ? { careerPeakSalary: nextPeakSal } : {}),
      stats: clampStatsToAgeCaps(resetNext.stats, resetNext.age)
    };
    const updated: PlayerState = log
      ? { ...cappedNext, logs: [{ date: `${cappedNext.day}/${String(cappedNext.month + 1).padStart(2, "0")}/${cappedNext.year}`, ...log }, ...cappedNext.logs].slice(0, 60) }
      : cappedNext;
    saveToSlot(slot, updated);
    setState(updated);
    setSlots(listSaveSlots());
  };

  const clearPendingMatch = () => {
    cancelMatchSubmitRef.current = true;
    setMatchOpen(false);
    setPendingEseaOpp(null);
    setPendingFiveStack(false);
  };

  const handleRetireCareer = (customReason?: string) => {
    if (!state || state.ended) {
      notify("Cette carrière est déjà terminée.");
      return;
    }
    clearPendingMatch();
    const rating = state.matchesPlayed > 0 ? Number((state.ratingSum / state.matchesPlayed).toFixed(2)) : 1.0;
    const rawLegacy = state.elo * 0.4 + state.majorsWon * 1200 + state.mvps * 450 + rating * 300 + state.fans * 0.01;
    const legacy = Math.round(rawLegacy * getHardcoreLegacyMultiplier(state));
    const prestigeAwarded = Math.max(10, Math.round(legacy / 50));
    try {
      const raw = localStorage.getItem("cs2_life_sim_hof");
      const list = raw ? (JSON.parse(raw) as unknown[]) : [];
      list.unshift({
        id: `hof_${Date.now()}`,
        name: state.name,
        accountUsername: state.accountUsername ?? authProfile?.username,
        legacy_score: legacy,
        legacyScore: legacy,
        majors: state.majorsWon,
        mvps: state.mvps,
        rating,
        elo: state.elo,
        fans: state.fans,
        totalEarned: state.totalEarned,
        year: state.year,
        prestigeAwarded,
        suspicion: state.suspicion,
        banned: Boolean(state.banType),
        banType: state.banType,
        retiredAt: new Date().toLocaleDateString("fr-FR")
      });
      localStorage.setItem("cs2_life_sim_hof", JSON.stringify(list.slice(0, 100)));
      const prevPrestige = Number(localStorage.getItem("cs2_life_sim_prestige_pts") ?? "0");
      localStorage.setItem("cs2_life_sim_prestige_pts", String((Number.isFinite(prevPrestige) ? prevPrestige : 0) + prestigeAwarded));
    } catch { /* ignore */ }
    commit({ ...state, ended: true, pendingEventId: undefined }, { text: `🏁 Retraite définitive (+${prestigeAwarded} Prestige).`, kind: "major" });
    setEndInfo({ badge: "FIN DE CARRIÈRE", summary: customReason ?? `Retraite volontaire à ${state.age} ans après ${state.matchesPlayed} matchs.` });
    if (authProfile && validateHofSubmission(state).ok) {
      const bestTier = state.contract?.tier ? `Tier ${state.contract.tier}` : state.academy ? "Academy" : "Amateur";
      void submitHofScoreToSupabase({
        name: state.name,
        accountUsername: authProfile.username,
        legacy,
        majors: state.majorsWon,
        rating,
        fans: state.fans,
        role: state.role,
        bestTier
      }).then((res) => {
        if (res.ok) notify(pickLang(lang, { fr: "🏆 Score publié au Hall of Fame mondial !", en: "🏆 Score submitted to Global Hall of Fame!", es: "🏆 ¡Puntuación enviada al Hall of Fame!", pt: "🏆 Score enviado ao Hall of Fame!", ru: "🏆 Результат отправлен в Зал славы!", de: "🏆 Score an die globale Hall of Fame gesendet!" }));
      });
    }
  };

  const changeLang = (code: LangCode) => {
    persistLang(code);
    setLang(code);
  };

  const handleStart = (opts: {
    name: string; originId: string; role: RoleId | "Coach"; startYear: number;
    birthYear: number; birthDay: number; birthMonth: number; difficulty: Difficulty;
    family: FamilyOriginDef; traits: TraitDef[]; challengeId?: PlayerState["challengeId"];
  }) => {
    const existing = loadFromSlot(slot);
    if (existing) {
      const confirmOverwrite = window.confirm(pickLang(lang, {
        fr: `Le Slot ${slot} contient déjà « ${existing.name} » (${existing.role}, ${existing.year}, ${existing.elo} Elo).\nÉcraser cette sauvegarde ?`,
        en: `Slot ${slot} already contains "${existing.name}" (${existing.role}, ${existing.year}, ${existing.elo} Elo).\nOverwrite this save?`,
        es: `El Slot ${slot} ya contiene "${existing.name}" (${existing.role}, ${existing.year}, ${existing.elo} Elo).\n¿Sobrescribir?`,
        pt: `O Slot ${slot} já contém "${existing.name}" (${existing.role}, ${existing.year}, ${existing.elo} Elo).\nSobrescrever?`,
        ru: `Слот ${slot} уже содержит «${existing.name}» (${existing.role}, ${existing.year}, ${existing.elo} Elo).\nПерезаписать?`,
        de: `Slot ${slot} enthält bereits „${existing.name}“ (${existing.role}, ${existing.year}, ${existing.elo} Elo).\nÜberschreiben?`
      }));
      if (!confirmOverwrite) return;
    }
    try { localStorage.removeItem("cs2_life_sim_creator_draft_v1"); } catch { /* ignore */ }
    const base = createNewCareer({ ...opts, accountUsername: authProfile?.username, lang });
    const runSeed = base.runSeed || generateRunSeed(base.year, base.role);
    const fresh: PlayerState = opts.challengeId
      ? {
          ...base,
          runSeed,
          challengeId: opts.challengeId,
          challengeStatus: "active",
          careerTimeline: [{
            year: base.year,
            month: base.month,
            title: pickLang(lang, {
              fr: `Défi lancé : ${opts.challengeId}`,
              en: `Challenge started: ${opts.challengeId}`,
              es: `Desafío iniciado: ${opts.challengeId}`,
              pt: `Desafio iniciado: ${opts.challengeId}`,
              ru: `Испытание начато: ${opts.challengeId}`,
              de: `Challenge gestartet: ${opts.challengeId}`
            }),
            kind: "award"
          }]
        }
      : {
          ...base,
          runSeed,
          careerTimeline: [{
            year: base.year,
            month: base.month,
            title: pickLang(lang, {
              fr: `Début de carrière (${base.originFlag} ${base.role})`,
              en: `Career start (${base.originFlag} ${base.role})`,
              es: `Inicio de carrera (${base.originFlag} ${base.role})`,
              pt: `Início de carreira (${base.originFlag} ${base.role})`,
              ru: `Старт карьеры (${base.originFlag} ${base.role})`,
              de: `Karrierestart (${base.originFlag} ${base.role})`
            }),
            kind: "start"
          }]
        };
    clearPendingMatch();
    saveToSlot(slot, fresh);
    setState(fresh);
    setTab("play");
    setSlots(listSaveSlots());
    notify(pickLang(lang, {
      fr: `Carrière lancée sur Slot ${slot}/4 !`,
      en: `Career started on Slot ${slot}/4!`,
      es: `¡Carrera iniciada en Slot ${slot}/4!`,
      pt: `Carreira iniciada no Slot ${slot}/4!`,
      ru: `Карьера запущена в слоте ${slot}/4!`,
      de: `Karriere auf Slot ${slot}/4 gestartet!`
    }));
  };

  const handleLoadSlot = (n: number) => {
    const loaded = loadFromSlot(n);
    if (!loaded) { setActiveSlot(n); setSlot(n); return; }
    clearPendingMatch();
    setActiveSlot(n);
    setSlot(n);
    setState(loaded);
    setTab("play");
    if (loaded.pendingEventId) {
      const pending = NARRATIVE_EVENTS.find((ev) => ev.id === loaded.pendingEventId) ?? null;
      setActiveEvent(pending);
    } else {
      setActiveEvent(null);
    }
    notify(pickLang(lang, {
      fr: `Slot ${n}/4 chargé (${loaded.name})`,
      en: `Slot ${n}/4 loaded (${loaded.name})`,
      es: `Ranura ${n}/4 cargada (${loaded.name})`,
      pt: `Slot ${n}/4 carregado (${loaded.name})`,
      ru: `Слот ${n}/4 загружен (${loaded.name})`,
      de: `Slot ${n}/4 geladen (${loaded.name})`
    }));
  };

  const handleDeleteSlot = (n: number) => {
    const confirmMsg = pickLang(lang, {
      fr: `Supprimer le Slot ${n} ?`,
      en: `Delete Slot ${n}?`,
      es: `¿Eliminar la ranura ${n}?`,
      pt: `Excluir o Slot ${n}?`,
      ru: `Удалить слот ${n}?`,
      de: `Slot ${n} löschen?`
    });
    if (!window.confirm(confirmMsg)) return;
    const existing = loadFromSlot(n);
    if (existing && (existing.banType || (existing.ended && existing.suspicion >= 100))) {
      recordBannedCareerInShame(existing, existing.banType ?? "VAC BAN");
    }
    const rpcPromise = deleteSlot(n);
    setSlots(listSaveSlots());
    notify(
      existing?.banType
        ? pickLang(lang, {
            fr: `Slot ${n} supprimé (ban conservé dans le Mur de la Honte).`,
            en: `Slot ${n} deleted (ban kept on the Wall of Shame).`,
            es: `Ranura ${n} eliminada (ban guardado en el Muro de la Vergüenza).`,
            pt: `Slot ${n} excluído (ban mantido no Mural da Vergonha).`,
            ru: `Слот ${n} удалён (бан сохранён на Стене Позора).`,
            de: `Slot ${n} gelöscht (Ban bleibt an der Wall of Shame).`
          })
        : pickLang(lang, {
            fr: `Slot ${n} supprimé (compteur carrières mis à jour).`,
            en: `Slot ${n} deleted (career counter updated).`,
            es: `Ranura ${n} eliminada (contador de carreras actualizado).`,
            pt: `Slot ${n} excluído (contador de carreiras atualizado).`,
            ru: `Слот ${n} удалён (счётчик карьер обновлён).`,
            de: `Slot ${n} gelöscht (Karrierezähler aktualisiert).`
          })
    );
    void rpcPromise.then(() => {
      setStatsRefreshKey((k) => k + 1);
    });
  };

  const startFaceitMatch = (opts?: { isFiveStack?: boolean }) => {
    if (!state || matchOpen) return;
    if (state.ap <= 0) { notify("Plus d'AP ce mois-ci !"); return; }
    if (state.stats.energy < 16) { notify("Énergie insuffisante (-16 ⚡) !"); return; }
    cancelMatchSubmitRef.current = false;
    setPendingEseaOpp(null);
    setPendingFiveStack(Boolean(opts?.isFiveStack));
    setMatchOpen(true);
  };

  const handleSkip = (kind: "month" | "year") => {
    if (!state) return;
    if (matchOpen) { notify("Termine ou annule d'abord le match en cours."); return; }
    if (kind === "month" && state.skipAp.month <= 0) { notify("AP skip mensuel épuisé (monte de LVL Faceit !)"); return; }
    if (kind === "year" && state.skipAp.year <= 0) { notify("AP skip +1 An épuisé (1/1 max)"); return; }
    const months = kind === "year" ? 12 : 6;
    const nextMonthIdx = (state.month + months) % 12;
    const yearsPassed = Math.floor((state.month + months) / 12);
    const nextYear = state.year + yearsPassed;
    const nextAge = state.age + yearsPassed;
    const nextElo = clamp(state.elo + rand(-45, 55), Math.max(100, state.elo - 100), 5000);
    let nextStats = clampStatsToAgeCaps(state.stats, nextAge);
    for (let y = 1; y <= yearsPassed; y++) {
      nextStats = applyYearlyAgeDecline(nextStats, state.age + y).stats;
    }
    const skipWorld = applyMonthlyWorldDecay(ensureWorldState(state.worldState, state.year, state.month), nextYear, nextMonthIdx);
    commit({
      ...state,
      month: nextMonthIdx,
      year: nextYear,
      age: nextAge,
      elo: nextElo,
      stats: nextStats,
      worldState: skipWorld.world,
      ap: state.apMax,
      workedToday: 0,
      dailyQ: { kovaak: 1, dm: 2, stream: 1, nap: 1, demos: 1 },
      weeklySportLeft: 3,
      skipAp: {
        ...state.skipAp,
        month: kind === "month" ? 0 : state.skipAp.month,
        year: kind === "year" ? 0 : state.skipAp.year
      },
      twitchSubs: Math.max(0, Math.floor(state.twitchSubs * 0.88))
    }, { text: `⏭ Skip ${months} mois (revenus passifs/Twitch gelés, déclin d'âge appliqué, protection Elo active : ${nextElo} Elo)`, kind: "major" });
    notify(`⏭ ${months} mois simulés (revenus passifs gelés).`);
  };

  const doDaily = (kind: "dm" | "kovaak" | "demos" | "nap" | "rest" | "stream") => {
    if (!state || state.ap <= 0) return;
    if (kind === "demos" && (state.dailyQ.demos ?? 1) <= 0) {
      notify("Quota Démos & Map Pool (1×/j) atteint !");
      return;
    }
    if (kind !== "nap" && kind !== "rest" && kind !== "demos" && state.dailyQ[kind] <= 0) {
      notify("Quota journalier atteint !");
      return;
    }
    if (kind === "rest" && state.weeklySportLeft <= 0) {
      notify("Quota Sport (3×/sem) atteint !");
      return;
    }
    const roleBonus = getRoleTrainingBonus(state.role);
    const isTraining = kind === "dm" || kind === "kovaak" || kind === "demos";
    const youthBonus = (state.age >= 14 && state.age <= 17 && (kind === "dm" || kind === "kovaak") && Math.random() < 0.45) ? 1 : 0;
    const rawStats = {
      ...state.stats,
      aim: clamp(state.stats.aim + (kind === "kovaak" ? 2 : kind === "dm" ? 1 : 0) + youthBonus),
      sense: clamp(state.stats.sense + (kind === "demos" ? 2 : 0)),
      energy: clamp(state.stats.energy + (kind === "nap" ? 20 : kind === "rest" ? 32 : kind === "kovaak" ? -20 : -12)),
      health: clamp(state.stats.health + (kind === "rest" ? 10 : kind === "kovaak" ? -4 : 0)),
      mental: clamp(state.stats.mental + (kind === "rest" ? 5 : kind === "nap" ? 2 : 0)),
      form: clamp(state.stats.form + (kind === "kovaak" ? 3 : kind === "stream" ? 2 : 0)),
      rep: clamp(state.stats.rep + (kind === "stream" ? 2 : 0))
    };
    if (isTraining) {
      rawStats[roleBonus.stat] = clamp(rawStats[roleBonus.stat] + 1);
    }
    const cappedStats = clampStatsToEloCap(clampStatsToAgeCaps(rawStats, state.age), state.elo, state.stats);
    const baseNext: PlayerState = {
      ...state,
      ap: state.ap - 1,
      dailyQ: {
        ...state.dailyQ,
        dm: kind === "dm" ? state.dailyQ.dm - 1 : state.dailyQ.dm,
        kovaak: kind === "kovaak" ? state.dailyQ.kovaak - 1 : state.dailyQ.kovaak,
        stream: kind === "stream" ? state.dailyQ.stream - 1 : state.dailyQ.stream,
        nap: kind === "nap" ? state.dailyQ.nap - 1 : state.dailyQ.nap,
        demos: kind === "demos" ? Math.max(0, (state.dailyQ.demos ?? 1) - 1) : (state.dailyQ.demos ?? 1)
      },
      weeklySportLeft: kind === "rest" ? state.weeklySportLeft - 1 : state.weeklySportLeft,
      fans: kind === "stream" ? state.fans + rand(120, 260) : state.fans,
      ytSubs: kind === "stream" ? state.ytSubs + rand(20, 70) : state.ytSubs,
      twitchSubs: kind === "stream" ? state.twitchSubs + rand(2, 6) : state.twitchSubs,
      tiltLevel: kind === "nap" ? Math.max(0, state.tiltLevel - 15) : kind === "rest" ? Math.max(0, state.tiltLevel - 22) : state.tiltLevel,
      stats: cappedStats
    };
    const next = isTraining ? progressDailyMission(baseNext, "train", 1) : baseNext;
    commit(next, { text: `Action effectuée : ${kind.toUpperCase()}${isTraining ? ` (${roleBonus.label})` : ""}`, kind: "good" });
  };

  const doJob = (jobId: string) => {
    if (!state) return;
    if (state.contract) {
      notify(`Contrat T${state.contract.tier} actif — focus 100% esport !`);
      return;
    }
    const job = CAREER_JOBS.find((j) => j.id === jobId);
    if (!job || state.elo < job.minElo || (job.minSense && state.stats.sense < job.minSense)) return;
    const mandatoryFree = state.ap <= 0 && state.workedToday < 1;
    if (!mandatoryFree && state.ap <= 0) return;
    const badDay = Math.random() < 1 / 3;
    const next: PlayerState = {
      ...state,
      ap: mandatoryFree ? 0 : state.ap - 1,
      workedToday: state.workedToday + 1,
      money: Math.round((state.money + job.pay) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + job.pay) * 100) / 100,
      tiltLevel: badDay ? clamp(state.tiltLevel + 12) : state.tiltLevel,
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - job.energyCost),
        form: badDay ? clamp(state.stats.form - 6) : state.stats.form,
        mental: badDay ? clamp(state.stats.mental - 7) : state.stats.mental
      }
    };
    commit(next, { text: badDay ? `😩 Journée de merde : ${job.title} (+${job.pay} $, -6 Forme, -7 Mental)` : `💼 ${job.title} (+${job.pay} $)`, kind: badDay ? "bad" : "good" });
    notify(badDay ? "😩 Journée de merde au travail (-6 Forme, -7 Mental) !" : `+${job.pay} $`);
  };

  const nextMonth = () => {
    if (!state) return;
    if (matchOpen) { notify("Termine ou annule d'abord le match en cours."); return; }
    const day30ExhaustedEscape = state.day >= 30 && state.stats.energy < 12;
    if (state.ap > 0 && !day30ExhaustedEscape) { notify(`Dépense d'abord tes ${state.ap} AP !`); return; }
    if (state.workedToday < 1 && !state.contract) { notify("🌅 Fais 1 travail le matin avant de passer au mois suivant !"); return; }
    const newMonth = (state.month + 1) % 12;
    const newYear = newMonth === 0 ? state.year + 1 : state.year;
    const newAge = newMonth === 0 ? state.age + 1 : state.age;
    const twitchPay = Math.round(state.twitchSubs * 2.5);
    const acPay = state.academy?.allowance ?? 0;
    const rawProPay = state.contract ? (state.contract.benched ? Math.round(state.contract.salary * 0.45) : state.contract.salary) : 0;
    const agentCut = state.contract?.agentCutPct ?? 0;
    const proPay = Math.round(rawProPay * (1 - agentCut / 100));
    const richPay = state.traits?.some((tr) => tr.id === "rich_family") ? 300 : 0;
    const activeCoach = getActiveCoachDef(state.activeCoachId);
    const coachCost = Math.max(activeCoach ? activeCoach.monthlyCost : 0, state.coachDueThisMonth ?? 0);
    const livingCost = getMonthlyLivingCost(state.origin, proPay);
    const totalPay = twitchPay + acPay + proPay + richPay - coachCost - livingCost;
    const rawEndMoney = Math.round((state.money + totalPay) * 100) / 100;
    const cantPayCoach = rawEndMoney < 0 && state.activeCoachId;
    const nextLedger = coachCost > 0
      ? [{ id: `coach-${newYear}-${newMonth}`, date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, label: `Salaire ${activeCoach?.name ?? "Coach"}`, amount: -coachCost, kind: "salary" as const }, ...(state.orgLedger ?? [])].slice(0, 30)
      : state.orgLedger;
    const nextCooldowns: Record<string, number> = {};
    Object.entries(state.academyCooldowns).forEach(([k, v]) => {
      if (v > 1) nextCooldowns[k] = v - 1;
    });

    const currentWorld = ensureWorldState(state.worldState, state.year, state.month);
    const { world: nextWorld, highlights: worldHighlights, displacedDelta } = applyMonthlyWorldDecay(currentWorld, newYear, newMonth);
    const nextDisplacedPros = Object.keys(displacedDelta).length > 0
      ? { ...(state.displacedPros ?? {}), ...displacedDelta }
      : state.displacedPros;
    const worldLogs: PlayerState["logs"] = worldHighlights.map((text) => ({
      date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`,
      text,
      kind: text.startsWith("🏆") || text.startsWith("👑") ? ("major" as const) : ("normal" as const)
    }));

    // Irreversible age decline at birthday (>= 30 gradual, >= 34 steep)
    const agedStatsBase = clampStatsToAgeCaps(
      { ...state.stats, form: clamp(state.stats.form + 2), mental: clamp(state.stats.mental + 1) },
      newAge
    );
    const ageDecline = newMonth === 0 ? applyYearlyAgeDecline(agedStatsBase, newAge) : { stats: agedStatsBase, log: null };
    if (ageDecline.log) {
      worldLogs.unshift({ date: `1/01/${newYear}`, text: ageDecline.log, kind: "bad" });
    }

    // Burnout / wrist injury risk when playing exhausted
    const prevInjury = state.injuryMonthsLeft ?? 0;
    const triggerInjury = prevInjury === 0 && (state.stats.energy < 20 || state.stats.health < 35) && Math.random() < 0.25;
    const nextInjury = triggerInjury ? 1 : Math.max(0, prevInjury - 1);
    if (triggerInjury) {
      worldLogs.unshift({ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: "🩹 Tendinite / burnout : -1 AP ce mois (repose-toi & récupère).", kind: "bad" });
    }

    const next: PlayerState = {
      ...state,
      day: 1,
      month: newMonth,
      year: newYear,
      age: newAge,
      ap: Math.max(3, state.apMax - (nextInjury > 0 ? 1 : 0)),
      injuryMonthsLeft: nextInjury,
      workedToday: 0,
      dailyQ: { kovaak: 1, dm: 2, stream: 1, nap: 1, demos: 1 },
      weeklySportLeft: 3,
      scrimMainDoneMonth: false,
      academyCooldowns: nextCooldowns,
      worldState: nextWorld,
      displacedPros: nextDisplacedPros,
      orgLedger: nextLedger,
      activeCoachId: cantPayCoach ? null : state.activeCoachId,
      coachDueThisMonth: 0,
      money: Math.max(0, rawEndMoney),
      totalEarned: Math.round((state.totalEarned + Math.max(0, totalPay)) * 100) / 100,
      pracLevel: state.academy ? clamp(state.pracLevel + 6) : state.pracLevel,
      tiltLevel: Math.max(0, state.tiltLevel - 20),
      stats: ageDecline.stats,
      academy: state.academy ? { ...state.academy, monthsPlayed: state.academy.monthsPlayed + 1, monthsLeft: Math.max(0, state.academy.monthsLeft - 1) } : null,
      contract: state.contract ? { ...state.contract, monthsPlayed: state.contract.monthsPlayed + 1, monthsLeft: Math.max(0, state.contract.monthsLeft - 1) } : null,
      eseaState: state.eseaState
        ? {
            ...state.eseaState,
            passMonthsLeft: Math.max(0, state.eseaState.passMonthsLeft - 1),
            passPlan: Math.max(0, state.eseaState.passMonthsLeft - 1) === 0 ? "none" : state.eseaState.passPlan
          }
        : undefined
    };
    setCaffeine(0);
    if (newMonth === 0) setShowAwards(true);
    const historicalLogs: PlayerState["logs"] =
      newMonth === 0
        ? getEraHistoricalEvents(newYear).map((ev) => ({
            date: `1/01/${newYear}`,
            text: `🏛️ ${ev}`,
            kind: "major" as const
          }))
        : [];
    const scandalLogs: PlayerState["logs"] = [
      ...getActiveScandalsForMonth(newYear, newMonth).map((s) => ({
        date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`,
        text: `🚨 BREAKING [${getBanTypeLabel(s.banType)}] : ${s.name} (${s.team}) — ${s.summary}`,
        kind: "bad" as const
      })),
      ...getIntegrityRuleEventsForMonth(newYear, newMonth).map((msg) => ({
        date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`,
        text: `⚖️ ${msg}`,
        kind: "major" as const
      }))
    ];
    const nextWithHistory: PlayerState =
      historicalLogs.length > 0 || worldLogs.length > 0 || scandalLogs.length > 0
        ? { ...next, logs: [...scandalLogs, ...worldLogs, ...historicalLogs, ...next.logs].slice(0, 60) }
        : next;
    let nextPendingEventId = nextWithHistory.pendingEventId;
    if (nextWithHistory.suspicion >= 100) {
      recordBannedCareerInShame(nextWithHistory, "VAC BAN");
      setEndInfo({ badge: "Banni AC (100% Suspicion)", summary: "L'anti-cheat a détecté tes équipements suspects. Fin de carrière définitive." });
      nextPendingEventId = undefined;
    } else if (!activeEvent && Math.random() < 0.45) {
      const picked = pickRandomEvent(nextWithHistory);
      nextPendingEventId = picked.id;
      setActiveEvent(picked);
    }
    const coachLog: PlayerState["logs"][number] | null = cantPayCoach
      ? { date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: "⚠️ Solde insuffisant : ton coach a été licencié faute de paiement.", kind: "bad" }
      : null;
    if (coachLog) worldLogs.unshift(coachLog);
    const nextSocial = appendSocialPosts(nextWithHistory.socialFeed, generateSocialPulse(nextWithHistory, `${newYear}-${newMonth + 1}`));
    // Lot 1 & 2 monthly ticks: buyout/bench, brand sponsors, Major stickers, Roster Mania, fatigue/burnout
    const afterBuyout = checkMidSeasonBuyoutAndBench({ ...nextWithHistory, socialFeed: nextSocial });
    const afterBuyoutReset = applyClubChangeReset(state.contract?.teamName, afterBuyout.next);
    const afterSponsors = tickMonthlyBrandSponsors(afterBuyoutReset);
    const afterStickers = tickMonthlyStickers(afterSponsors.next);
    const afterMania = runRosterManiaIfBreak(afterStickers.next);
    const afterOrgPayroll = tickOrgMonthlyPayroll(afterMania, lang);
    const afterStreamDeal = tickExclusiveStreamDeal(afterOrgPayroll.next);
    const afterRealEstate = tickRealEstateMonthly(afterStreamDeal.next);
    const afterFatigue = applyMonthlyFatigueAndHealth(afterRealEstate.next);
    const afterDrama = rollLockerDramaIfContract(afterFatigue.next, lang);
    const afterIncoming = rollIncomingTeamOffer(afterDrama);
    const afterMarket = tickSkinMarketMonthly(afterIncoming);
    const afterLoan = tickAcademyLoanMonthly(afterMarket.next, lang);
    const afterKpi = evaluateCoachKpiMonthly(afterLoan.next);
    const afterInsider = resolveInsiderLeaksMonthly(afterKpi.next);
    const afterGearSponsor = tickGearSponsorMonthly(afterInsider.next);
    const afterMercatoAi = runPostMajorMercatoTransfer(afterGearSponsor.next);
    const afterGhUpgrades = tickGamingHouseUpgradesMonthly(afterMercatoAi.next, lang);
    const afterVipClub = tickVipFanClubMonthly(afterGhUpgrades.next, lang);
    const afterSignature = tickSignatureDropMonthly(afterVipClub.next, lang);
    const afterAiMercato = tickAutonomousAiMercato(afterSignature.next, undefined, lang);
    const afterDialogue = rollCriticalDialogue(afterAiMercato.next, "monthly", lang);
    const afterBehavior = evaluateBehaviorConsequences(afterDialogue, lang);
    const afterBehaviorReset = applyClubChangeReset(afterAiMercato.next.contract?.teamName, afterBehavior.next);
    const cleanBehaviorNext =
      afterBehaviorReset.contract === null && afterBehaviorReset.pendingCriticalDialogue
        ? { ...afterBehaviorReset, pendingCriticalDialogue: null }
        : afterBehaviorReset;
    const afterChallenge = evaluateChallengeStatus(cleanBehaviorNext);
    const afterVrsMom = applyMonthlyVrsMomentumTick(afterChallenge, lang);
    const nextHistory = [
      ...(afterVrsMom.next.eloHistory ?? []),
      { year: newYear, month: newMonth, elo: afterVrsMom.next.elo, rating: getCareerRating(afterVrsMom.next) }
    ].slice(-48);
    const activeRegion = afterVrsMom.next.competitiveRegion ?? inferRegionFromOrigin(afterVrsMom.next.origin);
    const nextNewgens = newMonth === 0 && newYear >= 2027
      ? generateNewgensForYear(newYear, activeRegion)
      : afterVrsMom.next.newgenPool;
    const nextBarrier = Math.max(0, (afterVrsMom.next.languageBarrierMonths ?? 0) - 1);
    const proExtraLogs: PlayerState["logs"] = [
      ...(afterVrsMom.log && afterVrsMom.kind
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterVrsMom.log, kind: afterVrsMom.kind }]
        : []),
      ...afterBuyout.events.map((text) => ({ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text, kind: "major" as const })),
      ...afterSponsors.logs.map((text) => ({ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text, kind: "normal" as const })),
      ...(afterOrgPayroll.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterOrgPayroll.log, kind: "normal" as const }]
        : []),
      ...(afterStreamDeal.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterStreamDeal.log, kind: "good" as const }]
        : []),
      ...(afterKpi.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterKpi.log, kind: afterKpi.log.includes("manqué") ? "bad" as const : "good" as const }]
        : []),
      ...(afterInsider.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterInsider.log, kind: afterInsider.log.includes("démentie") ? "bad" as const : "good" as const }]
        : []),
      ...(afterGearSponsor.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterGearSponsor.log, kind: "good" as const }]
        : []),
      ...(afterMercatoAi.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterMercatoAi.log, kind: "normal" as const }]
        : []),
      ...(afterGhUpgrades.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterGhUpgrades.log, kind: "good" as const }]
        : []),
      ...(afterVipClub.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterVipClub.log, kind: "good" as const }]
        : []),
      ...(afterSignature.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterSignature.log, kind: "good" as const }]
        : []),
      ...afterAiMercato.news.slice(0, 3).map((text) => ({
        date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`,
        text,
        kind: text.includes("TRADE BLOCK") || text.includes("SALARY DUMP") ? ("bad" as const) : ("normal" as const)
      })),
      ...afterBehavior.logs.map((text) => ({
        date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`,
        text,
        kind: text.includes("🎖️") || text.includes("✅") ? ("good" as const) : text.includes("💥") || text.includes("🪑") || text.includes("⚠️") ? ("bad" as const) : ("major" as const)
      })),
      ...(afterRealEstate.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterRealEstate.log, kind: "good" as const }]
        : []),
      ...(afterLoan.log
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterLoan.log, kind: "good" as const }]
        : []),
      ...(afterStickers.earned > 0
        ? [{
            date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`,
            text: pickLang(lang, {
              fr: `🏷️ Revenus Stickers Major : +${formatMoney(afterStickers.earned, lang)}`,
              en: `🏷️ Major Sticker Revenue: +${formatMoney(afterStickers.earned, lang)}`,
              es: `🏷️ Ingresos Stickers Major: +${formatMoney(afterStickers.earned, lang)}`,
              pt: `🏷️ Receita Stickers Major: +${formatMoney(afterStickers.earned, lang)}`,
              ru: `🏷️ Доход со стикеров Major: +${formatMoney(afterStickers.earned, lang)}`,
              de: `🏷️ Major-Sticker-Umsatz: +${formatMoney(afterStickers.earned, lang)}`
            }),
            kind: "good" as const
          }]
        : []),
      ...(afterFatigue.warning
        ? [{ date: `1/${String(newMonth + 1).padStart(2, "0")}/${newYear}`, text: afterFatigue.warning, kind: "bad" as const }]
        : [])
    ];
    const finalInjury = Math.max(nextInjury, afterVrsMom.next.injuryMonthsLeft ?? 0);
    const streamApPenalty = afterVrsMom.next.exclusiveStreamDeal ? 1 : 0;
    const finalAp = Math.max(2, (finalInjury > 0 && nextInjury === 0 ? afterVrsMom.next.ap - 1 : afterVrsMom.next.ap) - streamApPenalty);
    const baseLogs = coachLog ? [coachLog, ...afterVrsMom.next.logs] : afterVrsMom.next.logs;
    const withArc = maybeRollCareerArc({
      ...afterVrsMom.next,
      eloHistory: nextHistory,
      newgenPool: nextNewgens,
      languageBarrierMonths: nextBarrier,
      seasonFatigue: Math.max(0, (nextWithHistory.seasonFatigue ?? 0) - 10),
      ap: finalAp,
      injuryMonthsLeft: finalInjury,
      ended: nextWithHistory.suspicion >= 100 ? true : afterChallenge.ended,
      banType: nextWithHistory.suspicion >= 100 ? "VAC BAN" : afterChallenge.banType,
      pendingEventId: nextPendingEventId,
      logs: [...proExtraLogs, ...baseLogs].slice(0, 60)
    }, stepSeededRng(afterChallenge.runSeed, (afterChallenge.rngStep ?? 0) + newYear * 12 + newMonth));
    commit(
      withArc,
      { text: `📅 ${t.months[newMonth]} ${newYear} — +${totalPay} $ (discipline +2 Forme, +1 Mental)`, kind: "major" },
      true
    );
    notify(`📅 ${t.months[newMonth]} ${newYear} ! (+${totalPay} $)`);
    if (authSession) {
      void syncSingleSlotToCloud(authSession.accessToken, authSession.userId, getActiveSlot());
    }
  };

  if (!state) {
    return (
      <>
        {updateBannerNode}
        <StartScreen
          lang={lang}
          t={t}
          slot={slot}
          slots={slots}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onChangeLang={changeLang}
          onSelectSlot={(n) => { setActiveSlot(n); setSlot(n); }}
          onLoadSlot={handleLoadSlot}
          onDeleteSlot={handleDeleteSlot}
          statsRefreshKey={statsRefreshKey}
          onShowPatchNotes={() => setShowPatchNotes(true)}
          authLabel={authProfile?.username}
          isAdmin={authProfile?.isAdmin}
          onOpenAuth={() => setShowAuth(true)}
          onStart={handleStart}
        />
        {showAuth && (
          <LazyErrorBoundary lang={lang}>
            <Suspense fallback={null}>
              <AuthModal
                lang={lang}
                session={authSession}
                profile={authProfile}
                onAuthChange={(sess, prof) => { setAuthSession(sess); setAuthProfile(prof); }}
                onClose={() => setShowAuth(false)}
              />
            </Suspense>
          </LazyErrorBoundary>
        )}
        {patchNotesModalNode}
      </>
    );
  }

  const myStars = getPlayerStars(state.elo, true);

  if (endInfo || state.ended) {
    const fallbackBadge = state.banType ? `Banni (${state.banType})` : "FIN DE CARRIÈRE";
    const fallbackSummary = state.banType
      ? `Carrière terminée définitivement suite à une sanction ${state.banType}.`
      : `Carrière terminée à ${state.age} ans après ${state.matchesPlayed} matchs.`;
    return (
      <LazyErrorBoundary lang={lang}>
        <Suspense fallback={null}>
          <EndScreen
            state={state}
            lang={lang}
            badge={endInfo?.badge ?? fallbackBadge}
            summary={endInfo?.summary ?? fallbackSummary}
            onReplay={() => {
              clearPendingMatch();
              setEndInfo(null);
              setActiveEvent(null);
              setState(null);
            }}
          />
        </Suspense>
      </LazyErrorBoundary>
    );
  }

  const SIDEBAR_GROUPS: ReadonlyArray<{ id: "career" | "compete" | "scene" | "media"; label: string; ids: readonly TabId[] }> = [
    { id: "career", label: t.groups.career, ids: ["play", "relations"] },
    { id: "compete", label: t.groups.compete, ids: ["faceit", "esea", "comps", "academy"] },
    { id: "scene", label: t.groups.scene, ids: ["hltv", "contracts", "proteam", "structure", "seek"] },
    { id: "media", label: t.groups.media, ids: ["youtube", "social", "shop", "cases", "dark", "hof"] }
  ];
  const activeGroup = SIDEBAR_GROUPS.find((g) => g.ids.includes(tab))?.id ?? "career";

  return (
    <div className="app-shell">
      {updateBannerNode}
      <header className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <TeamLogo teamName={state.contract?.teamName ?? state.academy?.parentTeam ?? state.name} size={30} year={state.year} />
          <div>
            <strong>{state.originFlag} {state.name}</strong> <span className="tag">{state.role}</span>{" "}
            <span style={{ color: "var(--gold)", fontSize: 12 }}>{formatStars(myStars)}</span>
            <div className="muted" style={{ fontSize: 11.5 }}>{state.age} {t.home.yearsOld} • {state.contract?.teamName ?? state.academy?.name ?? "Solo Queue"} • Slot {slot}/4</div>
          </div>
        </div>
        <div className="topbar-actions">
          <span className="pill">{state.day} {t.months[state.month]} {state.year}</span>
          <span className="pill" style={{ color: "var(--ct)" }}>LVL {getFaceitLvl(state.elo)} • {state.elo} Elo</span>
          <span className="pill" style={{ color: "var(--green)" }}>{formatMoney(state.money, lang)}</span>
          <button
            className={`btn btn-sm ${(state.ap === 0 || (state.day >= 30 && state.stats.energy < 12)) && (state.workedToday >= 1 || state.contract) ? "btn-primary btn-ready" : ""}`}
            disabled={(state.ap > 0 && !(state.day >= 30 && state.stats.energy < 12)) || (state.workedToday < 1 && !state.contract)}
            onClick={nextMonth}
          >
            {state.ap > 0 && !(state.day >= 30 && state.stats.energy < 12) ? `${t.spendApFirst} (${state.ap})` : (state.workedToday < 1 && !state.contract) ? t.workFirst : t.nextMonth}
          </button>
          <div className="topbar-utils">
            <select className="select" style={{ padding: "4px 6px", fontSize: 11.5 }} value={lang} onChange={(e) => changeLang(e.target.value as LangCode)} aria-label="Langue">
              <option value="fr">Français</option>
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="pt">Português</option>
              <option value="ru">Русский</option>
              <option value="de">Deutsch</option>
            </select>
            <button className="btn btn-sm" onClick={() => setDarkMode((d) => !d)} title="Mode nuit / jour" aria-label="Mode nuit / jour">{darkMode ? "🌙" : "☀️"}</button>
            <button className="btn btn-sm" onClick={() => { const on = toggleSound(); setSoundOn(on); if (on) playBeep(620, 0.05); }} title="Son" aria-label="Son">{soundOn ? "🔊" : "🔇"}</button>
            <button className={`btn btn-sm ${authProfile?.isAdmin ? "btn-primary" : ""}`} onClick={() => setShowAuth(true)} title="Compte" aria-label="Compte">
              {authProfile?.isAdmin ? "🛡️" : "👤"}
            </button>
            {(() => {
              const items = buildUnifiedInbox(state, lang);
              const unread = countUnreadInbox(items, new Set(inboxReadIds));
              return (
                <button
                  className="btn btn-sm"
                  style={{ position: "relative" }}
                  onClick={() => setShowInbox(true)}
                  title={pickLang(lang, { fr: "Boîte de réception", en: "Inbox", es: "Bandeja", pt: "Caixa de entrada", ru: "Входящие", de: "Posteingang" })}
                  aria-label={pickLang(lang, { fr: "Boîte de réception", en: "Inbox", es: "Bandeja", pt: "Caixa de entrada", ru: "Входящие", de: "Posteingang" })}
                >
                  📬
                  {unread > 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: -4,
                        right: -4,
                        minWidth: 15,
                        height: 15,
                        borderRadius: 99,
                        background: "var(--gold)",
                        color: "#111",
                        fontSize: 9.5,
                        fontWeight: 900,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "0 3px"
                      }}
                    >
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </button>
              );
            })()}
            <button className="btn btn-sm" onClick={() => setShowPatchNotes(true)} title="Patch Notes" aria-label="Patch Notes">📝</button>
            <button className="btn btn-sm" onClick={() => setShowFeedback(true)} title="Feedback" aria-label="Feedback">💬</button>
            {canOpenAdmin && <button className="btn btn-sm" onClick={() => setShowAdmin(true)} title="Admin Panel" aria-label="Admin Panel">🛠️</button>}
            <button className="btn btn-sm" onClick={() => {
              if (window.confirm("Prendre ta retraite et terminer cette carrière définitivement ?")) {
                handleRetireCareer();
              }
            }} title="Retraite" aria-label="Retraite">🏁</button>
            <button className="btn btn-sm" onClick={() => { clearPendingMatch(); setActiveEvent(null); setState(null); }} title="Menu principal" aria-label="Menu principal">↺</button>
          </div>
        </div>
      </header>

      <div className="fm-workspace" data-bg-group={activeGroup}>
        <div className="fm-bg-stack" aria-hidden="true">
          <div className={`fm-bg-layer fm-bg-career ${activeGroup === "career" ? "active" : ""}`} />
          <div className={`fm-bg-layer fm-bg-compete ${activeGroup === "compete" ? "active" : ""}`} />
          <div className={`fm-bg-layer fm-bg-scene ${activeGroup === "scene" ? "active" : ""}`} />
          <div className={`fm-bg-layer fm-bg-media ${activeGroup === "media" ? "active" : ""}`} />
          <div className="fm-bg-scrim" />
        </div>
        <aside className="fm-sidebar" role="tablist" aria-label="Navigation principale">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.label} className="fm-nav-group">
              <div className="fm-nav-label">{group.label}</div>
              {group.ids.map((id) => {
                const isLater =
                  !state.contract &&
                  !state.ownTeam &&
                  !state.academy &&
                  state.elo < 1500 &&
                  (id === "esea" || id === "academy" || id === "proteam" || id === "structure" || id === "seek" || id === "dark");
                return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  className={`fm-nav-btn ${tab === id ? "active" : ""} ${isLater ? "is-later" : ""}`}
                  onClick={() => {
                    if (id !== "play" && (matchOpen || pendingEseaOpp)) clearPendingMatch();
                    setTab(id);
                  }}
                >
                  {t.tabs[id]}
                </button>
                );
              })}
            </div>
          ))}
        </aside>
        <main className="fm-main">
          {(() => {
            const nextMajor = getUpcomingEvents(state.year, state.month, state.day, 12).find((e) => e.category === "major");
            const majorLabel =
              state.activeMajorBracket && !state.activeMajorBracket.eliminated && !state.activeMajorBracket.champion
                ? `🏆 ${state.activeMajorBracket.majorName} (${state.activeMajorBracket.stage.toUpperCase()})`
                : nextMajor
                  ? nextMajor.isOngoing
                    ? `🏆 ${nextMajor.name} (LIVE)`
                    : `🏆 ${nextMajor.name} (${nextMajor.daysUntil}${pickLang(lang, { fr: "j", en: "d", es: "d", pt: "d", ru: "д", de: "T" })})`
                  : `🏆 ${tr(lang, "Hors Major")}`;
            const contractLabel = state.contract
              ? `📝 T${state.contract.tier} ${state.contract.teamName}${state.contract.benched ? ` [${pickLang(lang, { fr: "Banc", en: "Bench", es: "Banquillo", pt: "Banco", ru: "Запас", de: "Bank" })}]` : ""}`
              : state.academy
                ? `🎓 ${state.academy.name}`
                : `🆓 ${pickLang(lang, { fr: "Agent Libre", en: "Free Agent", es: "Agente Libre", pt: "Agente Livre", ru: "Свободный агент", de: "Free Agent" })}`;
            const fatigue = state.seasonFatigue ?? 0;
            const attitude = state.attitudeScore ?? 78;
            const canNextMonth = (state.ap === 0 || (state.day >= 30 && state.stats.energy < 12)) && (state.workedToday >= 1 || Boolean(state.contract));
            return (
              <div className="fm-mobile-strip" role="region" aria-label={pickLang(lang, { fr: "Statut rapide", en: "Quick status", es: "Estado rápido", pt: "Status rápido", ru: "Быстрый статус", de: "Schnellstatus" })}>
                <div className="fm-mobile-strip-stats">
                  <span className="fm-strip-chip">{majorLabel}</span>
                  <span className="fm-strip-chip">{contractLabel}</span>
                  <span className={`fm-strip-chip ${fatigue >= 70 ? "bad" : fatigue >= 40 ? "warn" : ""}`}>
                    😓 {fatigue}%
                  </span>
                  <span className={`fm-strip-chip ${attitude >= 75 ? "ok" : attitude < 45 ? "bad" : "warn"}`}>
                    🎭 Att {attitude}%{state.captainRank ? " 🎖️" : ""}
                  </span>
                  <span className={`fm-strip-chip ${state.stats.energy < 30 ? "bad" : state.stats.energy < 60 ? "warn" : "ok"}`}>
                    🔋 {Math.round(state.stats.energy)}%
                  </span>
                  <span className="fm-strip-chip" title={pickLang(lang, { fr: "Points d'action mensuels (rechargés au mois suivant)", en: "Monthly action points (refilled next month)", es: "Puntos de acción mensuales", pt: "Pontos de ação mensais", ru: "Очки действий на месяц", de: "Monatliche Aktionspunkte" })}>
                    ⚡ {state.ap}/{state.apMax} AP/{pickLang(lang, { fr: "mois", en: "mo", es: "mes", pt: "mês", ru: "мес", de: "Mon" })}
                  </span>
                </div>
                <div className="fm-mobile-strip-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={state.ap <= 0 || state.stats.energy < 16 || matchOpen}
                    onClick={() => {
                      setTab("play");
                      startFaceitMatch();
                    }}
                  >
                    🎮 Faceit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={state.day >= 30 || matchOpen || state.ended}
                    title={pickLang(lang, {
                      fr: "Passer au jour suivant (+18 Énergie, +1 Santé, -4 Tilt, quotas quotidiens réinitialisés)",
                      en: "Advance to next day (+18 Energy, +1 Health, -4 Tilt, daily quotas reset)",
                      es: "Pasar al día siguiente (+18 Energía, +1 Salud, -4 Tilt)",
                      pt: "Avançar para o próximo dia (+18 Energia, +1 Saúde, -4 Tilt)",
                      ru: "Перейти к следующему дню (+18 Энергия, +1 Здоровье, -4 Тильт)",
                      de: "Zum nächsten Tag (+18 Energie, +1 Gesundheit, -4 Tilt)"
                    })}
                    onClick={() => {
                      const nextDay = Math.min(30, state.day + 1);
                      const prevE = Math.round(state.stats.energy);
                      const nextE = clamp(prevE + 18, 0, 100);
                      const msg = pickLang(lang, {
                        fr: `🌙 Jour ${nextDay} — 🔋 Énergie ${prevE}% → ${nextE}% • +1 Santé • -4 Tilt (AP : ${state.apMax}/mois)`,
                        en: `🌙 Day ${nextDay} — 🔋 Energy ${prevE}% → ${nextE}% • +1 Health • -4 Tilt (AP: ${state.apMax}/mo)`,
                        es: `🌙 Día ${nextDay} — 🔋 Energía ${prevE}% → ${nextE}% • +1 Salud • -4 Tilt (AP: ${state.apMax}/mes)`,
                        pt: `🌙 Dia ${nextDay} — 🔋 Energia ${prevE}% → ${nextE}% • +1 Saúde • -4 Tilt (AP: ${state.apMax}/mês)`,
                        ru: `🌙 День ${nextDay} — 🔋 Энергия ${prevE}% → ${nextE}% • +1 Здоровье • -4 Тильт (AP: ${state.apMax}/мес)`,
                        de: `🌙 Tag ${nextDay} — 🔋 Energie ${prevE}% → ${nextE}% • +1 Gesundheit • -4 Tilt (AP: ${state.apMax}/Mon.)`
                      });
                      commit(
                        {
                          ...state,
                          day: nextDay,
                          dailyQ: { kovaak: 1, dm: 2, stream: 1, nap: 1, demos: 1 },
                          tiltLevel: clamp(state.tiltLevel - 4, 0, 100),
                          stats: {
                            ...state.stats,
                            energy: nextE,
                            health: clamp(state.stats.health + 1, 0, 100)
                          }
                        },
                        { text: msg, kind: "good" }
                      );
                      notify(msg);
                    }}
                  >
                    🌙 {state.day >= 30
                      ? pickLang(lang, { fr: "Fin du mois", en: "End of month", es: "Fin de mes", pt: "Fim do mês", ru: "Конец мес.", de: "Monatsende" })
                      : pickLang(lang, { fr: "Dormir (+1j)", en: "Sleep (+1d)", es: "Dormir (+1d)", pt: "Dormir (+1d)", ru: "Спать (+1д)", de: "Schlafen (+1T)" })}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${canNextMonth ? "btn-primary btn-ready" : ""}`}
                    disabled={!canNextMonth}
                    onClick={nextMonth}
                  >
                    {state.ap > 0
                      ? `⏭ ${pickLang(lang, { fr: "Mois", en: "Month", es: "Mes", pt: "Mês", ru: "Мес.", de: "Monat" })} (${state.ap} AP)`
                      : state.workedToday < 1 && !state.contract
                        ? `💼 ${tr(lang, "Bosser")}`
                        : `⏭ ${tr(lang, "Mois suivant")}`}
                  </button>
                </div>
              </div>
            );
          })()}

      {tab === "play" && (
        <div className="dash-columns">
          <div className="dash-panel">
            <div className="dash-panel-head">
              <strong>{t.home.dailySchedule}</strong>
              <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>
                {state.ap}/{state.apMax} AP
                <span className="ap-dots">{Array.from({ length: state.apMax }).map((_, i) => <span key={i} className={`ap-dot ${i < state.ap ? "on" : ""}`} />)}</span>
              </span>
            </div>

            {matchOpen && (
              <LazyErrorBoundary lang={lang}>
              <Suspense fallback={null}>
              <MatchRoom
                state={state}
                lang={lang}
                context={pendingEseaOpp || state.contract ? "esea" : "online"}
                oppOverrideName={pendingEseaOpp?.name}
                isFiveStack={pendingFiveStack && !pendingEseaOpp}
                competition={pendingEseaOpp?.playoffStage ? "esea_playoff" : pendingEseaOpp ? "esea" : "faceit"}
                cancelSubmitRef={cancelMatchSubmitRef}
                onCancel={clearPendingMatch}
                onCheatTick={(suspDelta, hackDelta, mentalDelta) => {
                  commit({
                    ...state,
                    suspicion: clamp(state.suspicion + suspDelta, 0, 100),
                    hackusations: clamp((state.hackusations ?? 0) + hackDelta, 0, 100),
                    stats: { ...state.stats, mental: clamp(state.stats.mental + mentalDelta) }
                  });
                }}
                onBanned={(banType, summary) => {
                  clearPendingMatch();
                  const bannedState = {
                    ...state,
                    ended: true,
                    banType,
                    suspicion: 100,
                    hackusations: 100,
                    pendingEventId: undefined
                  };
                  recordBannedCareerInShame(bannedState, banType);
                  commit(bannedState, { text: `⛔ ${banType} : ${summary}`, kind: "bad" });
                  setEndInfo({ badge: `Banni (${banType})`, summary });
                }}
                onComplete={({ record, eloDelta, won, rating, replayTrace, highlights = [], derbyLabel, cheatSuspicionDelta = 0, cheatHackDelta = 0, cheatMentalDelta = 0, scenarioRepDelta = 0, scenarioFanDelta = 0, nemesisSocialPost, pressOutcome, interviewFx }) => {
                  if (cancelMatchSubmitRef.current) return;
                  const isFaceitMatch = !pendingEseaOpp;
                  const nextElo = Math.max(100, Math.min(5000, state.elo + eloDelta));
                  const newLvl = getFaceitLvl(nextElo);
                  const lvlUp = isFaceitMatch && newLvl > state.lastFaceitLvlForSkipAp;
                  const enc = rollPostMatchEncounter({ ...state, elo: nextElo }, isFaceitMatch ? "faceit" : "esea");
                  const nextSusp = clamp(state.suspicion + cheatSuspicionDelta, 0, 100);
                  const nextHack = clamp((state.hackusations ?? 0) + cheatHackDelta + (rating >= 1.65 && cheatHackDelta === 0 ? 4 : 0), 0, 100);
                  const nextMetPros = enc?.unlockedPro
                    ? {
                        ...(state.metPros ?? {}),
                        [enc.unlockedPro.id]: {
                          metAt: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`,
                          source: (isFaceitMatch ? "faceit" : "esea") as "faceit" | "esea"
                        }
                      }
                    : state.metPros;
                  const nextFriendPool = enc?.newFriend
                    ? [enc.newFriend, ...(state.friendPool ?? [])].slice(0, 16)
                    : state.friendPool;
                  const encounterSuffix = [
                    enc?.unlockedPro ? ` • Pro croisé : ${enc.unlockedPro.name}` : "",
                    enc?.newFriend ? ` • Joueur croisé : ${enc.newFriend.name} (${enc.newFriend.elo} Elo)` : ""
                  ].join("");
                  const prevMapStat = state.mapStats?.[record.map] ?? { wins: 0, losses: 0 };
                  const nextMapStats = {
                    ...(state.mapStats ?? {}),
                    [record.map]: {
                      wins: prevMapStat.wins + (won ? 1 : 0),
                      losses: prevMapStat.losses + (won ? 0 : 1)
                    }
                  };
                  setMatchOpen(false);
                  setPendingFiveStack(false);
                  const withRecords = updateCareerRecords(state, rating, won);
                  const withMatchMission = progressDailyMission({
                    ...state,
                    careerRecords: withRecords.careerRecords,
                    ap: Math.max(0, state.ap - 1),
                    elo: nextElo,
                    suspicion: nextSusp,
                    hackusations: nextHack,
                    mapStats: nextMapStats,
                    matchesPlayed: state.matchesPlayed + 1,
                    wins: state.wins + (won ? 1 : 0),
                    ratingSum: state.ratingSum + rating,
                    rngStep: (state.rngStep ?? 0) + 1,
                    lastMatchTrace: isFaceitMatch ? (replayTrace ?? state.lastMatchTrace) : state.lastMatchTrace,
                    badStreak: won ? 0 : state.badStreak + 1,
                    tiltLevel: won ? Math.max(0, state.tiltLevel - 18) : clamp(state.tiltLevel + 25),
                    lastFaceitLvlForSkipAp: lvlUp ? newLvl : state.lastFaceitLvlForSkipAp,
                    skipAp: lvlUp ? { ...state.skipAp, month: 1 } : state.skipAp,
                    eseaRankIdx: state.eseaRankIdx,
                    metPros: nextMetPros,
                    friendPool: nextFriendPool,
                    stats: {
                      ...state.stats,
                      energy: clamp(state.stats.energy - 16),
                      mental: clamp(state.stats.mental + (won ? 2 : -6) + (interviewFx.mental ?? 0) + cheatMentalDelta + (pressOutcome?.mentalDelta ?? 0)),
                      rep: clamp(state.stats.rep + (interviewFx.rep ?? 0) + scenarioRepDelta + (pressOutcome?.repDelta ?? 0)),
                      form: clamp(state.stats.form + (interviewFx.form ?? 0) + (pressOutcome?.formDelta ?? 0))
                    },
                    fans: Math.max(0, state.fans + scenarioFanDelta + (pressOutcome?.fanDelta ?? 0)),
                    recentMatches: [record, ...state.recentMatches].slice(0, 40)
                  }, "match", 1);
                  let finalState = derbyLabel ? applyDerbyOutcome(withMatchMission, derbyLabel, won, lang) : withMatchMission;
                  if (nemesisSocialPost) {
                    finalState = { ...finalState, socialFeed: appendSocialPosts(finalState.socialFeed, [nemesisSocialPost]) };
                  }
                  if (pressOutcome?.post) {
                    finalState = { ...finalState, socialFeed: appendSocialPosts(finalState.socialFeed, [pressOutcome.post]) };
                  }
                  const matchHighlights = highlights.length > 0 ? highlights : (replayTrace?.highlights ?? []);
                  if (matchHighlights.length > 0) {
                    const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
                    for (const hl of matchHighlights) {
                      finalState = recordCareerHighlight(finalState, {
                        kind: hl.kind,
                        label: `${hl.label} (${record.map} ${record.score})`,
                        rating,
                        year: state.year,
                        map: record.map
                      });
                    }
                    const viralPosts: SocialPost[] = matchHighlights.map((hl, idx) => ({
                      id: `clip-${state.year}-${state.month}-${state.matchesPlayed}-${idx}-${hl.kind.replace(/\s+/g, "_")}`,
                      author: "CS2 Clips Viral",
                      handle: "@CS2ClipsDaily",
                      role: "fan",
                      verified: true,
                      category: "results",
                      date: dateStr,
                      text: pickLang(lang, {
                        fr: `🎬 CLIP VIRAL (${record.map} ${record.score}) : ${state.name} claque un ${hl.kind} — ${hl.label} !`,
                        en: `🎬 VIRAL CLIP (${record.map} ${record.score}): ${state.name} pulls off a ${hl.kind} — ${hl.label}!`,
                        es: `🎬 CLIP VIRAL (${record.map} ${record.score}): ¡${state.name} logra un ${hl.kind} — ${hl.label}!`,
                        pt: `🎬 CLIPE VIRAL (${record.map} ${record.score}): ${state.name} manda um ${hl.kind} — ${hl.label}!`,
                        ru: `🎬 ВИРУСНЫЙ КЛИП (${record.map} ${record.score}): ${state.name} делает ${hl.kind} — ${hl.label}!`,
                        de: `🎬 VIRAL-CLIP (${record.map} ${record.score}): ${state.name} haut einen ${hl.kind} raus — ${hl.label}!`
                      }),
                      likes: rand(950, 4200),
                      retweets: rand(180, 920)
                    }));
                    const ytGain = rand(15, 45);
                    const fanGain = rand(150, 400);
                    finalState = {
                      ...finalState,
                      socialFeed: appendSocialPosts(finalState.socialFeed, viralPosts),
                      ytSubs: finalState.ytSubs + ytGain,
                      fans: finalState.fans + fanGain
                    };
                  } else if (rating >= 1.28) {
                    const kind = rating >= 1.38 ? "Ace" : "1v4 Clutch";
                    finalState = recordCareerHighlight(finalState, {
                      kind,
                      label: pickLang(lang, {
                        fr: `${kind} sur ${record.map} (${record.score})`,
                        en: `${kind} on ${record.map} (${record.score})`,
                        es: `${kind} en ${record.map} (${record.score})`,
                        pt: `${kind} em ${record.map} (${record.score})`,
                        ru: `${kind} на ${record.map} (${record.score})`,
                        de: `${kind} auf ${record.map} (${record.score})`
                      }),
                      rating,
                      year: state.year,
                      map: record.map
                    });
                  }
                  const nextAttitude = clamp((finalState.attitudeScore ?? 78) + (interviewFx.attitudeDelta ?? 0) + (pressOutcome?.attitudeDelta ?? 0), 0, 100);
                  finalState = rollCriticalDialogue({ ...finalState, attitudeScore: nextAttitude }, "post_match", lang);
                  const behaviorRes = evaluateBehaviorConsequences(finalState, lang);
                  finalState =
                    behaviorRes.next.contract === null && behaviorRes.next.pendingCriticalDialogue
                      ? { ...behaviorRes.next, pendingCriticalDialogue: null }
                      : behaviorRes.next;
                  if (behaviorRes.logs.length > 0) {
                    const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
                    const behLogs: PlayerState["logs"] = behaviorRes.logs.map((text) => ({
                      date: dateStr,
                      text,
                      kind: text.includes("🎖️") || text.includes("✅") ? "good" : "bad"
                    }));
                    finalState = {
                      ...finalState,
                      logs: [...behLogs, ...finalState.logs].slice(0, 60)
                    };
                  }
                  const hlSuffix = matchHighlights.length > 0 ? ` • 🎬 ${matchHighlights.map((h) => h.kind).join(", ")}` : "";
                  let eseaSuffix = "";
                  if (pendingEseaOpp) {
                    const eseaSt = finalState.eseaState;
                    const eseaPassOk = Boolean(eseaSt && eseaSt.passPlan !== "none" && eseaSt.passMonthsLeft > 0);
                    if (pendingEseaOpp.playoffStage) {
                      const validPo = Boolean(
                        eseaSt?.playoffs &&
                          eseaSt.playoffs.seasonNumber === eseaSt.seasonNumber &&
                          eseaSt.playoffs.stage === pendingEseaOpp.playoffStage
                      );
                      const poRes = validPo
                        ? resolveEseaPlayoffResult(finalState, {
                            won,
                            score: record.score,
                            stage: pendingEseaOpp.playoffStage
                          })
                        : null;
                      if (poRes?.ok) {
                        finalState = poRes.next;
                        eseaSuffix = poRes.champion
                          ? ` • 🏆 ESEA CHAMPION (+$${poRes.reward}${poRes.promoted ? ", PROMO" : ""})`
                          : won
                            ? " • ESEA SF WIN → FINAL"
                            : " • ESEA PLAYOFFS OUT";
                      }
                    } else {
                      const eseaPlayerRow = eseaSt?.standings?.find((r) => r.isPlayer);
                      const eseaPlayed = eseaPlayerRow ? eseaPlayerRow.wins + eseaPlayerRow.losses : 0;
                      if (eseaPassOk && eseaPlayed < 14) {
                        const parts = record.score.split("-").map((x) => parseInt(x, 10));
                        const myR = Number.isFinite(parts[0]) ? parts[0]! : won ? 13 : 9;
                        const oppR = Number.isFinite(parts[1]) ? parts[1]! : won ? 9 : 13;
                        const eseaRes = applyEseaLeagueResult(finalState, {
                          oppId: pendingEseaOpp.id,
                          oppName: pendingEseaOpp.name,
                          oppFlag: pendingEseaOpp.flag,
                          map: record.map,
                          myRounds: myR,
                          oppRounds: oppR,
                          rating,
                          eloDelta,
                          side: record.side,
                          skipCoreStats: true,
                          lang
                        });
                        finalState = eseaRes.next;
                        eseaSuffix = ` • ESEA${eseaRes.promotedText}${eseaRes.demotedText}`;
                      }
                    }
                    setPendingEseaOpp(null);
                  }
                  commit(finalState, { text: `${won ? "W" : "L"} ${record.score} (${record.map}, ${record.side}) • ${eloDelta >= 0 ? "+" : ""}${eloDelta} Elo • ${rating} R${encounterSuffix}${hlSuffix}${eseaSuffix}`, kind: won ? "good" : "bad" });
                  notify(lvlUp ? `Level UP FACEIT LVL ${newLvl} !` : `${won ? "Victoire" : "Défaite"} ${record.score}${hlSuffix}${eseaSuffix}`);
                }}
              />
              </Suspense>
              </LazyErrorBoundary>
            )}

            <FirstStepsGuide
              state={state}
              lang={lang}
              canNextMonth={(state.ap === 0 || (state.day >= 30 && state.stats.energy < 12)) && (state.workedToday >= 1 || Boolean(state.contract))}
              onPlayFaceit={() => startFaceitMatch()}
              onNextMonth={nextMonth}
            />
            <div className={`dash-section ${state.workedToday < 1 ? "priority" : ""}`}>
              <div className="dash-label">
                <span>{t.home.morning}</span>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <span className="muted" style={{ fontSize: 10.5 }}>{t.home.expenses} : {getMonthlyLivingCost(state.origin, state.contract?.salary ?? 0)} $/{pickLang(lang, { fr: "mois", en: "mo", es: "mes", pt: "mês", ru: "мес", de: "Mon." })}</span>
                  <span className={`tag ${state.workedToday >= 1 ? "tag-ok" : "tag-gold"}`}>{state.workedToday >= 1 ? t.home.done : t.home.required}</span>
                </div>
              </div>
              <div className="fm-action-grid" style={{ marginBottom: 8 }}>
                <button className="btn btn-sm" disabled={state.ap <= 0 || state.dailyQ.nap <= 0} onClick={() => doDaily("nap")}>{t.home.nap} ({state.dailyQ.nap}/1)</button>
                <button className="btn btn-sm" disabled={state.ap <= 0 || state.weeklySportLeft <= 0} onClick={() => doDaily("rest")}>{t.home.workout} ({state.weeklySportLeft}/3)</button>
              </div>
              {state.contract ? (
                <div className="tag tag-ok" style={{ display: "inline-block", padding: "6px 10px" }}>
                  ✅ {pickLang(lang, {
                    fr: `Contrat T${state.contract.tier} actif (${state.contract.teamName}) — focus 100% esport`,
                    en: `Active T${state.contract.tier} Contract (${state.contract.teamName}) — 100% esports focus`,
                    es: `Contrato T${state.contract.tier} activo (${state.contract.teamName}) — foco 100% esports`,
                    pt: `Contrato T${state.contract.tier} ativo (${state.contract.teamName}) — foco 100% esports`,
                    ru: `Контракт T${state.contract.tier} активен (${state.contract.teamName}) — 100% фокус на CS2`,
                    de: `Aktiver T${state.contract.tier}-Vertrag (${state.contract.teamName}) — 100% Esport-Fokus`
                  })}
                </div>
              ) : (
                <>
                  {state.age >= 18 ? (
                    <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 8, flexWrap: "wrap" }}>
                      <button type="button" className={`btn btn-sm ${workMode === "part" ? "btn-primary" : ""}`} onClick={() => setWorkMode("part")}>
                        {pickLang(lang, { fr: "Part-Time (éco ⚡)", en: "Part-Time (save ⚡)", es: "Part-Time (ahorra ⚡)", pt: "Part-Time (poupa ⚡)", ru: "Part-Time (эконом ⚡)", de: "Teilzeit (spart ⚡)" })}
                      </button>
                      <button type="button" className={`btn btn-sm ${workMode === "full" ? "btn-primary" : ""}`} onClick={() => setWorkMode("full")}>
                        Full-Time 35h (+$ / -⚡)
                      </button>
                      {workMode === "full" && state.stats.energy < 45 && (
                        <span className="tag tag-ko" style={{ fontSize: 10 }}>⚠️ {pickLang(lang, { fr: "Forte fatigue", en: "High fatigue", es: "Alta fatiga", pt: "Fadiga alta", ru: "Сильная усталость", de: "Hohe Müdigkeit" })}</span>
                      )}
                    </div>
                  ) : (
                    <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>
                      🎓 {pickLang(lang, {
                        fr: `Mineur (${state.age} ans) : petits boulots adaptés • Regarde l'onglet `,
                        en: `Minor (${state.age} y/o): minor jobs only • Check out `,
                        es: `Menor (${state.age} años): empleos menores • Explora `,
                        pt: `Menor (${state.age} anos): empregos menores • Explora `,
                        ru: `Юниор (${state.age} лет): подработки • Открой вкладку `,
                        de: `Minderjährig (${state.age} J.): Nebenjobs • Schau in den Tab `
                      })}
                      <strong>{t.tabs.academy}</strong>!
                    </div>
                  )}
                  <div className="fm-action-grid">
                    {getAvailableJobs(state.age, workMode).map((j) => {
                      const locked = state.elo < j.minElo || (j.minSense ? state.stats.sense < j.minSense : false) || (state.ap <= 0 && state.workedToday >= 1);
                      return (
                        <button key={j.id} className="btn btn-sm" disabled={locked} onClick={() => doJob(j.id)} title={`-${j.energyCost} ${t.home.energy}`}>
                          {tr(lang, j.title)} (+{j.pay} $ • -{j.energyCost}⚡)
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="dash-section">
              <div className="dash-label"><span>{t.home.afternoon}</span></div>
              <div className="fm-action-grid">
                <button className="btn btn-sm" disabled={state.ap <= 0 || state.dailyQ.dm <= 0} onClick={() => doDaily("dm")}>Grind Aim ({state.dailyQ.dm}/2)</button>
                <button className="btn btn-sm" disabled={state.ap <= 0 || state.dailyQ.kovaak <= 0} onClick={() => doDaily("kovaak")}>KovaaK's ({state.dailyQ.kovaak}/1)</button>
                <button className="btn btn-sm" style={{ gridColumn: "1 / -1" }} disabled={state.ap <= 0 || (state.dailyQ.demos ?? 1) <= 0} onClick={() => doDaily("demos")}>{t.home.demos} ({state.dailyQ.demos ?? 1}/1)</button>
              </div>
              <details className="home-fold" open={state.matchesPlayed >= 5} style={{ marginTop: 10, marginBottom: 0 }}>
                <summary>
                  <span>
                    🎮 {pickLang(lang, {
                      fr: "Mini-jeux & Maps Workshop (optionnel)",
                      en: "Minigames & Workshop Maps (optional)",
                      es: "Minijuegos y Workshop (opcional)",
                      pt: "Minijogos e Workshop (opcional)",
                      ru: "Мини-игры и Workshop (опционально)",
                      de: "Minispiele & Workshop (optional)"
                    })}
                  </span>
                  <span className="muted" style={{ fontSize: 10.5 }}>
                    {pickLang(lang, { fr: "Afficher / masquer", en: "Show / hide", es: "Mostrar / ocultar", pt: "Mostrar / ocultar", ru: "Показать / скрыть", de: "Ein-/ausklappen" })}
                  </span>
                </summary>
                <div className="home-fold-body">
                <div className="muted" style={{ fontSize: 10.5, marginBottom: 6 }}>
                  🎮 {pickLang(lang, { fr: "Mini-jeux Map Pool (-1 AP, -12⚡)", en: "Map Pool Minigames (-1 AP, -12⚡)", es: "Minijuegos Map Pool (-1 AP, -12⚡)", pt: "Minijogos Map Pool (-1 AP, -12⚡)", ru: "Мини-игры мап-пула (-1 AP, -12⚡)", de: "Map-Pool-Minispiele (-1 AP, -12⚡)" })}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                  {(["aim", "reaction", "smoke", "defuse", "peek", "spray"] as const).map((gk) => (
                    <button
                      key={gk}
                      type="button"
                      className="btn btn-sm"
                      disabled={state.ap <= 0 || state.stats.energy < 12}
                      onClick={() => setTrainingGame(gk)}
                    >
                      {gk === "aim"
                        ? pickLang(lang, { fr: "🎯 Aim", en: "🎯 Aim", es: "🎯 Aim", pt: "🎯 Aim", ru: "🎯 Аим", de: "🎯 Aim" })
                        : gk === "reaction"
                          ? pickLang(lang, { fr: "⚡ Réaction", en: "⚡ Reaction", es: "⚡ Reacción", pt: "⚡ Reação", ru: "⚡ Реакция", de: "⚡ Reaktion" })
                          : gk === "smoke"
                            ? pickLang(lang, { fr: "💨 Smokes", en: "💨 Smokes", es: "💨 Humos", pt: "💨 Smokes", ru: "💨 Смоки", de: "💨 Smokes" })
                            : gk === "defuse"
                              ? pickLang(lang, { fr: "🛡️ Defuse", en: "🛡️ Defuse", es: "🛡️ Defuse", pt: "🛡️ Defuse", ru: "🛡️ Дефьюз", de: "🛡️ Defuse" })
                              : gk === "peek"
                                ? pickLang(lang, { fr: "👀 Peek", en: "👀 Peek", es: "👀 Peek", pt: "👀 Peek", ru: "👀 Пик", de: "👀 Peek" })
                                : pickLang(lang, { fr: "🔫 Spray", en: "🔫 Spray", es: "🔫 Spray", pt: "🔫 Spray", ru: "🔫 Спрей", de: "🔫 Spray" })}
                    </button>
                  ))}
                </div>
                <div className="muted" style={{ fontSize: 10.5, marginBottom: 6 }}>
                  🗺️ {pickLang(lang, { fr: "Maps Workshop (Bonus Rôle)", en: "Workshop Maps (Role Bonus)", es: "Mapas Workshop (Bonus Rol)", pt: "Mapas Workshop (Bónus Função)", ru: "Карты Workshop (Бонус роли)", de: "Workshop-Maps (Rollen-Bonus)" })}
                </div>
                <div className="fm-action-grid">
                  {WORKSHOP_MAPS.map((m) => {
                    const reps = state.workshopProgress?.[m.id] ?? 0;
                    const tier = getWorkshopTier(reps);
                    const matched = m.bestRoles.includes(state.role);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className="btn btn-sm"
                        disabled={state.ap <= 0 || state.stats.energy < 14}
                        onClick={() => {
                          const res = trainWorkshopMap(state, m.id);
                          if (!res.ok) { notify(res.msg); return; }
                          const withMission = progressDailyMission(res.next, "workshop", 1);
                          commit(withMission, { text: res.msg, kind: "good" });
                          notify(res.msg);
                        }}
                        title={`${m.author} • +${m.primaryStat} / +${m.secondaryStat} (-14⚡)`}
                      >
                        {matched ? "★ " : ""}{m.name} <span style={{ color: tier.color, fontSize: 10 }}>({tier.label})</span>
                      </button>
                    );
                  })}
                </div>
                </div>
              </details>
            </div>

            {state.activeCareerArc && (
              <LazyErrorBoundary lang={lang}>
                <Suspense fallback={null}>
                  <CareerArcCard
                    state={state}
                    lang={lang}
                    onChoose={(idx) => {
                      const res = advanceCareerArc(state, idx, lang);
                      if (res.blocked) { notify(res.log); return; }
                      commit(res.next, { text: res.log, kind: res.finished ? "major" : "good" });
                      notify(res.log);
                    }}
                  />
                </Suspense>
              </LazyErrorBoundary>
            )}
            <div className="dash-section">
              <div className="dash-label">
                <span>🎯 {pickLang(lang, { fr: "Missions du Jour", en: "Daily Missions", es: "Misiones Diarias", pt: "Missões Diárias", ru: "Ежедневные задания", de: "Tagesmissionen" })}</span>
                <span className="tag tag-gold">🔥 {pickLang(lang, { fr: "Série", en: "Streak", es: "Racha", pt: "Sequência", ru: "Серия", de: "Serie" })} {ensureDailyMissions(state).streak}{pickLang(lang, { fr: "j", en: "d", es: "d", pt: "d", ru: "д", de: "T" })}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {ensureDailyMissions(state).missions.map((m) => (
                  <div key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 12 }}>
                    <span>{tr(lang, m.label)} ({m.progress}/{m.target})</span>
                    <button
                      type="button"
                      className={`btn btn-sm ${m.progress >= m.target && !m.claimed ? "btn-primary" : ""}`}
                      disabled={m.claimed || m.progress < m.target}
                      onClick={() => {
                        const res = claimDailyMission(state, m.id);
                        if (!res.ok) { notify(res.msg); return; }
                        commit(res.next, { text: res.msg, kind: "good" });
                        notify(res.msg);
                      }}
                    >
                      {m.claimed ? "✓" : `+$${m.rewardCash}`}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="dash-section">
              <div className="dash-label"><span>{t.home.evening}</span></div>
              <div className="fm-action-grid">
                <button className="btn btn-primary btn-sm" disabled={state.ap <= 0 || state.stats.energy < 16 || matchOpen} onClick={() => startFaceitMatch()}>{t.home.startFaceit}</button>
                <button className="btn btn-sm" disabled={state.ap <= 0 || state.dailyQ.stream <= 0} onClick={() => doDaily("stream")}>Live Twitch ({state.dailyQ.stream}/1)</button>
                {state.isCoach && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ gridColumn: "1 / -1" }}
                    disabled={state.ap <= 0}
                    onClick={() => {
                      const res = runHeadCoachPrep(state);
                      if (!res.ok) { notify(res.msg); return; }
                      commit(res.next, { text: res.msg, kind: "good" });
                      notify(res.msg);
                    }}
                  >
                    🧠 Head Coach Prep (+8% PRAC, +$140)
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ gridColumn: "1 / -1" }}
                  disabled={state.ap <= 0 || state.money < 120 || state.mentalResetMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}`}
                  onClick={() => {
                    const res = runMentalResetSession(state, lang);
                    if (!res.ok) { notify(res.msg); return; }
                    commit(res.next, { text: res.msg, kind: "good" });
                    notify(res.msg);
                  }}
                >
                  🧘 {pickLang(lang, { fr: "Psychologue Esport ($120, -30 Tilt)", en: "Sports Psychologist ($120, -30 Tilt)", es: "Psicólogo Esport ($120, -30 Tilt)", pt: "Psicólogo Esport ($120, -30 Tilt)", ru: "Спорт. психолог ($120, -30 Tilt)", de: "Sportpsychologe ($120, -30 Tilt)" })}
                </button>
              </div>
            </div>

            <div className="dash-section">
              <div className="dash-label"><span>{t.home.quickActions}</span></div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <select className="select" style={{ padding: "6px 10px", fontSize: 12, flex: 1 }} value={autoFocus} onChange={(e) => setAutoFocus(e.target.value as typeof autoFocus)} aria-label="Focus skip">
                  <option value="balanced">{pickLang(lang, { fr: "Focus : Équilibré", en: "Focus: Balanced", es: "Enfoque: Equilibrado", pt: "Foco: Equilibrado", ru: "Фокус: Баланс", de: "Fokus: Ausgewogen" })}</option>
                  <option value="aim">{pickLang(lang, { fr: "Focus : Aim / DM", en: "Focus: Aim / DM", es: "Enfoque: Aim / DM", pt: "Foco: Aim / DM", ru: "Фокус: Aim / DM", de: "Fokus: Aim / DM" })}</option>
                  <option value="sense">{pickLang(lang, { fr: "Focus : Démos & Maps", en: "Focus: Demos & Maps", es: "Enfoque: Demos y Mapas", pt: "Foco: Demos e Mapas", ru: "Фокус: Демо и Карты", de: "Fokus: Demos & Maps" })}</option>
                  <option value="stream">{pickLang(lang, { fr: "Focus : Stream & Rep", en: "Focus: Stream & Rep", es: "Enfoque: Stream y Rep", pt: "Foco: Stream e Rep", ru: "Фокус: Стрим и Реп", de: "Fokus: Stream & Ruf" })}</option>
                  <option value="rest">{pickLang(lang, { fr: "Focus : Récup & Mental", en: "Focus: Recovery & Mental", es: "Enfoque: Descanso y Mental", pt: "Foco: Recuperação e Mental", ru: "Фокус: Отдых и Ментал", de: "Fokus: Erholung & Mental" })}</option>
                </select>
                <button className="btn btn-sm" disabled={state.skipAp.month <= 0} onClick={() => handleSkip("month")}>Skip ({state.skipAp.month}/1)</button>
                <button className="btn btn-sm" disabled={state.skipAp.year <= 0} onClick={() => handleSkip("year")}>{pickLang(lang, { fr: "+1 An", en: "+1 Year", es: "+1 Año", pt: "+1 Ano", ru: "+1 Год", de: "+1 Jahr" })} ({state.skipAp.year}/1)</button>
                <button
                  className="btn btn-sm"
                  disabled={state.drinks <= 0 || caffeine >= 2}
                  onClick={() => {
                    setCaffeine((c) => c + 1);
                    commit(
                      { ...state, drinks: state.drinks - 1, stats: { ...state.stats, energy: clamp(state.stats.energy + 20) } },
                      {
                        text: pickLang(lang, {
                          fr: "Canette bue (+20 Énergie)",
                          en: "Energy drink (+20 Energy)",
                          es: "Bebida energética (+20 Energía)",
                          pt: "Energético (+20 Energia)",
                          ru: "Энергетик (+20 Энергии)",
                          de: "Energy-Drink (+20 Energie)"
                        }),
                        kind: "good"
                      }
                    );
                    playBeep(660, 0.05);
                  }}
                >
                  {t.home.caffeine} +20 ({state.drinks})
                </button>
              </div>
            </div>
          </div>

          <div className="dash-panel">
            <div className="dash-panel-head">
              <strong>{t.home.attributesLog}</strong>
              <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11.5 }}>{state.matchesPlayed} {t.home.matches}</span>
            </div>
            <div className="grid-2" style={{ gap: "14px 22px", marginBottom: 10 }}>
              {([
                ["aim", t.home.aim],
                ["sense", t.home.sense],
                ["mental", t.home.mental],
                ["clutch", t.home.clutch],
                ["energy", t.home.energy],
                ["health", t.home.health],
                ["form", t.home.form],
                ["rep", t.home.rep]
              ] as Array<[keyof PlayerState["stats"], string]>).map(([k, label]) => {
                const v = state.stats[k];
                const barColor =
                  k === "health" || k === "energy" || k === "mental" || k === "form"
                    ? v >= 75 ? "var(--green)" : v >= 40 ? "var(--accent)" : "var(--red)"
                    : k === "rep" ? "var(--gold)" : "var(--ct)";
                return (
                  <div key={k}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontVariantNumeric: "tabular-nums" }}>
                      <span style={{ color: "var(--text-secondary)", fontWeight: 500 }}>{label}</span>
                      <strong style={{ fontFamily: "var(--mono)" }}>{v}</strong>
                    </div>
                    <div className="stat-bar"><div className="stat-fill" style={{ width: `${v}%`, background: barColor }} /></div>
                  </div>
                );
              })}
              {/* Loyauté / Trahison bar */}
              {(() => {
                const loyalty = state.loyaltyScore ?? 100;
                const betrayals = state.betrayedTeams?.length ?? 0;
                const barColor = loyalty >= 70 ? "var(--green)" : loyalty >= 40 ? "var(--accent)" : "var(--red)";
                return (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontVariantNumeric: "tabular-nums" }}>
                      <span style={{ color: "var(--text-secondary)", fontWeight: 500 }}>
                        {t.home.loyalty} {betrayals > 0 ? `(${betrayals})` : ""}
                      </span>
                      <strong style={{ fontFamily: "var(--mono)" }}>{loyalty}</strong>
                    </div>
                    <div className="stat-bar"><div className="stat-fill" style={{ width: `${loyalty}%`, background: barColor }} /></div>
                  </div>
                );
              })()}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontVariantNumeric: "tabular-nums" }}>
                  <span style={{ color: "var(--text-secondary)", fontWeight: 500 }}>{t.home.friends}</span>
                  <strong style={{ fontFamily: "var(--mono)" }}>{(state.friendPool ?? []).filter((f) => f.added).length}</strong>
                </div>
                <div className="stat-bar">
                  <div
                    className="stat-fill"
                    style={{
                      width: `${Math.min(100, ((state.friendPool ?? []).filter((f) => f.added).length) * 12)}%`,
                      background: "var(--ct)"
                    }}
                  />
                </div>
              </div>
            </div>

            <details className="home-fold" open={state.matchesPlayed >= 3}>
              <summary>
                <span>
                  📊 {pickLang(lang, {
                    fr: "Profil 5 axes & Checklist",
                    en: "5-axis Profile & Checklist",
                    es: "Perfil 5 ejes y Checklist",
                    pt: "Perfil 5 eixos e Checklist",
                    ru: "Профиль и чеклист",
                    de: "5-Achsen-Profil & Checkliste"
                  })}
                </span>
                <span className="muted" style={{ fontSize: 10.5 }}>
                  {pickLang(lang, { fr: "Afficher / masquer", en: "Show / hide", es: "Mostrar / ocultar", pt: "Mostrar / ocultar", ru: "Показать / скрыть", de: "Ein-/ausklappen" })}
                </span>
              </summary>
              <div className="home-fold-body">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 10, alignItems: "center" }}>
              <RadarChartSvg
                axes={computePlayerRadarAxes(state.stats, state.pracLevel, lang)}
                size={190}
                title={pickLang(lang, {
                  fr: "Profil 5 axes",
                  en: "5-axis profile",
                  es: "Perfil 5 ejes",
                  pt: "Perfil 5 eixos",
                  ru: "Профиль (5 осей)",
                  de: "5-Achsen-Profil"
                })}
              />
              <PreMonthChecklistCard
                state={state}
                lang={lang}
                onNavigate={(dest) => setTab(dest)}
              />
            </div>
              </div>
            </details>
            <details className="home-fold" open={state.matchesPlayed >= 3}>
              <summary>
                <span>
                  🎯 {pickLang(lang, {
                    fr: "Objectifs de saison & Préparation",
                    en: "Season Objectives & Prep",
                    es: "Objetivos de temporada y Prep",
                    pt: "Objetivos da temporada e Prep",
                    ru: "Цели сезона и подготовка",
                    de: "Saisonziele & Vorbereitung"
                  })}
                </span>
                <span className="muted" style={{ fontSize: 10.5 }}>
                  {pickLang(lang, { fr: "Afficher / masquer", en: "Show / hide", es: "Mostrar / ocultar", pt: "Mostrar / ocultar", ru: "Показать / скрыть", de: "Ein-/ausklappen" })}
                </span>
              </summary>
              <div className="home-fold-body">
            <SeasonObjectivesCard
              state={state}
              lang={lang}
              onClaim={(objectiveId) => {
                const res = claimSeasonObjectiveReward(state, objectiveId, lang);
                if (!res.ok) { notify(res.msg); return; }
                commit(res.next, { text: res.msg, kind: "good" });
                notify(res.msg);
              }}
              onMentalCamp={() => {
                const res = runMentalCampSink(state, lang);
                if (!res.ok) { notify(res.msg); return; }
                commit(res.next, { text: res.msg, kind: "good" });
                notify(res.msg);
              }}
              onOvergrind={() => {
                const res = runOvergrindRiskReward(state, lang);
                if (!res.ok) { notify(res.msg); return; }
                commit(res.next, { text: res.msg, kind: "normal" });
                notify(res.msg);
              }}
            />
              </div>
            </details>

            <div
              className="dash-kpi-strip"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(112px, 1fr))",
                gap: 8,
                paddingTop: 12,
                paddingBottom: 12
              }}
            >
              {([
                { kind: "major" as const, label: "Majors", value: String(state.majorsWon), title: "Majors gagnés" },
                { kind: "slam" as const, label: "Grand Slam", value: String(state.sTierWins), title: "Lingots Grand Slam (S-Tier)" },
                { kind: "mvp" as const, label: "MVPs", value: String(state.mvps), title: "Médailles MVP" },
                { kind: "top20" as const, label: "Stickers", value: String(state.majorsWon), title: "Stickers Major" },
                { kind: "award" as const, label: "Pick'Em", value: String((state.pickemMedals ?? []).length), title: "Pick'Em Coins" }
              ]).map((kpi) => (
                <div
                  key={kpi.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "6px 8px",
                    borderRadius: 8,
                    background: "rgba(255,255,255,0.025)",
                    border: "1px solid var(--border)"
                  }}
                >
                  <TrophySprite kind={kpi.kind} size={18} label={kpi.title} />
                  <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15, minWidth: 0 }}>
                    <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--muted)", fontWeight: 700 }}>
                      {kpi.label}
                    </span>
                    <strong style={{ fontFamily: "var(--mono)", fontSize: 15, color: "var(--text)" }}>
                      {kpi.value}
                    </strong>
                  </div>
                </div>
              ))}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.025)",
                  border: "1px solid var(--border)",
                  lineHeight: 1.15
                }}
              >
                <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--muted)", fontWeight: 700 }}>LANs</span>
                <strong style={{ fontFamily: "var(--mono)", fontSize: 15, color: "var(--text)" }}>{state.lansPlayed}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.025)",
                  border: "1px solid var(--border)",
                  lineHeight: 1.15
                }}
              >
                <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--muted)", fontWeight: 700 }}>{t.home.caffeine}</span>
                <strong style={{ fontFamily: "var(--mono)", fontSize: 15, color: "var(--text)" }}>{caffeine}/2</strong>
              </div>
            </div>

            {(state.majorsWon > 0 || state.mvps > 0 || state.sTierWins > 0) && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center", marginBottom: 10 }}>
                {Array.from({ length: Math.min(state.majorsWon, 8) }).map((_, i) => (
                  <TrophySprite key={`p-maj-${i}`} kind="major" size={20} label={`Major #${i + 1}`} />
                ))}
                {Array.from({ length: Math.min(state.sTierWins, 8) }).map((_, i) => (
                  <TrophySprite key={`p-lan-${i}`} kind="lan" size={18} label={`S-Tier LAN #${i + 1}`} />
                ))}
                {Array.from({ length: Math.min(state.mvps, 10) }).map((_, i) => (
                  <TrophySprite key={`p-mvp-${i}`} kind="mvp" size={18} label={`MVP #${i + 1}`} />
                ))}
              </div>
            )}

            {(() => {
              const ageCaps = getAgeStatCaps(state.age);
              const eloCap = getEloStatCap(state.elo);
              return (
                <>
                  {eloCap < 100 && (
                    <div
                      className="tag"
                      style={{ display: "inline-block", marginBottom: 8, marginRight: 6, fontSize: 10.5 }}
                      title={pickLang(lang, {
                        fr: "Monte ton Elo FACEIT pour débloquer des plafonds Aim / Clutch / Game Sense plus élevés.",
                        en: "Climb FACEIT Elo to unlock higher Aim / Clutch / Game Sense caps.",
                        es: "Sube Elo en FACEIT para desbloquear límites más altos.",
                        pt: "Suba Elo na FACEIT para liberar limites maiores.",
                        ru: "Поднимай Elo на FACEIT, чтобы открыть лимит статов выше.",
                        de: "Steigere FACEIT-Elo für höhere Stat-Limits."
                      })}
                    >
                      🔒 {pickLang(lang, { fr: "Cap Elo", en: "Elo Cap", es: "Tope Elo", pt: "Teto Elo", ru: "Лимит Elo", de: "Elo-Limit" })}: {eloCap}
                    </div>
                  )}
                  {ageCaps.stage !== "prime" && (
                    <div className={`tag ${ageCaps.stage === "decline" ? "tag-ko" : "tag-gold"}`} style={{ display: "inline-block", marginBottom: 8, marginRight: 6 }}>
                      {ageCaps.stage === "decline"
                        ? pickLang(lang, {
                            fr: `⏳ Déclin rapide (${state.age} ans)`,
                            en: `⏳ Rapid decline (${state.age} y/o)`,
                            es: `⏳ Declive rápido (${state.age} años)`,
                            pt: `⏳ Declínio rápido (${state.age} anos)`,
                            ru: `⏳ Быстрый спад (${state.age} лет)`,
                            de: `⏳ Schneller Abbau (${state.age} J.)`
                          })
                        : pickLang(lang, {
                            fr: `🕰️ Vétéran (${state.age} ans)`,
                            en: `🕰️ Veteran (${state.age} y/o)`,
                            es: `🕰️ Veterano (${state.age} años)`,
                            pt: `🕰️ Veterano (${state.age} anos)`,
                            ru: `🕰️ Ветеран (${state.age} лет)`,
                            de: `🕰️ Veteran (${state.age} J.)`
                          })}{" "}
                      • {pickLang(lang, { fr: "Plafond Aim", en: "Aim Cap", es: "Tope Aim", pt: "Teto Aim", ru: "Предел Aim", de: "Aim-Limit" })} {ageCaps.aim} / Clutch {ageCaps.clutch}
                    </div>
                  )}
                  {(state.injuryMonthsLeft ?? 0) > 0 && (
                    <div className="tag tag-ko" style={{ display: "inline-block", marginBottom: 8, marginRight: 6 }}>
                      {pickLang(lang, {
                        fr: "🩹 Tendinite / Burnout (-1 AP)",
                        en: "🩹 Tendonitis / Burnout (-1 AP)",
                        es: "🩹 Tendinitis / Burnout (-1 AP)",
                        pt: "🩹 Tendinite / Burnout (-1 AP)",
                        ru: "🩹 Тендинит / Выгорание (-1 AP)",
                        de: "🩹 Sehnenentzündung / Burnout (-1 AP)"
                      })}
                    </div>
                  )}
                </>
              );
            })()}
            {state.tiltLevel > 0 && <div className="tag tag-ko" style={{ display: "inline-block", marginBottom: 10 }}>TILT : {state.tiltLevel}% (-{Math.round(state.tiltLevel * 0.2)}% rounds)</div>}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, paddingBottom: 12, borderBottom: "1px solid var(--border)", marginBottom: 10, flexWrap: "wrap" }}>
              {(() => {
                const hackStage = getHackusationStage(state.hackusations ?? 0);
                const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
                const povUsed = state.povMonthKey === monthKey;
                const drop = getPovCleanupDelta(state);
                return (
                  <>
                    <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                      {pickLang(lang, { fr: "Hackusations", en: "Hackusations", es: "Hackusations", pt: "Hackusations", ru: "Подозрения", de: "Hackusations" })} : <strong style={{ fontFamily: "var(--mono)", color: hackStage.color }}>{state.hackusations ?? 0}%</strong>{" "}
                      <span className="tag" style={{ fontSize: 9.5, borderColor: hackStage.color, color: hackStage.color }}>{hackStage.label}</span>
                    </span>
                    <button
                      className="btn btn-sm"
                      disabled={(state.hackusations ?? 0) <= 0 || povUsed || state.ap <= 0}
                      onClick={() => {
                        commit(
                          {
                            ...state,
                            ap: state.ap - 1,
                            povMonthKey: monthKey,
                            hackusations: Math.max(0, (state.hackusations ?? 0) - drop)
                          },
                          {
                            text: pickLang(lang, {
                              fr: `POV / Handcam postée (-${drop}% hackusations, -1 AP)`,
                              en: `POV / Handcam posted (-${drop}% hackusations, -1 AP)`,
                              es: `POV / Handcam publicada (-${drop}% hackusations, -1 AP)`,
                              pt: `POV / Handcam postada (-${drop}% hackusations, -1 AP)`,
                              ru: `POV / хендкам выложены (-${drop}% подозрений, -1 AP)`,
                              de: `POV / Handcam gepostet (-${drop}% Hackusations, -1 AP)`
                            }),
                            kind: "good"
                          }
                        );
                        notify(pickLang(lang, {
                          fr: `POV / Handcam postée (-${drop}% hackusations)`,
                          en: `POV / Handcam posted (-${drop}% hackusations)`,
                          es: `POV / Handcam publicada (-${drop}% hackusations)`,
                          pt: `POV / Handcam postada (-${drop}% hackusations)`,
                          ru: `POV / хендкам выложены (-${drop}% подозрений)`,
                          de: `POV / Handcam gepostet (-${drop}% Hackusations)`
                        }));
                        playBeep(520, 0.06);
                      }}
                    >
                      {povUsed ? t.home.povPosted : t.home.povPost}
                    </button>
                  </>
                );
              })()}
            </div>
            <div className="fm-log-filters" role="group" aria-label={pickLang(lang, { fr: "Filtrer les logs", en: "Filter logs", es: "Filtrar registros", pt: "Filtrar logs", ru: "Фильтр логов", de: "Logs filtern" })}>
              {([
                { id: "all", label: pickLang(lang, { fr: "Tout", en: "All", es: "Todo", pt: "Tudo", ru: "Все", de: "Alle" }) },
                { id: "matches", label: pickLang(lang, { fr: "Matchs", en: "Matches", es: "Partidos", pt: "Partidas", ru: "Матчи", de: "Matches" }) },
                { id: "pro_money", label: pickLang(lang, { fr: "Pro & Argent", en: "Pro & Cash", es: "Pro y Dinero", pt: "Pro e Grana", ru: "Про и кэш", de: "Pro & Geld" }) },
                { id: "drama", label: pickLang(lang, { fr: "Drama", en: "Drama", es: "Drama", pt: "Drama", ru: "Драма", de: "Drama" }) }
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`btn btn-sm fm-log-filter-btn ${logFilter === f.id ? "btn-primary" : ""}`}
                  onClick={() => setLogFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="log-list">
              {(() => {
                const filteredLogs = state.logs.filter((l) => matchesLogFilter(l, logFilter));
                if (filteredLogs.length === 0) {
                  return (
                    <div className="muted" style={{ fontSize: 12, padding: "8px 4px" }}>
                      {pickLang(lang, {
                        fr: "Aucun log dans cette catégorie.",
                        en: "No logs in this category.",
                        es: "No hay registros en esta categoría.",
                        pt: "Nenhum log nesta categoria.",
                        ru: "В этой категории нет записей.",
                        de: "Keine Logs in dieser Kategorie."
                      })}
                    </div>
                  );
                }
                return filteredLogs.map((l, i) => (
                  <div key={i} className={`log-item ${l.kind}`}>
                    <span style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 11, flexShrink: 0 }}>{l.date}</span>
                    <span>{l.text}</span>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}

      <LazyErrorBoundary lang={lang}>
      <Suspense fallback={<div className="card muted">{tr(lang, "Chargement du module...")}</div>}>
      {tab === "faceit" && (
        <FaceitTab
          state={state}
          lang={lang}
          onStartMatch={(opts) => { setTab("play"); startFaceitMatch(opts); }}
          onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "good" } : undefined)}
          notify={notify}
        />
      )}
      {tab === "esea" && (
        <EseaTab
          state={state}
          lang={lang}
          onPlayMatchRoom={(opp) => {
            if (isPlayerRosterIncomplete(state)) {
              notify(pickLang(lang, {
                fr: "⚠️ Effectif incomplet (4/5) — recrute un 5e joueur dans Contrats avant de jouer.",
                en: "⚠️ Incomplete roster (4/5) — add a 5th player in Contracts before playing.",
                es: "⚠️ Plantilla incompleta (4/5) — añade un 5.º jugador en Contratos.",
                pt: "⚠️ Elenco incompleto (4/5) — adicione um 5.º jogador em Contratos.",
                ru: "⚠️ Неполный состав (4/5) — добавь 5-го игрока в Контрактах.",
                de: "⚠️ Unvollständiges Roster (4/5) — 5. Spieler in Verträge holen."
              }));
              return;
            }
            if (matchOpen) { notify(pickLang(lang, { fr: "Un match est déjà en cours.", en: "A match is already open.", es: "Ya hay un partido abierto.", pt: "Já há um jogo aberto.", ru: "Матч уже открыт.", de: "Ein Match läuft bereits." })); return; }
            const eseaSt = state.eseaState;
            const passOk = Boolean(eseaSt && eseaSt.passPlan !== "none" && eseaSt.passMonthsLeft > 0);
            const playerRow = eseaSt?.standings?.find((r) => r.isPlayer);
            const playoffOk = Boolean(
              opp.playoffStage &&
                eseaSt?.playoffs &&
                eseaSt.playoffs.seasonNumber === eseaSt.seasonNumber &&
                eseaSt.playoffs.stage === opp.playoffStage
            );
            if (!playoffOk && (!passOk || (playerRow && playerRow.wins + playerRow.losses >= 14))) {
              notify(pickLang(lang, {
                fr: "Pass ESEA actif et saison non terminée requis.",
                en: "Active ESEA Pass and unfinished season required.",
                es: "Pase ESEA activo y temporada sin terminar requeridos.",
                pt: "Passe ESEA ativo e temporada em andamento requeridos.",
                ru: "Нужен активный пропуск ESEA и незавершённый сезон.",
                de: "Aktiver ESEA-Pass und laufende Saison erforderlich."
              }));
              return;
            }
            if (state.ap <= 0) { notify("Plus d'AP ce mois-ci !"); return; }
            if (state.stats.energy < 16) { notify("Énergie insuffisante (-16 ⚡) !"); return; }
            cancelMatchSubmitRef.current = false;
            setPendingEseaOpp(opp);
            setPendingFiveStack(false);
            setTab("play");
            setMatchOpen(true);
          }}
          onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "good" } : undefined)}
          notify={notify}
        />
      )}

      {tab === "academy" && <AcademyTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "major" } : undefined)} notify={notify} />}

      {tab === "contracts" && <ContractsTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "major" } : undefined)} notify={notify} />}

      {tab === "hltv" && (
        <HltvTab
          state={state}
          lang={lang}
          onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "major" } : undefined)}
          notify={notify}
          onOpenPickem={() => setShowPickem(true)}
          onOpenAwards={() => setShowAwards(true)}
        />
      )}

      {tab === "youtube" && (
        <YoutubeTab
          state={state}
          lang={lang}
          onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "good" } : undefined)}
          notify={notify}
        />
      )}

      {tab === "social" && (
        <SocialFeedTab
          state={state}
          lang={lang}
          onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "normal" } : undefined)}
          notify={notify}
        />
      )}

      {tab === "cases" && <CasesTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "good" } : undefined)} notify={notify} />}
      {tab === "comps" && <CompsTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "good" } : undefined)} notify={notify} />}
      {tab === "structure" && <StructureTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "major" } : undefined)} notify={notify} />}
      {tab === "relations" && <RelationsTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "leak" } : undefined)} notify={notify} />}
      {tab === "seek" && <SeekTeamTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "good" } : undefined)} notify={notify} />}
      {tab === "proteam" && <ProTeamTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "good" } : undefined)} notify={notify} />}
      {tab === "shop" && <ShopTab state={state} lang={lang} onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "good" } : undefined)} notify={notify} />}
      {tab === "dark" && (
        <DarkMarketTab
          state={state}
          lang={lang}
          onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "bad" } : undefined)}
          onBanned={(banType, summary) => {
            const bannedState = { ...state, ended: true, banType, suspicion: 100, pendingEventId: undefined };
            recordBannedCareerInShame(bannedState, banType);
            commit(bannedState, { text: `⛔ ${banType} : ${summary}`, kind: "bad" });
            setEndInfo({ badge: `Banni (${banType})`, summary });
          }}
          notify={notify}
        />
      )}
      {tab === "hof" && (
        <HofTab
          state={state}
          lang={lang}
          onRetire={() => handleRetireCareer()}
          onUpdate={(next, msg) => {
            commit(next, msg ? { text: msg, kind: "good" } : undefined);
            if (msg) notify(msg);
          }}
        />
      )}
      </Suspense>
      </LazyErrorBoundary>
        </main>
      </div>

      <LazyErrorBoundary lang={lang}>
      <Suspense fallback={null}>
      {showPickem && (
        <PickemModal
          year={state.year}
          lang={lang}
          worldState={state.worldState}
          onClose={() => setShowPickem(false)}
          onResult={(medal) => {
            const alreadyDone = (state.pickemMedals ?? []).some((m) => m.year === state.year);
            if (alreadyDone) {
              notify(pickLang(lang, {
                fr: `Pick'Em ${state.year} déjà validé pour cette saison.`,
                en: `Pick'Em ${state.year} already completed for this season.`,
                es: `Pick'Em ${state.year} ya completado esta temporada.`,
                pt: `Pick'Em ${state.year} já concluído nesta temporada.`,
                ru: `Pick'Em ${state.year} уже пройден в этом сезоне.`,
                de: `Pick'Em ${state.year} diese Saison bereits abgeschlossen.`
              }));
              return;
            }
            commit(
              {
                ...state,
                fans: state.fans + 500,
                pickemMedals: [...(state.pickemMedals ?? []), { year: state.year, medal }]
              },
              {
                text: pickLang(lang, {
                  fr: `🏆 Pick'Em ${state.year} : Médaille ${medal} (+500 fans)`,
                  en: `🏆 Pick'Em ${state.year}: ${medal} Medal (+500 fans)`,
                  es: `🏆 Pick'Em ${state.year}: Medalla ${medal} (+500 fans)`,
                  pt: `🏆 Pick'Em ${state.year}: Medalha ${medal} (+500 fãs)`,
                  ru: `🏆 Pick'Em ${state.year}: медаль ${medal} (+500 фанатов)`,
                  de: `🏆 Pick'Em ${state.year}: ${medal}-Medaille (+500 Fans)`
                }),
                kind: "major"
              }
            );
            notify(pickLang(lang, {
              fr: `Médaille Pick'Em obtenue : ${medal} !`,
              en: `Pick'Em Medal unlocked: ${medal}!`,
              es: `¡Medalla Pick'Em obtenida: ${medal}!`,
              pt: `Medalha Pick'Em obtida: ${medal}!`,
              ru: `Получена медаль Pick'Em: ${medal}!`,
              de: `Pick'Em-Medaille erhalten: ${medal}!`
            }));
          }}
        />
      )}
      <CriticalDialogueModal
        state={state}
        lang={lang}
        onCommit={(next, log) => commit(next, log)}
        notify={notify}
      />
      {activeEvent && (
        <EventModal
          lang={lang}
          event={activeEvent}
          onChoice={(fx: EventChoiceFx, label: string) => {
            setActiveEvent(null);
            if (fx.ban) {
              const bannedState = { ...state, ended: true, banType: "ESIC 322" as const, suspicion: 100, pendingEventId: undefined };
              recordBannedCareerInShame(bannedState, "ESIC 322");
              commit(bannedState, { text: "⛔ Banni définitivement ESIC (322).", kind: "bad" });
              setEndInfo({ badge: "Banni ESIC (322)", summary: "L'enquête matchfixing met fin à ta carrière définitivement." });
              return;
            }
            commit({
              ...state,
              pendingEventId: undefined,
              elo: Math.max(100, Math.min(5000, state.elo + (fx.elo ?? 0))),
              money: Math.max(0, Math.round((state.money + (fx.money ?? 0)) * 100) / 100),
              totalEarned: (fx.money ?? 0) > 0 ? state.totalEarned + (fx.money ?? 0) : state.totalEarned,
              stats: {
                ...state.stats,
                aim: clamp(state.stats.aim + (fx.aim ?? 0)),
                sense: clamp(state.stats.sense + (fx.sense ?? 0)),
                mental: clamp(state.stats.mental + (fx.mental ?? 0)),
                energy: clamp(state.stats.energy + (fx.energy ?? 0)),
                rep: clamp(state.stats.rep + (fx.rep ?? 0)),
                form: clamp(state.stats.form + (fx.form ?? 0))
              }
            }, { text: `Événement : ${label}`, kind: (fx.mental ?? 0) < 0 ? "bad" : "good" });
            notify(`Choix validé : ${label}`);
          }}
        />
      )}
      {showAwards && (
        <AwardsModal
          state={{ ...state, year: state.month === 0 ? state.year - 1 : state.year }}
          lang={lang}
          onRecord={(entry) => {
            const exists = (state.awardsHistory ?? []).some((a) => a.year === entry.year);
            if (exists) return;
            commit(
              { ...state, awardsHistory: [entry, ...(state.awardsHistory ?? [])] },
              { text: `🏆 HLTV Awards ${entry.year} archivés (${entry.rank !== null ? `#${entry.rank}` : "Hors Top 20"})`, kind: "major" }
            );
          }}
          onClose={() => setShowAwards(false)}
        />
      )}
      {showAuth && (
        <AuthModal
          lang={lang}
          session={authSession}
          profile={authProfile}
          onAuthChange={(sess, prof) => { setAuthSession(sess); setAuthProfile(prof); }}
          onOpenAdmin={canOpenAdmin ? () => { setShowAuth(false); setShowAdmin(true); } : undefined}
          onClose={() => setShowAuth(false)}
        />
      )}
      {showAdmin && canOpenAdmin && (
        <AdminModal
          state={state}
          lang={lang}
          adminAccessToken={authProfile?.isAdmin ? authSession?.accessToken : undefined}
          adminUsername={authProfile?.username}
          onUpdate={(next, txt) => commit(next, txt ? { text: txt, kind: "major" } : undefined)}
          notify={notify}
          onClose={() => setShowAdmin(false)}
        />
      )}
      {showInbox && (() => {
        const items = buildUnifiedInbox(state, lang);
        return (
          <InboxDrawer
            items={items}
            readIds={new Set(inboxReadIds)}
            lang={lang}
            onMarkRead={(id) => markInboxRead([id])}
            onMarkAllRead={() => markInboxRead(items.map((i) => i.id))}
            onNavigate={(dest) => setTab(dest)}
            onClose={() => setShowInbox(false)}
          />
        );
      })()}
      {showFeedback && (
        <FeedbackModal
          lang={lang}
          defaultName={state.name}
          onClose={() => setShowFeedback(false)}
          onSent={() => notify("Merci pour ton feedback !")}
        />
      )}
      </Suspense>
      </LazyErrorBoundary>
      {trainingGame && (
        <LazyErrorBoundary lang={lang}>
          <Suspense fallback={null}>
            <TrainingMinigameModal
              kind={trainingGame}
              mapPoolNames={[...getActiveMapPoolForDate(state.year, state.month)]}
              lang={lang}
              onClose={() => setTrainingGame(null)}
              onFinish={(mapName, scorePct) => {
                const res = applyTrainingMinigameResult(state, trainingGame, mapName, scorePct, lang);
                setTrainingGame(null);
                if (!res.ok) { notify(res.msg); return; }
                commit(res.next, { text: res.msg, kind: "good" });
                notify(res.msg);
              }}
            />
          </Suspense>
        </LazyErrorBoundary>
      )}
      {patchNotesModalNode}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
