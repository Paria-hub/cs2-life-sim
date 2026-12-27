import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import type { LangCode } from "../types/game";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import compsTabRaw from "../components/tabs/CompsTab.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import replayRaw from "../components/match/MatchReplay2D.tsx?raw";
import shopTabRaw from "../components/tabs/ShopTab.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

describe("r108: 2D tactical <canvas> replay & Private Coaches / INTERNET_TIERS 6-lang polish", () => {
  it("wires MatchReplay2D with controls, Space pause, reduced-motion, and localizes S4 strings", () => {
    expect(matchRoomRaw).toContain("MatchReplay2D");
    expect(replayRaw).toContain("<canvas");
    expect(replayRaw).toContain("prefers-reduced-motion");
    expect(replayRaw).toContain('e.code === "Space"');
    expect(replayRaw).toContain("e.stopPropagation()");
    expect(replayRaw).toContain('fr: "C4 POSÉE"');
    expect(compsTabRaw).toContain("Anti-strat prep & protocols");
    expect(compsTabRaw).toContain("formatMoney(coach.monthlyCost, lang)");
    expect(shopTabRaw).toContain("Glasfaser (10ms)");
    expect(shopTabRaw).toContain("Fiber Optic (10ms)");
    expect(shopTabRaw).toContain("getNetLabel(INTERNET_TIERS[state.internetTier])");
  });

  it("keeps pre-alpha locks, zero .reverse(), and syncs 2026-12-27-r108", () => {
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    expect(matchRoomRaw).toContain('data-replay-box="true"');
    const revMatch = /^2026-12-\d{2}-r(\d+)$/.exec(PATCH_REVISION);
    expect(Number(revMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(108);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r(10[89]|1[1-9]\d)/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
