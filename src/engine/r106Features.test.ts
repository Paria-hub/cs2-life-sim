import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { buildBroadcastDesk } from "./broadcastDeskEngine";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { createNewCareer } from "./gameLogic";
import type { LangCode, PlayerState } from "../types/game";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(): PlayerState {
  return createNewCareer({
    name: "R106Tester",
    originId: "FR",
    role: "AWPer",
    startYear: 2026,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R106-SEED"
  });
}

describe("r106: Pre-match Broadcast Desk (MatchRoom)", () => {
  it("computes deterministic, bounded odds/win chances/3 bars and 6-lang caster quotes", () => {
    const base = makeCareer();
    const d1 = buildBroadcastDesk({ state: base, enemyName: "Team Spirit", mapName: "Mirage", isMajor: true, lang: "en" });
    const d2 = buildBroadcastDesk({ state: base, enemyName: "Team Spirit", mapName: "Mirage", isMajor: true, lang: "en" });
    expect(d1).toEqual(d2);
    expect(d1.tag).toBe("major");
    expect(d1.winChanceMatch).toBeGreaterThanOrEqual(8);
    expect(d1.winChanceMatch).toBeLessThanOrEqual(92);
    expect(d1.winChanceMap).toBeGreaterThanOrEqual(8);
    expect(d1.winChanceMap).toBeLessThanOrEqual(92);
    expect(d1.oddsUs).toBeGreaterThanOrEqual(1.05);
    expect(d1.oddsEnemy).toBeGreaterThanOrEqual(1.05);
    expect(d1.bars.length).toBe(3);
    expect(d1.bars.every((b) => b.us >= 10 && b.us <= 100 && b.enemy >= 38 && b.enemy <= 96)).toBe(true);

    const quotes = ALL_LANGS.map((l) => buildBroadcastDesk({ state: base, enemyName: "NAVI", isDerby: true, lang: l }).casterQuote);
    expect(new Set(quotes).size).toBe(6);

    // NaN resilience
    const corrupt = {
      ...base,
      elo: Number.NaN,
      tiltLevel: Number.NaN,
      attitudeScore: Number.NaN,
      stats: { ...base.stats, aim: Number.NaN, energy: Number.NaN, health: Number.NaN, mental: Number.NaN, form: Number.NaN }
    };
    const safeDesk = buildBroadcastDesk({ state: corrupt, mapWinRatePct: Number.NaN, lang: "ru" });
    expect(Number.isFinite(safeDesk.oddsUs)).toBe(true);
    expect(Number.isFinite(safeDesk.oddsEnemy)).toBe(true);
    expect(Number.isFinite(safeDesk.winChanceMatch)).toBe(true);
    expect(safeDesk.bars.every((b) => Number.isFinite(b.us) && Number.isFinite(b.enemy))).toBe(true);
  });

  it("wires BroadcastDeskCard into MatchRoom, keeps pre-alpha locks & syncs 2026-12-27-r106", () => {
    expect(matchRoomRaw).toContain("BroadcastDeskCard");
    expect(matchRoomRaw).toContain("buildBroadcastDesk(");
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const m = PATCH_REVISION.match(/^\d{4}-\d{2}-\d{2}-r(\d+)$/);
    expect(m && Number(m[1]) >= 106).toBe(true);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      const sm = (PATCH_NOTES[0]!.summary[l] ?? "").match(/r91–r(\d+)/);
      expect(sm && Number(sm[1]) >= 106).toBe(true);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
