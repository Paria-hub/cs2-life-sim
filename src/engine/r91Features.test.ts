import { afterEach, describe, expect, it, vi } from "vitest";
import { getSeasonBestWorstMatches } from "../components/modals/SeasonSummaryModal";
import { buildRealHltvMercatoFeed as feedFromModule } from "./mercatoFeedEngine";
import { buildRealHltvMercatoFeed as feedFromMercato } from "./mercatoEngine";
import { fillPlayerRosterEmergency as fillFromGuard, isPlayerRosterIncomplete as incFromGuard } from "./mercatoRosterGuard";
import { fillPlayerRosterEmergency as fillFromMercato, isPlayerRosterIncomplete as incFromMercato } from "./mercatoEngine";
import { advanceCareerArc, CAREER_ARC_DEFS, maybeRollCareerArc, triggerCareerArc } from "./careerArcsEngine";
import { createNewCareer } from "./gameLogic";
import { createSeededRng, stepSeededRng } from "./seedRngEngine";
import { playArenaCue, playBeep, playWeaponSfx, resetAudioContextForTests, triggerHaptic } from "./sound";
import { PATCH_REVISION } from "../data/patchNotes";
import versionManifest from "../../public/version.json";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import hofTabRaw from "../components/tabs/HofTab.tsx?raw";
import appRaw from "../App.tsx?raw";

