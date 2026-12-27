import fs from "node:fs";
import { expect, test } from "@playwright/test";

test.describe("Captain Mercato E2E (Deal Types, Scout, Free Agents, Loans & Renewals)", () => {
  test("renders all Captain Mercato cards cleanly without horizontal overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("./");
    await page.evaluate(() => {
      const save = {
        schemaVersion: 11,
        name: "CapE2E",
        origin: "FR",
        originFlag: "🇫🇷",
        role: "IGL",
        difficulty: "normal",
        year: 2026,
        startYear: 2026,
        month: 2,
        day: 1,
        age: 21,
        ap: 6,
        money: 5000,
        totalEarned: 25000,
        elo: 3250,
        fans: 45000,
        ytSubs: 5000,
        twitchSubs: 800,
        pracLevel: 70,
        tiltLevel: 0,
        suspicion: 0,
        hackusations: 0,
        badStreak: 0,
        matchesPlayed: 20,
        wins: 14,
        ratingSum: 24.4,
        lansPlayed: 4,
        majorsWon: 0,
        sTierWins: 1,
        mvps: 0,
        captainRank: true,
        attitudeScore: 88,
        orgBudget: 2500000,
        careerPeakSalary: 14000,
        biggestBuyoutPaid: 420000,
        totalOrgPrizeMoney: 250000,
        sellOnClauses: { resalekid: { club: "Team Liquid", pct: 15 } },
        incomingSellOnClauses: { exstar: { buyerClub: "MOUZ", pct: 15 } },
        lastFaceitLvlForSkipAp: 10,
        skipAp: { month: 1, week: 1, year: 1 },
        eseaRankIdx: 12,
        stats: { aim: 84, sense: 86, mental: 82, clutch: 80, energy: 90, health: 92, form: 85, rep: 68 },
        contract: {
          teamName: "Team Vitality",
          tier: 1,
          country: "🇫🇷",
          salary: 6000,
          yearsTotal: 2,
          monthsLeft: 18,
          monthsPlayed: 8,
          matchesInTeam: 20,
          trust: 80,
          benched: false,
          isTop5: true,
          minRating: 1.1,
          minMatches: 5,
          minPrac: 50,
          minChemistry: 65,
          majorsAtSign: 0,
          teammates: [
            { id: "e_1", name: "MateOne", flag: "🇫🇷", role: "Support", age: 25, affinity: 65, rating: 1.09 },
            { id: "e_2", name: "MateTwo", flag: "🇩🇰", role: "Entry", age: 24, affinity: 70, rating: 1.13 },
            { id: "e_3", name: "MateThree", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 72, rating: 1.14 },
            { id: "e_4", name: "MateFour", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 75, rating: 1.18 }
          ]
        },
        proMarket: {
          mateone: {
            name: "MateOne",
            teamName: "Team Vitality",
            role: "Support",
            age: 25,
            rating: 1.09,
            potential: 1.14,
            peakAge: 25,
            declineAge: 30,
            formTrend: "prime",
            contractMonthsLeft: 4,
            salary: 3500,
            buyout: 280000,
            stars: 3
          },
          freebiee2e: {
            name: "FreebieE2E",
            teamName: "Agent Libre",
            role: "Entry",
            age: 21,
            rating: 1.16,
            potential: 1.24,
            peakAge: 24,
            declineAge: 30,
            formTrend: "rising",
            contractMonthsLeft: 0,
            salary: 3000,
            buyout: 0,
            stars: 4
          }
        },
        logs: [],
        recentMatches: [],
        skins: [],
        socialFeed: [],
        rivalDMs: []
      };
      localStorage.setItem("cs2_life_sim_slot_1", JSON.stringify(save));
    });
    await page.reload();
    await page.getByRole("button", { name: /^LOAD$|^CHARGER$|^CARGAR$|^CARREGAR$|^ЗАГРУЗИТЬ$/i }).first().click();

    const contractsTab = page.getByRole("tab", { name: /Contracts|Contrats|Contratos|Контракты|Verträge/i }).first();
    await contractsTab.click();
    await expect(page.getByText(/Agent Esport|Esports Agent|Agente Esport|Киберспортивный агент|Esports-Agent/i)).toBeVisible();
    await expect(page.getByLabel(/Type de deal|Deal type/i)).toBeVisible();
    await page.getByLabel(/Type de deal|Deal type/i).selectOption("resale_clause");
    const sellOnSel = page.getByLabel(/Sell-on %|Клаузула %/i);
    await expect(sellOnSel).toBeVisible();
    await sellOnSel.selectOption("25");
    await expect(sellOnSel).toHaveValue("25");
    await page.getByLabel(/Type de deal|Deal type/i).selectOption("full");
    await expect(page.getByText(/Scout Jeunes Prodiges|Scout Youth Prodigies/i)).toBeVisible();
    await expect(page.getByText(/Agents Libres \(\$0 Buyout\)|Free Agents \(\$0 Buyout\)/i)).toBeVisible();
    await expect(page.getByText(/Prêts 6 mois|6-month Loans/i)).toBeVisible();
    await expect(page.getByText(/Objectif mensuel du roster|Monthly roster objective|Objetivo mensual del roster|Objetivo mensal do elenco|Цель состава на месяц|Monatsziel des Kaders/i)).toBeVisible();
    const goalBtn = page.getByRole("button", { name: /3 matchs joués|3 matches played|3 partidos jugados|3 jogos feitos|3 матча сыграно|3 Spiele absolviert/i });
    await expect(goalBtn).toBeVisible();
    await goalBtn.click();
    await expect(page.getByText(/\(0 \/ 3\)/)).toBeVisible();
    await page.getByLabel(/Option achat \(85%\)|Buy option \(85%\)/i).check();
    await page.getByRole("button", { name: /Prêter \(6m\)|Loan out \(6m\)/i }).click();
    await expect(page.getByText(/Option [\d\s\u202f\u00a0,]+\$/i).first()).toBeVisible();
    const recallBtn = page.getByRole("button", { name: /Rappeler \(15[\s\u202f\u00a0]000 \$\)|Recall \(15[\s\u202f\u00a0,]000 \$\)/i }).first();
    await expect(recallBtn).toBeVisible();
    await recallBtn.click();
    await expect(page.getByRole("button", { name: /Rappeler \(15[\s\u202f\u00a0]000 \$\)|Recall \(15[\s\u202f\u00a0,]000 \$\)/i })).toHaveCount(0);
    await expect(page.getByText(/Valeur \/ Salaire|Value \/ Salary/i)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    const structureTab = page.getByRole("tab", { name: /Structure|Estructura|Estrutura|Структура|Struktur/i }).first();
    await structureTab.click();
    await expect(page.getByRole("button", { name: /\+12m/i }).first()).toBeVisible();
    await expect(page.getByText(/FFP /i).first()).toBeVisible();
    await expect(page.getByText(/Salary Cap|Потолок зарплат/i).first()).toBeVisible();
    await expect(page.getByText(/Balance nette mercato|Net transfer balance/i)).toBeVisible();
    await expect(page.getByText(/📅\s*(Carrière · 2026|Career · 2026|Carrera · 2026|Carreira · 2026|Карьера · 2026|Karriere · 2026)/i)).toBeVisible();
    await expect(page.getByText(/Moves 2026|Mov\. 2026|сд\. 2026|Deals 2026/i)).toBeVisible();
    await expect(page.getByText(/Ère ×|Era ×|Ära ×|Эра ×/i)).toBeVisible();
    await expect(page.getByText(/Dotations :|Prizes:|Premios:|Prêmios:|Призовые:|Preisgeld:/i)).toBeVisible();
    await expect(page.getByText(/Clauses dues|Sell-on owed|Cláusulas debidas|Cláusulas devidas|Долг по клаузулам|Weiterverkauf fällig/i)).toBeVisible();
    await expect(page.getByText(/Clauses à encaisser|Sell-on receivable|Por cobrar|A receber|К получению|Weiterverkauf-Guthaben/i)).toBeVisible();
    const csvBtn = page.getByRole("button", { name: /Export CSV|Exportar CSV|Экспорт CSV|CSV-Export/i });
    await expect(csvBtn).toBeVisible();
    const [csvDownload] = await Promise.all([page.waitForEvent("download"), csvBtn.click()]);
    expect(csvDownload.suggestedFilename()).toMatch(/^cs2-mercato-.*\.csv$/);
    await page.getByRole("button", { name: /^Ventes$|^Sales$/i }).click();
    await page.getByRole("button", { name: /^Tous$|^All$/i }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    // Verify live pendingLoanBuyOption banner (including Counter +10%) & Trade Block drama at current viewport without overflow
    await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem("cs2_life_sim_slot_1") || "{}");
      raw.year = 2025;
      raw.month = 1;
      raw.day = 28;
      raw.agentTier = 3;
      raw.captainGoalsCompleted = 3;
      raw.sellOnEarnedTotal = 60000;
      raw.deadlineDealsCount = 2;
      raw.socialFeed = [
        {
          id: "press-e2e-1",
          author: "HLTV Press Desk",
          handle: "@HLTVPress",
          role: "journalist",
          verified: true,
          category: "results",
          date: "28/02/2025",
          text: "PRESS_E2E_CONF_OK",
          likes: 1200,
          retweets: 300
        },
        {
          id: "merc-e2e-1",
          author: "HLTV.org",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          date: "28/02/2025",
          text: "MERCATO_E2E_HIDE_ON_PRESS",
          likes: 900,
          retweets: 200
        }
      ];
      raw.pendingBiddingWar = {
        rivalTeam: "MOUZ",
        targetName: "StarTarget",
        baseCash: 250000,
        matchCash: 270000,
        dealType: "full",
        sellOnPct: 15,
        sellIds: [],
        boostPct: 8
      };
      raw.onTradeBlock = true;
      raw.pendingLoanBuyOption = {
        playerName: "LoanStar",
        fromTeam: "Team Vitality",
        toTeam: "SAW",
        price: 220000,
        originalRole: "Entry",
        originalRating: 1.09
      };
      raw.pendingMercatoDrama = {
        kind: "trade_block",
        title: "⚠️ TRADE BLOCK — E2E",
        detail: "Direction sous pression."
      };
      localStorage.setItem("cs2_life_sim_slot_1", JSON.stringify(raw));
    });
    await page.reload();
    await page.getByRole("button", { name: /^LOAD$|^CHARGER$|^CARGAR$|^CARREGAR$|^ЗАГРУЗИТЬ$/i }).first().click();
    await page.getByRole("tab", { name: /Contracts|Contrats|Contratos|Контракты|Verträge/i }).first().click();
    await expect(page.getByRole("button", { name: /Contre-offre \(\+10%\)|Counter \(\+10%\)/i })).toBeVisible();
    await expect(page.getByText(/DEADLINE DAY|ДЕДЛАЙН/i).first()).toBeVisible();
    await expect(page.getByText(/BIDDING WAR|ENCHÈRE|PUJA|LEILÃO|ТОРГИ|BIETERGEFECHT/i)).toBeVisible();
    await expect(page.getByText(/Agent annual goal|Objectif annuel agent|Meta anual agente|Цель агента|Agent-Jahresziel/i)).toBeVisible();
    await expect(page.getByText(/Leader Exemplaire|Exemplary Leader|Líder Ejemplar|Лидер \(\+10%\)|Vorbild-Leader/i).first()).toBeVisible();
    await expect(page.getByLabel(/Clause revente vente|Sale sell-on %/i)).toBeVisible();
    // Verify DEADLINE DAY banner & Press filter chip isolate @HLTVPress and exclude mercato @HLTVorg in SocialFeedTab
    await page.getByRole("tab", { name: /Pulse|𝕏|Social/i }).first().click();
    await expect(page.getByText(/DEADLINE DAY|ДЕДЛАЙН/i).first()).toBeVisible();
    const pressChip = page.getByRole("button", { name: /Presse|Press|Prensa|Imprensa|Пресса/i }).first();
    await expect(pressChip).toBeVisible();
    await pressChip.click();
    await expect(page.getByText("PRESS_E2E_CONF_OK")).toBeVisible();
    await expect(page.getByText("MERCATO_E2E_HIDE_ON_PRESS")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await page.getByRole("tab", { name: /Contracts|Contrats|Contratos|Контракты|Verträge/i }).first().click();
    await expect(page.getByRole("button", { name: /Baisse salaire \(-20%\)|Take -20% paycut/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Trade forcé|Force trade/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    // Verify HLTV Cap Crunch real click, Cap: X% and active/pending loans without overflow
    await page.getByRole("tab", { name: /HLTV/i }).first().click();
    const crunchChip = page.getByRole("button", { name: /Cap Crunch|Кризис кэпа/i });
    await expect(crunchChip).toBeVisible();
    await crunchChip.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await crunchChip.click();
    const teamRow = page.getByRole("button", { name: /Team Vitality/i }).first();
    await expect(teamRow).toBeVisible();
    await teamRow.click();
    await expect(page.getByText(/Cap\s?:\s*\d+%|Кэп:\s*\d+%/i)).toBeVisible();
    await expect(page.getByText(/Prêts actifs|Active loans/i)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    // Test real Escape priority order: selectedPlayer -> selectedTeam -> showFullCalendar (LOT GM)
    await page.getByRole("dialog").locator("button.row").first().click();
    await expect(page.getByRole("dialog")).toHaveCount(2);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("button", { name: /Event calendar/i }).click();
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Verify HoF Economic & Era Journey card (peak salary, biggest buyout, outgoing & incoming sell-on tags)
    await page.getByRole("tab", { name: /HoF|Hall of Fame|Palmar|Зал славы|Ruhmeshalle/i }).first().click();
    await expect(page.getByText(/Parcours Économique|Economic & Era Journey|Recorrido Económico|Percurso Econômico|Экономика и Эры|Wirtschafts-/i)).toBeVisible();
    await expect(page.getByText(/Record salarial|Peak salary|Récord salarial|Recorde salarial|Пик ЗП|Rekordgehalt/i)).toBeVisible();
    await expect(page.getByText(/Plus gros buyout|Biggest buyout|Mayor buyout|Maior buyout|Макс\. выкуп|Größter Buyout/i)).toBeVisible();
    await expect(page.getByText(/Org prizes|Dotations org|Premios club|Prêmios org|Призовые клуба|Vereins-Preisgeld/i)).toBeVisible();
    await expect(page.getByText(/Sell-on earned|Sell-on encaissés|Sell-on cobrado|Sell-on ganho|Доход sell-on|Sell-on Erlös/i)).toBeVisible();
    await expect(page.getByText(/Deadline deals|Deals Deadline|Сделки дедлайна|Deadline-Deals/i)).toBeVisible();
    await expect(page.getByText(/Clauses revente|Sell-on clauses|Cláusulas reventa|Cláusulas revenda|Клаузулы|Weiterverkauf/i)).toBeVisible();
    await expect(page.getByText(/Sell-on à encaisser|Sell-on receivable|Por cobrar|A receber|К получению|Sell-on Guthaben/i)).toBeVisible();
    const jsonBtn = page.getByRole("button", { name: /Export JSON|Exportar JSON|Экспорт JSON|JSON-Export/i });
    await expect(jsonBtn).toBeVisible();
    const [jsonDownload] = await Promise.all([page.waitForEvent("download"), jsonBtn.click()]);
    expect(jsonDownload.suggestedFilename()).toMatch(/^cs2-career-.*\.json$/);
    const jsonPath = await jsonDownload.path();
    expect(jsonPath).not.toBeNull();
    const jsonObj = JSON.parse(fs.readFileSync(jsonPath!, "utf8")) as {
      schema?: string;
      economy?: { careerPeakSalary?: number; biggestBuyoutPaid?: number; sellOnEarnedTotal?: number; deadlineDealsCount?: number };
    };
    expect(jsonObj.schema).toBe("cs2-life-sim-career-export-v1");
    expect(jsonObj.economy?.careerPeakSalary).toBe(14000);
    expect(jsonObj.economy?.biggestBuyoutPaid).toBe(420000);
    expect(jsonObj.economy?.sellOnEarnedTotal).toBe(60000);
    expect(jsonObj.economy?.deadlineDealsCount).toBe(2);
    // Verify Compare JSON import & side-by-side face-to-face card without overflow
    const sampleExport = JSON.stringify({
      schema: "cs2-life-sim-career-export-v1",
      identity: { name: "RivalJSON", team: "MOUZ", role: "AWPer", year: 2027 },
      career: { elo: 3400, rating: 1.28, majorsWon: 2 },
      economy: { careerPeakSalary: 18000, biggestBuyoutPaid: 650000, netMercatoBalance: 120000, captainGoalsCompleted: 4 }
    });
    await page.locator('input[type="file"][accept*=".json"]').setInputFiles({
      name: "rival-export.json",
      mimeType: "application/json",
      buffer: Buffer.from(sampleExport, "utf8")
    });
    await expect(page.getByText(/vs RivalJSON/i)).toBeVisible();
    await expect(page.getByText(/(Toi|You|Tú|Você|Ты|Du)\s+\d+\s+–\s+\d+\s+RivalJSON/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Copier Verdict|Copy Verdict|Copiar Veredicto|Копировать|Urteil kopieren/i })).toBeVisible();
    await expect(page.getByText("3400", { exact: true })).toBeVisible();
    await expect(page.getByText("(-150)", { exact: true })).toBeVisible();
    await expect(page.getByText(/📅\s*(Carrière · 2025|Career · 2025|Carrera · 2025|Carreira · 2025|Карьера · 2025|Karriere · 2025)/i)).toBeVisible();
    // Verify 24-char non-breaking rival name does not cause horizontal overflow at 360px
    const longExport = JSON.stringify({
      schema: "cs2-life-sim-career-export-v1",
      identity: { name: "W".repeat(24), team: "MOUZ", role: "AWPer", year: 2027 },
      career: { elo: 3400, rating: 1.28, majorsWon: 2 },
      economy: { careerPeakSalary: 18000, biggestBuyoutPaid: 650000, netMercatoBalance: 120000, captainGoalsCompleted: 4 }
    });
    await page.locator('input[type="file"][accept*=".json"]').setInputFiles({
      name: "long-rival.json",
      mimeType: "application/json",
      buffer: Buffer.from(longExport, "utf8")
    });
    await expect(page.getByText(new RegExp("vs " + "W".repeat(24) + " \\(MOUZ"))).toBeVisible();
    await page.getByRole("button", { name: /Copier Verdict|Copy Verdict|Copiar Veredicto|Копировать|Urteil kopieren/i }).click();
    await expect(page.getByText(/Verdict copié|Verdict copied|Veredicto copiado|Veredito copiado|Вердикт скопирован|Vergleichs-Urteil kopiert|⚖️.*W{24}\s*:/i).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await page.getByRole("button", { name: /Fermer comparateur|Close comparator|Cerrar comparador|Fechar comparador|Закрыть сравнение|Vergleich schließen/i }).click();
    await expect(page.getByText(new RegExp("vs " + "W".repeat(24) + " \\(MOUZ"))).toHaveCount(0);
    // Reject invalid JSON gracefully without crashing
    await page.locator('input[type="file"][accept*=".json"]').setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"schema":"bad"}', "utf8")
    });
    await expect(page.getByText(/invalide|Invalid|inválida|Неверный|Ungültiger/i).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    expect(errors).toEqual([]);
  });
});
