import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { adminResetGlobalStats, getStoredSession, parseAuthError, saveStoredSession, signUpAccount } from "./auth";
import { parseCareerCompareCode } from "./coachGearPodcastEngine";
import { createNewCareer } from "./gameLogic";
import { buildCareerStatsCsv } from "./realismMissionsExportEngine";
import { pullSlotsFromCloud, syncSlotsToCloud, saveToSlot } from "./saveManager";
import hofSql from "../../supabase/hof_anti_cheat.sql?raw";
import authSql from "../../supabase/auth_and_admin.sql?raw";
import presenceSql from "../../supabase/online_presence.sql?raw";
import cloudSql from "../../supabase/cloud_saves.sql?raw";
import resetSql from "../../supabase/reset_stats.sql?raw";
import gameStatsSql from "../../supabase/game_stats.sql?raw";
import swRaw from "../../public/sw.js?raw";
import indexHtmlRaw from "../../index.html?raw";
import deployYmlRaw from "../../.github/workflows/deploy.yml?raw";
import ciYmlRaw from "../../.github/workflows/ci.yml?raw";
import hltvTabRaw from "../components/tabs/HltvTab.tsx?raw";
import hofTabRaw from "../components/tabs/HofTab.tsx?raw";
import proPortraitRaw from "../components/ProPortrait.tsx?raw";
import errorBoundaryRaw from "../components/ErrorBoundary.tsx?raw";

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

describe("Database policy contracts", () => {
  it("hardens leaderboard submission RPC and table rules", () => {
    expect(hofSql).toMatch(/auth\.uid\(\)\s+IS\s+NULL/i);
    expect(hofSql).not.toMatch(/coalesce\(\s*v_verified_username\s*,\s*p_account_username/i);
    expect(hofSql).toMatch(/ENABLE\s+ROW\s+LEVEL\s+SECURITY/i);
    expect(hofSql).toMatch(/REVOKE\s+EXECUTE[\s\S]*FROM\s+PUBLIC,\s*anon/i);
    expect(hofSql).toMatch(/GRANT\s+EXECUTE[\s\S]*TO\s+authenticated/i);
    expect(hofSql).toMatch(/10\s+minutes/i);
  });

  it("hardens profiles, admin RPC, and stats scripts", () => {
    expect(authSql).toMatch(/REVOKE\s+ALL\s+ON\s+public\.profiles\s+FROM\s+PUBLIC,\s*anon,\s*authenticated/i);
    expect(authSql).toMatch(/GRANT\s+SELECT,\s*UPDATE\s*\(\s*username\s*\)\s+ON\s+public\.profiles\s+TO\s+authenticated/i);
    expect(authSql).toMatch(/BEFORE\s+UPDATE\s+ON\s+public\.profiles/i);
    expect(authSql).toMatch(/REVOKE\s+EXECUTE\s+ON\s+FUNCTION\s+public\.admin_reset_stats\(\)\s+FROM\s+PUBLIC,\s*anon/i);
    expect(authSql).toMatch(/SET\s+search_path\s*=\s*public,\s*pg_temp/i);
    expect(gameStatsSql).toMatch(/ENABLE\s+ROW\s+LEVEL\s+SECURITY/i);
    expect(gameStatsSql).toMatch(/REVOKE\s+EXECUTE\s+ON\s+FUNCTION\s+public\.decrement_total_careers\(\)\s+FROM\s+PUBLIC,\s*anon/i);
    expect(gameStatsSql).toMatch(/5\s+seconds/i);
    expect(resetSql).not.toMatch(/^UPDATE\s+public\.game_stats/im);
    expect(resetSql).not.toMatch(/CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.decrement_total_careers/i);
  });

  it("hardens online presence and cloud saves tables", () => {
    expect(presenceSql).toMatch(/REVOKE\s+ALL\s+ON\s+public\.online_presence\s+FROM\s+PUBLIC,\s*anon,\s*authenticated/i);
    expect(presenceSql).toMatch(/SET\s+search_path\s*=\s*public,\s*pg_temp/i);
    expect(presenceSql).toMatch(/5000/);
    expect(cloudSql).toMatch(/REVOKE\s+ALL\s+ON\s+public\.cloud_saves\s+FROM\s+PUBLIC,\s*anon/i);
    expect(cloudSql).toMatch(/jsonb_typeof\(payload\)\s*=\s*'object'/i);
  });
});

describe("Auth and error handling contracts", () => {
  it("never exposes raw server error strings", async () => {
    const leaked = parseAuthError('duplicate key value violates unique constraint "pg_internal_idx"');
    expect(leaked).not.toContain("pg_internal_idx");
    expect(leaked).not.toContain("duplicate key");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      text: async () => "ERROR: 42501 internal stack trace line 99"
    }));
    const res = await adminResetGlobalStats("tok");
    expect(res.ok).toBe(false);
    expect(res.error ?? "").not.toContain("42501");
    expect(res.error ?? "").not.toContain("stack trace");
  });

  it("rejects stored sessions without finite expiry and invalid signup usernames", async () => {
    localStorage.setItem("cs2_life_sim_auth_session_v1", JSON.stringify({
      accessToken: "abc",
      refreshToken: "def",
      userId: "11111111-1111-4111-8111-111111111111",
      email: "a@b.co"
    }));
    expect(getStoredSession()).toBeNull();

    saveStoredSession({
      accessToken: "abc",
      refreshToken: "def",
      userId: "11111111-1111-4111-8111-111111111111",
      email: "a@b.co",
      expiresAt: Date.now() + 60_000
    });
    expect(getStoredSession()?.userId).toBe("11111111-1111-4111-8111-111111111111");

    const badUser = await signUpAccount("player@example.com", "strongPass1", "bad name!<>");
    expect(badUser.ok).toBe(false);
  });

  it("keeps ErrorBoundary output generic in production", () => {
    expect(errorBoundaryRaw).toContain("import.meta.env.DEV");
  });
});

