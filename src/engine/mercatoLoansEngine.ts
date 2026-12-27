import { getEraTeams } from "../data/gameData";
import { pickLang } from "../i18n/uiText";
import { getMajorRosterLockStatus } from "./grandSlamAndCareerProEngine";
import { getProtectedLoanNames, normalizeWorldRosterToFive } from "./mercatoRosterGuard";
import { stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, computeEraSalaryMultiplier, formatMoney } from "./utils";
import type { MercatoHistoryItem } from "./mercatoExports";
import type { LangCode, PlayerState, RoleId, SocialPost, Teammate } from "../types/game";

type ProMarketEntry = NonNullable<PlayerState["proMarket"]>[string];

export interface MercatoLoanDeps {
  addMercatoBalance: (state: PlayerState, delta: number) => number;
  appendHistory: (state: PlayerState, mode: MercatoHistoryItem["mode"], summary: string, cashDelta?: number) => MercatoHistoryItem[];
  buildProMarketProfile: (state: PlayerState) => Record<string, ProMarketEntry>;
  computeTeamMercatoNeeds: (state: PlayerState, teamName: string, marketInput?: Record<string, ProMarketEntry>) => { neededRoles: RoleId[]; orgBudget: number };
  ensureOrgBudget: (state: PlayerState) => number;
  getLoanRecallFee: (year: number) => number;
  mateToValue: (m: Teammate, market: Record<string, ProMarketEntry>, year: number) => number;
  ratingToStars: (rating: number) => number;
  recordIncomingSellOnClause: (state: PlayerState, playerName: string, buyerClub: string, pct?: number) => Record<string, { buyerClub: string; pct: number }>;
  settleSellOnClause: (state: PlayerState, playerName: string, grossPrice: number, lang?: LangCode) => { netPrice: number; clauseCut: number; note: string; nextClauses: Record<string, { club: string; pct: number }> };
  syncWorldRosterMove: (worldState: PlayerState["worldState"], playerName: string, fromTeam: string, toTeam: string, fallbackRole: RoleId, fallbackRating: number) => PlayerState["worldState"];
}

