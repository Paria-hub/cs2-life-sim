import fs from "node:fs";
import { expect, test } from "@playwright/test";

test.describe("Level 2 Career QA E2E (ARIA, MatchRoom, F5 Reload, CSV Export)", () => {
  test("verifies DropsModal ARIA/Escape, Realism+ Coach -> Workshop -> MatchRoom -> F5 persistence -> HLTV CSV download", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.location().url.includes("supabase.co")) {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto("./");

    // 1. Open DropsModal, check role=dialog + aria-modal=true, close on Escape
    const dropsBtn = page.getByRole("button", { name: /Drop rates|Probabilités|Probabilidades|Шансы/i }).first();
    await expect(dropsBtn).toBeVisible();
    await dropsBtn.click();
    await expect(page.locator('[role="dialog"][aria-modal="true"]').first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);

    // 2. Select Coach & Realism+, start career
    await page.getByRole("button", { name: /Coach/i }).first().click();
    await page.locator("#cs2-diff").selectOption("hard");
    await page.getByRole("button", { name: /Lancer la carrière|Start Career|Karriere starten/i }).first().click();
    await expect(page.getByText(/Head Coach Prep/i)).toBeVisible();

    // 3. Workshop map training (6 AP -> 5 AP)
    await page.getByRole("button", { name: /Aim_Botz/i }).first().click();
    await expect(page.getByText("5/6 AP")).toBeVisible();

    // 4. MatchRoom: Veto bans -> Knife Round -> Play (Arena audio toggle + Force Buy + Sim to End) -> Interview
    await page.getByRole("button", { name: /Lancer Match FACEIT|Start FACEIT Match/i }).first().click();
    await expect(page.getByText(/MATCH ROOM 5v5/i)).toBeVisible();
    const banBtn = page.getByRole("button", { name: /^BAN /i }).first();
    while (await banBtn.isVisible()) {
      await banBtn.click();
    }
    await page.getByRole("button", { name: /CT \(!stay\)/i }).click();
    const arenaBtn = page.getByRole("button", { name: /Arena (ON|OFF)/i }).first();
    await expect(arenaBtn).toBeVisible();
    await arenaBtn.click();
    await expect(page.getByRole("button", { name: /Arena OFF/i })).toBeVisible();
    await page.getByRole("button", { name: "Force", exact: true }).click();
    await page.getByRole("button", { name: /Simuler la fin|Sim to End/i }).first().click();
    await page.getByRole("button", { name: /Humble/i }).first().click();

    // 5. F5 persistence check: localStorage slot 1 preserves matchesPlayed >= 1 & workshopProgress.aim_botz === 5
    await page.reload();
    const rawSlot = await page.evaluate(() => localStorage.getItem("cs2_life_sim_slot_1"));
    expect(rawSlot).not.toBeNull();
    const parsed = JSON.parse(rawSlot!) as { matchesPlayed: number; workshopProgress?: { aim_botz?: number } };
    expect(parsed.matchesPlayed).toBeGreaterThanOrEqual(1);
    expect(parsed.workshopProgress?.aim_botz).toBe(5);

    // Load Slot 1 & verify HLTV CSV download + non-empty CSV payload
    const loadBtn = page.getByRole("button", { name: /^LOAD$|^CHARGER$|^CARGAR$|^CARREGAR$|^ЗАГРУЗИТЬ$/i }).first();
    await expect(loadBtn).toBeVisible();
    await loadBtn.click();
    await page.getByRole("tab", { name: /HLTV/i }).first().click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /CSV/i }).first().click()
    ]);
    expect(download.suggestedFilename()).toContain(".csv");
    const dlPath = await download.path();
    expect(dlPath).not.toBeNull();
    const csvText = fs.readFileSync(dlPath!, "utf8");
    expect(csvText.split(/\r?\n/).filter(Boolean).length).toBeGreaterThanOrEqual(2);
    expect(csvText).toContain(",");

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