describe("Input, export, and cloud validation contracts", () => {
  it("neutralizes formula prefixes and quotes in career CSV export", () => {
    const career = createNewCareer({ name: "CsvTest", originId: "FR", role: "IGL", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    career.recentMatches = [
      { date: "01/01/2027", enemy: '=CMD|" /C calc"!A0', map: "Mirage", won: true, score: "13-5", rating: 1.3, eloDelta: 25, side: "CT" },
      { date: "02/01/2027", enemy: "Team, \"Quoted\"", map: "Nuke", won: false, score: "9-13", rating: 0.9, eloDelta: -20, side: "T" }
    ];
    const csv = buildCareerStatsCsv(career);
    expect(csv).toContain(`"'=CMD|"" /C calc""!A0"`);
    expect(csv).toContain(`"Team, ""Quoted"""`);
    expect(hltvTabRaw).toContain("replace(/[^a-zA-Z0-9_-]+/g");
  });

  it("bounds friend compare JSON parsing strictly", () => {
    const huge = " ".repeat(9000) + "{}";
    expect(parseCareerCompareCode(huge)).toBeNull();
    const outOfBounds = parseCareerCompareCode(JSON.stringify({
      name: "A".repeat(80),
      year: 9999,
      elo: 999999,
      rating: 42,
      majors: -5,
      mvps: 500,
      seed: "S".repeat(60)
    }));
    expect(outOfBounds).not.toBeNull();
    expect(outOfBounds!.name.length).toBeLessThanOrEqual(24);
    expect(outOfBounds!.seed.length).toBeLessThanOrEqual(24);
    expect(outOfBounds!.elo).toBe(5000);
    expect(outOfBounds!.rating).toBe(2.5);
    expect(outOfBounds!.majors).toBe(0);
    expect(outOfBounds!.mvps).toBe(100);
    expect(outOfBounds!.year).toBe(2100);
  });

  it("rejects unsafe photoUrl schemes and handles cloud errors explicitly", async () => {
    expect(proPortraitRaw).toContain("startsWith(\"/cs2-life-sim/\")");

    const career = createNewCareer({ name: "CloudQa", originId: "FR", role: "IGL", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    saveToSlot(1, career);
    const badId = await syncSlotsToCloud("tok", "not-a-uuid");
    expect(badId.ok).toBe(false);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({})
    }));
    const syncFail = await syncSlotsToCloud("tok", "11111111-1111-4111-8111-111111111111");
    expect(syncFail.ok).toBe(false);
    expect(syncFail.message).not.toContain("Aucun slot local");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ slot: 1, payload: ["invalid"] }]
    }));
    const pullBad = await pullSlotsFromCloud("tok", "11111111-1111-4111-8111-111111111111");
    expect(pullBad.pulled).toBe(0);
  });
});

describe("Browser, cache, and CI hardening contracts", () => {
  it("sets CSP and referrer policy headers in index.html", () => {
    expect(indexHtmlRaw).toMatch(/http-equiv="Content-Security-Policy"/i);
    expect(indexHtmlRaw).not.toMatch(/unsafe-eval/i);
    expect(indexHtmlRaw).toMatch(/name="referrer"\s+content="strict-origin-when-cross-origin"/i);
  });

  it("checks response type and ok status before caching in service worker", () => {
    expect(swRaw).toContain('res.type === "basic"');
    expect(swRaw).toContain("res.ok");
  });

  it("runs tests and bundle budget check before deploying main", () => {
    expect(deployYmlRaw).toContain("npm test");
    expect(deployYmlRaw).toContain("check-bundle-budget.mjs");
    expect(ciYmlRaw).toContain('node-version: "22"');
  });

  it("queries live hof_scores legacy column cleanly", () => {
    expect(hofTabRaw).toContain("hof_scores?select=name,account_username,legacy,majors,rating,fans&order=legacy.desc&limit=100");
    expect(hofTabRaw).not.toContain("order=legacy_score.desc");
  });
});
