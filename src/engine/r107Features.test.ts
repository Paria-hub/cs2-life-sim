import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { createNewCareer } from "./gameLogic";
import { buildUnifiedInbox, countUnreadInbox } from "./inboxEngine";
import type { LangCode, PlayerState } from "../types/game";
import appRaw from "../App.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(): PlayerState {
  return createNewCareer({
    name: "R107Tester",
    originId: "FR",
    role: "AWPer",
    startYear: 2026,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R107-SEED"
  });
}

describe("r107: Unified Inbox Drawer", () => {
  it("aggregates urgent mercato, events, analyst brief, and media headlines in 6 langs", () => {
    const base = makeCareer();
    const rich: PlayerState = {
      ...base,
      pendingMercatoDrama: { kind: "star_exit", title: "Drama", detail: "Detail" },
      pendingBiddingWar: {
        rivalTeam: "G2 Esports",
        targetName: "donk",
        baseCash: 100000,
        matchCash: 180000,
        dealType: "full",
        sellOnPct: 15,
        sellIds: ["m1"],
        boostPct: 10
      },
      socialFeed: [
        { id: "p1", author: "HLTV", handle: "@HLTVorg", role: "journalist", verified: true, category: "mercato", text: "News!", likes: 10, retweets: 2, date: "01/05/2026" }
      ]
    };

    const items = buildUnifiedInbox(rich, "en");
    expect(items.some((i) => i.category === "mercato" && i.urgent)).toBe(true);
    expect(items.some((i) => i.category === "analyst")).toBe(true);
    expect(items.some((i) => i.category === "media")).toBe(true);
    expect(countUnreadInbox(items, new Set())).toBe(items.length);
    expect(countUnreadInbox(items, new Set([items[0]!.id]))).toBe(items.length - 1);

    const briefs = new Set(ALL_LANGS.map((l) => buildUnifiedInbox(rich, l).find((i) => i.category === "analyst")?.body));
    expect(briefs.size).toBe(6);
  });

  it("wires lazy InboxDrawer in App.tsx, keeps pre-alpha locks & syncs 2026-12-27-r107", () => {
    expect(appRaw).toContain("const InboxDrawer = lazy(");
    expect(appRaw).toContain("buildUnifiedInbox(");
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const m = PATCH_REVISION.match(/^\d{4}-\d{2}-\d{2}-r(\d+)$/);
    expect(m && Number(m[1]) >= 107).toBe(true);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      const sm = (PATCH_NOTES[0]!.summary[l] ?? "").match(/r91–r(\d+)/);
      expect(sm && Number(sm[1]) >= 107).toBe(true);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
