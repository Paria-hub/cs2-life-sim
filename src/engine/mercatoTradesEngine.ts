import { getEraTeams } from "../data/gameData";
import { getMajorRosterLockStatus } from "./grandSlamAndCareerProEngine";
import { getProtectedLoanNames, normalizeWorldRosterToFive } from "./mercatoRosterGuard";
import { safeNonNegFinite, type MercatoHistoryItem } from "./mercatoExports";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, computeEraSalaryMultiplier, formatMoney } from "./utils";
import type { PlayerState, RoleId, SocialPost, Teammate } from "../types/game";

type ProMarketEntry = NonNullable<PlayerState["proMarket"]>[string];
type BuyoutDealType = "full" | "installment" | "resale_clause";

export interface MercatoTradesDeps {
  addMercatoBalance: (state: PlayerState, delta: number) => number;
  appendHistory: (state: PlayerState, mode: MercatoHistoryItem["mode"], summary: string, cashDelta?: number) => MercatoHistoryItem[];
  buildProMarketProfile: (state: PlayerState) => Record<string, ProMarketEntry>;
  computeTeamMercatoNeeds: (state: PlayerState, teamName: string, marketInput?: Record<string, ProMarketEntry>) => { neededRoles: RoleId[]; orgBudget: number };
  computeTeamValuationSummary: (state: PlayerState) => { capStatus: "under" | "luxury" | "crunch"; capUsagePct: number; isPlayerOverpaid: boolean; monthlyPayroll: number; salaryCap: number };
  ensureOrgBudget: (state: PlayerState) => number;
  getAgentMercatoPerks: (tier: number | undefined) => { commissionPct: number; salaryBonusPct: number; tradeBlockShield: number; proposalBoost: number };
  getDeadlineDayStatus: (state: PlayerState) => { active: boolean; majorName?: string; daysLeft: number; key: string };
  getTeamCapSnapshot: (state: PlayerState, teamName: string, marketInput?: Record<string, ProMarketEntry>) => { monthlyPayroll: number; salaryCap: number; capUsagePct: number; capStatus: "under" | "luxury" | "crunch"; trophyCount: number };
  makeFillerMate: (state: PlayerState, role: RoleId, idx: number) => Teammate;
  mateToValue: (m: Teammate, market: Record<string, ProMarketEntry>, year: number) => number;
  normClauseKey: (name: string) => string;
  settleIncomingSellOnBonus: (state: PlayerState, playerName: string, resaleBase: number) => { bonus: number; note: string; nextIncoming: Record<string, { buyerClub: string; pct: number }> };
  settleSellOnClause: (state: PlayerState, playerName: string, grossPrice: number) => { netPrice: number; clauseCut: number; note: string; nextClauses: Record<string, { club: string; pct: number }> };
  syncWorldRosterMove: (worldState: PlayerState["worldState"], playerName: string, fromTeam: string, toTeam: string, fallbackRole: RoleId, fallbackRating: number) => PlayerState["worldState"];
}