export function createMercatoLoansEngine(deps: MercatoLoanDeps) {
  const {
    addMercatoBalance,
    appendHistory,
    buildProMarketProfile,
    computeTeamMercatoNeeds,
    ensureOrgBudget,
    getLoanRecallFee,
    mateToValue,
    ratingToStars,
    recordIncomingSellOnClause,
    settleSellOnClause,
    syncWorldRosterMove
  } = deps;

  function loanPlayerOut(
    state: PlayerState,
    teammateName: string,
    targetTeamName: string,
    durationMonths = 6,
    withBuyOption = false,
    lang: LangCode = "fr"
  ): { ok: boolean; next: PlayerState; msg: string } {
    const contract = state.contract;
    if (!contract || !state.captainRank) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Le rôle de Capitaine est requis pour prêter un joueur.",
          en: "Captain role is required to loan out a player.",
          es: "Se requiere el rol de Capitán para ceder a un jugador.",
          pt: "O papel de Capitão é necessário para emprestar um jogador.",
          ru: "Для аренды игрока нужна роль капитана.",
          de: "Für eine Leihe ist die Kapitänsrolle nötig."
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
    const destTeam = getEraTeams(state.year).find((t) => t.name === targetTeamName && t.tier >= 2 && t.name !== contract.teamName);
    if (!destTeam) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Destination invalide : choisis une équipe T2 ou T3.",
          en: "Invalid destination: pick a T2 or T3 team.",
          es: "Destino inválido: elige un equipo T2 o T3.",
          pt: "Destino inválido: escolha um time T2 ou T3.",
          ru: "Неверный клуб: выберите команду T2 или T3.",
          de: "Ungültiges Ziel: Wähle ein T2- oder T3-Team."
        })
      };
    }
    const mate = contract.teammates.find((m) => m.name.toLowerCase() === teammateName.toLowerCase());
    if (!mate) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Coéquipier introuvable.",
          en: "Teammate not found.",
          es: "Compañero no encontrado.",
          pt: "Companheiro não encontrado.",
          ru: "Тиммейт не найден.",
          de: "Teamkollege nicht gefunden."
        })
      };
    }
    if (mate.name.startsWith("Academy ") || mate.id.startsWith("loanfill_") || mate.id.startsWith("acad_")) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Impossible de prêter un remplaçant Academy.",
          en: "Cannot loan out an Academy filler.",
          es: "No se puede ceder a un suplente Academy.",
          pt: "Não é possível emprestar um reserva Academy.",
          ru: "Нельзя отдать в аренду игрока замены Academy.",
          de: "Academy-Ersatzspieler kann nicht verliehen werden."
        })
      };
    }
    const existingLoans = state.activeLoans ?? [];
    if (existingLoans.length >= 12) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Limite atteinte : max 12 prêts actifs simultanés.",
          en: "Limit reached: max 12 active loans at once.",
          es: "Límite alcanzado: máx. 12 cesiones activas.",
          pt: "Limite atingido: máx. 12 empréstimos ativos.",
          ru: "Лимит: макс. 12 активных аренд одновременно.",
          de: "Limit erreicht: max. 12 aktive Leihen gleichzeitig."
        })
      };
    }
    if (existingLoans.some((l) => l.playerName.toLowerCase() === mate.name.toLowerCase())) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `${mate.name} est déjà en prêt.`,
          en: `${mate.name} is already on loan.`,
          es: `${mate.name} ya está cedido.`,
          pt: `${mate.name} já está emprestado.`,
          ru: `${mate.name} уже в аренде.`,
          de: `${mate.name} ist bereits verliehen.`
        })
      };
    }

    const months = clamp(Math.round(durationMonths), 3, 12);
    const market = buildProMarketProfile(state);
    const key = mate.name.toLowerCase();
    const prevMarket = market[key];
    const nextMarket: Record<string, ProMarketEntry> = {
      ...market,
      [key]: prevMarket
        ? { ...prevMarket, teamName: destTeam.name }
        : {
            name: mate.name,
            teamName: destTeam.name,
            role: mate.role,
            age: mate.age,
            rating: mate.rating,
            potential: Number(Math.min(1.42, mate.rating + 0.08).toFixed(2)),
            peakAge: 24,
            declineAge: 30,
            formTrend: "rising",
            contractMonthsLeft: 18,
            salary: Math.round(2800 * computeEraSalaryMultiplier(state.year)),
            buyout: mateToValue(mate, market, state.year),
            stars: ratingToStars(mate.rating)
          }
    };

    const cleanClub = contract.teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "");
    const tag = cleanClub.slice(0, 3).toUpperCase() || "CLB";
    const usedNames = new Set([
      ...contract.teammates.map((m) => m.name.toLowerCase()),
      ...existingLoans.map((l) => (l.fillerName ?? "").toLowerCase()),
      ...Object.values(state.worldState?.rosters ?? {}).flatMap((list) => list.map((m) => m.name.toLowerCase()))
    ]);
    const usedIds = new Set(contract.teammates.map((m) => m.id));
    let seq = existingLoans.length + 1;
    let fillerName = `Academy ${tag}-${state.month + 1}-${seq}`;
    while (usedNames.has(fillerName.toLowerCase())) {
      seq++;
      fillerName = `Academy ${tag}-${state.month + 1}-${seq}`;
    }
    let fillerId = `loanfill_${state.year}_${state.month}_${seq}`;
    while (usedIds.has(fillerId)) {
      seq++;
      fillerId = `loanfill_${state.year}_${state.month}_${seq}`;
    }
    const fillerMate: Teammate = {
      id: fillerId,
      name: fillerName,
      flag: state.originFlag,
      role: mate.role,
      age: 18,
      affinity: 62,
      rating: 0.99
    };
    const nextMates = contract.teammates.map((m) => (m.id === mate.id ? fillerMate : m));
    let nextWorld = syncWorldRosterMove(state.worldState, mate.name, contract.teamName, destTeam.name, mate.role, mate.rating);
    nextWorld = normalizeWorldRosterToFive(nextWorld, contract.teamName, state.year, state.month, getProtectedLoanNames(state), state.originFlag, mate.role);
    nextWorld = normalizeWorldRosterToFive(nextWorld, destTeam.name, state.year, state.month, new Set([mate.name.toLowerCase(), ...getProtectedLoanNames(state)]), state.originFlag, mate.role);

    const buyoutEstimate = prevMarket?.buyout ?? mateToValue(mate, market, state.year);
    const buyOptionPrice = withBuyOption ? Math.round(buyoutEstimate * 0.85) : undefined;
    const loan = {
      playerName: mate.name,
      fromTeam: contract.teamName,
      toTeam: destTeam.name,
      monthsLeft: months,
      originalRole: mate.role,
      originalRating: mate.rating,
      fillerName,
      originalFlag: mate.flag,
      originalAffinity: mate.affinity,
      ...(buyOptionPrice ? { buyOptionPrice } : {})
    };
    const summary = buyOptionPrice
      ? pickLang(lang, {
          fr: `PRÊT ${months}m (Option ${formatMoney(buyOptionPrice, lang)}) : ${mate.name} prêté à ${destTeam.name}`,
          en: `LOAN ${months}m (Option ${formatMoney(buyOptionPrice, lang)}): ${mate.name} loaned to ${destTeam.name}`,
          es: `PRÉSTAMO ${months}m (Opción ${formatMoney(buyOptionPrice, lang)}): ${mate.name} cedido a ${destTeam.name}`,
          pt: `EMPRÉSTIMO ${months}m (Opção ${formatMoney(buyOptionPrice, lang)}): ${mate.name} para ${destTeam.name}`,
          ru: `АРЕНДА ${months}м (Опция ${formatMoney(buyOptionPrice, lang)}): ${mate.name} в ${destTeam.name}`,
          de: `LEIHE ${months}M (Option ${formatMoney(buyOptionPrice, lang)}): ${mate.name} an ${destTeam.name}`
        })
      : pickLang(lang, {
          fr: `PRÊT ${months}m : ${mate.name} prêté à ${destTeam.name} (xp accélérée, retour auto)`,
          en: `LOAN ${months}m: ${mate.name} loaned to ${destTeam.name} (fast XP, auto return)`,
          es: `PRÉSTAMO ${months}m: ${mate.name} cedido a ${destTeam.name} (XP rápida, regreso auto)`,
          pt: `EMPRÉSTIMO ${months}m: ${mate.name} para ${destTeam.name} (XP rápida, retorno auto)`,
          ru: `АРЕНДА ${months}м: ${mate.name} в ${destTeam.name} (быстрый опыт, автовозврат)`,
          de: `LEIHE ${months}M: ${mate.name} an ${destTeam.name} (schnelle XP, Auto-Rückkehr)`
        });
    const post: SocialPost = {
      id: `loan-out-${state.year}-${state.month}-${mate.name}`,
      author: "HLTV Confirmed",
      handle: "@HLTVorg",
      role: "journalist",
      verified: true,
      category: "mercato",
      text: `📤 ${summary}`,
      likes: 690,
      retweets: 112,
      date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
    };

    return {
      ok: true,
      next: {
        ...state,
        worldState: nextWorld,
        proMarket: nextMarket,
        activeLoans: [loan, ...existingLoans],
        mercatoHistory: appendHistory(state, "ai_trade", summary),
        socialFeed: appendSocialPosts(state.socialFeed, [post]),
        contract: { ...contract, teammates: nextMates },
        ...(buyOptionPrice && !state.pendingMercatoDrama
          ? {
              pendingMercatoDrama: {
                kind: "loan_option" as const,
                title: pickLang(lang, {
                  fr: `📤 Prêt avec option : ${mate.name}`,
                  en: `📤 Loan with option: ${mate.name}`,
                  es: `📤 Préstamo con opción: ${mate.name}`,
                  pt: `📤 Empréstimo com opção: ${mate.name}`,
                  ru: `📤 Аренда с выкупом: ${mate.name}`,
                  de: `📤 Leihe mit Kaufoption: ${mate.name}`
                }),
                detail: pickLang(lang, {
                  fr: `${mate.name} part en prêt à ${destTeam.name} (option ${formatMoney(buyOptionPrice, lang)}). Le vestiaire réagit.`,
                  en: `${mate.name} leaves on loan to ${destTeam.name} (option ${formatMoney(buyOptionPrice, lang)}). Locker room reacts.`,
                  es: `${mate.name} sale cedido a ${destTeam.name} (opción ${formatMoney(buyOptionPrice, lang)}). El vestuario reacciona.`,
                  pt: `${mate.name} vai emprestado à ${destTeam.name} (opção ${formatMoney(buyOptionPrice, lang)}). O vestiário reage.`,
                  ru: `${mate.name} уходит в аренду в ${destTeam.name} (опция ${formatMoney(buyOptionPrice, lang)}). Команда реагирует.`,
                  de: `${mate.name} geht leihweise zu ${destTeam.name} (Option ${formatMoney(buyOptionPrice, lang)}). Kabine reagiert.`
                }),
                targetName: mate.name
              }
            }
          : {})
      },
      msg: `📤 ${summary}`
    };
  }

  function tickActiveLoans(state: PlayerState, lang: LangCode = "fr"): { next: PlayerState; returnedNames: string[] } {
    const loans = state.activeLoans ?? [];
    if (loans.length === 0 && !state.pendingLoanBuyOption) return { next: state, returnedNames: [] };

    const market = { ...(state.proMarket ?? {}) };
    let nextWorld = state.worldState;
    const remaining: NonNullable<PlayerState["activeLoans"]> = [];
    const returnedNames: string[] = [];
    let nextMates = state.contract ? [...state.contract.teammates] : null;
    let nextFeed = state.socialFeed;
    let nextPendingBuyOpt = state.pendingLoanBuyOption ?? null;
    // Auto-return orphaned pending buy option if player left the selling club
    if (nextPendingBuyOpt && (!state.contract || state.contract.teamName !== nextPendingBuyOpt.fromTeam)) {
      const opt = nextPendingBuyOpt;
      const oKey = opt.playerName.toLowerCase();
      const oEntry = market[oKey];
      if (oEntry) market[oKey] = { ...oEntry, teamName: opt.fromTeam };
      if (nextWorld?.rosters?.[opt.fromTeam]) {
        const fIdx = opt.fillerName
          ? nextWorld.rosters[opt.fromTeam]!.findIndex((m) => m.name === opt.fillerName)
          : nextWorld.rosters[opt.fromTeam]!.findIndex((m) => m.name.startsWith("Academy "));
        if (fIdx >= 0) {
          nextWorld = {
            ...nextWorld,
            rosters: {
              ...nextWorld.rosters,
              [opt.fromTeam]: nextWorld.rosters[opt.fromTeam]!.filter((_, i) => i !== fIdx)
            }
          };
        }
      }
      nextWorld = syncWorldRosterMove(nextWorld, opt.playerName, opt.toTeam, opt.fromTeam, opt.originalRole, opt.originalRating);
      returnedNames.push(opt.playerName);
      nextPendingBuyOpt = null;
    }

    for (const l of loans) {
      const key = l.playerName.toLowerCase();
      const entry = market[key];
      const nextRating = entry
        ? clamp(Number((entry.rating + 0.008).toFixed(3)), entry.rating, entry.potential)
        : l.originalRating;
      if (entry) {
        market[key] = { ...entry, rating: nextRating, stars: ratingToStars(nextRating), formTrend: "rising" };
      }
      const left = l.monthsLeft - 1;
      if (left > 0) {
        remaining.push({ ...l, monthsLeft: left });
      } else if (l.buyOptionPrice && l.buyOptionPrice > 0 && !nextPendingBuyOpt) {
        nextPendingBuyOpt = {
          playerName: l.playerName,
          fromTeam: l.fromTeam,
          toTeam: l.toTeam,
          price: l.buyOptionPrice,
          fillerName: l.fillerName,
          originalRole: l.originalRole,
          originalRating: nextRating,
          originalFlag: l.originalFlag,
          originalAffinity: l.originalAffinity
        };
        nextFeed = appendSocialPosts(nextFeed, [{
          id: `loan-opt-${state.year}-${state.month}-${l.playerName}`,
          author: "HLTV Confirmed",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          text: pickLang(lang, {
            fr: `💰 OPTION D'ACHAT : ${l.toTeam} veut lever l'option de ${formatMoney(l.buyOptionPrice, lang)} pour ${l.playerName} !`,
            en: `💰 BUY OPTION: ${l.toTeam} wants to trigger the ${formatMoney(l.buyOptionPrice, lang)} clause for ${l.playerName}!`,
            es: `💰 OPCIÓN DE COMPRA: ¡${l.toTeam} quiere activar ${formatMoney(l.buyOptionPrice, lang)} por ${l.playerName}!`,
            pt: `💰 OPÇÃO DE COMPRA: ${l.toTeam} quer ativar ${formatMoney(l.buyOptionPrice, lang)} por ${l.playerName}!`,
            ru: `💰 ПРАВО ВЫКУПА: ${l.toTeam} хочет выкупить ${l.playerName} за ${formatMoney(l.buyOptionPrice, lang)}!`,
            de: `💰 KAUFOPTION: ${l.toTeam} will die ${formatMoney(l.buyOptionPrice, lang)}-Option für ${l.playerName} ziehen!`
          }),
          likes: 940,
          retweets: 210,
          date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
        }]);
      } else {
        returnedNames.push(l.playerName);
        if (entry) market[key] = { ...market[key]!, teamName: l.fromTeam };
        // Remove exact loan filler from worldState.rosters[fromTeam] so roster stays strictly 5/5
        if (nextWorld?.rosters?.[l.fromTeam] && l.fillerName) {
          nextWorld = {
            ...nextWorld,
            rosters: {
              ...nextWorld.rosters,
              [l.fromTeam]: nextWorld.rosters[l.fromTeam]!.filter((m) => m.name !== l.fillerName)
            }
          };
        }
        nextWorld = syncWorldRosterMove(nextWorld, l.playerName, l.toTeam, l.fromTeam, l.originalRole, nextRating);
        if (nextMates && state.contract?.teamName === l.fromTeam) {
          const fillIdx = l.fillerName
            ? nextMates.findIndex((m) => m.name === l.fillerName)
            : nextMates.findIndex((m) => m.name.startsWith("Academy "));
          const backMate: Teammate = {
            id: `loanret_${key}_${state.year}`,
            name: l.playerName,
            flag: l.originalFlag ?? state.originFlag,
            role: l.originalRole,
            age: entry?.age ?? 20,
            affinity: l.originalAffinity ?? 68,
            rating: nextRating
          };
          if (fillIdx >= 0) nextMates[fillIdx] = backMate;
          else if (nextMates.length < 4) nextMates.push(backMate);
        }
        nextFeed = appendSocialPosts(nextFeed, [{
          id: `loan-ret-${state.year}-${state.month}-${l.playerName}`,
          author: "HLTV Confirmed",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          text: l.buyOptionPrice && l.buyOptionPrice > 0
            ? pickLang(lang, {
                fr: `🔙 RETOUR DE PRÊT : ${l.playerName} revient chez ${l.fromTeam} (${nextRating.toFixed(2)} R — option différée, décision déjà en attente) !`,
                en: `🔙 LOAN RETURN: ${l.playerName} returns to ${l.fromTeam} (${nextRating.toFixed(2)} R — option deferred, decision pending)!`,
                es: `🔙 REGRESO: ${l.playerName} vuelve a ${l.fromTeam} (${nextRating.toFixed(2)} R — opción aplazada)!`,
                pt: `🔙 RETORNO: ${l.playerName} volta à ${l.fromTeam} (${nextRating.toFixed(2)} R — opção adiada)!`,
                ru: `🔙 ВОЗВРАТ: ${l.playerName} вернулся в ${l.fromTeam} (${nextRating.toFixed(2)} R — решение ожидается)!`,
                de: `🔙 RÜCKKEHR: ${l.playerName} zurück bei ${l.fromTeam} (${nextRating.toFixed(2)} R — Option vertagt)!`
              })
            : pickLang(lang, {
                fr: `🔙 RETOUR DE PRÊT : ${l.playerName} revient chez ${l.fromTeam} (${nextRating.toFixed(2)} R) !`,
                en: `🔙 LOAN RETURN: ${l.playerName} returns to ${l.fromTeam} (${nextRating.toFixed(2)} R)!`,
                es: `🔙 REGRESO: ${l.playerName} vuelve a ${l.fromTeam} (${nextRating.toFixed(2)} R)!`,
                pt: `🔙 RETORNO: ${l.playerName} volta à ${l.fromTeam} (${nextRating.toFixed(2)} R)!`,
                ru: `🔙 ВОЗВРАТ: ${l.playerName} вернулся в ${l.fromTeam} (${nextRating.toFixed(2)} R)!`,
                de: `🔙 RÜCKKEHR: ${l.playerName} zurück bei ${l.fromTeam} (${nextRating.toFixed(2)} R)!`
              }),
          likes: 760,
          retweets: 140,
          date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
        }]);
      }
    }

    return {
      next: {
        ...state,
        worldState: nextWorld,
        proMarket: market,
        activeLoans: remaining,
        pendingLoanBuyOption: nextPendingBuyOpt,
        socialFeed: nextFeed,
        contract: state.contract && nextMates ? { ...state.contract, teammates: nextMates } : state.contract
      },
      returnedNames
    };
  }

  type PendingLoanBuyOpt = NonNullable<PlayerState["pendingLoanBuyOption"]>;

  function settleLoanBuyOptionSale(
    state: PlayerState,
    opt: PendingLoanBuyOpt,
    price: number,
    summary: string,
    postIdPrefix: string,
    sellOnPct: 10 | 15 | 25 = 15,
    lang: LangCode = "fr"
  ): { ok: true; next: PlayerState; msg: string } {
    const key = opt.playerName.toLowerCase();
    const market = { ...buildProMarketProfile(state) };
    const entry = market[key];
    if (entry) market[key] = { ...entry, teamName: opt.toTeam };
    let nextWorld = state.worldState;
    const protectedNames = getProtectedLoanNames(state);
    while (nextWorld?.rosters?.[opt.toTeam] && nextWorld.rosters[opt.toTeam]!.length > 5) {
      const curRoster = [...nextWorld.rosters[opt.toTeam]!];
      const cut = curRoster
        .map((m, idx) => ({ m, idx }))
        .filter(({ m }) => m.name.toLowerCase() !== key && !protectedNames.has(m.name.toLowerCase()))
        .sort((a, b) => a.m.rating - b.m.rating)[0];
      if (!cut) break;
      nextWorld = {
        ...nextWorld,
        rosters: {
          ...nextWorld.rosters,
          [opt.toTeam]: curRoster.filter((_, i) => i !== cut.idx)
        }
      };
      const cutKey = cut.m.name.toLowerCase();
      if (market[cutKey]) {
        market[cutKey] = { ...market[cutKey]!, teamName: "Agent Libre", contractMonthsLeft: 0, buyout: 0 };
      }
    }
    const sellOn = settleSellOnClause(state, opt.playerName, price, lang);
    const safeInPct: 10 | 15 | 25 = sellOnPct === 10 || sellOnPct === 25 ? sellOnPct : 15;
    const nextIncomingOnLoanSale = recordIncomingSellOnClause(state, opt.playerName, opt.toTeam, safeInPct);
    const prevBudgetLoanSale = ensureOrgBudget(state);
    const nextBudgetLoanSale = clamp(prevBudgetLoanSale + sellOn.netPrice, 0, 50_000_000);
    const actualCreditLoanSale = Math.max(0, nextBudgetLoanSale - prevBudgetLoanSale);
    const capSuffix = actualCreditLoanSale < sellOn.netPrice
      ? pickLang(lang, {
          fr: ` [crédité : +${formatMoney(actualCreditLoanSale, lang)}, plafond 50M]`,
          en: ` [credited: +${formatMoney(actualCreditLoanSale, lang)}, 50M cap]`,
          es: ` [acreditado: +${formatMoney(actualCreditLoanSale, lang)}, tope 50M]`,
          pt: ` [creditado: +${formatMoney(actualCreditLoanSale, lang)}, teto 50M]`,
          ru: ` [зачислено: +${formatMoney(actualCreditLoanSale, lang)}, лимит 50M]`,
          de: ` [gutgeschrieben: +${formatMoney(actualCreditLoanSale, lang)}, Limit 50M]`
        })
      : "";
    const finalSummary = `${summary}${sellOn.note}${capSuffix}`;
    return {
      ok: true,
      next: {
        ...state,
        worldState: nextWorld,
        proMarket: market,
        sellOnClauses: sellOn.nextClauses,
        incomingSellOnClauses: nextIncomingOnLoanSale,
        orgBudget: nextBudgetLoanSale,
        netMercatoBalance: addMercatoBalance(state, actualCreditLoanSale),
        pendingLoanBuyOption: null,
        mercatoHistory: appendHistory(state, "sell", finalSummary, actualCreditLoanSale),
        socialFeed: appendSocialPosts(state.socialFeed, [{
          id: `${postIdPrefix}-${state.year}-${state.month}-${opt.playerName}`,
          author: "OverDrive",
          handle: "@ABOverDrive",
          role: "insider",
          verified: true,
          category: "mercato",
          text: `💰 ${finalSummary}`,
          likes: 1290,
          retweets: 280,
          date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
        }])
      },
      msg: `✅ ${finalSummary}`
    };
  }

  function returnLoanOptionPlayer(
    state: PlayerState,
    opt: PendingLoanBuyOpt,
    refSummary: string,
    postIdPrefix: string
  ): { ok: true; next: PlayerState; msg: string } {
    const key = opt.playerName.toLowerCase();
    const market = { ...buildProMarketProfile(state) };
    const entry = market[key];
    let nextWorld = state.worldState;
    if (nextWorld?.rosters?.[opt.fromTeam]) {
      const fIdx = opt.fillerName
        ? nextWorld.rosters[opt.fromTeam]!.findIndex((m) => m.name === opt.fillerName)
        : nextWorld.rosters[opt.fromTeam]!.findIndex((m) => m.name.startsWith("Academy "));
      if (fIdx >= 0) {
        nextWorld = {
          ...nextWorld,
          rosters: {
            ...nextWorld.rosters,
            [opt.fromTeam]: nextWorld.rosters[opt.fromTeam]!.filter((_, i) => i !== fIdx)
          }
        };
      }
    }
    nextWorld = syncWorldRosterMove(nextWorld, opt.playerName, opt.toTeam, opt.fromTeam, opt.originalRole, opt.originalRating);
    if (entry) market[key] = { ...entry, teamName: opt.fromTeam };

    let nextMates = state.contract ? [...state.contract.teammates] : null;
    if (nextMates && state.contract?.teamName === opt.fromTeam) {
      const fillIdx = opt.fillerName
        ? nextMates.findIndex((m) => m.name === opt.fillerName)
        : nextMates.findIndex((m) => m.name.startsWith("Academy "));
      const backMate: Teammate = {
        id: `loanoptret_${key}_${state.year}`,
        name: opt.playerName,
        flag: opt.originalFlag ?? state.originFlag,
        role: opt.originalRole,
        age: entry?.age ?? 20,
        affinity: opt.originalAffinity ?? 68,
        rating: opt.originalRating
      };
      if (fillIdx >= 0) nextMates[fillIdx] = backMate;
      else if (nextMates.length < 4) nextMates.push(backMate);
    }

    return {
      ok: true,
      next: {
        ...state,
        worldState: nextWorld,
        proMarket: market,
        pendingLoanBuyOption: null,
        mercatoHistory: appendHistory(state, "ai_trade", refSummary),
        socialFeed: appendSocialPosts(state.socialFeed, [{
          id: `${postIdPrefix}-${state.year}-${state.month}-${opt.playerName}`,
          author: "HLTV Confirmed",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          text: `🔙 ${refSummary}`,
          likes: 640,
          retweets: 105,
          date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
        }]),
        contract: state.contract && nextMates ? { ...state.contract, teammates: nextMates } : state.contract
      },
      msg: `🔙 ${refSummary}`
    };
  }

  function resolveLoanBuyOption(
    state: PlayerState,
    accept: boolean,
    sellOnPct?: 10 | 15 | 25,
    lang: LangCode = "fr"
  ): { ok: boolean; next: PlayerState; msg: string } {
    const opt = state.pendingLoanBuyOption;
    if (!opt) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Aucune option d'achat en attente.",
          en: "No pending buy option.",
          es: "Sin opción de compra pendiente.",
          pt: "Nenhuma opção de compra pendente.",
          ru: "Нет ожидающей опции выкупа.",
          de: "Keine ausstehende Kaufoption."
        })
      };
    }
    if (!state.captainRank || !state.contract || state.contract.teamName !== opt.fromTeam) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Le rôle de Capitaine chez ${opt.fromTeam} est requis pour statuer sur l'option d'achat.`,
          en: `Captain role at ${opt.fromTeam} is required to decide on the buy option.`,
          es: `Se requiere ser Capitán en ${opt.fromTeam} para decidir la opción.`,
          pt: `É necessário ser Capitão na ${opt.fromTeam} para decidir a opção.`,
          ru: `Для решения по опции выкупа нужна роль капитана в ${opt.fromTeam}.`,
          de: `Kapitänsrolle bei ${opt.fromTeam} für Entscheidung über Kaufoption nötig.`
        })
      };
    }
    if (!Number.isFinite(opt.price) || opt.price <= 0) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Montant d'option d'achat invalide.",
          en: "Invalid buy option amount.",
          es: "Importe de opción inválido.",
          pt: "Valor de opção inválido.",
          ru: "Неверная сумма выкупа.",
          de: "Ungültiger Kaufoptionsbetrag."
        })
      };
    }
    if (accept) {
      if (sellOnPct !== undefined && sellOnPct !== 10 && sellOnPct !== 15 && sellOnPct !== 25) {
        return {
          ok: false,
          next: state,
          msg: pickLang(lang, {
            fr: "Palier sell-on invalide (10, 15 ou 25%).",
            en: "Invalid sell-on tier (10, 15, or 25%).",
            es: "Porcentaje sell-on inválido (10, 15 o 25%).",
            pt: "Percentual sell-on inválido (10, 15 ou 25%).",
            ru: "Неверный sell-on (10, 15 или 25%).",
            de: "Ungültige Weiterverkaufsstufe (10, 15 oder 25%)."
          })
        };
      }
      // Explicit 10/15/25 tier selection applies price trade-off (10%: 100%, 15%: 95%, 25%: 88%); omitted keeps legacy 100% + 15%
      const safePct: 10 | 15 | 25 = sellOnPct ?? 15;
      const priceMult = sellOnPct === undefined ? 1 : safePct === 25 ? 0.88 : safePct === 15 ? 0.95 : 1;
      const finalPrice = Math.max(1, Math.round(opt.price * priceMult));
      const clauseNote = sellOnPct !== undefined ? ` [sell-on ${safePct}%]` : "";
      const summary = pickLang(lang, {
        fr: `OPTION D'ACHAT LEVÉE : ${opt.playerName} vendu à ${opt.toTeam} (+${formatMoney(finalPrice, lang)})${clauseNote}`,
        en: `BUY OPTION TRIGGERED: ${opt.playerName} sold to ${opt.toTeam} (+${formatMoney(finalPrice, lang)})${clauseNote}`,
        es: `OPCIÓN ACTIVADA: ${opt.playerName} vendido a ${opt.toTeam} (+${formatMoney(finalPrice, lang)})${clauseNote}`,
        pt: `OPÇÃO ATIVADA: ${opt.playerName} vendido à ${opt.toTeam} (+${formatMoney(finalPrice, lang)})${clauseNote}`,
        ru: `ВЫКУП АКТИВИРОВАН: ${opt.playerName} продан в ${opt.toTeam} (+${formatMoney(finalPrice, lang)})${clauseNote}`,
        de: `KAUFOPTION GEZOGEN: ${opt.playerName} an ${opt.toTeam} verkauft (+${formatMoney(finalPrice, lang)})${clauseNote}`
      });
      return settleLoanBuyOptionSale(state, opt, finalPrice, summary, "loan-sold", safePct, lang);
    }
    const refSummary = pickLang(lang, {
      fr: `OPTION REFUSÉE : ${opt.playerName} revient de prêt chez ${opt.fromTeam}`,
      en: `OPTION DECLINED: ${opt.playerName} returns from loan to ${opt.fromTeam}`,
      es: `OPCIÓN RECHAZADA: ${opt.playerName} regresa a ${opt.fromTeam}`,
      pt: `OPÇÃO RECUSADA: ${opt.playerName} retorna à ${opt.fromTeam}`,
      ru: `ВЫКУП ОТКЛОНЁН: ${opt.playerName} вернулся в ${opt.fromTeam}`,
      de: `OPTION ABGELEHNT: ${opt.playerName} kehrt zu ${opt.fromTeam} zurück`
    });
    return returnLoanOptionPlayer(state, opt, refSummary, "loan-opt-ref");
  }

  function counterLoanBuyOption(
    state: PlayerState,
    customRng?: () => number,
    lang: LangCode = "fr"
  ): { ok: boolean; accepted?: boolean; next: PlayerState; msg: string } {
    const opt = state.pendingLoanBuyOption;
    if (!opt) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Aucune option d'achat en attente.",
          en: "No pending buy option.",
          es: "Sin opción de compra pendiente.",
          pt: "Nenhuma opção de compra pendente.",
          ru: "Нет ожидающей опции выкупа.",
          de: "Keine ausstehende Kaufoption."
        })
      };
    }
    if (!state.captainRank || !state.contract || state.contract.teamName !== opt.fromTeam) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Le rôle de Capitaine chez ${opt.fromTeam} est requis pour contre-offrir.`,
          en: `Captain role at ${opt.fromTeam} is required to counter.`,
          es: `Se requiere ser Capitán en ${opt.fromTeam} para contraofertar.`,
          pt: `É necessário ser Capitão na ${opt.fromTeam} para contrapropor.`,
          ru: `Для контрпредложения нужна роль капитана в ${opt.fromTeam}.`,
          de: `Kapitänsrolle bei ${opt.fromTeam} für Gegenangebot nötig.`
        })
      };
    }
    if (!Number.isFinite(opt.price) || opt.price <= 0) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Montant d'option d'achat invalide.",
          en: "Invalid buy option amount.",
          es: "Importe de opción inválido.",
          pt: "Valor de opção inválido.",
          ru: "Неверная сумма выкупа.",
          de: "Ungültiger Kaufoptionsbetrag."
        })
      };
    }
    const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 13 + state.month * 5);
    const counterPrice = Math.round(opt.price * 1.1);
    const market = buildProMarketProfile(state);
    const needsB = computeTeamMercatoNeeds(state, opt.toTeam, market);
    const canAfford = needsB.orgBudget >= counterPrice;
    const acceptProb = needsB.neededRoles.includes(opt.originalRole)
      ? 0.7
      : needsB.orgBudget >= counterPrice * 1.25
        ? 0.55
        : 0;
    const accepted = canAfford && acceptProb > 0 && rng() < acceptProb;
    const steppedState: PlayerState = { ...state, rngStep: (state.rngStep ?? 0) + 1 };
    if (accepted) {
      const summary = pickLang(lang, {
        fr: `CONTRE-OFFRE ACCEPTÉE (+10%) : ${opt.playerName} vendu à ${opt.toTeam} (+${formatMoney(counterPrice, lang)})`,
        en: `COUNTER ACCEPTED (+10%): ${opt.playerName} sold to ${opt.toTeam} (+${formatMoney(counterPrice, lang)})`,
        es: `CONTRAOFERTA ACEPTADA (+10%): ${opt.playerName} vendido a ${opt.toTeam} (+${formatMoney(counterPrice, lang)})`,
        pt: `CONTRAPROPOSTA ACEITA (+10%): ${opt.playerName} vendido à ${opt.toTeam} (+${formatMoney(counterPrice, lang)})`,
        ru: `КОНТРОФФЕР ПРИНЯТ (+10%): ${opt.playerName} продан в ${opt.toTeam} (+${formatMoney(counterPrice, lang)})`,
        de: `GEGENANGEBOT ANGENOMMEN (+10%): ${opt.playerName} an ${opt.toTeam} (+${formatMoney(counterPrice, lang)})`
      });
      return { ...settleLoanBuyOptionSale(steppedState, opt, counterPrice, summary, "loan-cnt-ok", 15, lang), accepted: true };
    }
    const refSummary = pickLang(lang, {
      fr: `CONTRE-OFFRE REFUSÉE (${formatMoney(counterPrice, lang)}) : ${opt.playerName} revient chez ${opt.fromTeam}`,
      en: `COUNTER DECLINED (${formatMoney(counterPrice, lang)}): ${opt.playerName} returns to ${opt.fromTeam}`,
      es: `CONTRAOFERTA RECHAZADA (${formatMoney(counterPrice, lang)}): ${opt.playerName} vuelve a ${opt.fromTeam}`,
      pt: `CONTRAPROPOSTA RECUSADA (${formatMoney(counterPrice, lang)}): ${opt.playerName} volta à ${opt.fromTeam}`,
      ru: `КОНТРОФФЕР ОТКЛОНЁН (${formatMoney(counterPrice, lang)}): ${opt.playerName} вернулся в ${opt.fromTeam}`,
      de: `GEGENANGEBOT ABGELEHNT (${formatMoney(counterPrice, lang)}): ${opt.playerName} zurück zu ${opt.fromTeam}`
    });
    return { ...returnLoanOptionPlayer(steppedState, opt, refSummary, "loan-cnt-no"), accepted: false };
  }

  function recallLoanEarly(
    state: PlayerState,
    playerName: string,
    lang: LangCode = "fr"
  ): { ok: boolean; next: PlayerState; msg: string } {
    const contract = state.contract;
    if (!contract || !state.captainRank) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: "Le rôle de Capitaine est requis pour rappeler un prêt.",
          en: "Captain role is required to recall a loan.",
          es: "Se requiere ser Capitán para repescar una cesión.",
          pt: "É necessário ser Capitão para chamar um empréstimo de volta.",
          ru: "Для досрочного возврата нужна роль капитана.",
          de: "Kapitänsrolle für vorzeitigen Leihrückruf nötig."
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
          fr: `Valve Roster Lock actif (${mj}) : rappel bloqué.`,
          en: `Valve Roster Lock active (${mj}): recall blocked.`,
          es: `Valve Roster Lock activo (${mj}): regreso bloqueado.`,
          pt: `Valve Roster Lock ativo (${mj}): retorno bloqueado.`,
          ru: `Действует Valve Roster Lock (${mj}): возврат заблокирован.`,
          de: `Valve Roster Lock aktiv (${mj}): Rückruf gesperrt.`
        })
      };
    }
    const loans = state.activeLoans ?? [];
    const target = loans.find((l) => l.playerName.toLowerCase() === playerName.toLowerCase());
    if (!target) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `${playerName} n'est pas en prêt actif.`,
          en: `${playerName} is not currently on loan.`,
          es: `${playerName} no está cedido actualmente.`,
          pt: `${playerName} não está emprestado.`,
          ru: `${playerName} не находится в аренде.`,
          de: `${playerName} ist derzeit nicht verliehen.`
        })
      };
    }
    if (contract.teamName !== target.fromTeam) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Seul ${target.fromTeam} peut rappeler ${target.playerName}.`,
          en: `Only ${target.fromTeam} can recall ${target.playerName}.`,
          es: `Solo ${target.fromTeam} puede repescar a ${target.playerName}.`,
          pt: `Apenas ${target.fromTeam} pode chamar ${target.playerName}.`,
          ru: `Только ${target.fromTeam} может отозвать ${target.playerName}.`,
          de: `Nur ${target.fromTeam} kann ${target.playerName} zurückrufen.`
        })
      };
    }
    const fee = getLoanRecallFee(state.year);
    const budget = ensureOrgBudget(state);
    if (budget < fee) {
      return {
        ok: false,
        next: state,
        msg: pickLang(lang, {
          fr: `Budget org insuffisant (${formatMoney(fee, lang)} requis pour rupture de prêt).`,
          en: `Insufficient org budget (${formatMoney(fee, lang)} required to recall).`,
          es: `Presupuesto insuficiente (${formatMoney(fee, lang)} para repescar).`,
          pt: `Orçamento insuficiente (${formatMoney(fee, lang)} para quebrar empréstimo).`,
          ru: `Недостаточно бюджета (${formatMoney(fee, lang)} за разрыв аренды).`,
          de: `Org-Budget zu niedrig (${formatMoney(fee, lang)} Rückrufgebühr).`
        })
      };
    }

    const key = target.playerName.toLowerCase();
    const market = { ...(state.proMarket ?? {}) };
    const entry = market[key];
    const nextRating = entry?.rating ?? target.originalRating;
    if (entry) market[key] = { ...entry, teamName: target.fromTeam };

    let nextWorld = state.worldState;
    if (nextWorld?.rosters?.[target.fromTeam] && target.fillerName) {
      nextWorld = {
        ...nextWorld,
        rosters: {
          ...nextWorld.rosters,
          [target.fromTeam]: nextWorld.rosters[target.fromTeam]!.filter((m) => m.name !== target.fillerName)
        }
      };
    }
    nextWorld = syncWorldRosterMove(nextWorld, target.playerName, target.toTeam, target.fromTeam, target.originalRole, nextRating);

    let nextMates = [...contract.teammates];
    if (contract.teamName === target.fromTeam) {
      const fillIdx = target.fillerName
        ? nextMates.findIndex((m) => m.name === target.fillerName)
        : nextMates.findIndex((m) => m.name.startsWith("Academy "));
      const backMate: Teammate = {
        id: `loanrec_${key}_${state.year}`,
        name: target.playerName,
        flag: target.originalFlag ?? state.originFlag,
        role: target.originalRole,
        age: entry?.age ?? 20,
        affinity: target.originalAffinity ?? 65,
        rating: nextRating
      };
      if (fillIdx >= 0) nextMates[fillIdx] = backMate;
      else if (nextMates.length < 4) nextMates.push(backMate);
    }

    const remaining = loans.filter((l) => l.playerName.toLowerCase() !== key);
    const summary = pickLang(lang, {
      fr: `RAPPEL PRÊT : ${target.playerName} rapatrié de ${target.toTeam} (indemnité ${formatMoney(fee, lang)})`,
      en: `LOAN RECALL: ${target.playerName} recalled from ${target.toTeam} (fee ${formatMoney(fee, lang)})`,
      es: `REPESCA: ${target.playerName} vuelve de ${target.toTeam} (tasa ${formatMoney(fee, lang)})`,
      pt: `RETORNO ANTECIPADO: ${target.playerName} voltou de ${target.toTeam} (taxa ${formatMoney(fee, lang)})`,
      ru: `ОТЗЫВ ИЗ АРЕНДЫ: ${target.playerName} возвращён из ${target.toTeam} (штраф ${formatMoney(fee, lang)})`,
      de: `LEIHRÜCKRUF: ${target.playerName} von ${target.toTeam} zurückgeholt (Gebühr ${formatMoney(fee, lang)})`
    });
    return {
      ok: true,
      next: {
        ...state,
        worldState: nextWorld,
        orgBudget: budget - fee,
        netMercatoBalance: addMercatoBalance(state, -fee),
        proMarket: market,
        activeLoans: remaining,
        mercatoHistory: appendHistory(state, "counter", summary, -fee),
        socialFeed: appendSocialPosts(state.socialFeed, [{
          id: `loan-rec-${state.year}-${state.month}-${target.playerName}`,
          author: "HLTV Confirmed",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          text: `🔙 ${summary}`,
          likes: 610,
          retweets: 94,
          date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
        }]),
        contract: { ...contract, teammates: nextMates }
      },
      msg: `🔙 ${summary}`
    };
  }


  return {
    loanPlayerOut,
    tickActiveLoans,
    resolveLoanBuyOption,
    counterLoanBuyOption,
    recallLoanEarly
  };
}
