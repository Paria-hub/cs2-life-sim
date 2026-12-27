import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { buildMercatoCsv, type MercatoHistoryItem } from "./mercatoExports";
import { filterCareerTimeline, recordTacticalCallStat, sumMercatoNetBalance } from "./historyFilterEngine";
import type { LangCode } from "../types/game";
import appRaw from "../App.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import hofTabRaw from "../components/tabs/HofTab.tsx?raw";
import contractsMercatoRaw from "../components/tabs/contracts/ContractsMercatoCard.tsx?raw";
import contractsHistoryRaw from "../components/tabs/contracts/ContractsHistoryCard.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

describe("r93: Mercato Desk Extraction, Net Recap/CSV, Tactics Stats, Lucide & S4 i18n", () => {
  it("sumMercatoNetBalance handles undefined, empty, negative, positive, and NaN cash deltas", () => {
    expect(sumMercatoNetBalance(undefined)).toBe(0);
    expect(sumMercatoNetBalance([])).toBe(0);
    const items: MercatoHistoryItem[] = [
      { id: "1", year: 2027, month: 0, mode: "buyout", summary: "Buy A", cashDelta: -250000 },
      { id: "2", year: 2027, month: 1, mode: "sell", summary: "Sell B", cashDelta: 400000 },
      { id: "3", year: 2027, month: 2, mode: "ai_trade", summary: "AI C" },
      { id: "4", year: 2027, month: 3, mode: "counter", summary: "Bad", cashDelta: Number.NaN },
      { id: "5", year: 2027, month: 4, mode: "counter", summary: "Inf", cashDelta: Number.POSITIVE_INFINITY },
      { id: "6", year: 2027, month: 5, mode: "counter", summary: "NegInf", cashDelta: Number.NEGATIVE_INFINITY }
    ];
    expect(sumMercatoNetBalance(items)).toBe(150000);
    expect(sumMercatoNetBalance([items[0]!])).toBe(-250000);

    // Localized free-agent aliases work in timeline search across all 6 scripts
    const faRow = [{ year: 2027, team: "Agent Libre", role: "AWPer", rating: 1.0, titles: [], milestones: [] }];
    for (const q of ["Free Agent", "Agente Libre", "Agente Livre", "Свободный агент", "Agent Libre"]) {
      expect(filterCareerTimeline(faRow, "all", q).length).toBe(1);
    }
  });

  it("buildMercatoCsv neutralizes CSV formula injection payloads cleanly", () => {
    const csv = buildMercatoCsv([
      { id: "x", year: 2027, month: 0, mode: "buyout", summary: "=HYPERLINK(\"http://evil\")", cashDelta: -500 }
    ]);
    expect(csv).toContain("date,mode,cashDelta,summary");
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain("-500");
  });

  it("recordTacticalCallStat accumulates reads, countered, and total immutably", () => {
    const s0 = { reads: 0, countered: 0, total: 0 };
    const s1 = recordTacticalCallStat(s0, "read");
    const s2 = recordTacticalCallStat(s1, "neutral");
    const s3 = recordTacticalCallStat(s2, "countered");
    expect(s0).toEqual({ reads: 0, countered: 0, total: 0 });
    expect(s3).toEqual({ reads: 1, countered: 1, total: 3 });
  });

  it("removes remaining S4 FR/binary shortcuts and integrates Lucide icons with r93 sync", () => {
    expect(appRaw).not.toContain('lang === "fr"');
    expect(matchRoomRaw).not.toContain('lang === "fr"');
    expect(hofTabRaw).not.toContain('lang === "fr"');
    expect(matchRoomRaw).not.toContain('? "Tu es mené — toggle tentant');
    expect(matchRoomRaw).not.toContain("<strong>⚔️ RIVALITÉ ACTIVE : vs");
    expect(hofTabRaw).not.toContain('? "✅ RÉUSSI"');
    expect(contractsMercatoRaw).toContain("ContractsHistoryCard");
    expect(contractsMercatoRaw).not.toContain('className="muted" style={{ fontSize: 11.5 }}>Joueur cible');
    expect(contractsHistoryRaw).toContain("buildMercatoCsv");
    expect(contractsHistoryRaw).toContain("sumMercatoNetBalance");
    expect(contractsMercatoRaw).toContain('from "lucide-react"');
    expect(contractsMercatoRaw).toContain("validThirdTeam");
    expect(contractsHistoryRaw).toContain("window.setTimeout(() => URL.revokeObjectURL(url), 1000)");
    expect(contractsHistoryRaw).toContain('from "lucide-react"');
    expect(matchRoomRaw).toContain('from "lucide-react"');
    expect(hofTabRaw).toContain('from "lucide-react"');

    expect(PATCH_REVISION).toMatch(/^2026-12-27-r\d+$/);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
