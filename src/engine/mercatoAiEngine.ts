import { getEraTeams } from "../data/gameData";
import { pickLang } from "../i18n/uiText";
import { getProtectedLoanNames } from "./mercatoRosterGuard";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, formatMoney } from "./utils";
import { safeNonNegFinite, type MercatoHistoryItem } from "./mercatoExports";
import type { LangCode, PlayerState, RoleId, SocialPost } from "../types/game";

type ProMarketEntry = NonNullable<PlayerState["proMarket"]>[string];

export interface MercatoAiDeps {
  addMercatoBalance: (state: PlayerState, delta: number) => number;
  appendHistory: (state: PlayerState, mode: MercatoHistoryItem["mode"], summary: string, cashDelta?: number) => MercatoHistoryItem[];
  buildProMarketProfile: (state: PlayerState) => Record<string, ProMarketEntry>;
  ensureOrgBudget: (state: PlayerState) => number;
  evaluateSalaryCapCrunchMonthly: (state: PlayerState, customRng?: () => number, lang?: LangCode) => { next: PlayerState; log: string | null };
  getAgentMercatoPerks: (tier: number | undefined) => { commissionPct: number; salaryBonusPct: number; tradeBlockShield: number; proposalBoost: number };
  getDeadlineDayStatus: (state: PlayerState) => { active: boolean; majorName?: string; daysLeft: number; key: string };
  getEraInflationNewsForDate: (year: number, month: number, lang?: LangCode) => string | null;
  settleIncomingSellOnBonus: (state: PlayerState, playerName: string, resaleBase: number, lang?: LangCode) => { bonus: number; note: string; nextIncoming: Record<string, { buyerClub: string; pct: number }> };
  syncWorldRosterMove: (worldState: PlayerState["worldState"], playerName: string, fromTeam: string, toTeam: string, fallbackRole: RoleId, fallbackRating: number) => PlayerState["worldState"];
  tickActiveLoans: (state: PlayerState, lang?: LangCode) => { next: PlayerState; returnedNames: string[] };
  tickProPlayerDevelopment: (state: PlayerState, customRng?: () => number, lang?: LangCode) => PlayerState;
}

