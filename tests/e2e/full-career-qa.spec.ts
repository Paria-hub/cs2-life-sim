import fs from "node:fs";
import { expect, test } from "@playwright/test";

test.describe("Level 2 Career QA E2E (Locks, ARIA/Keyboard, MatchRoom, F5, CSV, Offline)", () => {
  test("verifies Hard/Coach locks, DropsModal Tab+Escape A11y, IGL -> Workshop -> MatchRoom -> F5 -> CSV -> Offline resilience", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.location().url.includes("supabase.co")) {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto("./");

    // 1. Assert Hard / Realism+, Coach & Historical Challenges remain strictly locked on StartScreen
    await expect(page.getByRole("button", { name: /Coach/i }).first()).toBeDisabled();
    await expect(page.locator('#cs2-diff option[value="hard"]')).toBeDisabled();
    await expect(page.locator('#cs2-challenge')).toBeDisabled();

    // 2. Open DropsModal, check role=dialog + aria-modal=true, keyboard Tab + Escape
    const dropsBtn = page.getByRole("button", { name: /Drop rates|Probabilités|Probabilidades|Шансы/i }).first();
    await expect(dropsBtn).toBeVisible();
    await dropsBtn.click();
    const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Tab");
    const activeInsideDialog = await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')));
    expect(activeInsideDialog).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);

    // 3. Select IGL (Normal difficulty) & start career
    await page.getByRole("button", { name: /^IGL$/i }).first().click();
    await page.getByRole("button", { name: /Lancer la carrière|Start Career|Karriere starten/i }).first().click();
    await expect(page.getByText("6/6 AP", { exact: true })).toBeVisible();

    // 4. Workshop map training (6 AP -> 5 AP) — open folded drawer first for new players
    const workshopBtn = page.getByRole("button", { name: /Aim_Botz/i }).first();
    if (!(await workshopBtn.isVisible().catch(() => false))) {
      await page.getByText(/Minigames & Workshop|Mini-jeux & Maps Workshop|Minijuegos y Workshop|Minijogos e Workshop|Мини-игры и Workshop|Minispiele & Workshop/i).first().click();
    }
    await workshopBtn.click();
    await expect(page.getByText("5/6 AP", { exact: true })).toBeVisible();

    // 5. MatchRoom: Pre-match press -> Veto bans -> Knife Round -> Play (Arena audio toggle + Force Buy + Sim to End) -> Interview
    await page.getByRole("button", { name: /Lancer Match FACEIT|Start FACEIT Match/i }).first().click();
    await expect(page.getByText(/MATCH ROOM 5v5/i)).toBeVisible();
    const pressBtn = page.getByRole("button", { name: /Respectueux|Respectful|Respetuoso|Respeitoso|Уважительно|Respektvoll/i }).first();
    await expect(pressBtn).toBeVisible();
    await pressBtn.click();
    await expect(page.getByText(/✓\s*(Respectueux|Respectful|Respetuoso|Respeitoso|Уважительно|Respektvoll)/i)).toBeVisible();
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
    await expect(page.getByRole("button", { name: "Save AWP", exact: true })).toBeDisabled();
    const pistolR1Btn = page.getByRole("button", { name: /Dualies Rush/i }).first();
    await expect(pistolR1Btn).toBeVisible();
    await pistolR1Btn.click();
    const arenaBtn = page.getByRole("button", { name: /Arena (ON|OFF)/i }).first();
    await expect(arenaBtn).toBeVisible();
    await arenaBtn.click();
    await expect(page.getByRole("button", { name: /Arena OFF/i })).toBeVisible();
    await page.getByRole("button", { name: "Save AWP", exact: true }).click();
    await page.getByRole("button", { name: /Play Safe|Jouer safe/i }).first().click();
    await page.getByRole("button", { name: "Force", exact: true }).click();
    await page.getByRole("button", { name: /Simuler la fin|Sim to End/i }).first().click();
    await page.getByRole("button", { name: /Humble/i }).first().click();

    // 6. F5 persistence check: localStorage slot 1 preserves matchesPlayed >= 1 & workshopProgress & lastMatchTrace
    await page.reload();
    const rawSlot = await page.evaluate(() => localStorage.getItem("cs2_life_sim_slot_1"));
    expect(rawSlot).not.toBeNull();
    const parsed = JSON.parse(rawSlot!) as {
      matchesPlayed: number;
      schemaVersion?: number;
      workshopProgress?: { aim_botz?: number };
      lastMatchTrace?: { map: string; finalScore: string };
    };
    expect(parsed.matchesPlayed).toBeGreaterThanOrEqual(1);
    expect(parsed.schemaVersion).toBe(11);
    expect(parsed.workshopProgress?.aim_botz).toBe(5);
    expect(parsed.lastMatchTrace?.finalScore).toMatch(/^\d+-\d+$/);

    // 7. Load Slot 1 & verify mobile strip, FACEIT Timeline, Cases Souvenirs/Autographs & HLTV Top 20 + CSV download
    const loadBtn = page.getByRole("button", { name: /^LOAD$|^CHARGER$|^CARGAR$|^CARREGAR$|^ЗАГРУЗИТЬ$/i }).first();
    await expect(loadBtn).toBeVisible();
    await loadBtn.click();
    await expect(page.locator(".fm-mobile-strip")).toBeVisible();
    await page.getByRole("tab", { name: /FACEIT/i }).first().click();
    await expect(page.getByText(/Timeline Match|Timeline du match|Match Timeline|Timeline del partido|Timeline da partida|Таймлайн матча|Match-Timeline/i)).toBeVisible();
    await page.getByRole("tab", { name: /Cases|Caisses|Cajas|Caixas|Кейсы|Kisten/i }).first().click();
    await page.getByRole("button", { name: /Capsule Genuine Pin|Genuine Pin Capsule|Cápsula Genuine Pin|капсулу Genuine Pin|Genuine-Pin-Kapsel/i }).first().click();
    await expect(page.getByText(/Playoffs Souvenir Packages/i)).toBeVisible();
    await page.getByRole("tab", { name: /HLTV/i }).first().click();
    await expect(page.getByText(/Duel de Poste|Role Duel/i)).toBeVisible();
    await expect(page.getByText(/HLTV Top 20 Players of the Year/i)).toBeVisible();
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

    // 8. LOT EN — Anti-overflow check on Contracts, Structure & HoF tabs + Offline resilience
    for (const tabRe of [/Contracts|Contrats|Contratos|Контракты|Verträge/i, /Structure|Estructura|Estrutura|Структура|Struktur/i]) {
      const tabBtn = page.getByRole("tab", { name: tabRe }).first();
      await expect(tabBtn).toBeVisible();
      await tabBtn.click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow).toBe(false);
    }
    await page.context().setOffline(true);
    await page.getByRole("tab", { name: /HoF/i }).first().click();
    await expect(page.getByText(/Community Bounties|Défis Communautaires/i)).toBeVisible();
    const hofOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(hofOverflow).toBe(false);
    await page.context().setOffline(false);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