export function createMercatoTradesEngine(deps: MercatoTradesDeps) {
  const {
    addMercatoBalance,
    appendHistory,
    buildProMarketProfile,
    computeTeamMercatoNeeds,
    computeTeamValuationSummary,
    ensureOrgBudget,
    getAgentMercatoPerks,
    getDeadlineDayStatus,
    getTeamCapSnapshot,
    makeFillerMate,
    mateToValue,
    normClauseKey,
    settleIncomingSellOnBonus,
    settleSellOnClause,
    syncWorldRosterMove
  } = deps;

  function executeBuyoutOr2TeamTrade(
    state: PlayerState,
    targetName: string,
    sellIds: string[],
    cashOffer: number,
    dealType: BuyoutDealType = "full",
    sellOnPct: 10 | 15 | 25 = 15,
    options?: { skipBiddingWar?: boolean; customRng?: () => number }
  ): { ok: boolean; next: PlayerState; refusedForNeed?: boolean; msg: string } {
    const contract = state.contract;
    if (!contract || !state.captainRank) {
      return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour piloter le mercato." };
    }
    const lock = getMajorRosterLockStatus(state.year, state.month);
    if (lock.locked) {
      return { ok: false, next: state, msg: `Valve Roster Lock actif (${lock.upcomingMajorName ?? "pré-Major"}).` };
    }

    const market = buildProMarketProfile(state);
    const target = market[targetName.toLowerCase()];
    if (!target || target.teamName === contract.teamName || target.teamName === "Agent Libre") {
      return { ok: false, next: state, msg: "Joueur cible introuvable dans une autre équipe (utilise la carte Agents Libres pour les $0 buyout)." };
    }
    if (getProtectedLoanNames(state).has(target.name.toLowerCase())) {
      return { ok: false, next: state, msg: `${target.name} est actuellement en prêt ou en option d'achat — utilise Rappel / Décision.` };
    }

    const budget = ensureOrgBudget(state);
    const cleanCash = Number.isFinite(cashOffer) ? Math.max(0, Math.round(cashOffer)) : 0;
    if (cleanCash > budget) {
      return { ok: false, next: state, msg: `Budget insuffisant (${formatMoney(budget)} dispo < ${formatMoney(cleanCash)}).` };
    }

    const departing = contract.teammates.filter((m) => sellIds.includes(m.id));
    if (departing.length > 2) return { ok: false, next: state, msg: "Max 2 joueurs inclus par package." };
    if (departing.length === 0 && contract.teammates.length >= 4) {
      return { ok: false, next: state, msg: "Effectif 5/5 plein : vends ou trade 1–2 joueurs pour faire de la place." };
    }
    if (departing.length === 0 && cleanCash > 0) {
      const curVal = computeTeamValuationSummary(state);
      const projectedCapPayroll = curVal.monthlyPayroll + target.salary;
      if (curVal.capStatus !== "under" || projectedCapPayroll > curVal.salaryCap) {
        return {
          ok: false,
          next: state,
          msg: `Salary Cap atteint (${formatMoney(projectedCapPayroll)} / ${formatMoney(curVal.salaryCap)} projeté). Trade/prête un joueur avant tout buyout sans départ.`
        };
      }
    }
    if (dealType === "full" && departing.length === 0 && cleanCash > 0) {
      const projectedPayroll =
        contract.salary +
        contract.teammates.reduce((s, m) => s + (market[m.name.toLowerCase()]?.salary ?? Math.round(3000 * computeEraSalaryMultiplier(state.year))), 0) +
        target.salary;
      const remainingBudget = budget - cleanCash;
      const projectedRatio = (projectedPayroll * 12) / Math.max(1, remainingBudget);
      const projectedRatioPct = Number.isFinite(projectedRatio) ? Math.min(200, Math.round(projectedRatio * 100)) : 200;
      if (!Number.isFinite(projectedRatio) || projectedRatio > 0.9) {
        return {
          ok: false,
          next: state,
          msg: `Fair-Play Financier : buyout sec bloqué (masse salariale projetée ${projectedRatioPct}% du budget restant > 90%). Vends/prête 1 joueur ou choisis un deal échelonné.`
        };
      }
    }

    const needsB = computeTeamMercatoNeeds(state, target.teamName, market);
    const tradeValue = departing.reduce((sum, m) => sum + mateToValue(m, market, state.year), 0);
    const totalOffer = tradeValue + cleanCash;
    const needMatched = departing.length === 0 || departing.some((m) => needsB.neededRoles.includes(m.role));

    const safeSellOnPct: 10 | 15 | 25 = sellOnPct === 10 || sellOnPct === 25 ? sellOnPct : 15;
    const sellerCap = getTeamCapSnapshot(state, target.teamName, market);
    const isCapCrunchSeller = sellerCap.capStatus === "crunch";
    const capCrunchMult = isCapCrunchSeller ? 0.85 : 1;
    const resaleFactor = safeSellOnPct === 10 ? 0.84 : safeSellOnPct === 25 ? 0.75 : 0.8;
    const resaleSalMult = safeSellOnPct === 10 ? 1.07 : safeSellOnPct === 25 ? 1.15 : 1.1;
    const requiredFactor = dealType === "installment" ? 0.85 : dealType === "resale_clause" ? resaleFactor : 0.92;
    const combinedFactor = Math.max(0.75, requiredFactor * capCrunchMult);
    const actualCrunchPct = isCapCrunchSeller ? Math.max(0, Math.round((1 - combinedFactor / requiredFactor) * 100)) : 0;
    const effectiveThreshold = Math.round(target.buyout * combinedFactor);
    const dealLabel =
      dealType === "installment"
        ? "Paiement échelonné (-15%)"
        : dealType === "resale_clause"
          ? `Clause revente ${safeSellOnPct}% (-${Math.round((1 - resaleFactor) * 100)}%, +${Math.round((resaleSalMult - 1) * 100)}% salaire)`
          : "Buyout sec";

    if (departing.length > 0 && !needMatched && totalOffer < target.buyout * 1.18 * capCrunchMult) {
      return {
        ok: false,
        next: state,
        refusedForNeed: true,
        msg: `${target.teamName} refuse : ils cherchent ${needsB.neededRoles.join("/")} — essaie un Trade à 3 Équipes !`
      };
    }
    if (totalOffer < effectiveThreshold) {
      return {
        ok: false,
        next: state,
        msg: `Offre trop basse (${formatMoney(totalOffer)} < seuil ${formatMoney(effectiveThreshold)} en ${dealLabel}${actualCrunchPct > 0 ? ` / rabais Cap Crunch -${actualCrunchPct}%` : ""}).`
      };
    }

    // LOT GU: AI rival bidding war during DEADLINE DAY on high-tier stars (>= 1.15 R)
    const ddStatus = getDeadlineDayStatus(state);
    if (ddStatus.active && target.rating >= 1.15 && !options?.skipBiddingWar && !state.pendingBiddingWar) {
      const warRng = options?.customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.day * 13 + target.name.length * 7);
      if (warRng() < 0.35) {
        const rivals = getEraTeams(state.year).filter((t) => t.tier <= 2 && t.name !== contract.teamName && t.name !== target.teamName);
        const rival = rivals[randIntWithRng(warRng, 0, Math.max(0, rivals.length - 1))];
        if (rival) {
          const boostPct = warRng() < 0.5 ? 8 : 15;
          // Subtract tradeValue so 2-team deals never double-bill departed teammates
          const boostedTotal = Math.round(Math.max(effectiveThreshold, totalOffer) * (1 + boostPct / 100));
          const matchCash = clamp(Math.max(cleanCash + 10_000, boostedTotal - tradeValue), 1, 50_000_000);
          const warMsg = `⚔️ ENCHÈRE DEADLINE DAY : ${rival.name} surenchérit (+${boostPct}%) pour ${target.name} ! Offre à matcher : ${formatMoney(matchCash)}.`;
          return {
            ok: true,
            next: {
              ...state,
              rngStep: (state.rngStep ?? 0) + 1,
              pendingBiddingWar: {
                rivalTeam: rival.name,
                targetName: target.name,
                baseCash: cleanCash,
                matchCash,
                dealType,
                sellOnPct: safeSellOnPct,
                sellIds: [...sellIds],
                boostPct
              },
              socialFeed: appendSocialPosts(state.socialFeed, [{
                id: `bwar-${state.year}-${state.month}-${target.name}`,
                author: "OverDrive",
                handle: "@ABOverDrive",
                role: "insider",
                verified: true,
                category: "mercato",
                text: warMsg,
                likes: 3420,
                retweets: 910,
                date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
              }])
            },
            msg: warMsg
          };
        }
      }
    }

    const incomingMate: Teammate = {
      id: `buy_${target.name.toLowerCase().replace(/[^a-z0-9]/g, "")}_${state.year}`,
      name: target.name,
      flag: state.originFlag,
      role: target.role,
      age: target.age,
      affinity: 62,
      rating: target.rating
    };

    let nextMates = [...contract.teammates.filter((m) => !sellIds.includes(m.id)), incomingMate];
    let fillerIdx = 0;
    while (nextMates.length < 4) {
      nextMates.push(makeFillerMate(state, departing[fillerIdx]?.role ?? "Support", fillerIdx));
      fillerIdx++;
    }

    const nextMarket: Record<string, ProMarketEntry> = { ...market };
    const salaryMult = dealType === "resale_clause" ? resaleSalMult : dealType === "installment" ? 1.05 : 1;
    nextMarket[target.name.toLowerCase()] = {
      ...target,
      teamName: contract.teamName,
      salary: Math.round(target.salary * salaryMult)
    };
    const sacrificedNames: string[] = [];
    for (const d of departing) {
      sacrificedNames.push(d.name);
      if (nextMarket[d.name.toLowerCase()]) {
        nextMarket[d.name.toLowerCase()] = { ...nextMarket[d.name.toLowerCase()]!, teamName: target.teamName };
      }
    }

    const nextNemesis = [...(state.nemesisNames ?? [])];
    for (const d of departing) {
      if ((d.rating >= 1.12 || d.affinity >= 70) && !nextNemesis.includes(d.name)) {
        nextNemesis.unshift(d.name);
      }
    }

    const mode: MercatoHistoryItem["mode"] = departing.length > 0 ? "2team" : "buyout";
    const yearsLeft = Math.max(1, Math.round(target.contractMonthsLeft / 12));
    const crunchTag = actualCrunchPct > 0 ? ` [rabais Cap Crunch -${actualCrunchPct}%]` : "";
    const summary =
      departing.length > 0
        ? `2-Team Trade (${dealLabel}${crunchTag}) : ${target.name} (${target.stars}★, contrat hérité ${yearsLeft}a / ${target.contractMonthsLeft}m) ↔ ${sacrificedNames.join(" + ")} + ${formatMoney(cleanCash)}`
        : `${dealLabel}${crunchTag} : ${target.name} (${target.stars}★, ${formatMoney(cleanCash)}, contrat hérité ${target.contractMonthsLeft}m)`;

    const post: SocialPost = {
      id: `mercato-2t-${state.year}-${state.month}-${target.name}-${state.fans}`,
      author: "OverDrive",
      handle: "@ABOverDrive",
      role: "insider",
      verified: true,
      category: "mercato",
      text: `🚨 SOURCES : ${contract.teamName} boucle ${summary} !`,
      likes: 2800,
      retweets: 740,
      date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
    };

    let nextWorld = syncWorldRosterMove(state.worldState, target.name, target.teamName, contract.teamName, target.role, target.rating);
    for (const d of departing) {
      nextWorld = syncWorldRosterMove(nextWorld, d.name, contract.teamName, target.teamName, d.role, d.rating);
    }
    const prot2 = new Set([state.name.toLowerCase(), target.name.toLowerCase(), ...sacrificedNames.map((n) => n.toLowerCase()), ...getProtectedLoanNames(state)]);
    nextWorld = normalizeWorldRosterToFive(nextWorld, contract.teamName, state.year, state.month, prot2, state.originFlag, target.role);
    nextWorld = normalizeWorldRosterToFive(nextWorld, target.teamName, state.year, state.month, prot2, state.originFlag, target.role);
    const cashBack =
      dealType === "full"
        ? Math.min(Math.max(0, tradeValue - target.buyout), Math.round(needsB.orgBudget * 0.4))
        : 0;
    const upfrontCash = dealType === "installment" ? Math.round(cleanCash * 0.5) : cleanCash;
    const deferredDebt = dealType === "installment" ? cleanCash - upfrontCash : 0;
    const cashDelta = cashBack - upfrontCash;
    const fullSummary = cashBack > 0 ? `${summary} (cashback +${formatMoney(cashBack)})` : dealType === "installment" ? `${summary} (50% comptant: ${formatMoney(upfrontCash)}, solde ${formatMoney(deferredDebt)} échelonné)` : summary;
    const starDeparted = departing.find((d) => d.rating >= 1.12);
    const drama =
      !state.pendingMercatoDrama && starDeparted
        ? {
            kind: "star_exit" as const,
            title: `💔 Départ de ${starDeparted.name}`,
            detail: `Le vestiaire s'inquiète après le départ de ${starDeparted.name} (${starDeparted.rating.toFixed(2)} R). Quelle ligne défends-tu ?`,
            targetName: starDeparted.name
          }
        : !state.pendingMercatoDrama && cleanCash >= 250_000
          ? {
              kind: "big_buyout" as const,
              title: `💰 Buyout massif : ${target.name}`,
              detail: `Arrivée à ${formatMoney(cleanCash)} (${target.name}). Les coéquipiers craignent pour leurs places.`,
              targetName: target.name
            }
          : undefined;
    const nextSellOnClauses = { ...(state.sellOnClauses ?? {}) };
    for (const d of departing) {
      delete nextSellOnClauses[normClauseKey(d.name)];
    }
    if (dealType === "resale_clause") {
      const tKey = normClauseKey(target.name);
      if (tKey && tKey !== "__proto__" && tKey !== "constructor" && tKey !== "prototype") {
        nextSellOnClauses[tKey] = { club: target.teamName, pct: safeSellOnPct };
      }
    }
    const nextIncomingBuy = { ...(state.incomingSellOnClauses ?? {}) };
    delete nextIncomingBuy[normClauseKey(target.name)];
    const nextBiggestBuyout = cleanCash > 0 ? Math.max(safeNonNegFinite(state.biggestBuyoutPaid), cleanCash) : safeNonNegFinite(state.biggestBuyoutPaid);
    const nextDeadlineCount = clamp(
      ddStatus.active ? Math.round(safeNonNegFinite(state.deadlineDealsCount)) + 1 : Math.round(safeNonNegFinite(state.deadlineDealsCount)),
      0,
      500
    );
    return {
      ok: true,
      next: {
        ...state,
        worldState: nextWorld,
        sellOnClauses: nextSellOnClauses,
        incomingSellOnClauses: nextIncomingBuy,
        ...(nextBiggestBuyout > 0 ? { biggestBuyoutPaid: nextBiggestBuyout } : {}),
        ...(nextDeadlineCount > 0 ? { deadlineDealsCount: nextDeadlineCount } : {}),
        orgBudget: Math.max(0, budget - upfrontCash + cashBack),
        pendingInstallmentDebt: (state.pendingInstallmentDebt ?? 0) + deferredDebt,
        netMercatoBalance: addMercatoBalance(state, cashDelta),
        proMarket: nextMarket,
        nemesisNames: nextNemesis.slice(0, 12),
        mercatoHistory: appendHistory(state, mode, fullSummary, cashDelta),
        socialFeed: appendSocialPosts(state.socialFeed, [post]),
        contract: { ...contract, teammates: nextMates.slice(0, 4) },
        ...(drama ? { pendingMercatoDrama: drama } : {})
      },
      msg: `✅ ${fullSummary}`
    };
  }

  function findCompatibleThirdTeam(
    state: PlayerState,
    targetName: string,
    sendIds: string[]
  ): { teamName: string; sendToB: ProMarketEntry } | null {
    const myTeam = state.contract?.teamName;
    const market = buildProMarketProfile(state);
    const target = market[targetName.toLowerCase()];
    if (!target || !myTeam) return null;

    const needsB = computeTeamMercatoNeeds(state, target.teamName, market);
    const mySending = (state.contract?.teammates ?? []).filter((m) => sendIds.includes(m.id));
    const myRoles = new Set(mySending.map((m) => m.role));

    const loanedNames = getProtectedLoanNames(state);
    for (const t of getEraTeams(state.year)) {
      if (t.name === myTeam || t.name === target.teamName) continue;
      const needsC = computeTeamMercatoNeeds(state, t.name, market);
      const wantsOurs = myRoles.size === 0 || [...myRoles].some((r) => needsC.neededRoles.includes(r));
      if (!wantsOurs) continue;
      const bridge = Object.values(market).find(
        (p) => p.teamName === t.name && needsB.neededRoles.includes(p.role) && p.name !== target.name && !loanedNames.has(p.name.toLowerCase())
      );
      if (bridge) return { teamName: t.name, sendToB: bridge };
    }
    return null;
  }

  function execute3TeamTrade(
    state: PlayerState,
    targetName: string,
    thirdTeamName: string,
    sendIdsToThird: string[],
    cashOffer: number
  ): { ok: boolean; next: PlayerState; msg: string } {
    const contract = state.contract;
    if (!contract || !state.captainRank) {
      return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour négocier un Trade à 3 équipes." };
    }
    const lock = getMajorRosterLockStatus(state.year, state.month);
    if (lock.locked) {
      return { ok: false, next: state, msg: `Valve Roster Lock actif (${lock.upcomingMajorName ?? "pré-Major"}).` };
    }
    const market = buildProMarketProfile(state);
    const target = market[targetName.toLowerCase()];
    if (
      !target ||
      target.teamName === contract.teamName ||
      target.teamName === "Agent Libre" ||
      thirdTeamName === "Agent Libre" ||
      thirdTeamName === contract.teamName ||
      thirdTeamName === target.teamName
    ) {
      return { ok: false, next: state, msg: "Les 3 équipes doivent être distinctes et valides." };
    }
    if (getProtectedLoanNames(state).has(target.name.toLowerCase())) {
      return { ok: false, next: state, msg: `${target.name} est actuellement en prêt ou en option d'achat — impossible de l'inclure dans un trade.` };
    }
    const budget = ensureOrgBudget(state);
    const cleanCash = Number.isFinite(cashOffer) ? Math.max(0, Math.round(cashOffer)) : 0;
    if (cleanCash > budget) {
      return { ok: false, next: state, msg: `Budget insuffisant (${formatMoney(budget)} dispo).` };
    }

    const departing = contract.teammates.filter((m) => sendIdsToThird.includes(m.id));
    if (departing.length === 0 || departing.length > 2) {
      return { ok: false, next: state, msg: "Sélectionne 1 ou 2 joueurs à envoyer vers l'Équipe C." };
    }

    const needsB = computeTeamMercatoNeeds(state, target.teamName, market);
    const loanedNames3 = getProtectedLoanNames(state);
    const bridge = Object.values(market).find(
      (p) => p.teamName === thirdTeamName && needsB.neededRoles.includes(p.role) && p.name !== target.name && !loanedNames3.has(p.name.toLowerCase())
    ) ?? Object.values(market).find((p) => p.teamName === thirdTeamName && p.name !== target.name && !loanedNames3.has(p.name.toLowerCase()));
    if (!bridge) return { ok: false, next: state, msg: `${thirdTeamName} n'a aucun joueur compatible pour ${target.teamName}.` };

    const tradeValue = departing.reduce((sum, m) => sum + mateToValue(m, market, state.year), 0);
    if (tradeValue + cleanCash < target.buyout * 0.85) {
      return { ok: false, next: state, msg: `Package insuffisant pour boucler les 3 équipes (${formatMoney(tradeValue + cleanCash)} < ${formatMoney(Math.round(target.buyout * 0.85))}).` };
    }

    const incomingMate: Teammate = {
      id: `t3_${target.name.toLowerCase().replace(/[^a-z0-9]/g, "")}_${state.year}`,
      name: target.name,
      flag: state.originFlag,
      role: target.role,
      age: target.age,
      affinity: 64,
      rating: target.rating
    };
    let nextMates = [...contract.teammates.filter((m) => !sendIdsToThird.includes(m.id)), incomingMate];
    let idx = 0;
    while (nextMates.length < 4) {
      nextMates.push(makeFillerMate(state, departing[idx]?.role ?? "Support", idx));
      idx++;
    }

    const nextMarket: Record<string, ProMarketEntry> = { ...market };
    nextMarket[target.name.toLowerCase()] = { ...target, teamName: contract.teamName };
    nextMarket[bridge.name.toLowerCase()] = { ...bridge, teamName: target.teamName };
    for (const d of departing) {
      if (nextMarket[d.name.toLowerCase()]) {
        nextMarket[d.name.toLowerCase()] = { ...nextMarket[d.name.toLowerCase()]!, teamName: thirdTeamName };
      }
    }

    const nextNemesis = [...(state.nemesisNames ?? [])];
    for (const d of departing) {
      if ((d.rating >= 1.12 || d.affinity >= 70) && !nextNemesis.includes(d.name)) nextNemesis.unshift(d.name);
    }

    const summary = `BLOCKBUSTER 3-TEAM TRADE : ${contract.teamName} obtient ${target.name} (${target.contractMonthsLeft}m hérités) • ${target.teamName} récupère ${bridge.name} • ${thirdTeamName} reçoit ${departing.map((d) => d.name).join(" + ")} + ${formatMoney(cleanCash)}`;
    const post: SocialPost = {
      id: `mercato-3t-${state.year}-${state.month}-${target.name}-${state.fans}`,
      author: "HLTV Confirmed",
      handle: "@HLTVorg",
      role: "journalist",
      verified: true,
      category: "mercato",
      text: `💣 ${summary}`,
      likes: 5400,
      retweets: 1680,
      date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
    };

    let nextWorld3 = syncWorldRosterMove(state.worldState, target.name, target.teamName, contract.teamName, target.role, target.rating);
    nextWorld3 = syncWorldRosterMove(nextWorld3, bridge.name, thirdTeamName, target.teamName, bridge.role, bridge.rating);
    for (const d of departing) {
      nextWorld3 = syncWorldRosterMove(nextWorld3, d.name, contract.teamName, thirdTeamName, d.role, d.rating);
    }
    const prot3 = new Set([state.name.toLowerCase(), target.name.toLowerCase(), bridge.name.toLowerCase(), ...departing.map((d) => d.name.toLowerCase()), ...getProtectedLoanNames(state)]);
    nextWorld3 = normalizeWorldRosterToFive(nextWorld3, contract.teamName, state.year, state.month, prot3, state.originFlag, target.role);
    nextWorld3 = normalizeWorldRosterToFive(nextWorld3, target.teamName, state.year, state.month, prot3, state.originFlag, bridge.role);
    nextWorld3 = normalizeWorldRosterToFive(nextWorld3, thirdTeamName, state.year, state.month, prot3, state.originFlag, departing[0]?.role ?? "Support");
    const nextSellOnClauses3 = { ...(state.sellOnClauses ?? {}) };
    for (const d of departing) {
      delete nextSellOnClauses3[normClauseKey(d.name)];
    }
    const bridgeSettled = settleIncomingSellOnBonus(state, bridge.name, Math.max(bridge.buyout, Math.round(bridge.salary * 12)));
    const nextIncoming3 = { ...bridgeSettled.nextIncoming };
    delete nextIncoming3[normClauseKey(target.name)];
    const nextBiggest3 = cleanCash > 0 ? Math.max(safeNonNegFinite(state.biggestBuyoutPaid), cleanCash) : safeNonNegFinite(state.biggestBuyoutPaid);
    const rawAfterSpend3 = Math.max(0, budget - cleanCash);
    const nextBudget3 = clamp(rawAfterSpend3 + bridgeSettled.bonus, 0, 50_000_000);
    const actualBridgeBonus3 = Math.max(0, nextBudget3 - rawAfterSpend3);
    const netDelta3 = actualBridgeBonus3 - cleanCash;
    const bridgeNote3 = actualBridgeBonus3 === bridgeSettled.bonus
      ? bridgeSettled.note
      : `${bridgeSettled.note} [crédité : +${formatMoney(actualBridgeBonus3)}, plafond 50M]`;
    const fullSummary3 = actualBridgeBonus3 > 0 ? `${summary} • ${bridgeNote3}` : summary;
    const nextDeadline3 = clamp(
      getDeadlineDayStatus(state).active
        ? Math.round(safeNonNegFinite(state.deadlineDealsCount)) + 1
        : Math.round(safeNonNegFinite(state.deadlineDealsCount)),
      0,
      500
    );
    const nextSellOnEarned3 = clamp(Math.round(safeNonNegFinite(state.sellOnEarnedTotal)) + actualBridgeBonus3, 0, 500_000_000);
    return {
      ok: true,
      next: {
        ...state,
        worldState: nextWorld3,
        sellOnClauses: nextSellOnClauses3,
        incomingSellOnClauses: nextIncoming3,
        ...(nextBiggest3 > 0 ? { biggestBuyoutPaid: nextBiggest3 } : {}),
        ...(nextDeadline3 > 0 ? { deadlineDealsCount: nextDeadline3 } : {}),
        ...(nextSellOnEarned3 > 0 ? { sellOnEarnedTotal: nextSellOnEarned3 } : {}),
        orgBudget: nextBudget3,
        netMercatoBalance: addMercatoBalance(state, netDelta3),
        proMarket: nextMarket,
        nemesisNames: nextNemesis.slice(0, 12),
        mercatoHistory: appendHistory(state, "3team", fullSummary3, netDelta3),
        socialFeed: appendSocialPosts(state.socialFeed, [post]),
        contract: { ...contract, teammates: nextMates.slice(0, 4) }
      },
      msg: `💣 ${fullSummary3}`
    };
  }

  function evaluateSalaryCapCrunchMonthly(
    state: PlayerState,
    customRng?: () => number
  ): { next: PlayerState; log: string | null } {
    const contract = state.contract;
    if (!contract || contract.benched || state.pendingMercatoDrama) return { next: state, log: null };
    const val = computeTeamValuationSummary(state);
    if (val.capStatus !== "crunch") return { next: state, log: null };
    const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 37 + state.month * 11);
    const agentShield = val.isPlayerOverpaid ? getAgentMercatoPerks(state.agentTier).tradeBlockShield : 0;
    if (rng() >= Math.max(0.15, 0.45 - agentShield)) return { next: state, log: null };

    const market = buildProMarketProfile(state);
    if (val.isPlayerOverpaid) {
      const msg = `⚠️ TRADE BLOCK : ${contract.teamName} estime ton salaire (${formatMoney(contract.salary)}/m) trop élevé au vu du Salary Cap (${val.capUsagePct}%) et des résultats.`;
      return {
        next: {
          ...state,
          onTradeBlock: true,
          pendingMercatoDrama: {
            kind: "trade_block",
            title: "⚠️ TRADE BLOCK — Direction sous pression",
            detail: msg
          },
          socialFeed: appendSocialPosts(state.socialFeed, [{
            id: `tb-${state.year}-${state.month}-${contract.teamName}`,
            author: "OverDrive",
            handle: "@ABOverDrive",
            role: "insider",
            verified: true,
            category: "mercato",
            text: msg,
            likes: 1850,
            retweets: 430,
            date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
          }])
        },
        log: msg
      };
    }

    // Case B: Player performs well -> Salary Dump of most expensive non-protected teammate
    const protectedNames = getProtectedLoanNames(state);
    const dumpable = contract.teammates
      .filter((m) => !m.name.startsWith("Academy ") && !m.id.startsWith("loanfill_") && !m.id.startsWith("acad_") && !protectedNames.has(m.name.toLowerCase()))
      .map((m) => ({ mate: m, sal: market[m.name.toLowerCase()]?.salary ?? Math.round(3000 * computeEraSalaryMultiplier(state.year)), buyout: market[m.name.toLowerCase()]?.buyout ?? mateToValue(m, market, state.year) }))
      .sort((a, b) => b.sal - a.sal)[0];
    if (!dumpable) return { next: state, log: null };

    const lowCostSal = Math.max(800, Math.round(val.salaryCap * 0.1));
    const cleanClub = contract.teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "");
    const tag = cleanClub.slice(0, 3).toUpperCase() || "CLB";
    const usedNames = new Set([
      ...contract.teammates.map((m) => m.name.toLowerCase()),
      ...Object.values(state.worldState?.rosters ?? {}).flatMap((r) => r.map((p) => p.name.toLowerCase()))
    ]);
    const usedIds = new Set(contract.teammates.map((m) => m.id));
    let seq = 1;
    let subName = `Academy ${tag}-SD-${state.month + 1}-${seq}`;
    while (usedNames.has(subName.toLowerCase())) {
      seq++;
      subName = `Academy ${tag}-SD-${state.month + 1}-${seq}`;
    }
    let subId = `sd_${state.year}_${state.month}_${seq}`;
    while (usedIds.has(subId)) {
      seq++;
      subId = `sd_${state.year}_${state.month}_${seq}`;
    }
    const subMate: Teammate = {
      id: subId,
      name: subName,
      flag: state.originFlag,
      role: dumpable.mate.role,
      age: 18,
      affinity: 58,
      rating: 1.01
    };
    const nextMates = contract.teammates.map((m) => (m.id === dumpable.mate.id ? subMate : m));
    const saleValue = Math.round(dumpable.buyout * 0.85);
    const nextMarket: Record<string, ProMarketEntry> = { ...market };
    if (nextMarket[dumpable.mate.name.toLowerCase()]) {
      nextMarket[dumpable.mate.name.toLowerCase()] = { ...nextMarket[dumpable.mate.name.toLowerCase()]!, teamName: "Agent Libre", buyout: 0, contractMonthsLeft: 0 };
    }
    nextMarket[subName.toLowerCase()] = {
      name: subName,
      teamName: contract.teamName,
      role: dumpable.mate.role,
      age: 18,
      rating: 1.01,
      potential: 1.15,
      peakAge: 23,
      declineAge: 28,
      formTrend: "rising",
      contractMonthsLeft: 18,
      salary: lowCostSal,
      buyout: Math.round(lowCostSal * 20),
      stars: 2
    };
    let nextWorld = syncWorldRosterMove(state.worldState, dumpable.mate.name, contract.teamName, "", dumpable.mate.role, dumpable.mate.rating);
    nextWorld = normalizeWorldRosterToFive(nextWorld, contract.teamName, state.year, state.month, getProtectedLoanNames(state), state.originFlag, dumpable.mate.role);
    const dumpSellOn = settleSellOnClause(state, dumpable.mate.name, saleValue);
    const prevBudgetDump = ensureOrgBudget(state);
    const nextBudgetDump = clamp(prevBudgetDump + dumpSellOn.netPrice, 0, 50_000_000);
    const actualCreditDump = Math.max(0, nextBudgetDump - prevBudgetDump);
    // Salary Dump releases to free agency (no purchasing club), so do NOT create a phantom incomingSellOnClauses receivable
    const msg = `💸 SALARY DUMP : ${contract.teamName} vend ${dumpable.mate.name} (+${formatMoney(actualCreditDump)})${dumpSellOn.note} pour repasser sous le Salary Cap (${subName} promu).`;
    return {
      next: {
        ...state,
        worldState: nextWorld,
        proMarket: nextMarket,
        sellOnClauses: dumpSellOn.nextClauses,
        orgBudget: nextBudgetDump,
        netMercatoBalance: addMercatoBalance(state, actualCreditDump),
        mercatoHistory: appendHistory(state, "sell", msg, actualCreditDump),
        socialFeed: appendSocialPosts(state.socialFeed, [{
          id: `sd-${state.year}-${state.month}-${dumpable.mate.name}`,
          author: "HLTV Confirmed",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          text: msg,
          likes: 1520,
          retweets: 340,
          date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
        }]),
        contract: { ...contract, teammates: nextMates },
        pendingMercatoDrama: {
          kind: "salary_dump",
          title: `💸 Salary Dump : départ de ${dumpable.mate.name}`,
          detail: msg,
          targetName: dumpable.mate.name
        }
      },
      log: msg
    };
  }

  return {
    executeBuyoutOr2TeamTrade,
    findCompatibleThirdTeam,
    execute3TeamTrade,
    evaluateSalaryCapCrunchMonthly
  };
}
