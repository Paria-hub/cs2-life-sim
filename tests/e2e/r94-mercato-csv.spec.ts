import fs from "node:fs";
import { expect, test } from "@playwright/test";

test.describe("r94 Mercato Desk & Filtered CSV Export E2E", () => {
  test("exercises ContractsMercatoCard 3rd team flow, filtered Net balance badge, and real CSV download", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("./", { waitUntil: "networkidle" });
    await page.evaluate(() => {
      localStorage.setItem("cs2_life_sim_seen_revision", "2026-12-27-r94");
      const save = {
        schemaVersion: 11,
        name: "MercatoR94",
        origin: "FR",
        originFlag: "🇫🇷",
        role: "IGL",
        difficulty: "normal",
        year: 2026,
        startYear: 2026,
        month: 4,
        day: 1,
        age: 22,
        ap: 6,
        money: 10000,
        totalEarned: 45000,
        elo: 3200,
        fans: 40000,
        ytSubs: 4000,
        twitchSubs: 500,
        pracLevel: 70,
        tiltLevel: 0,
        suspicion: 0,
        hackusations: 0,
        badStreak: 0,
        matchesPlayed: 22,
        wins: 15,
        ratingSum: 26.4,
        lansPlayed: 4,
        majorsWon: 0,
        sTierWins: 1,
        mvps: 0,
        captainRank: true,
        attitudeScore: 86,
        orgBudget: 3000000,
        skipAp: { month: 1, week: 1, year: 1 },
        eseaRankIdx: 12,
        stats: { aim: 84, sense: 85, mental: 82, clutch: 80, energy: 92, health: 94, form: 85, rep: 68 },
        contract: {
          teamName: "Team Vitality",
          tier: 1,
          country: "🇫🇷",
          salary: 7000,
          yearsTotal: 2,
          monthsLeft: 18,
          monthsPlayed: 8,
          matchesInTeam: 22,
          trust: 80,
          benched: false,
          isTop5: true,
          minRating: 1.1,
          minMatches: 5,
          minPrac: 50,
          minChemistry: 65,
          majorsAtSign: 0,
          teammates: [
            { id: "e_1", name: "MateA", flag: "🇫🇷", role: "Support", age: 24, affinity: 68, rating: 1.09 },
            { id: "e_2", name: "MateB", flag: "🇩🇰", role: "Entry", age: 23, affinity: 70, rating: 1.13 },
            { id: "e_3", name: "MateC", flag: "🇸🇪", role: "Lurker", age: 22, affinity: 72, rating: 1.14 },
            { id: "e_4", name: "MateD", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 75, rating: 1.17 }
          ]
        },
        mercatoHistory: [
          { id: "mh1", year: 2026, month: 1, mode: "buyout", summary: "=FORMULA_BUY StarX", cashDelta: -200000 },
          { id: "mh2", year: 2026, month: 2, mode: "sell", summary: "Sold OldY", cashDelta: 350000 },
          { id: "mh3", year: 2026, month: 3, mode: "2team", summary: "Swap Z", cashDelta: -50000 },
          { id: "mh4", year: 2026, month: 3, mode: "ai_trade", summary: "AI Swap W" }
        ],
        logs: [],
        recentMatches: [],
        skins: [],
        socialFeed: [],
        rivalDMs: []
      };
      localStorage.setItem("cs2_life_sim_slot_1", JSON.stringify(save));
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("button", { name: /^LOAD$|^CHARGER$|^CARGAR$|^CARREGAR$|^ЗАГРУЗИТЬ$|^LADEN$/i }).first().click();
    await page.getByRole("tab", { name: /Contracts|Contrats|Contratos|Контракты|Verträge/i }).first().click();

    // 1) ContractsMercatoCard 3rd-team toggle & disabled submit when Team C is unset
    await page.getByRole("button", { name: /\+ Ajouter 3e équipe|\+ Add 3rd team|\+ Añadir 3er equipo|\+ Adicionar 3º time|\+ Добавить 3-ю команду|\+ 3\. Team hinzufügen/i }).click();
    const close3Btn = page.getByRole("button", { name: /Boucler Trade 3 Équipes|Close 3-Team Trade|Cerrar Trade 3 Equipos|Fechar Trade 3 Times|Закрыть трейд 3 команд|3-Team-Trade abschließen/i });
    await expect(close3Btn).toBeVisible();
    const teamCSelect = close3Btn.locator("xpath=preceding-sibling::div[1]//select");
    await teamCSelect.selectOption("");
    await expect(close3Btn).toBeDisabled();

    // 2) ContractsHistoryCard filtered Net balance badge updates dynamically
    const histGroup = page.getByRole("group", { name: /Filtrer l'historique Mercato|Filter Mercato history|Filtrar historial de Mercato|Filtrar histórico do Mercato|Фильтр истории меркато|Mercato-Verlauf filtern/i });
    await expect(histGroup).toBeVisible();
    const histHeader = histGroup.locator("xpath=ancestor::div[2]");
    // All: -200k + 350k - 50k = +100k
    await expect(histHeader.getByText(/\+\$?100[\s\u00a0\u202f.,]?000|\+100[\s\u00a0\u202f.,]?000\s?\$/i).first()).toBeVisible();

    // Transfers: -200k + 350k = +150k
    await histGroup.getByRole("button", { name: /Transferts|Transfers|Fichajes|Transferências|Трансферы/i }).click();
    await expect(histHeader.getByText(/\+\$?150[\s\u00a0\u202f.,]?000|\+150[\s\u00a0\u202f.,]?000\s?\$/i).first()).toBeVisible();

    // Trades: -50k
    await histGroup.getByRole("button", { name: /Trades|Trocas|Трейды/i }).click();
    await expect(histHeader.getByText(/-\$?50[\s\u00a0\u202f.,]?000|-50[\s\u00a0\u202f.,]?000\s?\$/i).first()).toBeVisible();

    // Back to All & verify real CSV download with formula injection neutralization & full rows
    await histGroup.getByRole("button", { name: /^Tout$|^All$|^Todo$|^Tudo$|^Все$|^Alle$/i }).click();
    const csvBtn = histHeader.getByRole("button", { name: /^CSV$/i });
    await expect(csvBtn).toBeEnabled();
    const [dl] = await Promise.all([page.waitForEvent("download"), csvBtn.click()]);
    expect(dl.suggestedFilename()).toBe("mercato-all.csv");
    const csvPath = await dl.path();
    expect(csvPath).not.toBeNull();
    const csvText = fs.readFileSync(csvPath!, "utf8");
    const csvLines = csvText.trim().split(/\r?\n/);
    expect(csvLines.length).toBe(5);
    expect(csvLines[0]).toBe("date,mode,cashDelta,summary");
    expect(csvText).toContain("'=FORMULA_BUY StarX");
    expect(csvText).toContain("-200000");
    expect(csvText).toContain("350000");
    expect(csvText).toContain("-50000");
    expect(csvText).toContain('"ai_trade",0,"AI Swap W"');

    // 3) No horizontal overflow & zero errors
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(ov.sw).toBeLessThanOrEqual(ov.cw + 1);
    expect(errors).toEqual([]);
  });
});
