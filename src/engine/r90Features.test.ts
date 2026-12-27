import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createNewCareer } from "./gameLogic";
import { loadFromSlot, saveToSlot } from "./saveManager";
import {
  buildRoundKillfeed,
  estimateEnemyEconomy,
  getWeaponBonusForRole,
  stepEnemyEconomy,
  WEAPON_LOADOUTS
} from "./matchRoom2Engine";
import { createInitialScoreboard5v5 } from "./matchRoomV4Engine";
import { advanceCareerArc, CAREER_ARC_DEFS, maybeRollCareerArc, triggerCareerArc } from "./careerArcsEngine";
import { applyTrainingMinigameResult } from "./trainingMinigamesEngine";
import { saveStoredSession, submitHofScoreToSupabase } from "./auth";
import { localizeMatchScenario } from "../i18n/matchScenariosText";
import { MAP_SCENARIOS, ROLE_SCENARIOS } from "../data/roleScenarios";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import supabaseStatsRaw from "./supabaseStats.ts?raw";
import compsTabRaw from "../components/tabs/CompsTab.tsx?raw";
import darkMarketTabRaw from "../components/tabs/DarkMarketTab.tsx?raw";
import endScreenRaw from "../components/EndScreen.tsx?raw";

function makeMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() { return store.size; },
    clear: () => { store.clear(); },
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => { store.delete(k); },
    setItem: (k: string, v: string) => { store.set(k, String(v)); }
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", makeMemoryStorage());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Match Room 2.0 (loadouts, enemy economy, killfeed)", () => {
  it("exposes 6 balanced loadouts and grants role synergies", () => {
    expect(WEAPON_LOADOUTS).toHaveLength(6);
    expect(getWeaponBonusForRole("awp", "AWPer")).toBeGreaterThan(getWeaponBonusForRole("awp", "Support"));
    expect(getWeaponBonusForRole("hero_drop", "Support")).toBeGreaterThan(getWeaponBonusForRole("hero_drop", "AWPer"));
  });

  it("classifies and steps enemy economy accurately", () => {
    expect(estimateEnemyEconomy(4500, 0).tier).toBe("full");
    expect(estimateEnemyEconomy(2500, 1).tier).toBe("force");
    expect(estimateEnemyEconomy(900, 2).tier).toBe("eco");
    const won = stepEnemyEconomy(2500, 2, true);
    expect(won.lossStreak).toBe(0);
    expect(won.cash).toBeGreaterThan(2500);
    const lost = stepEnemyEconomy(4200, 0, false);
    expect(lost.lossStreak).toBe(1);
    expect(lost.cash).toBe(2200);
  });

  it("generates bounded killfeed lines matching scoreboard players", () => {
    const allies = [
      { name: "Kovax", flag: "🇫🇷", elo: 2000, isYou: true },
      { name: "Mate1", flag: "🇩🇰", elo: 2000 },
      { name: "Mate2", flag: "🇸🇪", elo: 2000 },
      { name: "Mate3", flag: "🇵🇱", elo: 2000 },
      { name: "Mate4", flag: "🇩🇪", elo: 2000 }
    ];
    const opps = [
      { name: "Opp1", flag: "🇷🇺", elo: 2000 },
      { name: "Opp2", flag: "🇺🇦", elo: 2000 },
      { name: "Opp3", flag: "🇧🇷", elo: 2000 },
      { name: "Opp4", flag: "🇫🇮", elo: 2000 },
      { name: "Opp5", flag: "🇦🇷", elo: 2000 }
    ];
    const board = createInitialScoreboard5v5(allies, opps, "AWPer");
    const kf = buildRoundKillfeed(board, true, 5, "awp", () => 0.1);
    expect(kf.length).toBeGreaterThanOrEqual(2);
    expect(kf.length).toBeLessThanOrEqual(4);
    expect(kf.every((l) => l.round === 5)).toBe(true);
  });
});

