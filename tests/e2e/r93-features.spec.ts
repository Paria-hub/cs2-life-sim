import { expect, test } from "@playwright/test";

test.describe("r92/r93 Features E2E (6-Lang Utility Kit & Timeline Filters)", () => {
  test("verifies German Match Room Utility Kit (CT-only kit) and Day-1 Timeline filters", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });

    await page.goto("./", { waitUntil: "networkidle" });
    await page.evaluate(() => localStorage.setItem("cs2_life_sim_seen_revision", "2026-12-27-r93"));
    await page.reload({ waitUntil: "networkidle" });

    // Switch to German (DE) and verify locks + start
    await page.locator("select").first().selectOption("de");
    await expect(page.locator('#cs2-diff option[value="hard"]')).toBeDisabled();
    await page.locator("#cs2-nickname").fill("E2EDe");
    await page.getByRole("button", { name: /Karriere starten/i }).first().click();
    await expect(page.getByText(/Karriere auf Slot 1\/4 gestartet!/i)).toBeVisible();

    // Launch Match Room, complete veto + knife + pistol
    const faceitBtn = page.getByRole("button", { name: /FACEIT-Match starten/i }).first();
    await faceitBtn.click();
    await expect(page.getByText(/MATCH ROOM 5v5/i)).toBeVisible();
    for (let i = 0; i < 10; i++) {
      const ban = page.getByRole("button", { name: /^BAN /i }).first();
      if (await ban.isVisible().catch(() => false)) await ban.click();
      else break;
    }
    const stayBtn = page.getByRole("button", { name: /!stay/i }).first();
    const startSideBtn = page.getByRole("button", { name: /Starten \(/i }).first();
    await stayBtn.or(startSideBtn).waitFor({ state: "visible", timeout: 5000 });
    if (await stayBtn.isVisible().catch(() => false)) await stayBtn.click();
    else await startSideBtn.click();
    await page.getByRole("button", { name: /USP \+ Kevlar/i }).first().click();

    // Utility kit row visible in German; Smoke selectable
    const utilGroup = page.getByRole("group", { name: /Utility-Kit/i });
    await expect(utilGroup).toBeVisible();
    const smokeBtn = utilGroup.getByRole("button", { name: /Smoke \$300/i });
    await expect(smokeBtn).toBeEnabled();
    await smokeBtn.click();
    await expect(smokeBtn).toHaveAttribute("aria-pressed", "true");

    // Verify CT-only Defuse Kit is enabled on CT and disabled on T
    const onT = await page.getByText(/💣\s*T CALLS/i).isVisible().catch(() => false);
    const kitBtn = utilGroup.getByRole("button", { name: /Entschärfungskit \$400/i });
    if (onT) await expect(kitBtn).toBeDisabled();
    else await expect(kitBtn).toBeEnabled();

    // Fire 1 tactical call after pistol round lock clears and assert efficiency badge renders (✓X / ✕Y (1))
    await page.waitForTimeout(200);
    const callBtn = onT
      ? page.getByRole("button", { name: /Default/i }).first()
      : page.getByRole("button", { name: /2-1-2 Std/i }).first();
    await callBtn.click();
    await expect(page.getByText(/✓\d+ \/ ✕\d+ \(1\)/)).toBeVisible();

    // Leave Match Room and check HoF Timeline filters + localized search + <=768px font-size
    await page.getByRole("button", { name: /Verlassen/i }).click();
    await page.getByRole("tab", { name: /HoF/i }).first().click();
    const tlGroup = page.getByRole("group", { name: /Zeitachse filtern/i });
    await expect(tlGroup).toBeVisible();
    await tlGroup.getByRole("button", { name: /Titel/i }).click();
    await expect(page.getByText(/Keine Saisons für diesen Filter/i)).toBeVisible();
    await tlGroup.getByRole("button", { name: /Transfers/i }).click();
    // Day-1 Free Agent must NOT appear under Transfers!
    await expect(page.getByText(/Keine Saisons für diesen Filter/i)).toBeVisible();
    await tlGroup.getByRole("button", { name: /Alle/i }).click();
    const tlSearch = page.getByRole("textbox", { name: /Team oder Jahr suchen/i });
    await tlSearch.fill("Free Agent");
    await expect(page.getByText(/Free Agent/i).first()).toBeVisible();
    const vw = page.viewportSize()?.width ?? 1280;
    if (vw <= 768) {
      const fs = await tlSearch.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
      expect(fs).toBeGreaterThanOrEqual(16);
    }

    const overflow = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth
    }));
    expect(overflow.sw).toBeLessThanOrEqual(overflow.cw);
    expect(errors.filter((e) => !/supabase|ERR_FAILED|network/i.test(e))).toEqual([]);
  });
});
