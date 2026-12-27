import { getEraTeams } from "../data/gameData";
import { pickLang } from "../i18n/uiText";
import { getMajorRosterLockStatus } from "./grandSlamAndCareerProEngine";
import { getProtectedLoanNames, normalizeWorldRosterToFive } from "./mercatoRosterGuard";
import { safeNonNegFinite, type MercatoHistoryItem } from "./mercatoExports";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, computeEraSalaryMultiplier, formatMoney } from "./utils";
import type { LangCode, PlayerState, RoleId, SocialPost, Teammate } from "../types/game";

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
  settleIncomingSellOnBonus: (state: PlayerState, playerName: string, resaleBase: number, lang?: LangCode) => { bonus: number; note: string; nextIncoming: Record<string, { buyerClub: string; pct: number }> };
  settleSellOnClause: (state: PlayerState, playerName: string, grossPrice: number, lang?: LangCode) => { netPrice: number; clauseCut: number; note: string; nextClauses: Record<string, { club: string; pct: number }> };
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
    options?: { skipBiddingWar?: boolean; customRng?: () => number },
    lang: LangCode = "fr"
  ): { ok: boolean; next: PlayerState; refusedForNeed?: boolean; msg: string } {
    const contract = state.contract;
    if (!contract || !state.captainRank) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Le rôle de Capitaine est requis pour piloter le mercato.",
          en: "Captain role is required to run the mercato.",
          es: "Se requiere el rol de Capitán para gestionar el mercato.",
          pt: "O papel de Capitão é necessário para gerir o mercato.",
          ru: "Для управления трансферами нужна роль капитана.",
          de: "Für Transfers ist die Kapitänsrolle nötig."
        })
      };
    }
    const lock = getMajorRosterLockStatus(state.year, state.month);
    if (lock.locked) {
      const mj = lock.upcomingMajorName ?? pickLang(lang, { fr: "pré-Major", en: "pre-Major", es: "pre-Major", pt: "pré-Major", ru: "до Major", de: "Vor-Major" });
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Valve Roster Lock actif (${mj}).`,
          en: `Valve Roster Lock active (${mj}).`,
          es: `Valve Roster Lock activo (${mj}).`,
          pt: `Valve Roster Lock ativo (${mj}).`,
          ru: `Действует Valve Roster Lock (${mj}).`,
          de: `Valve Roster Lock aktiv (${mj}).`
        })
      };
    }

    const market = buildProMarketProfile(state);
    const target = market[targetName.toLowerCase()];
    if (!target || target.teamName === contract.teamName || target.teamName === "Agent Libre") {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Joueur cible introuvable dans une autre équipe (utilise la carte Agents Libres pour les ${formatMoney(0, lang)} buyout).`,
          en: `Target not found on another team (use Free Agents for ${formatMoney(0, lang)} buyouts).`,
          es: `Jugador objetivo no encontrado en otro equipo (usa Agentes Libres para ${formatMoney(0, lang)}).`,
          pt: `Alvo não encontrado em outro time (use Agentes Livres para ${formatMoney(0, lang)}).`,
          ru: `Цель не найдена в другой команде (используй Свободных агентов за ${formatMoney(0, lang)}).`,
          de: `Zielspieler nicht in anderem Team gefunden (Free Agents für ${formatMoney(0, lang)} nutzen).`
        })
      };
    }
    if (getProtectedLoanNames(state).has(target.name.toLowerCase())) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `${target.name} est actuellement en prêt ou en option d'achat — utilise Rappel / Décision.`,
          en: `${target.name} is currently on loan or buy option — use Recall / Decide.`,
          es: `${target.name} está cedido o con opción — usa Repesca / Decidir.`,
          pt: `${target.name} está emprestado ou em opção — use Retorno / Decidir.`,
          ru: `${target.name} сейчас в аренде или опции — используй Отзыв / Решение.`,
          de: `${target.name} ist derzeit verliehen / mit Option — Rückruf / Entscheidung nutzen.`
        })
      };
    }

    const budget = ensureOrgBudget(state);
    const cleanCash = Number.isFinite(cashOffer) ? Math.max(0, Math.round(cashOffer)) : 0;
    if (cleanCash > budget) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Budget insuffisant (${formatMoney(budget, lang)} dispo < ${formatMoney(cleanCash, lang)}).`,
          en: `Insufficient budget (${formatMoney(budget, lang)} available < ${formatMoney(cleanCash, lang)}).`,
          es: `Presupuesto insuficiente (${formatMoney(budget, lang)} disp. < ${formatMoney(cleanCash, lang)}).`,
          pt: `Orçamento insuficiente (${formatMoney(budget, lang)} disp. < ${formatMoney(cleanCash, lang)}).`,
          ru: `Недостаточно бюджета (${formatMoney(budget, lang)} < ${formatMoney(cleanCash, lang)}).`,
          de: `Budget zu niedrig (${formatMoney(budget, lang)} verfügbar < ${formatMoney(cleanCash, lang)}).`
        })
      };
    }

    const departing = contract.teammates.filter((m) => sellIds.includes(m.id));
    if (departing.length > 2) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Max 2 joueurs inclus par package.",
          en: "Max 2 players per package.",
          es: "Máx. 2 jugadores por paquete.",
          pt: "Máx. 2 jogadores por pacote.",
          ru: "Макс. 2 игрока в пакете.",
          de: "Max. 2 Spieler pro Paket."
        })
      };
    }
    if (departing.length === 0 && contract.teammates.length >= 4) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Effectif 5/5 plein : vends ou trade 1–2 joueurs pour faire de la place.",
          en: "Roster 5/5 full: sell or trade 1–2 players to free a slot.",
          es: "Plantilla 5/5 llena: vende o traspasa 1–2 jugadores.",
          pt: "Elenco 5/5 cheio: venda ou troque 1–2 jogadores.",
          ru: "Состав 5/5 полон: продай или обменяй 1–2 игроков.",
          de: "Kader 5/5 voll: verkaufe oder tausche 1–2 Spieler."
        })
      };
    }
    if (departing.length === 0 && cleanCash > 0) {
      const curVal = computeTeamValuationSummary(state);
      const projectedCapPayroll = curVal.monthlyPayroll + target.salary;
      if (curVal.capStatus !== "under" || projectedCapPayroll > curVal.salaryCap) {
        return {
          ok: false,
          next: state,
          msg: pickLang(lang, {
            fr: `Salary Cap atteint (${formatMoney(projectedCapPayroll, lang)} / ${formatMoney(curVal.salaryCap, lang)} projeté). Trade/prête un joueur avant tout buyout sans départ.`,
            en: `Salary Cap hit (${formatMoney(projectedCapPayroll, lang)} / ${formatMoney(curVal.salaryCap, lang)} projected). Trade/loan a player first.`,
            es: `Tope salarial alcanzado (${formatMoney(projectedCapPayroll, lang)} / ${formatMoney(curVal.salaryCap, lang)}). Traspasa/cede primero.`,
            pt: `Teto salarial atingido (${formatMoney(projectedCapPayroll, lang)} / ${formatMoney(curVal.salaryCap, lang)}). Troque/empreste antes.`,
            ru: `Потолок зарплат (${formatMoney(projectedCapPayroll, lang)} / ${formatMoney(curVal.salaryCap, lang)}). Сначала обменяй/отдай в аренду.`,
            de: `Salary Cap erreicht (${formatMoney(projectedCapPayroll, lang)} / ${formatMoney(curVal.salaryCap, lang)}). Erst tauschen/verleihen.`
          })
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
          msg: pickLang(lang, {
            fr: `Fair-Play Financier : buyout sec bloqué (masse salariale projetée ${projectedRatioPct}% du budget restant > 90%). Vends/prête 1 joueur ou choisis un deal échelonné.`,
            en: `Financial Fair Play: upfront buyout blocked (projected payroll ${projectedRatioPct}% of remaining budget > 90%). Move 1 player or pick installments.`,
            es: `Fair-Play Financiero: buyout directo bloqueado (nómina ${projectedRatioPct}% > 90%). Vende/cede 1 jugador o elige plazos.`,
            pt: `Fair-Play Financeiro: buyout à vista bloqueado (folha ${projectedRatioPct}% > 90%). Venda/empreste 1 ou parcele.`,
            ru: `Финансовый фейр-плей: прямой выкуп закрыт (ФОТ ${projectedRatioPct}% > 90%). Выбери рассрочку или отпусти игрока.`,
            de: `Financial Fair Play: Direkt-Buyout blockiert (Gehaltsquote ${projectedRatioPct}% > 90%). Spieler abgeben oder Raten wählen.`
          })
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
        ? pickLang(lang, {
            fr: "Paiement échelonné (-15%)",
            en: "Installments (-15%)",
            es: "Pago a plazos (-15%)",
            pt: "Parcelado (-15%)",
            ru: "Рассрочка (-15%)",
            de: "Ratenzahlung (-15%)"
          })
        : dealType === "resale_clause"
          ? pickLang(lang, {
              fr: `Clause revente ${safeSellOnPct}% (-${Math.round((1 - resaleFactor) * 100)}%, +${Math.round((resaleSalMult - 1) * 100)}% salaire)`,
              en: `Sell-on clause ${safeSellOnPct}% (-${Math.round((1 - resaleFactor) * 100)}%, +${Math.round((resaleSalMult - 1) * 100)}% salary)`,
              es: `Cláusula reventa ${safeSellOnPct}% (-${Math.round((1 - resaleFactor) * 100)}%, +${Math.round((resaleSalMult - 1) * 100)}% sal.)`,
              pt: `Cláusula revenda ${safeSellOnPct}% (-${Math.round((1 - resaleFactor) * 100)}%, +${Math.round((resaleSalMult - 1) * 100)}% sal.)`,
              ru: `Sell-on ${safeSellOnPct}% (-${Math.round((1 - resaleFactor) * 100)}%, +${Math.round((resaleSalMult - 1) * 100)}% ЗП)`,
              de: `Weiterverkauf ${safeSellOnPct}% (-${Math.round((1 - resaleFactor) * 100)}%, +${Math.round((resaleSalMult - 1) * 100)}% Geh.)`
            })
          : pickLang(lang, {
              fr: "Buyout sec",
              en: "Direct buyout",
              es: "Buyout directo",
              pt: "Buyout direto",
              ru: "Прямой выкуп",
              de: "Direkt-Buyout"
            });

    if (departing.length > 0 && !needMatched && totalOffer < target.buyout * 1.18 * capCrunchMult) {
      return {
        ok: false,
        next: state,
        refusedForNeed: true,
        msg: pickLang(lang, {
          fr: `${target.teamName} refuse : ils cherchent ${needsB.neededRoles.join("/")} — essaie un Trade à 3 Équipes !`,
          en: `${target.teamName} declines: they need ${needsB.neededRoles.join("/")} — try a 3-Team Trade!`,
          es: `${target.teamName} rechaza: buscan ${needsB.neededRoles.join("/")} — ¡prueba un Trade a 3!`,
          pt: `${target.teamName} recusa: buscam ${needsB.neededRoles.join("/")} — tente uma troca de 3!`,
          ru: `${target.teamName} отказал: нужен ${needsB.neededRoles.join("/")} — попробуй сделку 3 команд!`,
          de: `${target.teamName} lehnt ab: sie suchen ${needsB.neededRoles.join("/")} — probiere einen 3-Team-Trade!`
        })
      };
    }
    if (totalOffer < effectiveThreshold) {
      const crunchNote = actualCrunchPct > 0 ? ` / Cap Crunch -${actualCrunchPct}%` : "";
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Offre trop basse (${formatMoney(totalOffer, lang)} < seuil ${formatMoney(effectiveThreshold, lang)} en ${dealLabel}${crunchNote}).`,
          en: `Offer too low (${formatMoney(totalOffer, lang)} < ${formatMoney(effectiveThreshold, lang)} threshold for ${dealLabel}${crunchNote}).`,
          es: `Oferta baja (${formatMoney(totalOffer, lang)} < umbral ${formatMoney(effectiveThreshold, lang)} en ${dealLabel}${crunchNote}).`,
          pt: `Proposta baixa (${formatMoney(totalOffer, lang)} < mínimo ${formatMoney(effectiveThreshold, lang)} em ${dealLabel}${crunchNote}).`,
          ru: `Слишком мало (${formatMoney(totalOffer, lang)} < порог ${formatMoney(effectiveThreshold, lang)} для ${dealLabel}${crunchNote}).`,
          de: `Angebot zu niedrig (${formatMoney(totalOffer, lang)} < Schwelle ${formatMoney(effectiveThreshold, lang)} für ${dealLabel}${crunchNote}).`
        })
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
          const warMsg = pickLang(lang, {
            fr: `⚔️ ENCHÈRE DEADLINE DAY : ${rival.name} surenchérit (+${boostPct}%) pour ${target.name} ! Offre à matcher : ${formatMoney(matchCash, lang)}.`,
            en: `⚔️ DEADLINE DAY BIDDING WAR: ${rival.name} outbids (+${boostPct}%) for ${target.name}! Match offer: ${formatMoney(matchCash, lang)}.`,
            es: `⚔️ PUJA DEADLINE DAY: ¡${rival.name} sube (+${boostPct}%) por ${target.name}! Igualar: ${formatMoney(matchCash, lang)}.`,
            pt: `⚔️ LEILÃO DEADLINE DAY: ${rival.name} cobre (+${boostPct}%) por ${target.name}! Cobrir: ${formatMoney(matchCash, lang)}.`,
            ru: `⚔️ ТОРГИ DEADLINE DAY: ${rival.name} поднял ставку (+${boostPct}%) за ${target.name}! Повторить: ${formatMoney(matchCash, lang)}.`,
            de: `⚔️ DEADLINE-DAY-BIETGEFECHT: ${rival.name} bietet (+${boostPct}%) für ${target.name}! Gleichziehen: ${formatMoney(matchCash, lang)}.`
          });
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
    const yrUnit = pickLang(lang, { fr: "a", en: "y", es: "a", pt: "a", ru: "г", de: "J" });
    const crunchTag = actualCrunchPct > 0
      ? pickLang(lang, {
          fr: ` [rabais Cap Crunch -${actualCrunchPct}%]`,
          en: ` [Cap Crunch discount -${actualCrunchPct}%]`,
          es: ` [descuento Cap Crunch -${actualCrunchPct}%]`,
          pt: ` [desconto Cap Crunch -${actualCrunchPct}%]`,
          ru: ` [скидка Cap Crunch -${actualCrunchPct}%]`,
          de: ` [Cap-Crunch-Rabatt -${actualCrunchPct}%]`
        })
      : "";
    const summary =
      departing.length > 0
        ? `2-Team Trade (${dealLabel}${crunchTag}) : ${target.name} (${target.stars}★, ${yearsLeft}${yrUnit} / ${target.contractMonthsLeft}m) ↔ ${sacrificedNames.join(" + ")} + ${formatMoney(cleanCash, lang)}`
        : `${dealLabel}${crunchTag} : ${target.name} (${target.stars}★, ${formatMoney(cleanCash, lang)}, ${target.contractMonthsLeft}m)`;

    const post: SocialPost = {
      id: `mercato-2t-${state.year}-${state.month}-${target.name}-${state.fans}`,
      author: "OverDrive",
      handle: "@ABOverDrive",
      role: "insider",
      verified: true,
      category: "mercato",
      text: pickLang(lang, {
        fr: `🚨 SOURCES : ${contract.teamName} boucle ${summary} !`,
        en: `🚨 SOURCES: ${contract.teamName} completes ${summary}!`,
        es: `🚨 FUENTES: ¡${contract.teamName} cierra ${summary}!`,
        pt: `🚨 FONTES: ${contract.teamName} fecha ${summary}!`,
        ru: `🚨 ИСТОЧНИКИ: ${contract.teamName} закрывает ${summary}!`,
        de: `🚨 QUELLEN: ${contract.teamName} macht ${summary} fix!`
      }),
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
    const fullSummary = cashBack > 0
      ? `${summary} (cashback +${formatMoney(cashBack, lang)})`
      : dealType === "installment"
        ? `${summary} (50% : ${formatMoney(upfrontCash, lang)} / ${formatMoney(deferredDebt, lang)})`
        : summary;
    const starDeparted = departing.find((d) => d.rating >= 1.12);
    const drama =
      !state.pendingMercatoDrama && starDeparted
        ? {
            kind: "star_exit" as const,
            title: pickLang(lang, {
              fr: `💔 Départ de ${starDeparted.name}`,
              en: `💔 Exit of ${starDeparted.name}`,
              es: `💔 Salida de ${starDeparted.name}`,
              pt: `💔 Saída de ${starDeparted.name}`,
              ru: `💔 Уход ${starDeparted.name}`,
              de: `💔 Abgang von ${starDeparted.name}`
            }),
            detail: pickLang(lang, {
              fr: `Le vestiaire s'inquiète après le départ de ${starDeparted.name} (${starDeparted.rating.toFixed(2)} R). Quelle ligne défends-tu ?`,
              en: `Locker room is uneasy after ${starDeparted.name} (${starDeparted.rating.toFixed(2)} R) left. What stance do you take?`,
              es: `El vestuario se inquieta tras irse ${starDeparted.name} (${starDeparted.rating.toFixed(2)} R). ¿Qué postura tomas?`,
              pt: `O vestiário fica tenso após a saída de ${starDeparted.name} (${starDeparted.rating.toFixed(2)} R). Qual postura você assume?`,
              ru: `Раздевалка встревожена уходом ${starDeparted.name} (${starDeparted.rating.toFixed(2)} R). Какую позицию займёшь?`,
              de: `Die Kabine ist nach dem Abgang von ${starDeparted.name} (${starDeparted.rating.toFixed(2)} R) unruhig. Wie reagierst du?`
            }),
            targetName: starDeparted.name
          }
        : !state.pendingMercatoDrama && cleanCash >= 250_000
          ? {
              kind: "big_buyout" as const,
              title: pickLang(lang, {
                fr: `💰 Buyout massif : ${target.name}`,
                en: `💰 Blockbuster buyout: ${target.name}`,
                es: `💰 Buyout millonario: ${target.name}`,
                pt: `💰 Buyout gigante: ${target.name}`,
                ru: `💰 Громкий выкуп: ${target.name}`,
                de: `💰 Mega-Buyout: ${target.name}`
              }),
              detail: pickLang(lang, {
                fr: `Arrivée à ${formatMoney(cleanCash, lang)} (${target.name}). Les coéquipiers craignent pour leurs places.`,
                en: `${formatMoney(cleanCash, lang)} arrival (${target.name}). Teammates fear for their spots.`,
                es: `Fichaje de ${formatMoney(cleanCash, lang)} (${target.name}). Los compañeros temen por su puesto.`,
                pt: `Chegada de ${formatMoney(cleanCash, lang)} (${target.name}). Companheiros temem pela vaga.`,
                ru: `Трансфер за ${formatMoney(cleanCash, lang)} (${target.name}). Игроки переживают за места.`,
                de: `${formatMoney(cleanCash, lang)}-Zugang (${target.name}). Teamkollegen bangen um ihre Plätze.`
              }),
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
    cashOffer: number,
    lang: LangCode = "fr"
  ): { ok: boolean; next: PlayerState; msg: string } {
    const contract = state.contract;
    if (!contract || !state.captainRank) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Le rôle de Capitaine est requis pour négocier un Trade à 3 équipes.",
          en: "Captain role is required to negotiate a 3-team trade.",
          es: "Se requiere ser Capitán para negociar un trade a 3 equipos.",
          pt: "É necessário ser Capitão para negociar troca de 3 times.",
          ru: "Для сделки 3 команд нужна роль капитана.",
          de: "Kapitänsrolle für 3-Team-Trade erforderlich."
        })
      };
    }
    const lock = getMajorRosterLockStatus(state.year, state.month);
    if (lock.locked) {
      const mj = lock.upcomingMajorName ?? pickLang(lang, { fr: "pré-Major", en: "pre-Major", es: "pre-Major", pt: "pré-Major", ru: "до Major", de: "Vor-Major" });
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Valve Roster Lock actif (${mj}).`,
          en: `Valve Roster Lock active (${mj}).`,
          es: `Valve Roster Lock activo (${mj}).`,
          pt: `Valve Roster Lock ativo (${mj}).`,
          ru: `Действует Valve Roster Lock (${mj}).`,
          de: `Valve Roster Lock aktiv (${mj}).`
        })
      };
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
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Les 3 équipes doivent être distinctes et valides.",
          en: "All 3 teams must be distinct and valid.",
          es: "Los 3 equipos deben ser distintos y válidos.",
          pt: "Os 3 times devem ser distintos e válidos.",
          ru: "Все 3 команды должны быть разными.",
          de: "Alle 3 Teams müssen unterschiedlich und gültig sein."
        })
      };
    }
    if (getProtectedLoanNames(state).has(target.name.toLowerCase())) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `${target.name} est actuellement en prêt ou en option d'achat — impossible de l'inclure dans un trade.`,
          en: `${target.name} is on loan or buy option — cannot be traded.`,
          es: `${target.name} está cedido o con opción — no puede entrar en un trade.`,
          pt: `${target.name} está emprestado ou em opção — fora da troca.`,
          ru: `${target.name} в аренде или опции — обмен невозможен.`,
          de: `${target.name} ist verliehen / mit Option — Trade gesperrt.`
        })
      };
    }
    const budget = ensureOrgBudget(state);
    const cleanCash = Number.isFinite(cashOffer) ? Math.max(0, Math.round(cashOffer)) : 0;
    if (cleanCash > budget) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Budget insuffisant (${formatMoney(budget, lang)} dispo).`,
          en: `Insufficient budget (${formatMoney(budget, lang)} available).`,
          es: `Presupuesto insuficiente (${formatMoney(budget, lang)} disp.).`,
          pt: `Orçamento insuficiente (${formatMoney(budget, lang)} disp.).`,
          ru: `Недостаточно бюджета (${formatMoney(budget, lang)}).`,
          de: `Budget zu niedrig (${formatMoney(budget, lang)} verfügbar).`
        })
      };
    }

    const departing = contract.teammates.filter((m) => sendIdsToThird.includes(m.id));
    if (departing.length === 0 || departing.length > 2) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Sélectionne 1 ou 2 joueurs à envoyer vers l'Équipe C.",
          en: "Select 1 or 2 players to send to Team C.",
          es: "Selecciona 1 o 2 jugadores para enviar al Equipo C.",
          pt: "Selecione 1 ou 2 jogadores para enviar ao Time C.",
          ru: "Выбери 1 или 2 игроков для отправки в команду C.",
          de: "Wähle 1 oder 2 Spieler für Team C."
        })
      };
    }

    const needsB = computeTeamMercatoNeeds(state, target.teamName, market);
    const loanedNames3 = getProtectedLoanNames(state);
    const bridge = Object.values(market).find(
      (p) => p.teamName === thirdTeamName && needsB.neededRoles.includes(p.role) && p.name !== target.name && !loanedNames3.has(p.name.toLowerCase())
    ) ?? Object.values(market).find((p) => p.teamName === thirdTeamName && p.name !== target.name && !loanedNames3.has(p.name.toLowerCase()));
    if (!bridge) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `${thirdTeamName} n'a aucun joueur compatible pour ${target.teamName}.`,
          en: `${thirdTeamName} has no compatible player for ${target.teamName}.`,
          es: `${thirdTeamName} no tiene ningún jugador compatible para ${target.teamName}.`,
          pt: `${thirdTeamName} não tem jogador compatível para ${target.teamName}.`,
          ru: `У ${thirdTeamName} нет подходящего игрока для ${target.teamName}.`,
          de: `${thirdTeamName} hat keinen passenden Spieler für ${target.teamName}.`
        })
      };
    }

    const tradeValue = departing.reduce((sum, m) => sum + mateToValue(m, market, state.year), 0);
    if (tradeValue + cleanCash < target.buyout * 0.85) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Package insuffisant pour boucler les 3 équipes (${formatMoney(tradeValue + cleanCash, lang)} < ${formatMoney(Math.round(target.buyout * 0.85), lang)}).`,
          en: `Package too small to close all 3 teams (${formatMoney(tradeValue + cleanCash, lang)} < ${formatMoney(Math.round(target.buyout * 0.85), lang)}).`,
          es: `Paquete insuficiente para los 3 equipos (${formatMoney(tradeValue + cleanCash, lang)} < ${formatMoney(Math.round(target.buyout * 0.85), lang)}).`,
          pt: `Pacote insuficiente para fechar os 3 times (${formatMoney(tradeValue + cleanCash, lang)} < ${formatMoney(Math.round(target.buyout * 0.85), lang)}).`,
          ru: `Недостаточно ценности для 3 команд (${formatMoney(tradeValue + cleanCash, lang)} < ${formatMoney(Math.round(target.buyout * 0.85), lang)}).`,
          de: `Paket zu klein für 3 Teams (${formatMoney(tradeValue + cleanCash, lang)} < ${formatMoney(Math.round(target.buyout * 0.85), lang)}).`
        })
      };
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

    const summary = `BLOCKBUSTER 3-TEAM TRADE : ${contract.teamName} → ${target.name} (${target.contractMonthsLeft}m) • ${target.teamName} → ${bridge.name} • ${thirdTeamName} → ${departing.map((d) => d.name).join(" + ")} + ${formatMoney(cleanCash, lang)}`;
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
    const bridgeSettled = settleIncomingSellOnBonus(state, bridge.name, Math.max(bridge.buyout, Math.round(bridge.salary * 12)), lang);
    const nextIncoming3 = { ...bridgeSettled.nextIncoming };
    delete nextIncoming3[normClauseKey(target.name)];
    const nextBiggest3 = cleanCash > 0 ? Math.max(safeNonNegFinite(state.biggestBuyoutPaid), cleanCash) : safeNonNegFinite(state.biggestBuyoutPaid);
    const rawAfterSpend3 = Math.max(0, budget - cleanCash);
    const nextBudget3 = clamp(rawAfterSpend3 + bridgeSettled.bonus, 0, 50_000_000);
    const actualBridgeBonus3 = Math.max(0, nextBudget3 - rawAfterSpend3);
    const netDelta3 = actualBridgeBonus3 - cleanCash;
    const bridgeNote3 = actualBridgeBonus3 === bridgeSettled.bonus
      ? bridgeSettled.note
      : `${bridgeSettled.note}${pickLang(lang, {
          fr: ` [crédité : +${formatMoney(actualBridgeBonus3, lang)}, plafond 50M]`,
          en: ` [credited: +${formatMoney(actualBridgeBonus3, lang)}, 50M cap]`,
          es: ` [acreditado: +${formatMoney(actualBridgeBonus3, lang)}, tope 50M]`,
          pt: ` [creditado: +${formatMoney(actualBridgeBonus3, lang)}, teto 50M]`,
          ru: ` [зачислено: +${formatMoney(actualBridgeBonus3, lang)}, лимит 50M]`,
          de: ` [gutgeschrieben: +${formatMoney(actualBridgeBonus3, lang)}, Limit 50M]`
        })}`;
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
    customRng?: () => number,
    lang: LangCode = "fr"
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
      const msg = pickLang(lang, {
        fr: `⚠️ TRADE BLOCK : ${contract.teamName} estime ton salaire (${formatMoney(contract.salary, lang)}/m) trop élevé au vu du Salary Cap (${val.capUsagePct}%) et des résultats.`,
        en: `⚠️ TRADE BLOCK: ${contract.teamName} deems your salary (${formatMoney(contract.salary, lang)}/m) too high for the Cap (${val.capUsagePct}%).`,
        es: `⚠️ TRADE BLOCK: ${contract.teamName} ve tu salario (${formatMoney(contract.salary, lang)}/m) demasiado alto para el Cap (${val.capUsagePct}%).`,
        pt: `⚠️ TRADE BLOCK: ${contract.teamName} vê seu salário (${formatMoney(contract.salary, lang)}/m) alto demais para o Cap (${val.capUsagePct}%).`,
        ru: `⚠️ TRADE BLOCK: ${contract.teamName} считает зарплату (${formatMoney(contract.salary, lang)}/м) завышенной (${val.capUsagePct}% кэпа).`,
        de: `⚠️ TRADE BLOCK: ${contract.teamName} hält dein Gehalt (${formatMoney(contract.salary, lang)}/M) für zu hoch (${val.capUsagePct}% Cap).`
      });
      return {
        next: {
          ...state,
          onTradeBlock: true,
          pendingMercatoDrama: {
            kind: "trade_block",
            title: pickLang(lang, {
              fr: "⚠️ TRADE BLOCK — Direction sous pression",
              en: "⚠️ TRADE BLOCK — Front office under pressure",
              es: "⚠️ TRADE BLOCK — Directiva bajo presión",
              pt: "⚠️ TRADE BLOCK — Diretoria sob pressão",
              ru: "⚠️ TRADE BLOCK — Давление руководства",
              de: "⚠️ TRADE BLOCK — Management unter Druck"
            }),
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
    const dumpSellOn = settleSellOnClause(state, dumpable.mate.name, saleValue, lang);
    const prevBudgetDump = ensureOrgBudget(state);
    const nextBudgetDump = clamp(prevBudgetDump + dumpSellOn.netPrice, 0, 50_000_000);
    const actualCreditDump = Math.max(0, nextBudgetDump - prevBudgetDump);
    // Salary Dump releases to free agency (no purchasing club), so do NOT create a phantom incomingSellOnClauses receivable
    const msg = pickLang(lang, {
      fr: `💸 SALARY DUMP : ${contract.teamName} vend ${dumpable.mate.name} (+${formatMoney(actualCreditDump, lang)})${dumpSellOn.note} pour repasser sous le Salary Cap (${subName} promu).`,
      en: `💸 SALARY DUMP: ${contract.teamName} offloads ${dumpable.mate.name} (+${formatMoney(actualCreditDump, lang)})${dumpSellOn.note} to clear Cap space (${subName} promoted).`,
      es: `💸 SALARY DUMP: ${contract.teamName} libera a ${dumpable.mate.name} (+${formatMoney(actualCreditDump, lang)})${dumpSellOn.note} bajo el Cap (${subName} sube).`,
      pt: `💸 SALARY DUMP: ${contract.teamName} vende ${dumpable.mate.name} (+${formatMoney(actualCreditDump, lang)})${dumpSellOn.note} para aliviar o Cap (${subName} sobe).`,
      ru: `💸 SALARY DUMP: ${contract.teamName} расстаётся с ${dumpable.mate.name} (+${formatMoney(actualCreditDump, lang)})${dumpSellOn.note} ради кэпа (${subName} повышен).`,
      de: `💸 SALARY DUMP: ${contract.teamName} trennt sich von ${dumpable.mate.name} (+${formatMoney(actualCreditDump, lang)})${dumpSellOn.note} für Cap-Raum (${subName} befördert).`
    });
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
          title: pickLang(lang, {
            fr: `💸 Salary Dump : départ de ${dumpable.mate.name}`,
            en: `💸 Salary Dump: exit of ${dumpable.mate.name}`,
            es: `💸 Salary Dump: salida de ${dumpable.mate.name}`,
            pt: `💸 Salary Dump: saída de ${dumpable.mate.name}`,
            ru: `💸 Salary Dump: уход ${dumpable.mate.name}`,
            de: `💸 Salary Dump: Abgang von ${dumpable.mate.name}`
          }),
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
