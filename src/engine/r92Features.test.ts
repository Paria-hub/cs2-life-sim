import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { createNewCareer } from "./gameLogic";
import { normalizeLegacySave } from "./saveManager";
import { buildCareerTimelineEntries, type CareerTimelineRow } from "./captainAndTryoutEngine";
import {
  filterCareerTimeline,
  filterMercatoHistory,
  matchesMercatoHistoryFilter
} from "./historyFilterEngine";
import type { MercatoHistoryItem } from "./mercatoExports";
import {
  getUtilityBonusForSide,
  resolveEffectiveUtility,
  UTILITY_KITS
} from "./matchRoom2Engine";
import type { LangCode } from "../types/game";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import hofTabRaw from "../components/tabs/HofTab.tsx?raw";
import contractsHistoryRaw from "../components/tabs/contracts/ContractsHistoryCard.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import appRaw from "../App.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

describe("r92: Utility Kit, Interactive Filters & 6-Language Sweep", () => {
  it("UTILITY_KITS defines all 6 languages and enforces CT-only, cost, and pistol guards", () => {
    expect(UTILITY_KITS.length).toBeGreaterThanOrEqual(5);
    for (const u of UTILITY_KITS) {
      expect(u.cost).toBeGreaterThanOrEqual(0);
      for (const l of ALL_LANGS) {
        expect(u.label[l].trim().length).toBeGreaterThan(0);
      }
    }

    // Defuse Kit is strictly CT-only
    expect(getUtilityBonusForSide("defuse_kit", "CT")).toBe(3);
    expect(getUtilityBonusForSide("defuse_kit", "T")).toBe(0);
    expect(resolveEffectiveUtility("defuse_kit", "T", 4000, false).id).toBe("none");
    expect(resolveEffectiveUtility("defuse_kit", "CT", 400, false).id).toBe("defuse_kit");

    // Pistol rounds and insufficient/invalid cash fall back safely to "none"
    expect(resolveEffectiveUtility("smoke", "CT", 800, true).id).toBe("none");
    expect(resolveEffectiveUtility("molotov", "T", 399, false).id).toBe("none");
    expect(resolveEffectiveUtility("flash", "T", Number.NaN, false).id).toBe("none");
    expect(resolveEffectiveUtility("flash", "T", 200, false).id).toBe("flash");
    expect(getUtilityBonusForSide("flash", "T")).toBe(2);
    expect(getUtilityBonusForSide("flash", "CT")).toBe(1);
    expect(getUtilityBonusForSide("unknown" as "none", "CT")).toBe(0);
  });

  it("filterCareerTimeline filters by titles, transfers (real timeline + team change), and query", () => {
    const rows: CareerTimelineRow[] = [
      { year: 2029, team: "Team Vitality", role: "AWPer", rating: 1.21, titles: ["Major Paris"], milestones: [] },
      { year: 2028, team: "G2 Esports", role: "AWPer", rating: 1.12, titles: [], milestones: [], hasTransfer: true },
      { year: 2027, team: "G2 Esports", role: "AWPer", rating: 1.05, titles: [], milestones: ["Rookie Year"] }
    ];

    expect(filterCareerTimeline(rows, "all", "").map((r) => r.year)).toEqual([2029, 2028, 2027]);
    expect(filterCareerTimeline(rows, "titles", "").map((r) => r.year)).toEqual([2029]);
    // 2029 changed team vs 2028; 2028 hasTransfer=true; 2027 had neither
    expect(filterCareerTimeline(rows, "transfers", "").map((r) => r.year)).toEqual([2029, 2028]);
    expect(filterCareerTimeline(rows, "all", "vitality").map((r) => r.year)).toEqual([2029]);
    expect(filterCareerTimeline(rows, "all", "2027").map((r) => r.year)).toEqual([2027]);
    expect(filterCareerTimeline(rows, "titles", "g2")).toEqual([]);
  });

  it("buildCareerTimelineEntries flags hasTransfer from careerTimeline and live mercatoHistory, with no free-agent false positives", () => {
    const base = createNewCareer({ name: "Tester", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2006, difficulty: "normal" });
    const legacyTitles = [
      "Début de carrière (FR AWPer)",
      "Career start (EN AWPer)",
      "Inicio de carrera (ES AWPer)",
      "Início de carreira (PT AWPer)",
      "Старт карьеры (RU AWPer)",
      "Karrierestart (DE AWPer)"
    ];
    for (const title of legacyTitles) {
      const legacyState = {
        ...base,
        year: 2027,
        contract: null,
        ownTeam: null,
        careerTimeline: [{ year: 2027, month: 0, title, kind: "transfer" as const }]
      };
      expect(filterCareerTimeline(buildCareerTimelineEntries(legacyState), "transfers", "")).toEqual([]);
    }

    const normalized = normalizeLegacySave({
      ...base,
      careerTimeline: [{ year: 2027, month: 0, title: "Career start", kind: "start" }]
    });
    expect(normalized.careerTimeline?.[0]?.kind).toBe("start");

    const withTransfer = {
      ...base,
      year: 2028,
      careerTimeline: [
        { year: 2026, month: 5, title: "Joined T2", kind: "transfer" as const }
      ],
      mercatoHistory: [
        { id: "m1", year: 2027, month: 2, mode: "buyout" as const, summary: "Bought Star" },
        { id: "m2", year: 2028, month: 1, mode: "ai_trade" as const, summary: "AI swap" }
      ]
    };
    const entries = buildCareerTimelineEntries(withTransfer);
    expect(entries.find((e) => e.year === 2026)?.hasTransfer).toBe(true);
    expect(entries.find((e) => e.year === 2027)?.hasTransfer).toBe(true);
    expect(entries.find((e) => e.year === 2028)?.hasTransfer).toBe(false);
  });

  it("filterMercatoHistory categorizes real Mercato modes and guards empty/limit edges", () => {
    const history: MercatoHistoryItem[] = [
      { id: "1", year: 2027, month: 0, mode: "buyout", summary: "Buyout A" },
      { id: "2", year: 2027, month: 1, mode: "sell", summary: "Sell B" },
      { id: "3", year: 2027, month: 2, mode: "2team", summary: "2T C" },
      { id: "4", year: 2027, month: 3, mode: "3team", summary: "3T D" },
      { id: "5", year: 2027, month: 4, mode: "counter", summary: "Counter E" },
      { id: "6", year: 2027, month: 5, mode: "ai_trade", summary: "AI F" }
    ];

    expect(filterMercatoHistory(undefined, "all")).toEqual([]);
    expect(filterMercatoHistory([], "ai")).toEqual([]);
    expect(filterMercatoHistory(history, "all", 2).length).toBe(2);
    expect(filterMercatoHistory(history, "transfers").map((m) => m.id)).toEqual(["1", "2"]);
    expect(filterMercatoHistory(history, "trades").map((m) => m.id)).toEqual(["3", "4", "5"]);
    expect(filterMercatoHistory(history, "ai").map((m) => m.id)).toEqual(["6"]);
    expect(matchesMercatoHistoryFilter(history[5]!, "transfers")).toBe(false);
    expect(filterMercatoHistory(history, "all", 0).length).toBe(1);
    expect(filterMercatoHistory(history, "all", Number.NaN).length).toBe(6);
  });

  it("removes binary isFr shortcuts in MatchRoom & HofTab and preserves release sync & locks", () => {
    expect(/\bisFr\b/.test(matchRoomRaw)).toBe(false);
    expect(/\bisFr\b/.test(hofTabRaw)).toBe(false);
    expect(/\bisFr\b/.test(appRaw)).toBe(false);
    expect(matchRoomRaw).not.toContain('title="Audio LAN Arena"');
    expect(matchRoomRaw).not.toContain("Enemy loss bonus:");
    expect(appRaw).toContain('kind: "start"');
    expect(appRaw).not.toContain('isFr ? "Aucun log dans cette catégorie."');
    expect(appRaw).not.toContain('isFr ? "Canette bue (+20 Énergie)"');
    expect(appRaw).not.toContain('isFr ? "Statut rapide"');
    expect(appRaw).not.toContain('notify(`POV / Handcam postée');
    expect(matchRoomRaw).toContain("effectiveUtil.label[lang]");
    expect(matchRoomRaw).toContain("!Number.isFinite(teamCash) || teamCash < u.cost");
    expect(matchRoomRaw).toContain('padding: "6px 8px"');
    expect(hofTabRaw).not.toContain('width: 150, maxWidth: "100%", boxSizing: "border-box", fontSize: 11.5');
    expect(hofTabRaw).not.toContain("Top Mondial Supabase");
    expect(hofTabRaw).not.toContain("Live Supabase");
    expect(hofTabRaw).not.toContain("Supabase en direct");
    expect(hofTabRaw).toContain("filterCareerTimeline");
    expect(contractsHistoryRaw).toContain("filterMercatoHistory");

    expect(PATCH_REVISION).toMatch(/^2026-12-27-r\d+$/);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    const firstNote = PATCH_NOTES[0]!;
    for (const l of ALL_LANGS) {
      expect((firstNote.summary[l] ?? "").trim().length).toBeGreaterThan(10);
      expect((firstNote.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(10);
    }

    // Pre-alpha locks remain intact on StartScreen
    expect(startScreenRaw).toContain("disabled");
    expect(startScreenRaw).toContain("hard");
  });
});