export function createMercatoAiEngine(deps: MercatoAiDeps) {
  const {
    addMercatoBalance,
    appendHistory,
    buildProMarketProfile,
    ensureOrgBudget,
    evaluateSalaryCapCrunchMonthly,
    getAgentMercatoPerks,
    getDeadlineDayStatus,
    getEraInflationNewsForDate,
    settleIncomingSellOnBonus,
    syncWorldRosterMove,
    tickActiveLoans,
    tickProPlayerDevelopment
  } = deps;

  function tickAutonomousAiMercato(
    state: PlayerState,
    customRng?: () => number,
    lang: LangCode = "fr"
  ): { next: PlayerState; news: string[] } {
    const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 29 + state.month * 7);
    // 0. LOT EP: Progress active 6-month loans & auto-return completed ones
    const loanTick = tickActiveLoans(state, lang);
    let working: PlayerState = { ...tickProPlayerDevelopment(loanTick.next, rng, lang), rngStep: (state.rngStep ?? 0) + 1 };
    const retLabel = pickLang(lang, {
      fr: "RETOUR PRÊT",
      en: "LOAN RETURN",
      es: "FIN DE PRÉSTAMO",
      pt: "RETORNO EMPRÉSTIMO",
      ru: "ВОЗВРАТ ИЗ АРЕНДЫ",
      de: "LEIHRÜCKKEHR"
    });
    const news: string[] = loanTick.returnedNames.map((n) => `${retLabel}: ${n}`);
    // 0a. LOT FX/GA: Historical esport inflation pulse (persistent eraInflationShownYears flag)
    const inflationNews = getEraInflationNewsForDate(working.year, working.month, lang);
    const shownYears = working.eraInflationShownYears ?? [];
    if (inflationNews && !shownYears.includes(working.year)) {
      news.push(inflationNews);
      working = {
        ...working,
        eraInflationShownYears: [...shownYears, working.year].slice(-20),
        socialFeed: appendSocialPosts(working.socialFeed, [{
          id: `era-inf-${working.year}`,
          author: "HLTV Business",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          text: inflationNews,
          likes: 2450,
          retweets: 590,
          date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
        }])
      };
    }
    // 0b. LOT FG/FK: Deduct monthly installment debt + notify news & socialFeed
    if ((working.pendingInstallmentDebt ?? 0) > 0 && working.contract) {
      const debt = working.pendingInstallmentDebt!;
      const curBudget = ensureOrgBudget(working);
      const installmentDue = Math.min(debt, Math.max(10_000, Math.round(debt / 6)));
      const paid = Math.min(curBudget, installmentDue);
      if (paid > 0) {
        const rem = Math.max(0, debt - paid);
        const debtMsg = pickLang(lang, {
          fr: `💳 Mensualité échelonnée prélevée : -${formatMoney(paid, lang)} (reste ${formatMoney(rem, lang)})`,
          en: `💳 Installment payment deducted: -${formatMoney(paid, lang)} (remaining ${formatMoney(rem, lang)})`,
          es: `💳 Cuota descontada: -${formatMoney(paid, lang)} (resta ${formatMoney(rem, lang)})`,
          pt: `💳 Parcela debitada: -${formatMoney(paid, lang)} (resta ${formatMoney(rem, lang)})`,
          ru: `💳 Списан платёж рассрочки: -${formatMoney(paid, lang)} (остаток ${formatMoney(rem, lang)})`,
          de: `💳 Ratenzahlung abgebucht: -${formatMoney(paid, lang)} (Rest ${formatMoney(rem, lang)})`
        });
        news.push(debtMsg);
        working = {
          ...working,
          orgBudget: curBudget - paid,
          pendingInstallmentDebt: rem,
          netMercatoBalance: addMercatoBalance(working, -paid),
          socialFeed: appendSocialPosts(working.socialFeed, [{
            id: `inst-${working.year}-${working.month}-${rem}`,
            author: "Club Finance",
            handle: "@HLTVorg",
            role: "journalist",
            verified: true,
            category: "mercato",
            text: debtMsg,
            likes: 120,
            retweets: 18,
            date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
          }])
        };
      }
    }
    // 0c. LOT FL: Evaluate Salary Cap Crunch (Trade Block / Salary Dump)
    const capTick = evaluateSalaryCapCrunchMonthly(working, rng, lang);
    working = capTick.next;
    if (capTick.log) news.push(capTick.log);
    const market = working.proMarket ?? buildProMarketProfile(working);
    const teams = getEraTeams(working.year).filter((t) => t.name !== working.contract?.teamName);

    // 1. Autonomous AI <-> AI swap (doubled activity during pre-Major Deadline Day!)
    const loanedNames = getProtectedLoanNames(working);
    const isDeadline = getDeadlineDayStatus(working).active;
    const swapCount = isDeadline ? 2 : 1;
    for (let sIdx = 0; sIdx < swapCount; sIdx++) {
      if (teams.length >= 3 && rng() < (isDeadline ? 0.92 : 0.68)) {
        const curMarket = working.proMarket ?? market;
        const tA = teams[randIntWithRng(rng, 0, teams.length - 1)]!;
        const tB = teams.filter((t) => t.name !== tA.name)[randIntWithRng(rng, 0, teams.length - 2)]!;
        const pA = Object.values(curMarket).find((p) => p.teamName === tA.name && !loanedNames.has(p.name.toLowerCase()));
        const pB = Object.values(curMarket).find((p) => p.teamName === tB.name && p.role !== pA?.role && !loanedNames.has(p.name.toLowerCase()));
        if (pA && pB) {
          const nextMarket = { ...curMarket };
          nextMarket[pA.name.toLowerCase()] = { ...pA, teamName: tB.name };
          nextMarket[pB.name.toLowerCase()] = { ...pB, teamName: tA.name };
          let wSync = syncWorldRosterMove(working.worldState, pA.name, tA.name, tB.name, pA.role, pA.rating);
          wSync = syncWorldRosterMove(wSync, pB.name, tB.name, tA.name, pB.role, pB.rating);
          const summary = `${isDeadline ? "DEADLINE " : ""}AI TRADE : ${tA.name} (${pB.name}) ↔ ${tB.name} (${pA.name})`;
          news.push(summary);
          const post: SocialPost = {
            id: `ai-merc-${working.year}-${working.month}-${sIdx}-${pA.name}`,
            author: "HLTV Confirmed",
            handle: "@HLTVorg",
            role: "journalist",
            verified: true,
            category: "mercato",
            text: `🔄 ${summary}`,
            likes: isDeadline ? 2100 : 1120,
            retweets: isDeadline ? 480 : 230,
            date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
          };
          working = {
            ...working,
            worldState: wSync,
            proMarket: nextMarket,
            mercatoHistory: appendHistory(working, "ai_trade", summary),
            socialFeed: appendSocialPosts(working.socialFeed, [post])
          };
          if (working.contract) {
            for (const moved of [pA, pB]) {
              const resaleBase = Math.max(moved.buyout, Math.round(moved.salary * 12));
              const settled = settleIncomingSellOnBonus(working, moved.name, resaleBase, lang);
              if (settled.bonus > 0) {
                const prevOrgAi = ensureOrgBudget(working);
                const nextOrgAi = clamp(prevOrgAi + settled.bonus, 0, 50_000_000);
                const actualBonusAi = Math.max(0, nextOrgAi - prevOrgAi);
                if (actualBonusAi <= 0) {
                  // Consume clause quietly when org treasury is already capped at 50M (avoid spurious +0 $ post)
                  working = { ...working, incomingSellOnClauses: settled.nextIncoming };
                } else {
                  const noteAi = actualBonusAi === settled.bonus
                    ? settled.note
                    : pickLang(lang, {
                        fr: `💰 Clause sell-on encaissée sur ${moved.name} (+${formatMoney(actualBonusAi, lang)}) !`,
                        en: `💰 Sell-on clause collected on ${moved.name} (+${formatMoney(actualBonusAi, lang)})!`,
                        es: `💰 ¡Cláusula sell-on cobrada por ${moved.name} (+${formatMoney(actualBonusAi, lang)})!`,
                        pt: `💰 Cláusula sell-on recebida por ${moved.name} (+${formatMoney(actualBonusAi, lang)})!`,
                        ru: `💰 Получена доля от перепродажи ${moved.name} (+${formatMoney(actualBonusAi, lang)})!`,
                        de: `💰 Weiterverkaufsklausel für ${moved.name} kassiert (+${formatMoney(actualBonusAi, lang)})!`
                      });
                  news.push(noteAi);
                  working = {
                    ...working,
                    incomingSellOnClauses: settled.nextIncoming,
                    orgBudget: nextOrgAi,
                    sellOnEarnedTotal: clamp(Math.round(safeNonNegFinite(working.sellOnEarnedTotal) + actualBonusAi), 0, 500_000_000),
                    netMercatoBalance: addMercatoBalance(working, actualBonusAi),
                    mercatoHistory: appendHistory(working, "sell", noteAi, actualBonusAi),
                    socialFeed: appendSocialPosts(working.socialFeed, [{
                      id: `in-so-${working.year}-${working.month}-${moved.name}`,
                      author: "Club Finance",
                      handle: "@HLTVorg",
                      role: "journalist",
                      verified: true,
                      category: "mercato",
                      text: noteAi,
                      likes: 640,
                      retweets: 112,
                      date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
                    }])
                  };
                }
              }
            }
          }
        }
      }
    }

    // 1b. LOT EF: Watchlist alerts for scouted players (expiring < 6m or moved team)
    const watched = new Set((working.scoutedPlayerNames ?? []).map((n) => n.toLowerCase()));
    if (watched.size > 0) {
      const curMarket = working.proMarket ?? market;
      for (const wName of watched) {
        const p = curMarket[wName];
        if (!p) continue;
        if (p.teamName !== working.contract?.teamName && p.contractMonthsLeft <= 6) {
          const alertText = pickLang(lang, {
            fr: `👀 WATCHLIST : ${p.name} (${p.teamName}) arrive en fin de contrat (${p.contractMonthsLeft}m restants) — buyout abaissé à ${formatMoney(p.buyout, lang)} !`,
            en: `👀 WATCHLIST: ${p.name} (${p.teamName}) contract expiring (${p.contractMonthsLeft}m left) — buyout dropped to ${formatMoney(p.buyout, lang)}!`,
            es: `👀 WATCHLIST: ${p.name} (${p.teamName}) termina contrato (${p.contractMonthsLeft}m) — buyout en ${formatMoney(p.buyout, lang)}!`,
            pt: `👀 WATCHLIST: ${p.name} (${p.teamName}) em fim de contrato (${p.contractMonthsLeft}m) — buyout em ${formatMoney(p.buyout, lang)}!`,
            ru: `👀 WATCHLIST: у ${p.name} (${p.teamName}) истекает контракт (${p.contractMonthsLeft} мес.) — выкуп ${formatMoney(p.buyout, lang)}!`,
            de: `👀 WATCHLIST: Vertrag von ${p.name} (${p.teamName}) läuft aus (${p.contractMonthsLeft}M) — Buyout bei ${formatMoney(p.buyout, lang)}!`
          });
          news.push(alertText);
          working = {
            ...working,
            socialFeed: appendSocialPosts(working.socialFeed, [{
              id: `wl-${working.year}-${working.month}-${p.name}`,
              author: "Scout Alert",
              handle: "@CS2Scouting",
              role: "insider",
              verified: true,
              category: "mercato",
              text: alertText,
              likes: 340,
              retweets: 55,
              date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
            }])
          };
          break;
        }
      }
    }

    // 2. Proactive AI -> Player 2-team or 3-team proposal (Captain only, boosted by Agent tier)
    const proposalChance = 0.35 + getAgentMercatoPerks(working.agentTier).proposalBoost;
    if (working.contract && working.captainRank && !working.pendingMercatoProposal && working.contract.teammates.length >= 2 && rng() < proposalChance) {
      const targetTeam = teams[randIntWithRng(rng, 0, Math.max(0, teams.length - 1))];
      const thirdTeam = teams.filter((t) => t.name !== targetTeam?.name)[0];
      const targetPlayer = targetTeam
        ? Object.values(working.proMarket ?? market).find((p) => p.teamName === targetTeam.name)
        : undefined;
      const askMate = working.contract.teammates[randIntWithRng(rng, 0, working.contract.teammates.length - 1)];
      if (targetTeam && targetPlayer && askMate) {
        const is3Team = Boolean(thirdTeam && rng() < 0.5);
        working = {
          ...working,
          pendingMercatoProposal: {
            id: `prop_${working.year}_${working.month}_${targetPlayer.name}`,
            mode: is3Team ? "3team" : "2team",
            initiatorTeam: targetTeam.name,
            thirdTeam: is3Team ? thirdTeam!.name : undefined,
            giveToPlayerName: targetPlayer.name,
            giveToPlayerTeam: targetPlayer.teamName,
            giveToPlayerRole: targetPlayer.role,
            giveToPlayerStars: targetPlayer.stars,
            giveToPlayerMonthsLeft: targetPlayer.contractMonthsLeft,
            giveToPlayerSalary: targetPlayer.salary,
            askFromPlayerIds: [askMate.id],
            askFromPlayerNames: [askMate.name],
            cashDelta: is3Team ? 120_000 : 0,
            summary: is3Team
              ? pickLang(lang, {
                  fr: `3-Team Deal : ${targetTeam.name} & ${thirdTeam!.name} proposent ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) contre ${askMate.name}`,
                  en: `3-Team Deal: ${targetTeam.name} & ${thirdTeam!.name} offer ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) for ${askMate.name}`,
                  es: `Traspaso a 3: ${targetTeam.name} y ${thirdTeam!.name} ofrecen ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) por ${askMate.name}`,
                  pt: `Troca de 3 times: ${targetTeam.name} e ${thirdTeam!.name} oferecem ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) por ${askMate.name}`,
                  ru: `Сделка 3 команд: ${targetTeam.name} и ${thirdTeam!.name} предлагают ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) за ${askMate.name}`,
                  de: `3-Team-Deal: ${targetTeam.name} & ${thirdTeam!.name} bieten ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}M) für ${askMate.name}`
                })
              : pickLang(lang, {
                  fr: `2-Team Deal : ${targetTeam.name} propose ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) contre ${askMate.name}`,
                  en: `2-Team Deal: ${targetTeam.name} offers ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) for ${askMate.name}`,
                  es: `Traspaso a 2: ${targetTeam.name} ofrece ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) por ${askMate.name}`,
                  pt: `Troca direta: ${targetTeam.name} oferece ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) por ${askMate.name}`,
                  ru: `Сделка 2 команд: ${targetTeam.name} предлагает ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) за ${askMate.name}`,
                  de: `2-Team-Deal: ${targetTeam.name} bietet ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}M) für ${askMate.name}`
                }),
            reason: pickLang(lang, {
              fr: `Besoins IA détectés (${targetPlayer.role})`,
              en: `AI roster need (${targetPlayer.role})`,
              es: `Necesidad de IA (${targetPlayer.role})`,
              pt: `Necessidade da IA (${targetPlayer.role})`,
              ru: `Потребность состава (${targetPlayer.role})`,
              de: `KI-Kaderbedarf (${targetPlayer.role})`
            }),
            createdMonthKey: `${working.year}-${String(working.month + 1).padStart(2, "0")}`
          }
        };
      }
    }

    return { next: working, news };
  }


  return { tickAutonomousAiMercato };
}
