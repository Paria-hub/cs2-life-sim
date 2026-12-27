import { expect, test } from "@playwright/test";

function makeEloHistory() {
  const rows = [];
  let elo = 2620;
  for (let i = 0; i < 15; i++) {
    const year = i < 12 ? 2025 : 2026;
    const month = i % 12;
    elo += (i % 3 === 1 ? -35 : 75);
    rows.push({ year, month, elo, rating: Number((1.08 + (i % 5) * 0.06).toFixed(2)) });
  }
  return rows;
}

function makeBaseSave() {
  return {
    schemaVersion: 11,
    name: "R100Flow",
    origin: "FR",
    originFlag: "🇫🇷",
    role: "AWPer",
    difficulty: "normal",
    year: 2026,
    startYear: 2026,
    month: 4,
    day: 1,
    age: 22,
    ap: 6,
    money: 15000,
    totalEarned: 85000,
    elo: 3250,
    fans: 65000,
    ytSubs: 12000,
    twitchSubs: 3500,
    pracLevel: 72,
    tiltLevel: 0,
    suspicion: 0,
    hackusations: 0,
    badStreak: 0,
    matchesPlayed: 28,
    wins: 20,
    ratingSum: 36.4,
    lansPlayed: 6,
    majorsWon: 2,
    sTierWins: 2,
    mvps: 2,
    captainRank: true,
    attitudeScore: 88,
    orgBudget: 3200000,
    agentTier: 2,
    skipAp: { month: 1, week: 1, year: 1 },
    eseaRankIdx: 12,
    stats: { aim: 88, sense: 85, mental: 84, clutch: 82, energy: 92, health: 95, form: 86, rep: 78 },
    contract: {
      teamName: "Team Vitality",
      tier: 1,
      country: "🇫🇷",
      salary: 14000,
      yearsTotal: 2,
      monthsLeft: 18,
      monthsPlayed: 8,
      matchesInTeam: 22,
      trust: 84,
      benched: false,
      isTop5: true,
      minRating: 1.1,
      minMatches: 5,
      minPrac: 50,
      minChemistry: 65,
      majorsAtSign: 0,
      mvpBonus: 5000,
      buyoutClause: 320000,
      teammates: [
        { id: "e_1", name: "MateA", flag: "🇫🇷", role: "Support", age: 24, affinity: 70, rating: 1.09 },
        { id: "e_2", name: "MateB", flag: "🇩🇰", role: "Entry", age: 23, affinity: 72, rating: 1.13 },
        { id: "e_3", name: "MateC", flag: "🇸🇪", role: "Lurker", age: 22, affinity: 74, rating: 1.14 },
        { id: "e_4", name: "MateD", flag: "🇵🇱", role: "IGL", age: 25, affinity: 76, rating: 1.07 }
      ]
    },
    activeBrandSponsors: [
      { id: "energy-fizz", name: "ClutchFuel Energy", monthlyCash: 850, minStreams: 2, minRank: null, isRisky: false, monthsLeft: 6 }
    ],
    eloHistory: makeEloHistory(),
    logs: [],
    recentMatches: [],
    skins: [],
    socialFeed: [],
    rivalDMs: []
  };
}

test.describe("r100 Flows E2E (AwardsModal, SeasonSummaryModal, SponsorNegotiationCard)", () => {
  test("verifies 4-scene EN AwardsModal, SeasonSummaryModal 12m/All chart, and Sponsor minRank lock + cooldown", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("./", { waitUntil: "networkidle" });
    await page.evaluate((save) => {
      localStorage.setItem("cs2_life_sim_seen_revision", "2026-12-27-r100");
      localStorage.setItem("cs2_life_sim_lang", "en");
      localStorage.setItem("cs2_life_sim_slot_1", JSON.stringify(save));
    }, makeBaseSave());

    await page.reload({ waitUntil: "networkidle" });
    await page.locator("select").first().selectOption("en");
    await page.getByRole("button", { name: /^LOAD$/i }).first().click();

    // 1) SeasonSummaryModal from HoF with >12 Elo points & 12m/All toggle
    await page.getByRole("tab", { name: /HoF/i }).first().click();
    await page.getByRole("button", { name: /Summary 2026/i }).click();
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    await expect(modal.getByText(/85,000 \$/)).toBeVisible();
    const range12 = modal.getByRole("button", { name: /^12m$/i });
    const rangeAll = modal.getByRole("button", { name: /^All$/i });
    await expect(range12).toBeVisible();
    await range12.click();
    await expect(range12).toHaveClass(/btn-primary/);
    await rangeAll.click();
    await expect(rangeAll).toHaveClass(/btn-primary/);
    await modal.getByRole("button", { name: /Close|Fermer/i }).first().click();

    // 2) SponsorNegotiationCard: minRank lock + 1x/mo cooldown
    await page.getByRole("tab", { name: /YT \/ Twitch/i }).first().click();
    await expect(page.getByText(/Brand Sponsors & Negotiation/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /TitanSeat Pro/i })).toBeDisabled();
    await expect(page.getByRole("button", { name: /OddsX Crypto/i })).toBeDisabled();
    const payBtn = page.getByRole("button", { name: /\+Monthly pay/i });
    await expect(payBtn).toBeEnabled();
    await payBtn.click();
    await expect(payBtn).toBeDisabled();
    await expect(page.getByText(/Negotiated this month/i)).toBeVisible();

    // 3) AwardsModal: 4 unskippable scenes in English (opened from HLTV tab)
    await page.getByRole("tab", { name: /HLTV/i }).first().click();
    await page.getByRole("button", { name: /Awards & Top 20/i }).click();
    const gala = page.getByRole("dialog");
    await expect(gala.getByText(/Gala Opening & Season Recap/i)).toBeVisible();
    await expect(gala.getByText(/Major dominance & Tier 1 consistency/i)).toBeVisible();
    await gala.getByRole("button", { name: /Reveal Panel Awards/i }).click();
    await expect(gala.getByText(/Official HLTV Panel Awards/i)).toBeVisible();
    await gala.getByRole("button", { name: /Reveal Top 20/i }).click();
    await expect(gala.getByText(/Predict #1 before the grand reveal/i)).toBeVisible();
    await gala.getByRole("button", { name: /Reveal Podium/i }).click();
    await expect(gala.getByText(/Final Reveal — Player of the Year/i)).toBeVisible();
    await gala.getByRole("button", { name: /Finish Ceremony/i }).click();
    await expect(gala).toBeHidden();

    // 4) Zero horizontal overflow & zero errors
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(ov.sw).toBeLessThanOrEqual(ov.cw + 1);
    expect(errors).toEqual([]);
  });
});
