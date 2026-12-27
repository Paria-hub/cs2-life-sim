import { describe, expect, it } from "vitest";
import { getSeasonBestWorstMatches } from "../components/modals/SeasonSummaryModal";
import { buildRealHltvMercatoFeed as feedFromModule } from "./mercatoFeedEngine";
import { buildRealHltvMercatoFeed as feedFromMercato } from "./mercatoEngine";
import { createNewCareer } from "./gameLogic";
import { playArenaCue, triggerHaptic } from "./sound";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import hofTabRaw from "../components/tabs/HofTab.tsx?raw";
import appRaw from "../App.tsx?raw";

describe("r91 upgrades (bundle split, Season Summary, Match Room ambiance, modularization)", () => {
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

  it("re-exports buildRealHltvMercatoFeed identically from mercatoFeedEngine", () => {
    expect(feedFromMercato).toBe(feedFromModule);
    const st = createNewCareer({ name: "FeedCheck", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2006, difficulty: "normal" });
    const items = feedFromModule(st, 1);
    expect(items.length).toBeGreaterThanOrEqual(4);
    const players = items.map((i) => i.player.toLowerCase());
    expect(new Set(players).size).toBe(players.length);
  });

  it("supports round_win, round_loss, halftime audio cues and haptics safely", () => {
    expect(() => playArenaCue("round_win")).not.toThrow();
    expect(() => playArenaCue("round_loss")).not.toThrow();
    expect(() => playArenaCue("halftime")).not.toThrow();
    expect(() => triggerHaptic(14)).not.toThrow();
  });

  it("wires economy comparison bar, SeasonSummaryModal trigger, Promptcade polish, and preserves StartScreen locks", () => {
    expect(matchRoomRaw).toContain('aria-label="Economy comparison"');
    expect(matchRoomRaw).toContain('playArenaCue("halftime")');
    expect(matchRoomRaw).toContain("roundFlash");
    expect(matchRoomRaw).toContain("cs2-round-badge-pop");
    expect(matchRoomRaw).toContain("shotFeedback");
    expect(appRaw).toContain('<option value="fr">Français</option>');
    expect(hofTabRaw).toContain("SeasonSummaryModal");
    expect(startScreenRaw).toContain('<option value="fr">Français</option>');
    expect(startScreenRaw).toContain('<option value="de">Deutsch</option>');
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(startScreenRaw).toContain('const isCoachRole = r.id === "Coach";');
    expect(startScreenRaw).toContain("id=\"cs2-challenge\"");
    expect(startScreenRaw).toContain("disabled={true}");
  });
});