describe("r91 upgrades (bundle split, Season Summary, Match Room ambiance, Career Arcs, QA Red Team fixes)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetAudioContextForTests();
    delete (globalThis as Record<string, unknown>).window;
    delete (globalThis as Record<string, unknown>).navigator;
  });

  it("computes best and worst matches cleanly", () => {
    expect(getSeasonBestWorstMatches(undefined)).toEqual({ best: null, worst: null });
    expect(getSeasonBestWorstMatches([])).toEqual({ best: null, worst: null });

    const matches = [
      { date: "1/01/2026", enemy: "Team A", map: "Mirage", won: true, score: "13-9", rating: 1.18, eloDelta: 24, side: "CT" as const },
      { date: "2/01/2026", enemy: "Team B", map: "Inferno", won: false, score: "7-13", rating: 0.72, eloDelta: -22, side: "T" as const },
      { date: "3/01/2026", enemy: "Team C", map: "Nuke", won: true, score: "13-5", rating: 1.56, eloDelta: 28, side: "CT" as const }
    ];
    const res = getSeasonBestWorstMatches(matches);
    expect(res.best?.map).toBe("Nuke");
    expect(res.worst?.map).toBe("Inferno");
  });

  it("reuses a single AudioContext across many SFX calls, jitters pitch, and invokes vibrate", () => {
    let ctxCount = 0;
    let ctxState = "running";
    const freqs: number[] = [];
    const vibrate = vi.fn();
    class FakeAudioCtx {
      get state() { return ctxState; }
      currentTime = 0;
      destination = {};
      constructor() { ctxCount++; }
      createOscillator() {
        const osc = { frequency: { value: 0 }, connect() {}, start() { freqs.push(osc.frequency.value); }, stop() {} };
        return osc;
      }
      createGain() { return { gain: { value: 0 }, connect() {} }; }
      resume() { return Promise.resolve(); }
    }
    vi.stubGlobal("window", { AudioContext: FakeAudioCtx });
    vi.stubGlobal("navigator", { vibrate });
    resetAudioContextForTests();

    playWeaponSfx("headshot");
    playWeaponSfx("smoke");
    playWeaponSfx("flash");
    playWeaponSfx("clutch_win");
    playWeaponSfx("streak");
    playArenaCue("round_win");
    playArenaCue("round_loss");
    playArenaCue("halftime");
    triggerHaptic(18);

    expect(ctxCount).toBe(1);
    expect(vibrate).toHaveBeenCalled();

    // Suspended context resumes; closed context is recreated cleanly
    const resumeSpy = vi.spyOn(FakeAudioCtx.prototype, "resume");
    ctxState = "suspended";
    playBeep(440, 0.05);
    expect(resumeSpy).toHaveBeenCalledTimes(1);
    ctxState = "closed";
    playBeep(440, 0.05);
    expect(ctxCount).toBe(2);

    // Verify jitter produces bounded variation around base frequency
    for (let i = 0; i < 8; i++) playBeep(1000, 0.05, 0.06);
    const jittered = freqs.slice(-8);
    expect(jittered.every((f) => f >= 940 && f <= 1060)).toBe(true);
    expect(new Set(jittered).size).toBeGreaterThan(1);
  });

  it("covers all 6 Career Arcs in 6 languages, blocks unpaid arc choices, and rolls deterministically", () => {
    expect(Object.keys(CAREER_ARC_DEFS)).toHaveLength(6);
    const langs = ["fr", "en", "es", "pt", "ru", "de"] as const;
    for (const [kind, def] of Object.entries(CAREER_ARC_DEFS)) {
      for (const lang of langs) expect(def.label[lang].length, `${kind}.label.${lang}`).toBeGreaterThan(3);
      for (const ep of def.episodes) {
        for (const lang of langs) expect(ep.title[lang].length).toBeGreaterThan(3);
        const prompt = ep.prompt({ player: "Kovax", opp: "Vitality" });
        for (const lang of langs) expect(prompt[lang].length).toBeGreaterThan(5);
        for (const ch of ep.choices) {
          for (const lang of langs) {
            expect(ch.label[lang].length).toBeGreaterThan(2);
            expect(ch.logText[lang].length).toBeGreaterThan(3);
          }
        }
      }
    }

    // Paid choice blocked when money < cost (no free stat exploit)
    let broke = createNewCareer({ name: "Broke", originId: "FR", role: "Entry", startYear: 2026, birthYear: 2008, difficulty: "normal" });
    broke = { ...broke, money: 100 };
    broke = triggerCareerArc(broke, "visa_crisis", "Team Vitality");
    const blocked = advanceCareerArc(broke, 0, "en");
    expect(blocked.blocked).toBe(true);
    expect(blocked.next.activeCareerArc?.episode).toBe(1);
    expect(blocked.next.money).toBe(100);

    // Works cleanly with sufficient funds and finishes episode 3
    const funded = { ...broke, money: 600 };
    const ep1 = advanceCareerArc(funded, 0, "de");
    expect(ep1.blocked).toBeUndefined();
    expect(ep1.next.money).toBe(200);
    expect(ep1.next.activeCareerArc?.episode).toBe(2);
    const ep2 = advanceCareerArc(ep1.next, 1, "en");
    const ep3 = advanceCareerArc(ep2.next, 2, "fr");
    expect(ep3.finished).toBe(true);
    expect(ep3.next.activeCareerArc).toBeNull();

    // Deterministic seeded roll produces identical arc across runs
    const contracted = {
      ...broke,
      activeCareerArc: null,
      careerArcCooldownMonthKey: undefined,
      money: 1000,
      contract: {
        teamName: "Team Vitality", tier: 1 as const, country: "🇫🇷", salary: 3000, yearsTotal: 1,
        monthsLeft: 10, monthsPlayed: 2, matchesInTeam: 4, trust: 70, benched: false,
        isTop5: true, minRating: 1.05, minMatches: 2, minPrac: 40, minChemistry: 60, majorsAtSign: 0, teammates: []
      }
    };
    const r1 = maybeRollCareerArc(contracted, () => 0.1);
    const r2 = maybeRollCareerArc(contracted, () => 0.1);
    expect(r1.activeCareerArc?.kind).toBe(r2.activeCareerArc?.kind);
    expect(r1.activeCareerArc).not.toBeNull();
    const seen = new Set<string>();
    for (let step = 0; step < 80; step++) {
      const rng = createSeededRng(`seed-${step}`);
      let call = 0;
      const rolled = maybeRollCareerArc({ ...contracted, month: step % 12, year: 2026 }, () => (call++ === 0 ? 0.1 : rng()));
      if (rolled.activeCareerArc) seen.add(rolled.activeCareerArc.kind);
      expect(stepSeededRng("abc", step)).toBeTypeOf("function");
    }
    expect(seen.has("rookie_breakout")).toBe(true);
    expect(seen.has("visa_crisis")).toBe(true);
  });

  it("re-exports mercatoFeedEngine and mercatoRosterGuard identically and syncs version.json", () => {
    expect(feedFromMercato).toBe(feedFromModule);
    expect(fillFromMercato).toBe(fillFromGuard);
    expect(incFromMercato).toBe(incFromGuard);
    const st = createNewCareer({ name: "FeedCheck", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2006, difficulty: "normal" });
    const items = feedFromModule(st, 1);
    expect(items.length).toBeGreaterThanOrEqual(4);
    const players = items.map((i) => i.player.toLowerCase());
    expect(new Set(players).size).toBe(players.length);
    expect(versionManifest.revision).toBe(PATCH_REVISION);
    expect(PATCH_REVISION).toMatch(/^2026-12-27-r\d+$/);
  });

  it("protects EVERY Suspense boundary with LazyErrorBoundary and preserves Match Room guards & locks", () => {
    const appSuspCount = (appRaw.match(/<Suspense\b/g) ?? []).length;
    const appErrCount = (appRaw.match(/<LazyErrorBoundary\b/g) ?? []).length;
    expect(appSuspCount).toBeGreaterThanOrEqual(7);
    expect(appErrCount).toBe(appSuspCount);

    const hofSuspCount = (hofTabRaw.match(/<Suspense\b/g) ?? []).length;
    const hofErrCount = (hofTabRaw.match(/<LazyErrorBoundary\b/g) ?? []).length;
    expect(hofSuspCount).toBeGreaterThanOrEqual(1);
    expect(hofErrCount).toBe(hofSuspCount);

    expect(hofTabRaw).toContain("SeasonSummaryModal");
    expect(appRaw).toContain("stepSeededRng(afterChallenge.runSeed");
    expect(matchRoomRaw).toContain('playWeaponSfx("headshot")');
    expect(matchRoomRaw).toContain("disabled={Boolean(activeScenario)}");
    expect(matchRoomRaw).toContain("roundStreak");
    expect(matchRoomRaw).toContain("shotFeedback === \"hit\"");
    expect(matchRoomRaw).toContain("fr: \"TOUCHÉ\"");
    expect(matchRoomRaw).toContain("de: \"TREFFER\"");
    expect(matchRoomRaw).not.toContain('aria-label="Serveur"');
    expect(appRaw).toContain('<option value="fr">Français</option>');
    expect(startScreenRaw).toContain('<option value="fr">Français</option>');
    expect(startScreenRaw).toContain('<option value="de">Deutsch</option>');
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(startScreenRaw).toContain('const isCoachRole = r.id === "Coach";');
    expect(startScreenRaw).toContain('id="cs2-challenge"');
    expect(startScreenRaw).toContain("disabled={true}");
  });
});
