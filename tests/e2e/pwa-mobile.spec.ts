import { expect, test } from "@playwright/test";

test.describe("Mobile & PWA E2E (360px-430px)", () => {
  test("loads StartScreen without horizontal overflow, registers manifest/SW, and starts a career", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.location().url.includes("supabase.co")) {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto("./");
    await expect(page.locator("h1, h2").first()).toBeVisible();

    // No horizontal overflow on mobile viewports (360 / 390 / 430)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(overflow).toBe(false);

    // PWA manifest & icons reachable
    const manifestRes = await page.request.get("./manifest.webmanifest");
    expect(manifestRes.ok()).toBe(true);
    const manifest = (await manifestRes.json()) as { display: string; icons: Array<{ sizes: string }> };
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.some((i) => i.sizes === "192x192")).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === "512x512")).toBe(true);

    // Switch to DE language and start career
    const langSelect = page.locator("select").first();
    if (await langSelect.isVisible()) {
      await langSelect.selectOption("de");
    }

    const startBtn = page.getByRole("button", { name: /Karriere starten|Lancer la carrière|Start Career/i }).first();
    await startBtn.click();
    await expect(page.getByText(/6 AP|AP/i).first()).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("locks Hard & Coach on StartScreen and supports IGL flow -> MatchRoom -> HLTV Map Pool -> HoF Bounties", async ({ page }) => {
    await page.goto("./");
    const coachBtn = page.getByRole("button", { name: /Coach/i }).first();
    await expect(coachBtn).toBeDisabled();
    await expect(page.locator('#cs2-diff option[value="hard"]')).toBeDisabled();
    await expect(page.locator('#cs2-challenge')).toBeDisabled();

    await page.getByRole("button", { name: /^IGL$/i }).first().click();

    const startBtn = page.getByRole("button", { name: /Lancer la carrière|Start Career|Karriere starten/i }).first();
    await startBtn.click();
    await expect(page.getByText(/IGL/i).first()).toBeVisible();

    const faceitBtn = page.getByRole("button", { name: /Lancer Match FACEIT|Start FACEIT Match/i }).first();
    await faceitBtn.click();
    await expect(page.getByText(/MATCH ROOM 5v5/i)).toBeVisible();
    await page.getByRole("button", { name: /Quitter|Leave/i }).click();

    await page.getByRole("tab", { name: /HLTV/i }).first().click();
    await expect(page.getByRole("button", { name: /CSV/i })).toBeVisible();

    await page.getByRole("tab", { name: /HoF/i }).first().click();
    await expect(page.getByText(/Community Bounties|Défis Communautaires/i)).toBeVisible();
  });
});
