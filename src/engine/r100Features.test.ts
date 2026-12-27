import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { createNewCareer } from "./gameLogic";
import {
  evaluateSalaryCapCrunchMonthly,
  execute3TeamTrade,
  executeBuyoutOr2TeamTrade,
  findCompatibleThirdTeam
} from "./mercatoEngine";
import type { LangCode } from "../types/game";
import contractsTabRaw from "../components/tabs/ContractsTab.tsx?raw";
import contractsHeaderRaw from "../components/tabs/contracts/ContractsHeaderCard.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import breakdownRaw from "../components/match/MatchRoomBreakdownCard.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import mercatoEngineRaw from "./mercatoEngine.ts?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

const ALL_COMPONENT_RAWS = import.meta.glob<string>("../components/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true
});

function findFormatMoneyMissingLang(src: string): string[] {
  const missing: string[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === "`") {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === "\\") { i += 2; continue; }
        if (src[i] === q) { i++; break; }
        i++;
      }
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    if (src.slice(i, i + 11) === "formatMoney" && !/[a-zA-Z0-9_.]/.test(src[i - 1] ?? "")) {
      const afterName = src.slice(i + 11);
      const parenMatch = /^\s*(?:\?\.)?\s*\(/.exec(afterName);
      if (parenMatch) {
        let j = i + 11 + parenMatch[0].length;
        let depth = 1;
        let commaIdx = -1;
        let str: string | null = null;
        while (j < src.length && depth > 0) {
          const c = src[j];
          if (str) {
            if (c === "\\") { j += 2; continue; }
            if (c === str) str = null;
            j++;
            continue;
          }
          if (c === "/" && src[j + 1] === "/") {
            while (j < src.length && src[j] !== "\n") j++;
            continue;
          }
          if (c === "/" && src[j + 1] === "*") {
            j += 2;
            while (j < src.length && !(src[j] === "*" && src[j + 1] === "/")) j++;
            j += 2;
            continue;
          }
          if (c === "'" || c === '"' || c === "`") str = c;
          else if (c === "(") depth++;
          else if (c === ")") depth--;
          else if (c === "," && depth === 1 && commaIdx === -1) commaIdx = j;
          j++;
        }
        if (depth === 0) {
          const rawSecond = commaIdx === -1 ? "" : src.slice(commaIdx + 1, j - 1);
          const secondArg = rawSecond
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/\/\/.*$/gm, "")
            .replace(/\bas\s+\w+/g, "")
            .trim();
          const strippedParens = secondArg.replace(/^\((.*)\)$/, "$1").trim();
          const isBadSecond =
            !strippedParens ||
            strippedParens === "undefined" ||
            /^void\s*\(?\s*0\s*\)?$/.test(strippedParens) ||
            /\?\s*(?:undefined|void\s*\(?\s*0\s*\)?)\s*:/.test(strippedParens) ||
            /:\s*(?:undefined|void\s*\(?\s*0\s*\)?)$/.test(strippedParens);
          if (isBadSecond) {
            missing.push(src.slice(i, j));
          }
        }
        i = j;
        continue;
      }
    }
    i++;
  }
  return missing;
}

describe("r100: App-wide formatMoney(lang), ContractsHeaderCard, Match Highlight & mercatoTradesEngine (<2000 l.)", () => {
  it("enforces formatMoney(..., lang) across ALL src/components/**/*.{ts,tsx} files (permanent guard)", () => {
    const entries = Object.entries(ALL_COMPONENT_RAWS);
    expect(entries.length).toBeGreaterThanOrEqual(53);
    for (const [rel, src] of entries) {
      expect(findFormatMoneyMissingLang(src), `${rel} has formatMoney without non-empty 2nd lang arg`).toEqual([]);
      expect(src.includes(">TOI<"), `${rel} still has hardcoded >TOI<`).toBe(false);
    }
  });

  it("extracts ContractsHeaderCard (6-lang + progressbar + tooltips) and localizes MatchRoom Highlight badge", () => {
    expect(contractsTabRaw).toContain("ContractsHeaderCard");
    expect(contractsTabRaw).not.toContain("🎯 Objectifs de saison");
    expect(contractsTabRaw).not.toContain('return { label: "🟢 Satisfait"');
    expect(contractsTabRaw).toContain('en: "🟢 Pleased"');
    expect(contractsTabRaw).toContain("formatDuration(months, lang)");
    expect(contractsHeaderRaw).toContain('role="progressbar"');
    expect(contractsHeaderRaw).toContain("World Top 5 Objective");
    expect(contractsHeaderRaw).toContain("Requires Rating ≥ 1.12");
    expect(contractsHeaderRaw).toContain("Requires 35+ Rep or 1.06+ Rating");
    expect(contractsHeaderRaw).toContain("Locked during Year 1");
    expect(breakdownRaw).toContain("highlightLabel");
    expect(breakdownRaw).toContain("Award");
    expect(matchRoomRaw).toContain("highlightLabel={");
    expect(matchRoomRaw).toContain("High-pressure 1v3 Clutch");
    expect(matchRoomRaw).toContain("Ninja Defuse in the smoke!");
  });

  it("keeps mercatoEngine.ts under 2,000 lines with mercatoTradesEngine wrappers intact", () => {
    const lineCount = mercatoEngineRaw.split(/\r?\n/).length;
    expect(lineCount).toBeLessThan(2000);
    expect(mercatoEngineRaw).toContain("createMercatoTradesEngine");
    expect(typeof executeBuyoutOr2TeamTrade).toBe("function");
    expect(typeof findCompatibleThirdTeam).toBe("function");
    expect(typeof execute3TeamTrade).toBe("function");
    expect(typeof evaluateSalaryCapCrunchMonthly).toBe("function");

    const base = createNewCareer({
      name: "R100Mercato",
      originId: "FR",
      role: "AWPer",
      startYear: 2027,
      birthYear: 2006,
      difficulty: "normal",
      runSeed: "R100-SEED"
    });
    expect(executeBuyoutOr2TeamTrade(base, "donk", [], 0).ok).toBe(false);
    expect(execute3TeamTrade(base, "donk", "MOUZ", [], 0).ok).toBe(false);
    expect(evaluateSalaryCapCrunchMonthly(base).log).toBeNull();
  });

  it("keeps pre-alpha locks, zero .reverse() & syncs r100", () => {
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(startScreenRaw).toContain('const isCoachRole = r.id === "Coach";');
    expect(startScreenRaw).toContain('id="cs2-challenge"');
    expect(startScreenRaw).toContain("disabled={true}");
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    expect(PATCH_REVISION).toMatch(/^2026-12-27-r\d+$/);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r\d+/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