describe("Multi-step Career Arcs & F5 persistence", () => {
  it("progresses through 3 episodes and clears cleanly on completion", () => {
    let st = createNewCareer({ name: "ArcPro", originId: "FR", role: "IGL", startYear: 2027, birthYear: 2006, difficulty: "normal" });
    st = {
      ...st,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "FR", salary: 15000, yearsTotal: 2, monthsLeft: 24,
        monthsPlayed: 3, matchesInTeam: 5, trust: 70, benched: true, isTop5: true, minRating: 1.0,
        minMatches: 3, minPrac: 40, minChemistry: 50, majorsAtSign: 0, teammates: []
      }
    };
    const rolled = maybeRollCareerArc(st, () => 0.01);
    expect(rolled.activeCareerArc?.kind).toBe("bench_revenge");
    expect(Object.keys(CAREER_ARC_DEFS)).toHaveLength(4);

    // Save/load preserves activeCareerArc across F5
    saveToSlot(1, rolled);
    const reloaded = loadFromSlot(1);
    expect(reloaded?.activeCareerArc?.episode).toBe(1);
    expect(reloaded?.activeCareerArc?.kind).toBe("bench_revenge");

    const ep1 = advanceCareerArc(triggerCareerArc(st, "transfer_saga", "MOUZ"), 0, "en");
    expect(ep1.finished).toBe(false);
    expect(ep1.next.activeCareerArc?.episode).toBe(2);
    const ep2 = advanceCareerArc(ep1.next, 1, "de");
    expect(ep2.next.activeCareerArc?.episode).toBe(3);
    const ep3 = advanceCareerArc(ep2.next, 0, "fr");
    expect(ep3.finished).toBe(true);
    expect(ep3.next.activeCareerArc).toBeNull();
  });
});

describe("Interactive Map Pool Training Minigames", () => {
  it("enforces AP/energy guards and boosts target map + stat", () => {
    const base = createNewCareer({ name: "AimPro", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    const res = applyTrainingMinigameResult(base, "aim", "Mirage", 100, "en");
    expect(res.ok).toBe(true);
    expect(res.mapGain).toBe(6);
    expect(res.statGain).toBe(3);
    expect(res.next.ap).toBe(base.ap - 1);
    expect(res.next.mapPool?.Mirage).toBe(48);

    const noAp = applyTrainingMinigameResult({ ...base, ap: 0 }, "smoke", "Nuke", 80, "fr");
    expect(noAp.ok).toBe(false);
    const tired = applyTrainingMinigameResult({ ...base, stats: { ...base.stats, energy: 5 } }, "reaction", "Dust2", 80, "de");
    expect(tired.ok).toBe(false);
  });
});

describe("Online HoF submit RPC helper", () => {
  it("blocks anonymous callers and sends verified payload when signed in", async () => {
    const unauth = await submitHofScoreToSupabase({
      name: "Kovax", accountUsername: "u", legacy: 500, majors: 1, rating: 1.2, fans: 1000, role: "AWPer"
    });
    expect(unauth.ok).toBe(false);

    saveStoredSession({
      accessToken: "tok_test_123",
      refreshToken: "ref_test_123",
      userId: "11111111-1111-4111-8111-111111111111",
      email: "a@example.com",
      expiresAt: Date.now() + 3600_000
    });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    const okRes = await submitHofScoreToSupabase({
      name: "Kovax", accountUsername: "Paria", legacy: 1234.4, majors: 2, rating: 1.236, fans: 5000, role: "AWPer", bestTier: "Tier 1"
    });
    expect(okRes.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.p_legacy).toBe(1234);
    expect(body.p_rating).toBe(1.24);
  });
});

describe("r90 i18n & cleanup invariants", () => {
  it("translates all 48 Match Room scenarios in ES/PT/RU/DE and removes dead live_revision", () => {
    const all = [...ROLE_SCENARIOS, ...MAP_SCENARIOS];
    expect(all).toHaveLength(48);
    for (const lang of ["en", "es", "pt", "ru", "de"] as const) {
      for (const sc of all) {
        const loc = localizeMatchScenario(sc, lang);
        expect(loc.prompt.length).toBeGreaterThan(5);
        if (sc.id === "map_nuke_hut") {
          expect(loc.prompt).not.toBe(sc.prompt);
        }
      }
    }
    expect(supabaseStatsRaw).not.toContain("live_revision");
    expect(compsTabRaw).toContain('"Alle Formate"');
    expect(darkMarketTabRaw).toContain('"Verdacht:"');
    expect(endScreenRaw).toContain('"Karriere-Highlights"');
    const zeroOwner = HISTORICAL_CHALLENGES.find((c) => c.id === "zero_owner");
    expect(zeroOwner?.title.fr).toBe("Zero-to-Owner");
  });
});
