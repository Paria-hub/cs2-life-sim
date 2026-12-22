import { beforeEach, describe, expect, it } from "vitest";
import {
  calcOfficialFaceitElo,
  calcPlayerHype,
  calcTeamChemistry,
  formatMoney,
  formatStars,
  getFaceitLvl,
  getMarketValueByStars,
  getPlayerStars
} from "./utils";
import { loadFromSlot } from "./saveManager";
import type { PlayerState } from "../types/game";

function makeMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() { return store.size; }
  };
}

describe("FACEIT Elo & Levels", () => {
  it("gives +25 / -25 for equal Elo (K=50)", () => {
    expect(calcOfficialFaceitElo(2000, 2000, true)).toBe(25);
    expect(calcOfficialFaceitElo(2000, 2000, false)).toBe(-25);
  });

  it("rewards upsets more than expected wins", () => {
    expect(calcOfficialFaceitElo(1500, 2000, true)).toBeGreaterThan(25);
    expect(calcOfficialFaceitElo(2000, 1500, true)).toBeLessThan(25);
  });

  it("maps Elo to correct FACEIT levels", () => {
    expect(getFaceitLvl(1000)).toBe(4);
    expect(getFaceitLvl(1600)).toBe(8);
    expect(getFaceitLvl(2001)).toBe(10);
  });
});

describe("Stars & Market Value", () => {
  it("rates superstar pros as 5 stars", () => {
    expect(getPlayerStars(1.28, false)).toBe(5); // m0NESY
    expect(getPlayerStars(1.34, false)).toBe(5); // ZywOo
    expect(getPlayerStars(1.18, false)).toBe(4);
    expect(getPlayerStars(0.96, false)).toBe(2);
    expect(formatStars(5)).toBe("★★★★★");
    expect(formatStars(3)).toBe("★★★☆☆");
  });

  it("returns realistic market values per star", () => {
    expect(getMarketValueByStars(1)).toBe(250);
    expect(getMarketValueByStars(3)).toBe(2200);
    expect(getMarketValueByStars(5)).toBe(13500);
  });
});

describe("Money Formatting", () => {
  it("fixes floating-point artifacts like 715.8000000000001", () => {
    expect(formatMoney(715.8000000000001)).toBe("715.80 $");
    expect(formatMoney(320.45)).toBe("320.45 $");
    expect(formatMoney(1000)).toContain("1");
    expect(formatMoney(1000)).toContain("$");
  });
});

describe("Hype & Chemistry", () => {
  it("computes bounded hype score (0-100)", () => {
    const base = {
      elo: 1000, fans: 120, ytSubs: 80, matchesPlayed: 0, ratingSum: 0,
      lansPlayed: 0, academyHypeBonus: 0
    } as PlayerState;
    const star = {
      elo: 3200, fans: 200000, ytSubs: 50000, matchesPlayed: 20, ratingSum: 25,
      lansPlayed: 5, academyHypeBonus: 6
    } as PlayerState;
    expect(calcPlayerHype(base)).toBeGreaterThanOrEqual(0);
    expect(calcPlayerHype(star)).toBeGreaterThan(calcPlayerHype(base));
    expect(calcPlayerHype(star)).toBeLessThanOrEqual(100);
  });

  it("averages teammate affinities for chemistry", () => {
    expect(calcTeamChemistry([{ affinity: 60 }, { affinity: 80 }, { affinity: 70 }, { affinity: 70 }])).toBe(70);
    expect(calcTeamChemistry([])).toBe(60);
  });
});

describe("V19 -> V20 Save Migration", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", { value: makeMemoryStorage(), configurable: true });
  });

  it("migrates a legacy cs2_life_sim_v3_save into Slot 1 cleanly", () => {
    localStorage.setItem(
      "cs2_life_sim_v3_save",
      JSON.stringify({
        name: "PariaTest",
        elo: 2150,
        money: 640.5,
        age: 17,
        year: 2025,
        month: 14, // intentionally out-of-range to test mod 12 guard
        esea: { classicRankIdx: 6 },
        stats: { aim: 72, sense: 68, mental: 65 }
      })
    );
    const loaded = loadFromSlot(1);
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe("20.0");
    expect(loaded?.name).toBe("PariaTest");
    expect(loaded?.elo).toBe(2150);
    expect(loaded?.month).toBe(2);
    expect(loaded?.eseaRankIdx).toBe(6);
    expect(loaded?.apMax).toBe(6);
    expect(loaded?.drinks).toBe(2);
    expect(loaded?.stats.aim).toBe(72);
  });
});
