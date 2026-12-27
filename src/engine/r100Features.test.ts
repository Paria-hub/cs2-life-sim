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

function stripComments(src: string): string {
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === "`") {
      const q = ch;
      out += ch;
      i++;
      while (i < src.length) {
        if (src[i] === "\\") { out += src.slice(i, i + 2); i += 2; continue; }
        out += src[i];
        i++;
        if (src[i - 1] === q) break;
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
    out += ch;
    i++;
  }
  return out;
}

function splitTopLevel(src: string, sep: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let paren = 0, brack = 0, brace = 0;
  let str: string | null = null;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (str) {
      if (c === "\\") { i++; continue; }
      if (c === str) str = null;
      continue;
    }
    if (c === "'" || c === '"' || c === "`") { str = c; continue; }
    if (c === "(") paren++;
    else if (c === ")") paren--;
    else if (c === "[") brack++;
    else if (c === "]") brack--;
    else if (c === "{") brace++;
    else if (c === "}") brace--;
    else if (paren === 0 && brack === 0 && brace === 0 && src.slice(i, i + sep.length) === sep) {
      if (sep === "?" && (src[i + 1] === "?" || src[i + 1] === "." || src[i - 1] === "?")) continue;
      if (sep === "|" && src[i + 1] === "|") continue;
      parts.push(src.slice(start, i));
      start = i + sep.length;
      i += sep.length - 1;
    }
  }
  parts.push(src.slice(start));
  return parts;
}

function stripTopLevelTypeAssertion(expr: string): string {
  let paren = 0, brack = 0, brace = 0;
  let str: string | null = null;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (str) {
      if (c === "\\") { i++; continue; }
      if (c === str) str = null;
      continue;
    }
    if (c === "'" || c === '"' || c === "`") { str = c; continue; }
    if (c === "(") paren++;
    else if (c === ")") paren--;
    else if (c === "[") brack++;
    else if (c === "]") brack--;
    else if (c === "{") brace++;
    else if (c === "}") brace--;
    else if (paren === 0 && brack === 0 && brace === 0) {
      for (const kw of ["satisfies", "as"]) {
        const slice = expr.slice(i, i + kw.length);
        const before = expr[i - 1] ?? " ";
        const after = expr[i + kw.length] ?? " ";
        if (slice === kw && /[\s)]/.test(before) && /[\s(]/.test(after)) {
          return expr.slice(0, i).trim();
        }
      }
    }
  }
  return expr;
}

function isBadLangExpr(raw: string): boolean {
  let cur = stripComments(raw).trim();
  let prev = "";
  while (cur !== prev) {
    prev = cur;
    cur = cur.replace(/!+$/g, "").trim();
    if (cur.startsWith("(") && cur.endsWith(")")) {
      let d = 0;
      let wrapsWhole = true;
      let str: string | null = null;
      for (let k = 0; k < cur.length; k++) {
        const c = cur[k];
        if (str) {
          if (c === "\\") { k++; continue; }
          if (c === str) str = null;
          continue;
        }
        if (c === "'" || c === '"' || c === "`") str = c;
        else if (c === "(") d++;
        else if (c === ")") d--;
        if (d === 0 && k < cur.length - 1) { wrapsWhole = false; break; }
      }
      if (wrapsWhole) cur = cur.slice(1, -1).trim();
    }
    // Check ternary BEFORE stripping trailing `as`/`satisfies`, so `c ? undefined as T : lang` keeps branch structure.
    const qIdx = splitTopLevel(cur, "?");
    if (qIdx.length > 1) {
      break;
    }
    const afterAssert = stripTopLevelTypeAssertion(cur);
    if (afterAssert !== cur) cur = afterAssert;
  }

  if (!cur) return true;
  const commaParts = splitTopLevel(cur, ",");
  if (commaParts.length > 1) {
    return isBadLangExpr(commaParts[commaParts.length - 1]!);
  }
  // Top-level ternary `cond ? a : b`
  {
    let paren = 0, brack = 0, brace = 0, qDepth = 0, str: string | null = null;
    let qPos = -1, cPos = -1;
    for (let i = 0; i < cur.length; i++) {
      const c = cur[i];
      if (str) {
        if (c === "\\") { i++; continue; }
        if (c === str) str = null;
        continue;
      }
      if (c === "'" || c === '"' || c === "`") { str = c; continue; }
      if (c === "(") paren++;
      else if (c === ")") paren--;
      else if (c === "[") brack++;
      else if (c === "]") brack--;
      else if (c === "{") brace++;
      else if (c === "}") brace--;
      else if (paren === 0 && brack === 0 && brace === 0) {
        if (c === "?" && cur[i + 1] !== "?" && cur[i + 1] !== "." && cur[i - 1] !== "?") {
          if (qPos === -1) qPos = i;
          qDepth++;
        } else if (c === ":" && qPos !== -1) {
          qDepth--;
          if (qDepth === 0) { cPos = i; break; }
        }
      }
    }
    if (qPos !== -1 && cPos !== -1) {
      return isBadLangExpr(cur.slice(qPos + 1, cPos)) || isBadLangExpr(cur.slice(cPos + 1));
    }
  }
  const andParts = splitTopLevel(cur, "&&");
  if (andParts.length > 1) {
    return andParts.some((p) => isBadLangExpr(p));
  }
  const orParts = splitTopLevel(cur, "||");
  if (orParts.length > 1) {
    return orParts.some((p) => isBadLangExpr(p));
  }
  const nullParts = splitTopLevel(cur, "??");
  if (nullParts.length > 1) {
    return isBadLangExpr(nullParts[nullParts.length - 1]!) || nullParts.every((p) => isBadLangExpr(p));
  }
  if (/^void\b/.test(cur)) return true;
  if (/^(?:undefined|null|false|0|NaN|""|''|``)$/.test(cur)) return true;
  return false;
}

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
        let str: string | null = null;
        const innerStart = j;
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
          j++;
        }
        if (depth === 0) {
          const inner = src.slice(innerStart, j - 1);
          const args = splitTopLevel(inner, ",");
          const secondArg = args.length >= 2 ? args[1]! : "";
          if (isBadLangExpr(secondArg)) {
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
    expect(findFormatMoneyMissingLang("formatMoney(x, ((undefined)))")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, (void(1)))")).toHaveLength(1);
    expect(findFormatMoneyMissingLang('formatMoney(x, void "x")')).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, void null)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, void undefined)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, (undefined as unknown as LangCode)!)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, (undefined as LangCode | undefined))")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, lang ? undefined as LangCode | undefined : lang)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, null as unknown as LangCode)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang('formatMoney(x, "" as unknown as LangCode)')).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, false as unknown as LangCode)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, ok ? lang : null)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, ok ? lang : undefined,)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, (0, undefined))")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, undefined satisfies LangCode | undefined)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, undefined ?? undefined)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, lang || undefined)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, lang && undefined)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, undefined && lang)")).toHaveLength(1);
    expect(findFormatMoneyMissingLang("formatMoney(x, ok && lang)")).toHaveLength(0);
    expect(findFormatMoneyMissingLang("formatMoney(x, lang as LangCode | undefined)")).toHaveLength(0);
    expect(findFormatMoneyMissingLang('formatMoney(x, lang ?? "fr")')).toHaveLength(0);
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

    expect(PATCH_REVISION).toMatch(/^\d{4}-\d{2}-\d{2}-r\d+$/);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r\d+/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
