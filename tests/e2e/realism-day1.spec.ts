import { expect, test } from "@playwright/test";

test.describe("Day-1 Realism Audit E2E (r82 — Real CS2 Player Checks)", () => {
  test("verifies Day-1 locks, Nexo in Friends, real HLTV Mercato, Scout 15-19, Seek Team EN/Elo cap, and ESEA MatchRoom", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    // Start in English to also catch untranslated FR leaks on Seek Team
    await page.goto("./?lang=en");
    await page.locator("select").first().selectOption("en");
    await page.getByRole("button", { name: /Start Career|Lancer la carrière/i }).first().click();
    await expect(page.getByText(/6\/6 AP|6 AP/i).first()).toBeVisible();

    // Helper to navigate via sidebar tab (or mobile drawer if hidden)
    const goTab = async (pattern: RegExp) => {
      const btn = page.getByRole("tab", { name: pattern }).first();
      await btn.click();
    };

    // 1. Relations: Nexo MUST NOT be in Pros & Legends; MUST be in Friends (1)
    await goTab(/Relations|Contacts/i);
    await page.getByRole("button", { name: /Pros & Legends|Pros & Légendes/i }).click();
    await expect(page.getByText("ZywOo")).toBeVisible();
    await expect(page.getByText("Nexo")).toHaveCount(0);
    await page.getByRole("button", { name: /Friends \(1\)|Amis \(1\)/i }).click();
    await expect(page.getByText("Nexo")).toBeVisible();

    // 2. HLTV Mercato: zero fake OFFICIEL, zero Nexo, zero duplicate players
    await goTab(/HLTV/i);
    await expect(page.getByText(/Transfers & Rumors|Mercato & Transferts/i)).toBeVisible();
    const mercatoCard = page.locator(".card").filter({ hasText: /Transfers & Rumors|Mercato & Transferts/i }).first();
    await expect(mercatoCard.getByText("OFFICIEL")).toHaveCount(0);
    await expect(mercatoCard.getByText(/Nexo/)).toHaveCount(0);
    const titles = await mercatoCard.locator(".schedule-box strong").allInnerTexts();
    const playerNames = titles.map((t) => t.split(":")[0]?.trim().toLowerCase()).filter(Boolean);
    expect(new Set(playerNames).size).toBe(playerNames.length);

    // 2b. VRS 32 Major Qualification: no Academy team inside Major pools
    const qualCard = page.locator(".card").filter({ hasText: /Major Qualification|Qualification Major/i }).first();
    await expect(qualCard).toBeVisible();
    await expect(qualCard.getByText(/Karmine Corp Acad/i)).toHaveCount(0);

    // 3. Contracts -> Scout Youth Prodigies (2027): no 20-24yo / T1 stars (m0NESY, b1t, donk, Jimpphat, kyousuke)
    await goTab(/Contracts|Contrats/i);
    const scoutCard = page.locator(".card").filter({ hasText: /Scout Youth Prodigies|Scout Jeunes Prodiges/i }).first();
    await expect(scoutCard).toBeVisible();
    for (const star of ["m0NESY", "b1t", "donk", "Jimpphat", "kyousuke"]) {
      await expect(scoutCard.getByText(star, { exact: false })).toHaveCount(0);
    }

    // 4. Pro Team -> Gear Sponsors: all 4 Sign buttons locked on Day 1 (1000 Elo, 85 subs, no contract)
    await goTab(/Pro Team/i);
    const gearCard = page.locator(".card").filter({ hasText: /Gear Sponsors|Sponsors Équipementiers/i }).first();
    await expect(gearCard).toBeVisible();
    const gearBtns = gearCard.locator("button");
    const gearCount = await gearBtns.count();
    expect(gearCount).toBe(4);
    for (let i = 0; i < gearCount; i++) {
      await expect(gearBtns.nth(i)).toBeDisabled();
    }

    // 5. Seek Team (EN): English labels (no FR "Recruter" leak), Soren (+340 Elo) locked!
    await goTab(/Seek Team/i);
    await expect(page.getByText(/Free Agents/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /^Recruter$/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Recruit/i }).first()).toBeVisible();
    const sorenCard = page.locator(".schedule-box").filter({ hasText: "Soren" }).first();
    await expect(sorenCard.getByRole("button")).toBeDisabled();
    await expect(sorenCard.getByText(/Elo too high|Elo trop haut/i)).toBeVisible();

    // 6. X Pulse: Insider, HLTV Confirmed, Press Conf & Charity Stream locked on Day 1
    await goTab(/Pulse|Social|𝕏/i);
    await expect(page.getByRole("button", { name: /Verified leak|Leak fiable/i }).first()).toBeDisabled();
    await expect(page.getByRole("button", { name: /Diplomat/i }).first()).toBeDisabled();
    await expect(page.getByRole("button", { name: /Press Conf|Conférence/i })).toBeDisabled();
    await expect(page.getByRole("button", { name: /Charity Stream|Stream Caritatif/i })).toBeDisabled();
    // 6b. YoutubeTab: Charity / Merch / VIP / Watch Party locked on Day 1
    await goTab(/YT|Twitch/i);
    await expect(page.getByRole("button", { name: /Charity Showmatch|Showmatch Caritatif/i }).first()).toBeDisabled();
    await expect(page.getByRole("button", { name: /Drop Merch/i }).first()).toBeDisabled();
    await expect(page.getByRole("button", { name: /VIP Fan Club|Fan Club VIP/i }).first()).toBeDisabled();

    // 6c. ShopTab: single 4:3 Stretched button (zero duplicate resolution selector)
    await goTab(/PC Setup|Setup PC/i);
    await expect(page.getByRole("button", { name: /4:3 Stretched/i })).toHaveCount(1);
    await expect(page.getByRole("button", { name: /16:9 Native/i })).toHaveCount(1);

    // 7. Overflow check on 360px
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    // 8. ESEA -> MatchRoom -> Standings (1 played, AP drops by exactly 1)
    await goTab(/ESEA/i);
    const buyPassBtn = page.getByRole("button", { name: /12\s*\$|\$12|1 mois|1 month/i }).first();
    await buyPassBtn.click();
    const playMrBtn = page.getByRole("button", { name: /MatchRoom/i }).first();
    await expect(playMrBtn).toBeEnabled();
    await playMrBtn.click();
    // Wait for lazy-loaded MatchRoom Suspense chunk before checking veto buttons
    await expect(page.getByText(/MATCH ROOM 5v5/i)).toBeVisible();
    // Complete veto -> knife -> play -> sim to end (deterministic wait pattern)
    const banBtn = page.getByRole("button", { name: /^BAN /i }).first();
    for (let i = 0; i < 10; i++) {
      if (!(await banBtn.isVisible())) break;
      await expect(banBtn).toBeEnabled();
      await banBtn.click();
    }
    const stayBtn = page.getByRole("button", { name: /CT \(!stay\)/i });
    const startLostBtn = page.getByRole("button", { name: /Commencer \(|Start \(|Empezar \(|Começar \(|Начать \(|Starten \(/i }).first();
    await expect(stayBtn.or(startLostBtn)).toBeVisible();
    if (await stayBtn.isVisible()) {
      await stayBtn.click();
    } else {
      await startLostBtn.click();
    }
    const simBtn = page.getByRole("button", { name: /Sim to End|Simuler la fin/i }).first();
    await expect(simBtn).toBeVisible();
    await simBtn.click();
    const confirmBtn = page.getByRole("button", { name: /Humble \(/i }).first();
    await expect(confirmBtn).toBeVisible();
    await confirmBtn.click();
    // AP should be 5/6 (not 4/6!)
    await expect(page.getByText(/5\/6 AP/i).first()).toBeVisible();
    await goTab(/ESEA/i);
    await expect(page.getByText(/1\/14|1-0|0-1/i).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    expect(errors).toEqual([]);
  });
});
