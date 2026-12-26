import { useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { translateChemistryStatus } from "../../i18n/matchScenariosText";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS, TIER_CONTRACT_RULES } from "../../data/gameData";
import { getActiveMapPoolForDate } from "../../data/mapPoolsByEra";
import { getTeamRosterForYear } from "../../data/rostersByEra";
import { generateTeammates, pickRivalPro } from "../../engine/gameLogic";
import { buildBetrayalDM, syncBetrayedTeamsProgression } from "../../engine/betrayalEngine";
import { applyMercatoTransfer, ensureWorldState } from "../../engine/worldSim";
import {
  calcPlayerHype,
  clamp,
  formatMoney,
  formatStars,
  getCareerRating,
  getEraScaledSalaryRange,
  getMarketValueByStars,
  getPlayerStars,
  rand,
  splitStars
} from "../../engine/utils";
import {
  computeTeamChemistryV2,
  performPublicRedemption,
  runTeamCohesionAction,
  startPreMajorBootcamp
} from "../../engine/chemistryAndAttitudeEngine";
import {
  launchSignatureDrop,
  negotiateContractExtraClause
} from "../../engine/signatureAndAwardsEngine";
import type { Contract, PlayerState, RivalDM, TeamDef } from "../../types/game";
import {
  AGENT_TIERS,
  BRAND_SPONSORS,
  computeBuyoutClause,
  hireAgent,
  signBrandSponsor
} from "../../engine/proCareerEngine";
import { canTrainStratbook, PRESET_STRATS, trainStratbookEntry } from "../../engine/tacticsAndMediaEngine";
import { resolveLockerDrama } from "../../engine/coachLiveAndGearEngine";
import { respondIncomingOffer } from "../../engine/mentorsAndCraftEngine";
import { triggerEarlyContractExtension } from "../../engine/coachRosterMgmtEngine";
import { applyRosterLockOnTransfer, claimFranchisePlayerClause, getMajorRosterLockStatus, runTeamMapScrim } from "../../engine/grandSlamAndCareerProEngine";
import { getDerbyRivalForTeam, resolveStandInTournament, rollStandInOffer } from "../../engine/standInDerbyPinsEngine";
import {
  claimAnnualLoyaltyBonus,
  executeCaptainRosterMove,
  getCaptainQuarterKey,
  playTryoutMatch,
  requestCaptainCoachChange,
  startProTryout
} from "../../engine/captainAndTryoutEngine";
import {
  activateCaptainRosterGoal,
  buildProMarketProfile,
  claimAgentAnnualGoal,
  claimCaptainRosterGoal,
  computeTeamMercatoNeeds,
  computeTeamValuationSummary,
  counterLoanBuyOption,
  ensureOrgBudget,
  executeBuyoutOr2TeamTrade,
  execute3TeamTrade,
  fillPlayerRosterEmergency,
  findCompatibleThirdTeam,
  getAgentAnnualGoal,
  getAgentMercatoPerks,
  getCaptainRosterGoalProgress,
  getDeadlineDayStatus,
  getEraProspects,
  getLoanRecallFee,
  getTeamCapSnapshot,
  isPlayerRosterIncomplete,
  loanPlayerOut,
  recallLoanEarly,
  renegotiatePlayerContract,
  resolveBiddingWar,
  resolveLoanBuyOption,
  resolveMercatoDrama,
  resolvePendingMercatoProposal,
  scoutPlayerReport,
  signFreeAgent,
  type BuyoutDealType
} from "../../engine/mercatoEngine";
import { TeamLogo } from "../TeamLogo";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

function getCoachEval(trust: number): { label: string; tagClass: string; barColor: string } {
  if (trust >= 65) {
    return { label: "🟢 Satisfait", tagClass: "tag-ok", barColor: "#22c55e" };
  }
  if (trust >= 38) {
    return { label: "🟡 Sous pression", tagClass: "tag-gold", barColor: "#f59e0b" };
  }
  return { label: "🔴 Menacé de banc/kick", tagClass: "tag-ko", barColor: "#ef4444" };
}

function formatDuration(months: number): string {
  const safe = Math.max(0, Math.round(months));
  const y = Math.floor(safe / 12);
  const m = safe % 12;
  if (y > 0 && m > 0) return `${y} an${y > 1 ? "s" : ""} ${m} mois`;
  if (y > 0) return `${y} an${y > 1 ? "s" : ""}`;
  return `${m} mois`;
}

export function ContractsTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const careerRating = getCareerRating(state);
  const playerStars = Math.max(
    getPlayerStars(careerRating, false),
    getPlayerStars(state.elo, true)
  );
  const marketValue = getMarketValueByStars(playerStars);
  const hype = calcPlayerHype(state);
  const contract = state.contract;
  const persNeg = state.negotiationResults ?? {};
  const negTried: Record<string, boolean> = Object.fromEntries(Object.keys(persNeg).map((k) => [k, true]));
  const negBonus: Record<string, number> = Object.fromEntries(Object.entries(persNeg).map(([k, v]) => [k, v === "won" ? 1.15 : 1]));

  const handleNegotiate = (team: TeamDef) => {
    if (persNeg[team.name]) return;
    const agentNegBonus = AGENT_TIERS.find((a) => a.tier === (state.agentTier ?? 0))?.negBonusPct ?? 0;
    const chance = clamp(Math.round(35 + hype * 0.4 + state.stats.rep * 0.25 + (careerRating - 1.0) * 35 + agentNegBonus), 25, 92);
    const ok = Math.random() * 100 < chance;
    const nextNeg: Record<string, "won" | "lost"> = { ...persNeg, [team.name]: ok ? "won" : "lost" };
    if (ok) {
      notify(`💼 Négociation réussie avec ${team.name} ! (+15% salaire)`);
      onUpdate({ ...state, negotiationResults: nextNeg });
    } else {
      notify(`❌ ${team.name} refuse d'augmenter l'offre (-2 Rép).`);
      onUpdate({ ...state, negotiationResults: nextNeg, stats: { ...state.stats, rep: clamp(state.stats.rep - 2) } });
    }
  };

  const applyEngineAction = (res: { ok: boolean; next: PlayerState; msg: string }) => {
    if (!res.ok) {
      notify(res.msg);
      return;
    }
    onUpdate(res.next, res.msg);
    notify(res.msg);
  };

  const handleTeamBuilding = () => {
    if (!contract) return;
    if (state.ap < 1) {
      notify("AP insuffisant (-1 AP requis) !");
      return;
    }
    const updatedMates = contract.teammates.map((m) => ({
      ...m,
      affinity: clamp(m.affinity + rand(5, 9), 0, 100)
    }));
    const nextState: PlayerState = {
      ...state,
      ap: state.ap - 1,
      tiltLevel: clamp(state.tiltLevel - 12, 0, 100),
      stats: {
        ...state.stats,
        mental: clamp(state.stats.mental + 2, 0, 100)
      },
      contract: {
        ...contract,
        trust: clamp(contract.trust + 3, 0, 100),
        teammates: updatedMates
      }
    };
    const newChem = computeTeamChemistryV2(nextState).score;
    onUpdate(
      nextState,
      `🤝 Team building avec ${contract.teamName} : Chimie ${newChem}%, Tilt -12, Confiance +3%.`
    );
    notify(`Team building réussi ! Chimie d'équipe : ${newChem}%`);
  };

  const handleTradeRequest = () => {
    if (!contract) return;
    if (contract.monthsPlayed < 12) {
      notify("Transfert verrouillé pendant l'An 1 (12 mois minimum).");
      return;
    }
    const leftTeam = contract.teamName;
    onUpdate(
      {
        ...state,
        contract: null,
        stats: {
          ...state.stats,
          rep: clamp(state.stats.rep - 3, 0, 100)
        }
      },
      `🔄 Demande de transfert acceptée : tu quittes ${leftTeam} pour l'Agence Libre (-3 Rep).`
    );
    notify(`Tu es désormais Agent Libre (-3 Rep).`);
  };

  const handleSign = (team: TeamDef) => {
    const rules = TIER_CONTRACT_RULES[team.tier];
    const [minSal, maxSal] = getEraScaledSalaryRange(rules.salaryRange, state.year);
    const starFactor = (playerStars - 1) / 4;
    const baseSalary = Math.round(minSal + (maxSal - minSal) * starFactor * 0.75 + rand(0, Math.round((maxSal - minSal) * 0.25)));
    const salary = Math.min(maxSal, Math.max(minSal, baseSalary));
    const yearsTotal = rand(rules.minYears, rules.maxYears);
    const isTop5 = team.rank <= 5;

    const eraProsInTeam = PRO_PLAYERS.filter(
      (p) => isRealHltvPro(p) && p.team === team.name && state.year >= p.eraStart && state.year <= p.eraEnd
    );
    const replacedTeamPro =
      eraProsInTeam.find((p) => p.role === state.role) ??
      eraProsInTeam.sort((a, b) => b.baseRating - a.baseRating)[0];

    const fallbackRival = pickRivalPro(state.year);
    const rival = replacedTeamPro ?? fallbackRival;
    const rivalName = rival?.name ?? "Rival";
    const rivalStars = getPlayerStars(rival?.baseRating ?? 1.05, false);
    const isReplacing5Star = rivalStars >= 5;

    const newContract: Contract = {
      teamName: team.name,
      tier: team.tier,
      country: team.country,
      salary: Math.round(salary * (negBonus[team.name] ?? 1)),
      yearsTotal,
      monthsLeft: yearsTotal * 12,
      monthsPlayed: 0,
      matchesInTeam: 0,
      trust: 68,
      benched: false,
      isTop5,
      minRating: isTop5 ? 1.16 : rules.minRating,
      minMatches: rules.minMatches,
      minPrac: rules.minPrac,
      minChemistry: isTop5 ? 70 : rules.minChemistry,
      majorsAtSign: state.majorsWon,
      buyoutClause: computeBuyoutClause(salary, yearsTotal * 12, team.tier),
      negotiated: persNeg[team.name] === "won",
      agentCutPct: AGENT_TIERS.find((a) => a.tier === (state.agentTier ?? 0))?.cutPct,
      replaced5Star: isReplacing5Star
        ? {
            name: rivalName,
            stars: rivalStars,
            majorsAtSign: state.majorsWon,
            mvpsAtSign: state.mvps
          }
        : undefined,
      teammates: (() => {
        const real = getTeamRosterForYear(team.name, state.year);
        if (!real || real.length < 4) return generateTeammates(false);
        return real
          .filter((p) => p.name !== rivalName)
          .slice(0, 4)
          .map((p, i) => ({
            id: `real_${team.short}_${i}_${p.name.toLowerCase()}`,
            name: p.name,
            flag: p.flag,
            role: p.role,
            age: rand(19, 28),
            affinity: rand(56, 78),
            rating: p.rating
          }));
      })()
    };

    const dmText = isReplacing5Star
      ? `T'as vraiment cru pouvoir prendre ma place chez ${team.name} ? Les fans vont vite réclamer mon retour. On se revoit sur le serveur.`
      : `Bien joué pour la signature chez ${team.name}... Profite bien tant que ça dure, je compte bien te fumer au prochain tournoi.`;

    const nextMetPros = { ...(state.metPros ?? {}) };
    const realTeamForMet = getTeamRosterForYear(team.name, state.year) ?? [];
    for (const rp of realTeamForMet) {
      const def = PRO_PLAYERS.find((p) => p.name.toLowerCase() === rp.name.toLowerCase());
      if (def && !nextMetPros[def.id]) {
        nextMetPros[def.id] = { metAt: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`, source: "prac" };
      }
    }
    const newDM: RivalDM = {
      id: `dm_${Date.now()}_${rand(100, 999)}`,
      name: rivalName,
      teamName: team.name,
      stars: rivalStars,
      text: dmText,
      resolved: false
    };

    const otherTeams = getEraTeams(state.year).filter((t) => t.name !== team.name);
    const relocatedTo = replacedTeamPro
      ? (otherTeams[rand(0, Math.min(11, otherTeams.length - 1))]?.name ?? "Free Agent")
      : null;
    const nextDisplacedPros: Record<string, string> = { ...(state.displacedPros ?? {}) };
    let nextWorld = ensureWorldState(state.worldState, state.year, state.month);
    if (replacedTeamPro && relocatedTo) {
      const swapped = applyMercatoTransfer(nextWorld, replacedTeamPro.name, team.name, relocatedTo);
      nextWorld = swapped.world;
      if (swapped.swappedOut !== null) {
        nextDisplacedPros[replacedTeamPro.name] = relocatedTo;
      }
    }

    const isBetrayal = Boolean(state.ownTeam && state.ownTeam.name !== team.name);
    if (isBetrayal && !window.confirm(`Trahir ton équipe [${state.ownTeam!.tag}] ${state.ownTeam!.name} pour signer chez ${team.name} ? (-20 Loyauté, rivalité Nemesis)`)) {
      return;
    }
    const nextBetrayedTeams = syncBetrayedTeamsProgression(
      isBetrayal
        ? [
            ...(state.betrayedTeams ?? []),
            {
              name: state.ownTeam!.name,
              tag: state.ownTeam!.tag,
              tier: (state.ownTeam!.tier > 0 ? state.ownTeam!.tier : 3) as 3 | 2 | 1,
              rage: 55,
              betrayedAt: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`,
              members: state.ownTeam!.members.map((m) => m.name)
            }
          ]
        : (state.betrayedTeams ?? []),
      team.tier,
      state.majorsWon
    );
    const betrayalDm = isBetrayal ? buildBetrayalDM(state.ownTeam!, team.name) : null;
    const baseSigned: PlayerState = {
      ...state,
      academy: null,
      ownTeam: isBetrayal ? null : state.ownTeam,
      franchiseTeam: state.franchiseTeam === team.name ? state.franchiseTeam : undefined,
      contract: newContract,
      metPros: nextMetPros,
      worldState: nextWorld,
      displacedPros: nextDisplacedPros,
      betrayedTeams: nextBetrayedTeams,
      loyaltyScore: isBetrayal ? clamp((state.loyaltyScore ?? 100) - 20, 0, 100) : (state.loyaltyScore ?? 100),
      rivalDMs: betrayalDm ? [betrayalDm, newDM, ...state.rivalDMs] : [newDM, ...state.rivalDMs]
    };
    const lockRes = applyRosterLockOnTransfer(baseSigned);

    onUpdate(
      lockRes.next,
      `✍️ Signature chez ${team.name} (Tier ${team.tier}) : ${formatMoney(salary)}/mois pour ${yearsTotal} an${yearsTotal > 1 ? "s" : ""}${
        isBetrayal ? ` — TRAHISON de ${state.ownTeam!.name} (-20 Loyauté, rivalité Nemesis activée !)` : ""
      }${
        replacedTeamPro && relocatedTo
          ? ` — Effet papillon : ${replacedTeamPro.name} rejoint ${relocatedTo} !`
          : isReplacing5Star
            ? ` — Tu remplaces la légende ${rivalName} (${formatStars(rivalStars)}) !`
            : ""
      }${lockRes.log ? ` • ${lockRes.log}` : ""}`
    );
    notify(
      isReplacing5Star
        ? `Signé chez ${team.name} ! DM furieux de ${rivalName} (${formatStars(rivalStars)}) reçu.`
        : `Signé chez ${team.name} ! DM de rivalité de ${rivalName} reçu.`
    );
  };

  const currentMonthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const attitudeScore = state.attitudeScore ?? 78;
  const lockerWarnings = state.lockerWarnings ?? 0;
  const cohesionUsedThisMonth = state.lastChemistryActionMonthKey === currentMonthKey;
  const bootcampActiveThisMonth = state.teamBootcampBuff?.expiresMonthKey === currentMonthKey;
  const chemV2 = contract ? computeTeamChemistryV2(state) : null;
  const chemistry = chemV2 ? chemV2.score : 0;
  const evalInfo = contract ? getCoachEval(contract.trust) : null;

  const [mercatoTarget, setMercatoTarget] = useState<string>("");
  const [mercatoSellIds, setMercatoSellIds] = useState<string[]>([]);
  const [mercatoCashOffer, setMercatoCashOffer] = useState<number>(0);
  const [mercatoDealType, setMercatoDealType] = useState<BuyoutDealType>("full");
  const [mercatoSellOnPct, setMercatoSellOnPct] = useState<10 | 15 | 25>(15);
  const [freeAgentReplaceId, setFreeAgentReplaceId] = useState<string>("");
  const [loanMateName, setLoanMateName] = useState<string>("");
  const [loanDestTeam, setLoanDestTeam] = useState<string>("");
  const [loanWithBuyOpt, setLoanWithBuyOpt] = useState<boolean>(false);
  const [loanSaleSellOnPct, setLoanSaleSellOnPct] = useState<10 | 15 | 25>(10);
  const [mercatoThirdTeam, setMercatoThirdTeam] = useState<string>("");
  const [showThirdTeam, setShowThirdTeam] = useState<boolean>(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
      {/* Valeur Marchande & Étoiles */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{ marginBottom: 4 }}>{tr(lang, "Contrats & Marché des Transferts")}</h2>
            <div className="muted">
              {pickLang(lang, { fr: "Rating carrière :", en: "Career rating:", es: "Rating de carrera:", pt: "Rating de carreira:", ru: "Рейтинг карьеры:" })} <strong>{careerRating.toFixed(2)}</strong> • ELO : <strong>{state.elo}</strong> • Hype : <strong>{hype}%</strong>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="tag tag-gold" style={{ fontSize: 13 }}>
              {(() => {
                const sp = splitStars(playerStars);
                return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
              })()} ({playerStars}★)
            </span>
            <span className="tag tag-ok" style={{ fontSize: 13 }}>
              {pickLang(lang, { fr: "Valeur :", en: "Value:", es: "Valor:", pt: "Valor:", ru: "Цена:" })} {formatMoney(marketValue)}
            </span>
            <span
              className={`tag ${attitudeScore >= 70 ? "tag-ok" : attitudeScore < 48 ? "tag-ko" : "tag-gold"}`}
              style={{ fontSize: 12 }}
            >
              Attitude {attitudeScore}%
            </span>
            {state.captainRank && <span className="tag tag-gold">🎖️ Capitaine</span>}
            {state.benchReason === "behavior" && (
              <span className="tag tag-ko">⚠️ Bench comportemental</span>
            )}
            {lockerWarnings > 0 && (
              <span className="tag tag-ko">
                🚨 {lockerWarnings} avertissement{lockerWarnings > 1 ? "s" : ""} vestiaire
              </span>
            )}
          </div>
        </div>
      </div>

      {/* LOT GR — Bandeau Deadline Day + cibles Cap Crunch */}
      {(() => {
        const dd = getDeadlineDayStatus(state);
        if (!dd.active) return null;
        const market = buildProMarketProfile(state);
        const crunchClubs = getEraTeams(state.year)
          .filter((t) => t.name !== state.contract?.teamName)
          .map((t) => ({ name: t.name, snap: getTeamCapSnapshot(state, t.name, market) }))
          .filter((x) => x.snap.capStatus === "crunch")
          .slice(0, 3);
        return (
          <div className="card" style={{ borderLeft: "3px solid #ef4444", background: "rgba(239,68,68,0.08)", minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
              <strong style={{ fontSize: 13 }}>
                {pickLang(lang, {
                  fr: `⏰ DEADLINE DAY — J-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  en: `⏰ DEADLINE DAY — D-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  es: `⏰ DEADLINE DAY — D-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  pt: `⏰ DEADLINE DAY — D-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  ru: `⏰ ДЕДЛАЙН — Д-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  de: `⏰ DEADLINE DAY — T-${dd.daysLeft} (${dd.majorName ?? "Major"})`
                })}
              </strong>
              <span className="tag tag-ko">LIVE</span>
            </div>
            {crunchClubs.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6, fontSize: 11.5 }}>
                <span className="muted">💸 {pickLang(lang, { fr: "Cap Crunch :", en: "Cap Crunch:", es: "Cap Crunch:", pt: "Cap Crunch:", ru: "Кризис кэпа:", de: "Cap Crunch:" })}</span>
                {crunchClubs.map((c) => (
                  <span key={c.name} className="tag tag-gold">{c.name} ({c.snap.capUsagePct}%)</span>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* LOT GU — Enchère concurrente IA en Deadline Day */}
      {state.pendingBiddingWar && (
        <div className="card" style={{ borderLeft: "3px solid var(--gold, #f59e0b)", background: "rgba(245,158,11,0.09)", minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, overflowWrap: "anywhere" }}>
            {pickLang(lang, {
              fr: `⚔️ ENCHÈRE : ${state.pendingBiddingWar.rivalTeam} surenchérit (+${state.pendingBiddingWar.boostPct}%) sur ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash)})`,
              en: `⚔️ BIDDING WAR: ${state.pendingBiddingWar.rivalTeam} bids (+${state.pendingBiddingWar.boostPct}%) for ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash)})`,
              es: `⚔️ PUJA: ${state.pendingBiddingWar.rivalTeam} sube (+${state.pendingBiddingWar.boostPct}%) por ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash)})`,
              pt: `⚔️ LEILÃO: ${state.pendingBiddingWar.rivalTeam} sobe (+${state.pendingBiddingWar.boostPct}%) por ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash)})`,
              ru: `⚔️ ТОРГИ: ${state.pendingBiddingWar.rivalTeam} перебивает (+${state.pendingBiddingWar.boostPct}%) за ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash)})`,
              de: `⚔️ BIETERGEFECHT: ${state.pendingBiddingWar.rivalTeam} bietet (+${state.pendingBiddingWar.boostPct}%) für ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash)})`
            })}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => applyEngineAction(resolveBiddingWar(state, "match"))}>
              {pickLang(lang, { fr: "🤝 Matcher", en: "🤝 Match", es: "🤝 Igualar", pt: "🤝 Igualar", ru: "🤝 Повторить", de: "🤝 Gleichziehen" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveBiddingWar(state, "overpay"))}>
              {pickLang(lang, { fr: "🔥 Surenchérir (+12%)", en: "🔥 Overpay (+12%)", es: "🔥 Sobrepuja (+12%)", pt: "🔥 Cobrir (+12%)", ru: "🔥 Перебить (+12%)", de: "🔥 Überbieten (+12%)" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveBiddingWar(state, "walk_away"))}>
              {pickLang(lang, { fr: "🚪 Laisser filer", en: "🚪 Walk away", es: "🚪 Dejar ir", pt: "🚪 Desistir", ru: "🚪 Отпустить", de: "🚪 Aussteigen" })}
            </button>
          </div>
        </div>
      )}

      {/* LOT DD — Voie de Rédemption (après kick comportemental) */}
      {state.redemptionRequired && (
        <div className="card" style={{ borderLeft: "3px solid var(--gold, #f59e0b)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 style={{ margin: "0 0 4px" }}>🕊️ Voie de Rédemption</h3>
              <div className="muted" style={{ overflowWrap: "anywhere" }}>
                Un kick comportemental bloque ta réputation auprès des rosters pros. Publie des excuses publiques sincères pour rouvrir ton retour (-1 AP).
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%" }}
              disabled={state.ap < 1}
              onClick={() => applyEngineAction(performPublicRedemption(state))}
            >
              🕊️ Excuses publiques (-1 AP)
            </button>
          </div>
        </div>
      )}

      {/* LOT DU — Proposition IA entrante (visible même sans brassard) */}
      {state.pendingMercatoProposal && (() => {
        const prop = state.pendingMercatoProposal;
        return (
          <div className="card" style={{ borderLeft: "3px solid var(--gold, #f59e0b)", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                <strong style={{ fontSize: 13.5, overflowWrap: "anywhere" }}>📨 Proposition Mercato IA</strong>
                <span className="tag tag-gold">{prop.mode === "3team" ? "3 Équipes" : "2 Équipes"}</span>
              </div>
              <div style={{ fontSize: 12.5, overflowWrap: "anywhere" }}>{prop.summary}</div>
              <div className="muted" style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>{prop.reason}</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", maxWidth: "100%", boxSizing: "border-box" }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                  onClick={() => applyEngineAction(resolvePendingMercatoProposal(state, "accept"))}
                >
                  ✅ Accepter
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                  onClick={() => applyEngineAction(resolvePendingMercatoProposal(state, "counter"))}
                >
                  💰 Contre-offrir (+80k)
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                  onClick={() => applyEngineAction(resolvePendingMercatoProposal(state, "decline"))}
                >
                  ❌ Refuser
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Contrat Actuel */}
      {contract ? (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
              <TeamLogo teamName={contract.teamName} size={36} year={state.year} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0 }}>{contract.country} {contract.teamName}</h3>
                  <span className="tag">Tier {contract.tier}</span>
                  {contract.isTop5 && <span className="tag tag-gold">TOP 5 MONDIAL</span>}
                  {state.franchiseTeam === contract.teamName && <span className="tag tag-ok">⭐ FRANCHISE</span>}
                  {state.captainRank && <span className="tag tag-gold">🎖️ Capitaine</span>}
                  {contract.mvpBonus && <span className="tag tag-gold">⭐ Prime MVP (+${contract.mvpBonus})</span>}
                  {contract.antiPoach && <span className="tag tag-ok">🛡️ Clause Anti-Poach</span>}
                  {contract.tier === 1 && (state.standInChampionCount ?? 0) > 0 && (
                    <span className="tag tag-gold">🦸 {state.standInChampionCount}× Stand-in Champion</span>
                  )}
                  {contract.benched && <span className="tag tag-ko">BANC</span>}
                  {state.benchReason === "behavior" && (
                    <span className="tag tag-ko">⚠️ Bench comportemental</span>
                  )}
                  {(() => {
                    const rival = getDerbyRivalForTeam(contract.teamName, state.year);
                    return rival ? <span className="tag tag-gold">⚔️ Rival Classico : {rival}</span> : null;
                  })()}
                  {(() => {
                    const lk = getMajorRosterLockStatus(state.year, state.month);
                    return lk.locked ? (
                      <span className="tag tag-ko" title={`Transfert tardif avant ${lk.upcomingMajorName} = perte slot direct (RMR requis)`}>
                        ⚠️ Roster Lock ({lk.upcomingMajorName})
                      </span>
                    ) : null;
                  })()}
                </div>
                <div className="muted" style={{ overflowWrap: "anywhere" }}>
                  Salaire : <strong>{formatMoney(contract.salary)}/mois</strong> • Restant : <strong>{formatDuration(contract.monthsLeft)}</strong> ({contract.yearsTotal} an{contract.yearsTotal > 1 ? "s" : ""}) • Joué : <strong>{contract.monthsPlayed} mois</strong>
                </div>
              </div>
            </div>
            {evalInfo && (
              <span className={`tag ${evalInfo.tagClass}`} style={{ fontSize: 12 }}>
                Coach : {evalInfo.label}
              </span>
            )}
          </div>

          {lockerWarnings > 0 && (
            <div className="schedule-box" style={{ borderLeft: "3px solid var(--red)", marginBottom: 12 }}>
              <strong style={{ color: "var(--red)" }}>
                🚨 Alerte Vestiaire ({lockerWarnings} avertissement{lockerWarnings > 1 ? "s" : ""})
              </strong>
              <div className="muted" style={{ marginTop: 2 }}>
                Attitude actuelle : <strong>{attitudeScore}%</strong>. Un nouvel écart peut déclencher un bench comportemental ou une rupture de contrat, même avec un gros rating.
              </div>
            </div>
          )}

          {/* Barre de confiance GM/Coach */}
          {evalInfo && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                <span>Confiance GM / Coach</span>
                <strong>{contract.trust}%</strong>
              </div>
              <div style={{ width: "100%", height: 10, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${clamp(contract.trust, 0, 100)}%`,
                    height: "100%",
                    background: evalInfo.barColor,
                    transition: "width 0.25s ease"
                  }}
                />
              </div>
            </div>
          )}

          {/* Objectifs de saison */}
          <div className="schedule-box" style={{ marginBottom: 12 }}>
            <strong style={{ display: "block", marginBottom: 8 }}>🎯 Objectifs de saison</strong>
            <div className="grid-auto" style={{ gap: 8 }}>
              <div className="muted">
                {careerRating >= contract.minRating ? "✅" : "⬜"} Rating ≥ <strong>{contract.minRating.toFixed(2)}</strong>{" "}
                <span className="tag">{careerRating.toFixed(2)}</span>
              </div>
              <div className="muted">
                {contract.matchesInTeam >= contract.minMatches ? "✅" : "⬜"} Matchs ≥ <strong>{contract.minMatches}</strong>{" "}
                <span className="tag">{contract.matchesInTeam}/{contract.minMatches}</span>
              </div>
              <div className="muted">
                {state.pracLevel >= contract.minPrac ? "✅" : "⬜"} PRAC ≥ <strong>{contract.minPrac}</strong>{" "}
                <span className="tag">{state.pracLevel}/{contract.minPrac}</span>
              </div>
              <div className="muted">
                {chemistry >= contract.minChemistry ? "✅" : "⬜"} Chimie ≥ <strong>{contract.minChemistry}%</strong>{" "}
                <span className="tag">{chemistry}%</span>
              </div>
            </div>
          </div>

          {/* Box Top 5 Mondial */}
          {contract.isTop5 && (() => {
            const majorsInTeam = Math.max(0, state.majorsWon - contract.majorsAtSign);
            const okMajors = majorsInTeam >= 2;
            const okRating = careerRating >= 1.16;
            const okChem = chemistry >= 70;
            return (
              <div className="schedule-box" style={{ borderLeftColor: "var(--gold, #f59e0b)", marginBottom: 12 }}>
                <strong style={{ display: "block", marginBottom: 6 }}>🏆 Objectif Top 5 Mondial</strong>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
                  <span>{okMajors ? "✅" : "⬜"} <strong>2 Majors en 2 ans</strong> ({majorsInTeam}/2)</span>
                  <span>{okRating ? "✅" : "⬜"} Rating ≥ <strong>1.16</strong> ({careerRating.toFixed(2)})</span>
                  <span>{okChem ? "✅" : "⬜"} Chimie ≥ <strong>70%</strong> ({chemistry}%)</span>
                </div>
              </div>
            );
          })()}

          {/* Box Remplacement 5★ / Quête GOAT de la Team */}
          {contract.replaced5Star && (() => {
            const rep = contract.replaced5Star;
            const majorsSince = state.majorsWon - rep.majorsAtSign;
            const mvpsSince = state.mvps - rep.mvpsAtSign;
            const y1Done = majorsSince >= 1 && mvpsSince >= 1;
            const goatDone = majorsSince >= 2 && mvpsSince >= 3 && state.sTierWins >= 4;

            return !y1Done ? (
              <div className="schedule-box" style={{ borderLeftColor: "var(--red, #ef4444)", marginBottom: 12 }}>
                <strong style={{ display: "block", marginBottom: 6 }}>
                  🔥 An 1 obligatoire — Tu remplaces {rep.name} (
                  {(() => {
                    const sp = splitStars(rep.stars);
                    return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                  })()})
                </strong>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
                  <span>{majorsSince >= 1 ? "✅" : "⬜"} <strong>1 Major</strong> ({majorsSince}/1)</span>
                  <span>{mvpsSince >= 1 ? "✅" : "⬜"} <strong>1 MVP</strong> ({mvpsSince}/1)</span>
                </div>
              </div>
            ) : (
              <div className="schedule-box" style={{ borderLeftColor: "#a855f7", marginBottom: 12 }}>
                <strong style={{ display: "block", marginBottom: 6 }}>
                  👑 Quête « GOAT de la Team » {goatDone ? "— ACCOMPLIE !" : `(Successeur de ${rep.name})`}
                </strong>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
                  <span>{majorsSince >= 2 ? "✅" : "⬜"} <strong>2+ Majors</strong> ({majorsSince}/2)</span>
                  <span>{mvpsSince >= 3 ? "✅" : "⬜"} <strong>3+ MVPs</strong> ({mvpsSince}/3)</span>
                  <span>{state.sTierWins >= 4 ? "✅" : "⬜"} <strong>Intel Grand Slam (4 S-Tier)</strong> ({state.sTierWins}/4)</span>
                </div>
              </div>
            );
          })()}

          {/* LOT DC — Team Chemistry 2.0 */}
          {chemV2 && (
            <div className="schedule-box" style={{ marginBottom: 12, borderLeft: `3px solid ${chemV2.statusColor}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <strong>🧪 Team Chemistry 2.0</strong>
                  <span className="tag" style={{ borderColor: chemV2.statusColor, color: chemV2.statusColor }}>
                    {translateChemistryStatus(chemV2.statusLabel, lang)}
                  </span>
                  {bootcampActiveThisMonth && (
                    <span className="tag tag-ok">🏕️ Mini-Bootcamp (+{state.teamBootcampBuff?.bonusPct ?? 4}%)</span>
                  )}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 15, color: chemV2.statusColor }}>{chemV2.score}%</strong>
                  {(chemV2.matchBonusPct !== 0 || chemV2.tiltShieldPct !== 0) && (
                    <span className={`tag ${chemV2.matchBonusPct >= 0 ? "tag-ok" : "tag-ko"}`}>
                      Match {chemV2.matchBonusPct >= 0 ? `+${chemV2.matchBonusPct}` : chemV2.matchBonusPct}% • Anti-Tilt {chemV2.tiltShieldPct >= 0 ? `+${chemV2.tiltShieldPct}` : chemV2.tiltShieldPct}%
                    </span>
                  )}
                </div>
              </div>

              <div className="stat-bar" style={{ marginBottom: 10 }}>
                <div className="stat-fill" style={{ width: `${chemV2.score}%`, background: chemV2.statusColor }} />
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                <span className="tag">Affinité base {chemV2.breakdown.baseAffinity}%</span>
                <span className="tag tag-ok">+{chemV2.breakdown.roleSynergyBonus}% Synergie rôles</span>
                <span className="tag tag-ok">+{chemV2.breakdown.tenureBonus}% Ancienneté</span>
                {chemV2.breakdown.honeymoonBonus > 0 && (
                  <span className="tag tag-gold">+{chemV2.breakdown.honeymoonBonus}% Honeymoon</span>
                )}
                <span className={`tag ${chemV2.breakdown.barrierPenalty < 0 ? "tag-ko" : ""}`}>
                  {chemV2.breakdown.barrierPenalty}% Barrière langue
                </span>
              </div>

              {chemV2.pairs.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div className="muted" style={{ fontSize: 11.5, marginBottom: 6 }}>Matrice des binômes</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))", gap: 6 }}>
                    {chemV2.pairs.map((pair, idx) => {
                      const statusTag =
                        pair.status === "sync"
                          ? { label: "Synchro", cls: "tag-ok" }
                          : pair.status === "tension"
                            ? { label: "Tension", cls: "tag-ko" }
                            : { label: "Neutre", cls: "" };
                      return (
                        <div key={`${pair.pairLabel}-${idx}`} className="row" style={{ padding: "6px 9px" }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 600, overflowWrap: "anywhere" }}>{pair.pairLabel}</div>
                            <div className="muted" style={{ fontSize: 11 }}>{pair.linkTitle}</div>
                          </div>
                          <span className={`tag ${statusTag.cls}`}>{statusTag.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(() => {
                const dinnerCost = contract.tier === 1 ? 0 : 150;
                const bootcampCost = contract.tier === 1 ? 150 : 300;
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div className="muted" style={{ fontSize: 11.5 }}>
                      Actions cohésion (1×/mois){cohesionUsedThisMonth ? " — ✓ Effectuée ce mois" : ""}
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ whiteSpace: "normal", maxWidth: "100%" }}
                        disabled={cohesionUsedThisMonth || state.ap < 1}
                        onClick={() => applyEngineAction(runTeamCohesionAction(state, "dinner"))}
                      >
                        🍽️ Dîner Équipe (-1 AP{dinnerCost > 0 ? ` • ${dinnerCost}$` : ""})
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ whiteSpace: "normal", maxWidth: "100%" }}
                        disabled={cohesionUsedThisMonth || state.ap < 1}
                        onClick={() => applyEngineAction(runTeamCohesionAction(state, "vod_5stack"))}
                      >
                        🎥 VOD Review 5-Stack (-1 AP)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ whiteSpace: "normal", maxWidth: "100%" }}
                        disabled={cohesionUsedThisMonth || state.ap < 1}
                        onClick={() => applyEngineAction(runTeamCohesionAction(state, "ego_mediation"))}
                      >
                        ⚖️ Médiation d&apos;Ego (-1 AP)
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ whiteSpace: "normal", maxWidth: "100%" }}
                        disabled={bootcampActiveThisMonth || state.ap < 2}
                        onClick={() => applyEngineAction(startPreMajorBootcamp(state))}
                      >
                        {bootcampActiveThisMonth
                          ? "✓ Mini-Bootcamp Actif"
                          : `🏕️ Mini-Bootcamp 3 Jours (-2 AP • ${bootcampCost}$)`}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Actions Contrat */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="btn btn-primary btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%" }}
              disabled={state.ap < 1}
              onClick={handleTeamBuilding}
            >
              🤝 Team building (-1 AP)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%" }}
              disabled={contract.monthsLeft > 6}
              onClick={() => applyEngineAction(triggerEarlyContractExtension(state))}
              title="Prolonger +12 mois (+15% salaire) quand ≤ 6 mois restants"
            >
              ✍️ Prolonger +12m (+15%)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%" }}
              disabled={state.franchiseTeam === contract.teamName}
              onClick={() => applyEngineAction(claimFranchisePlayerClause(state))}
              title="Nécessite Rating ≥ 1.12, 5+ matchs & Suspicion < 20%"
            >
              {state.franchiseTeam === contract.teamName ? "⭐ Franchise Player Actif" : "⭐ Clause Franchise (+$2,500)"}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%" }}
              disabled={Boolean(contract.mvpBonus) || contract.benched}
              onClick={() => applyEngineAction(negotiateContractExtraClause(state, "mvp_bonus"))}
              title="Requiert 35+ Rép ou 1.06+ Rating"
            >
              {contract.mvpBonus ? `✓ Prime MVP (+$${contract.mvpBonus})` : "⭐ Clause Prime MVP"}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%" }}
              disabled={Boolean(contract.antiPoach) || contract.benched}
              onClick={() => applyEngineAction(negotiateContractExtraClause(state, "anti_poach"))}
              title="Requiert 35+ Rép ou 1.06+ Rating (+8% salaire & buyout +35%)"
            >
              {contract.antiPoach ? "✓ Clause Anti-Poach Active" : "🛡️ Clause Anti-Poach"}
            </button>
            <button
              className="btn btn-danger btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%" }}
              disabled={contract.monthsPlayed < 12}
              onClick={handleTradeRequest}
              title={contract.monthsPlayed < 12 ? "Verrouillé pendant l'An 1 (< 12 mois)" : "Demander un transfert (-3 Rep)"}
            >
              {contract.monthsPlayed < 12
                ? `🔒 Transfert verrouillé (${contract.monthsPlayed}/12 mois)`
                : "🔄 Demander un transfert (Trade)"}
            </button>
            {contract.monthsPlayed >= 12 && !contract.benched && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ whiteSpace: "normal", maxWidth: "100%" }}
                disabled={state.loyaltyBonusYear === state.year}
                onClick={() => applyEngineAction(claimAnnualLoyaltyBonus(state))}
              >
                {state.loyaltyBonusYear === state.year ? "✓ Bonus Fidélité perçu" : "🏅 Bonus Fidélité Annuel"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="muted">
            Tu es actuellement <strong>Agent Libre</strong>. Choisis une offre ci-dessous pour signer un contrat pro et lancer ta carrière en équipe !
          </div>
        </div>
      )}

      {/* LOT DN — Bureau du Capitaine */}
      {contract && state.captainRank && (() => {
        const qKey = getCaptainQuarterKey(state.year, state.month);
        const onCooldown = state.lastCaptainMoveKey === qKey;
        const moveBlocked = onCooldown || contract.benched || Boolean(state.banType || state.ended);
        const currentCoach = state.teamCoachName ?? "Coach Titulaire";
        const nemesisList = state.nemesisNames ?? [];
        return (
          <div className="card" style={{ borderLeft: "3px solid var(--gold, #f59e0b)", minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0 }}>🎖️ Bureau du Capitaine</h3>
                <div className="muted" style={{ fontSize: 12, overflowWrap: "anywhere" }}>
                  Coach actuel : <strong>{currentCoach}</strong> • Cooldown trimestriel : <strong>{qKey}</strong>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <span className={`tag ${onCooldown ? "tag-ko" : "tag-ok"}`}>
                  {onCooldown ? `⏳ Cooldown ${qKey}` : `✅ Action dispo (${qKey})`}
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%" }}
                  disabled={moveBlocked}
                  onClick={() => applyEngineAction(requestCaptainCoachChange(state))}
                >
                  🧠 Changer le Coach
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 8 }}>
              {contract.teammates.map((mate) => {
                const backlashRisk = mate.rating >= 1.12 || mate.affinity >= 70;
                return (
                  <div key={mate.id} className="schedule-box" style={{ marginBottom: 0, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ overflowWrap: "anywhere" }}>{mate.flag} {mate.name}</strong>
                        <div className="muted" style={{ fontSize: 11.5 }}>
                          {mate.role} • {mate.rating.toFixed(2)} R • Affinité {mate.affinity}%
                        </div>
                      </div>
                      {backlashRisk && (
                        <span className="tag tag-ko" style={{ whiteSpace: "normal", maxWidth: "100%" }}>
                          ⚠️ Risque Backlash
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        style={{ whiteSpace: "normal", maxWidth: "100%" }}
                        disabled={moveBlocked}
                        onClick={() => applyEngineAction(executeCaptainRosterMove(state, "kick", mate.id))}
                      >
                        Kick
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ whiteSpace: "normal", maxWidth: "100%" }}
                        disabled={moveBlocked}
                        onClick={() => applyEngineAction(executeCaptainRosterMove(state, "trade", mate.id))}
                      >
                        Trade
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {nemesisList.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <div className="muted" style={{ fontSize: 11.5, marginBottom: 4 }}>Nemesis déclarés</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {nemesisList.map((name) => (
                    <span key={name} className="tag tag-ko" style={{ maxWidth: "100%", overflowWrap: "anywhere" }}>
                      ⚔️ {name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* LOT HA — Objectif mensuel du roster Capitaine */}
            {(() => {
              const rGoal = getCaptainRosterGoalProgress(state);
              const goalDisabled = contract.benched || Boolean(state.banType || state.ended);
              const goalKindLabel = (k: "chem" | "rating" | "matches") =>
                k === "chem"
                  ? pickLang(lang, { fr: "Chimie ≥ 75%", en: "Chem ≥ 75%", es: "Química ≥ 75%", pt: "Química ≥ 75%", ru: "Химия ≥ 75%", de: "Chemie ≥ 75%" })
                  : k === "rating"
                    ? pickLang(lang, { fr: "Rating ≥ 1.12", en: "Rating ≥ 1.12", es: "Rating ≥ 1.12", pt: "Rating ≥ 1.12", ru: "Рейтинг ≥ 1.12", de: "Rating ≥ 1.12" })
                    : pickLang(lang, { fr: "3 matchs joués", en: "3 matches played", es: "3 partidos jugados", pt: "3 jogos feitos", ru: "3 матча сыграно", de: "3 Spiele absolviert" });
              return (
                <div className="schedule-box" style={{ marginTop: 10, marginBottom: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12 }}>
                    <strong>
                      🎯 {pickLang(lang, {
                        fr: "Objectif mensuel du roster",
                        en: "Monthly roster objective",
                        es: "Objetivo mensual del roster",
                        pt: "Objetivo mensal do elenco",
                        ru: "Цель состава на месяц",
                        de: "Monatsziel des Kaders"
                      })} ({rGoal.monthKey})
                    </strong>
                    <span className="muted" style={{ fontSize: 11, display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
                      {rGoal.isExemplaryLeader ? (
                        <span className="tag tag-gold" style={{ fontSize: 10 }}>
                          🎖️ {pickLang(lang, { fr: "Leader Exemplaire (+10%)", en: "Exemplary Leader (+10%)", es: "Líder Ejemplar (+10%)", pt: "Líder Exemplar (+10%)", ru: "Лидер (+10%)", de: "Vorbild-Leader (+10%)" })}
                        </span>
                      ) : (
                        <span className="tag" style={{ fontSize: 10 }}>
                          {rGoal.goalsCompleted}/3 {pickLang(lang, { fr: "validés", en: "done", es: "hechos", pt: "feitos", ru: "готово", de: "erledigt" })}
                        </span>
                      )}
                      <span>
                        +{rGoal.trustBonus} {pickLang(lang, { fr: "Trust", en: "Trust", es: "Trust", pt: "Trust", ru: "Доверие", de: "Vertrauen" })} • +{formatMoney(rGoal.bonusBudget)} {pickLang(lang, { fr: "org", en: "org", es: "club", pt: "org", ru: "орг", de: "Org" })}
                      </span>
                    </span>
                  </div>
                  {!rGoal.active || !rGoal.goal ? (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {(["chem", "rating", "matches"] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          className="btn btn-sm"
                          disabled={goalDisabled}
                          onClick={() => applyEngineAction(activateCaptainRosterGoal(state, k))}
                        >
                          {goalKindLabel(k)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12 }}>
                      <span>
                        <strong>{goalKindLabel(rGoal.goal.kind)}</strong>{" "}
                        <span className="muted">
                          ({rGoal.current} / {rGoal.target}
                          {rGoal.goal.kind !== "matches" && !rGoal.matchesOk
                            ? ` • ${pickLang(lang, { fr: "+1 match req.", en: "+1 match req.", es: "+1 partido req.", pt: "+1 jogo req.", ru: "+1 матч", de: "+1 Spiel nötig" })}`
                            : ""})
                        </span>
                      </span>
                      {rGoal.claimed ? (
                        <span className="tag tag-ok">✓ {pickLang(lang, { fr: "Validé", en: "Claimed", es: "Cobrado", pt: "Resgatado", ru: "Получено", de: "Eingelöst" })}</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={!rGoal.met || goalDisabled}
                          onClick={() => applyEngineAction(claimCaptainRosterGoal(state))}
                        >
                          🎁 {pickLang(lang, { fr: "Valider", en: "Claim", es: "Cobrar", pt: "Resgatar", ru: "Забрать", de: "Einlösen" })}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        );
      })()}

      {/* LOT EB — DEADLINE DAY pré-Major */}
      {(() => {
        const deadline = getDeadlineDayStatus(state);
        if (!deadline.active) return null;
        return (
          <div
            className="card"
            style={{
              padding: "8px 12px",
              borderLeft: "3px solid #f97316",
              background: "rgba(239, 68, 68, 0.12)",
              color: "#fdba74",
              fontSize: 12.5,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 6,
              minWidth: 0,
              maxWidth: "100%",
              boxSizing: "border-box",
              overflowWrap: "anywhere"
            }}
          >
            🚨 DEADLINE DAY pré-Major ({deadline.majorName ?? "Major"}) — Activité IA doublée avant le Roster Lock !
          </div>
        );
      })()}

      {/* LOT DU — Bureau Mercato FM / NBA 2K (Buyout, 2 & 3 Équipes) */}
      {contract && state.captainRank && (() => {
        const market = buildProMarketProfile(state);
        const orgBudget = ensureOrgBudget(state);
        const targets = Object.values(market)
          .filter((p) => p.teamName !== contract.teamName && p.teamName !== "Agent Libre")
          .sort((a, b) => b.buyout - a.buyout);
        const selectedTarget =
          targets.find((p) => p.name === mercatoTarget) ?? targets[0] ?? null;
        const activeSellIds = mercatoSellIds.filter((id) =>
          contract.teammates.some((m) => m.id === id)
        );
        const sellerNeeds = selectedTarget
          ? computeTeamMercatoNeeds(state, selectedTarget.teamName, market)
          : null;
        const thirdTeamOptions = getEraTeams(state.year).filter(
          (t) => t.name !== contract.teamName && t.name !== selectedTarget?.teamName
        );
        const recentHistory = (state.mercatoHistory ?? []).slice(0, 3);
        const trendLabel =
          selectedTarget?.formTrend === "rising"
            ? "📈 rising"
            : selectedTarget?.formTrend === "declining"
              ? "📉 declining"
              : "➖ prime";

        return (
          <div
            className="card"
            style={{
              borderLeft: "3px solid var(--accent, #38bdf8)",
              minWidth: 0,
              maxWidth: "100%",
              boxSizing: "border-box"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 15, overflowWrap: "anywhere" }}>
                🏢 Mercato FM / NBA 2K (Buyout, 2 &amp; 3 Équipes)
              </h3>
              <span className="tag tag-ok" style={{ maxWidth: "100%", boxSizing: "border-box" }}>
                Trésorerie Org : {formatMoney(orgBudget)}
              </span>
            </div>

            {selectedTarget ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                  <label className="muted" style={{ fontSize: 11.5 }}>Joueur cible</label>
                  <select
                    value={selectedTarget.name}
                    onChange={(e) => setMercatoTarget(e.target.value)}
                    style={{
                      width: "100%",
                      maxWidth: "100%",
                      boxSizing: "border-box",
                      padding: "6px 8px",
                      borderRadius: 6,
                      fontSize: 12.5
                    }}
                  >
                    {targets.map((p) => (
                      <option key={`${p.name}-${p.teamName}`} value={p.name}>
                        {`${p.name} (${p.teamName} · ${p.role} · ${p.stars}★ · ${p.contractMonthsLeft}m · Pot ${p.potential.toFixed(2)} · Buyout ${formatMoney(p.buyout)})`}
                      </option>
                    ))}
                  </select>
                </div>

                {sellerNeeds && (
                  <div className="schedule-box" style={{ marginBottom: 0, padding: "8px 10px", boxSizing: "border-box", maxWidth: "100%" }}>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 12 }}>
                      <span style={{ overflowWrap: "anywhere" }}>
                        Besoins <strong>{selectedTarget.teamName}</strong> :{" "}
                        <strong>{sellerNeeds.neededRoles.join(" / ") || "—"}</strong>
                      </span>
                      <span className="tag">{trendLabel}</span>
                      <span className="muted">Déclin : {selectedTarget.declineAge} ans</span>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    Inclure 1 ou 2 coéquipiers dans le package ({activeSellIds.length}/2)
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", maxWidth: "100%", boxSizing: "border-box" }}>
                    {contract.teammates.map((mate) => {
                      const checked = activeSellIds.includes(mate.id);
                      const disabled = !checked && activeSellIds.length >= 2;
                      return (
                        <label
                          key={mate.id}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "5px 8px",
                            borderRadius: 6,
                            border: "1px solid rgba(255,255,255,0.14)",
                            fontSize: 12,
                            cursor: disabled ? "not-allowed" : "pointer",
                            opacity: disabled ? 0.55 : 1,
                            maxWidth: "100%",
                            boxSizing: "border-box"
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => {
                              setMercatoSellIds((prev) => {
                                const cleaned = prev.filter((id) =>
                                  contract.teammates.some((m) => m.id === id)
                                );
                                if (cleaned.includes(mate.id)) {
                                  return cleaned.filter((id) => id !== mate.id);
                                }
                                if (cleaned.length >= 2) return cleaned;
                                return [...cleaned, mate.id];
                              });
                            }}
                          />
                          <span style={{ overflowWrap: "anywhere" }}>
                            {mate.flag} {mate.name} ({mate.role} · {mate.rating.toFixed(2)} R)
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end", maxWidth: "100%", boxSizing: "border-box" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 140, flex: "1 1 160px", maxWidth: "100%", boxSizing: "border-box" }}>
                    <label className="muted" style={{ fontSize: 11.5 }}>
                      {pickLang(lang, { fr: "Cash offert ($)", en: "Cash offer ($)", es: "Oferta en efectivo ($)", pt: "Oferta em dinheiro ($)", ru: "Доплата ($)", de: "Barangebot ($)" })}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={mercatoCashOffer}
                      onChange={(e) => setMercatoCashOffer(Math.max(0, Number(e.target.value) || 0))}
                      style={{
                        width: "100%",
                        maxWidth: "100%",
                        boxSizing: "border-box",
                        padding: "6px 8px",
                        borderRadius: 6,
                        fontSize: 12.5
                      }}
                    />
                  </div>
                  <div style={{ flex: "1 1 170px", minWidth: 0 }}>
                    <label className="muted" style={{ fontSize: 11.5 }}>
                      {pickLang(lang, { fr: "Type de deal", en: "Deal type", es: "Tipo de trato", pt: "Tipo de acordo", ru: "Тип сделки", de: "Deal-Typ" })}
                    </label>
                    <select
                      className="select"
                      aria-label={pickLang(lang, { fr: "Type de deal", en: "Deal type", es: "Tipo de trato", pt: "Tipo de acordo", ru: "Тип сделки", de: "Deal-Typ" })}
                      value={mercatoDealType}
                      onChange={(e) => setMercatoDealType(e.target.value as BuyoutDealType)}
                      style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", fontSize: 12, padding: "6px 8px" }}
                    >
                      <option value="full">{pickLang(lang, { fr: "Buyout sec (100% cash)", en: "Full buyout (100% cash)", es: "Buyout total (100%)", pt: "Buyout total (100%)", ru: "Полный выкуп (100%)", de: "Voll-Buyout (100%)" })}</option>
                      <option value="installment">{pickLang(lang, { fr: "Échelonné (-15% cash, +5% sal.)", en: "Installments (-15% cash, +5% sal.)", es: "A plazos (-15%, +5% sal.)", pt: "Parcelado (-15%, +5% sal.)", ru: "Рассрочка (-15%, +5% ЗП)", de: "Raten (-15%, +5% Geh.)" })}</option>
                      <option value="resale_clause">{pickLang(lang, { fr: "Clause revente (-16/-20/-25% cash)", en: "Sell-on clause (-16/-20/-25% cash)", es: "Cláusula reventa (-16/-20/-25%)", pt: "Cláusula revenda (-16/-20/-25%)", ru: "Клаузула перепродажи (-16/-20/-25%)", de: "Weiterverkauf (-16/-20/-25%)" })}</option>
                    </select>
                  </div>
                  {mercatoDealType === "resale_clause" && (
                    <div style={{ flex: "1 1 175px", minWidth: 165, maxWidth: "100%" }}>
                      <label className="muted" style={{ fontSize: 11.5 }}>
                        {pickLang(lang, { fr: "Sell-on %", en: "Sell-on %", es: "Sell-on %", pt: "Sell-on %", ru: "Клаузула %", de: "Sell-on %" })}
                      </label>
                      <select
                        className="select"
                        aria-label={pickLang(lang, { fr: "Sell-on %", en: "Sell-on %", es: "Sell-on %", pt: "Sell-on %", ru: "Клаузула %", de: "Sell-on %" })}
                        value={mercatoSellOnPct}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setMercatoSellOnPct(v === 10 || v === 25 ? v : 15);
                        }}
                        style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", fontSize: 12, padding: "6px 8px" }}
                      >
                        <option value={10}>10% (-16% / +7% sal.)</option>
                        <option value={15}>15% (-20% / +10% sal.)</option>
                        <option value={25}>25% (-25% / +15% sal.)</option>
                      </select>
                    </div>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                    onClick={() => {
                      const res = executeBuyoutOr2TeamTrade(
                        state,
                        selectedTarget.name,
                        activeSellIds,
                        mercatoCashOffer,
                        mercatoDealType,
                        mercatoSellOnPct
                      );
                      applyEngineAction(res);
                      if (res.ok) {
                        setMercatoSellIds([]);
                        setMercatoCashOffer(0);
                      }
                    }}
                  >
                    💸 {pickLang(lang, { fr: "Buyout / Trade 2 Équipes", en: "Buyout / 2-Team Trade", es: "Buyout / Trade 2 Equipos", pt: "Buyout / Trade 2 Times", ru: "Выкуп / Трейд 2 команд", de: "Buyout / 2-Team-Trade" })}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                    onClick={() => {
                      setShowThirdTeam(true);
                      const found = findCompatibleThirdTeam(
                        state,
                        selectedTarget.name,
                        activeSellIds
                      );
                      if (found) {
                        setMercatoThirdTeam(found.teamName);
                        notify(
                          `🔗 3e équipe compatible : ${found.teamName} (pont : ${found.sendToB.name})`
                        );
                      } else {
                        notify("Aucune 3e équipe auto-compatible trouvée — choisis-la manuellement.");
                      }
                    }}
                  >
                    🔗 + Ajouter 3e équipe
                  </button>
                </div>

                {(showThirdTeam || mercatoThirdTeam) && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end", maxWidth: "100%", boxSizing: "border-box" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: "1 1 180px", minWidth: 160, maxWidth: "100%", boxSizing: "border-box" }}>
                      <label className="muted" style={{ fontSize: 11.5 }}>Équipe C (optionnel)</label>
                      <select
                        value={mercatoThirdTeam}
                        onChange={(e) => setMercatoThirdTeam(e.target.value)}
                        style={{
                          width: "100%",
                          maxWidth: "100%",
                          boxSizing: "border-box",
                          padding: "6px 8px",
                          borderRadius: 6,
                          fontSize: 12.5
                        }}
                      >
                        <option value="">— Choisir Équipe C —</option>
                        {thirdTeamOptions.map((t) => (
                          <option key={t.name} value={t.name}>
                            {t.country} {t.name} (T{t.tier})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                      disabled={!mercatoThirdTeam}
                      onClick={() => {
                        const res = execute3TeamTrade(
                          state,
                          selectedTarget.name,
                          mercatoThirdTeam,
                          activeSellIds,
                          mercatoCashOffer
                        );
                        applyEngineAction(res);
                        if (res.ok) {
                          setMercatoSellIds([]);
                          setMercatoCashOffer(0);
                          setMercatoThirdTeam("");
                          setShowThirdTeam(false);
                        }
                      }}
                    >
                      💣 Boucler Trade 3 Équipes
                    </button>
                  </div>
                )}

                {recentHistory.length > 0 && (
                  <div style={{ marginTop: 4, display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                    <div className="muted" style={{ fontSize: 11.5 }}>Historique récent Mercato</div>
                    {recentHistory.map((item) => (
                      <div
                        key={item.id}
                        className="schedule-box"
                        style={{
                          marginBottom: 0,
                          padding: "5px 8px",
                          fontSize: 11.5,
                          overflowWrap: "anywhere",
                          boxSizing: "border-box",
                          maxWidth: "100%"
                        }}
                      >
                        <span className="muted">[{String(item.month + 1).padStart(2, "0")}/{item.year}]</span>{" "}
                        {item.summary}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="muted" style={{ fontSize: 12 }}>Aucune cible disponible sur le marché.</div>
            )}
          </div>
        );
      })()}

      {/* LOT ID — Alerte Effectif incomplet (4/5) + 3 actions d'urgence */}
      {isPlayerRosterIncomplete(state) && state.contract && (
        <div className="card" style={{ borderLeft: "3px solid #ef4444", background: "rgba(239,68,68,0.08)" }} role="alert">
          <strong style={{ color: "#fca5a5" }}>
            ⚠️ {pickLang(lang, {
              fr: `Effectif incomplet (${1 + state.contract.teammates.length}/5) — 5 joueurs requis pour jouer`,
              en: `Incomplete roster (${1 + state.contract.teammates.length}/5) — 5 players required to play`,
              es: `Plantilla incompleta (${1 + state.contract.teammates.length}/5) — se requieren 5 jugadores`,
              pt: `Elenco incompleto (${1 + state.contract.teammates.length}/5) — 5 jogadores obrigatórios`,
              ru: `Неполный состав (${1 + state.contract.teammates.length}/5) — нужно 5 игроков`,
              de: `Unvollständiges Roster (${1 + state.contract.teammates.length}/5) — 5 Spieler nötig`
            })}
          </strong>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => applyEngineAction(fillPlayerRosterEmergency(state, "academy"))}>
              🎓 {pickLang(lang, { fr: "Promouvoir Academy", en: "Promote Academy", es: "Subir Academia", pt: "Promover Academy", ru: "Из академии", de: "Academy hochziehen" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(fillPlayerRosterEmergency(state, "free_agent"))}>
              ✍️ {pickLang(lang, { fr: "Agent Libre ($0)", en: "Free Agent ($0)", es: "Agente Libre ($0)", pt: "Agente Livre ($0)", ru: "Свободный ($0)", de: "Free Agent ($0)" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(fillPlayerRosterEmergency(state, "standin"))}>
              🚨 {pickLang(lang, { fr: "Stand-in urgence (-5 conf.)", en: "Emergency stand-in (-5 trust)", es: "Stand-in urgente (-5 conf.)", pt: "Stand-in urgente (-5 conf.)", ru: "Стенд-ин (-5 дов.)", de: "Notfall-Stand-in (-5 Vertr.)" })}
            </button>
          </div>
        </div>
      )}

      {/* LOT EC — Scout Historique & Prospects (15-19 ans, non-T1) */}
      {(() => {
        const prospects = getEraProspects(state.year, state.worldState?.rosters, state.worldState?.teams).slice(0, 6);
        if (prospects.length === 0) return null;
        const scoutedNames = state.scoutedPlayerNames ?? [];
        return (
          <div
            className="card"
            style={{
              borderLeft: "3px solid var(--accent, #38bdf8)",
              minWidth: 0,
              maxWidth: "100%",
              boxSizing: "border-box"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5, overflowWrap: "anywhere" }}>
                🔎 {pickLang(lang, {
                  fr: `Scout Jeunes Prodiges (${state.year} · 15–19 ans)`,
                  en: `Scout Youth Prodigies (${state.year} · 15–19 y/o)`,
                  es: `Ojear Jóvenes Prodigios (${state.year} · 15–19 a)`,
                  pt: `Observar Jovens Prodígios (${state.year} · 15–19 a)`,
                  ru: `Скаутинг талантов (${state.year} · 15–19 лет)`,
                  de: `Nachwuchs-Scout (${state.year} · 15–19 J.)`
                })}
              </h3>
              <span className="tag" style={{ maxWidth: "100%", boxSizing: "border-box" }}>
                {prospects.length} {pickLang(lang, { fr: prospects.length > 1 ? "prospects" : "prospect", en: prospects.length > 1 ? "prospects" : "prospect", es: prospects.length > 1 ? "promesas" : "promesa", pt: prospects.length > 1 ? "promessas" : "promessa", ru: "талантов", de: prospects.length > 1 ? "Talente" : "Talent" })}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
              {prospects.map((p) => {
                const isScouted = scoutedNames.some((n) => n.toLowerCase() === p.name.toLowerCase());
                return (
                  <div
                    key={`${p.name}-${p.birthYear}`}
                    className="schedule-box"
                    style={{
                      marginBottom: 0,
                      padding: "7px 10px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      minWidth: 0,
                      maxWidth: "100%",
                      boxSizing: "border-box"
                    }}
                  >
                    <div style={{ flex: "1 1 160px", minWidth: 0, overflowWrap: "anywhere", fontSize: 12 }}>
                      <strong>{p.flag} {p.name}</strong>{" "}
                      {p.isNewgen && <span className="tag tag-gold" style={{ fontSize: 9.5, marginRight: 4 }}>NEWGEN</span>}
                      <span className="muted">{p.ageNow}a • {p.role} • {p.team}</span>
                      {isScouted && (
                        <div style={{ marginTop: 2, fontSize: 11.5, color: "#4ade80", overflowWrap: "anywhere" }}>
                          ✅ Pot {p.potential.toFixed(2)} • {formatMoney(p.estimatedBuyout)}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${isScouted ? "" : "btn-primary"}`}
                      style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                      disabled={state.ap < 1 || isScouted || (!state.contract && !state.isCoach && !state.ownTeam)}
                      title={!state.contract && !state.isCoach && !state.ownTeam ? "Pro, Coach ou Structure requis" : undefined}
                      onClick={() => applyEngineAction(scoutPlayerReport(state, p.name))}
                    >
                      {isScouted ? "✓ Scouté" : (!state.contract && !state.isCoach && !state.ownTeam) ? "🔒 Pro / Org" : "Scout ($500 · 1 AP)"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* LOT EK — Agents Libres ($0 Buyout) */}
      {state.contract && state.captainRank && (() => {
        const freeAgents = Object.values(state.proMarket ?? {})
          .filter((p) => p.teamName === "Agent Libre" && p.buyout === 0)
          .slice(0, 6);
        if (freeAgents.length === 0) return null;
        return (
          <div className="card" style={{ borderLeft: "3px solid #22c55e", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5 }}>
                🆓 {pickLang(lang, {
                  fr: "Agents Libres ($0 Buyout)",
                  en: "Free Agents ($0 Buyout)",
                  es: "Agentes Libres ($0 Buyout)",
                  pt: "Agentes Livres ($0 Buyout)",
                  ru: "Свободные агенты ($0 Buyout)",
                  de: "Free Agents ($0 Buyout)"
                })}
              </h3>
              <span className="tag tag-ok">
                {freeAgents.length} {pickLang(lang, { fr: "dispo", en: "avail.", es: "disp.", pt: "disp.", ru: "дост.", de: "verf." })}
              </span>
            </div>
            {state.contract.teammates.length >= 4 && (
              <div style={{ marginBottom: 8 }}>
                <label className="muted" style={{ fontSize: 11.5, display: "block", marginBottom: 4 }}>
                  Coéquipier à libérer (effectif 5/5 plein) :
                </label>
                <select
                  className="select"
                  aria-label="Coéquipier à libérer"
                  value={freeAgentReplaceId}
                  onChange={(e) => setFreeAgentReplaceId(e.target.value)}
                  style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", fontSize: 12 }}
                >
                  <option value="">-- Choisir --</option>
                  {state.contract.teammates.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.role} · {m.rating.toFixed(2)} R)</option>
                  ))}
                </select>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {freeAgents.map((fa) => (
                <div key={fa.name} className="schedule-box" style={{ marginBottom: 0, padding: "7px 10px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
                  <div style={{ fontSize: 12, minWidth: 0, overflowWrap: "anywhere" }}>
                    <strong>{fa.name}</strong> <span className="muted">{fa.role} · {fa.stars}★ · {fa.age}a</span>
                    <div className="muted" style={{ fontSize: 11 }}>Prime : {formatMoney(Math.round(fa.salary * 1.5))} · $0 buyout</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const res = signFreeAgent(state, fa.name, freeAgentReplaceId || undefined);
                      applyEngineAction(res);
                      if (res.ok) setFreeAgentReplaceId("");
                    }}
                  >
                    Signer ($0)
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* LOT EP — Prêts 6 mois (Développement) */}
      {state.contract && state.captainRank && (() => {
        const destTeams = getEraTeams(state.year).filter((t) => t.tier >= 2 && t.name !== state.contract?.teamName);
        const loanableMates = state.contract.teammates.filter(
          (m) => !m.name.startsWith("Academy ") && !m.id.startsWith("loanfill_") && !m.id.startsWith("acad_")
        );
        const selMate = loanableMates.some((m) => m.name === loanMateName)
          ? loanMateName
          : (loanableMates[0]?.name || "");
        const selDest = loanDestTeam || destTeams[0]?.name || "";
        const loans = state.activeLoans ?? [];
        return (
          <div className="card" style={{ borderLeft: "3px solid #a855f7", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5 }}>
                📤 {pickLang(lang, {
                  fr: "Prêts 6 mois (Développement)",
                  en: "6-month Loans (Development)",
                  es: "Cesiones 6 meses (Desarrollo)",
                  pt: "Empréstimos 6 meses (Evolução)",
                  ru: "Аренда 6 мес. (Развитие)",
                  de: "6-Monats-Leihen (Entwicklung)"
                })}
              </h3>
              {loans.length > 0 && (
                <span className="tag">
                  {loans.length} {pickLang(lang, { fr: "actif(s)", en: "active", es: "activo(s)", pt: "ativo(s)", ru: "акт.", de: "aktiv" })}
                </span>
              )}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <select
                className="select"
                aria-label="Coéquipier à prêter"
                value={selMate}
                onChange={(e) => setLoanMateName(e.target.value)}
                style={{ flex: "1 1 130px", maxWidth: "100%", boxSizing: "border-box", fontSize: 12 }}
              >
                {loanableMates.map((m) => (
                  <option key={m.id} value={m.name}>{m.name} ({m.role} · {m.rating.toFixed(2)} R)</option>
                ))}
              </select>
              <select
                className="select"
                aria-label="Club de prêt"
                value={selDest}
                onChange={(e) => setLoanDestTeam(e.target.value)}
                style={{ flex: "1 1 130px", maxWidth: "100%", boxSizing: "border-box", fontSize: 12 }}
              >
                {destTeams.slice(0, 12).map((t) => (
                  <option key={t.name} value={t.name}>{t.name} (T{t.tier})</option>
                ))}
              </select>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={loanWithBuyOpt}
                  onChange={(e) => setLoanWithBuyOpt(e.target.checked)}
                />
                {pickLang(lang, {
                  fr: "Option achat (85%)",
                  en: "Buy option (85%)",
                  es: "Opción compra (85%)",
                  pt: "Opção compra (85%)",
                  ru: "Опция выкупа (85%)",
                  de: "Kaufoption (85%)"
                })}
              </label>
              <button
                type="button"
                className="btn btn-sm"
                disabled={!selMate || !selDest}
                onClick={() => {
                  const res = loanPlayerOut(state, selMate, selDest, 6, loanWithBuyOpt);
                  applyEngineAction(res);
                  if (res.ok) {
                    setLoanMateName("");
                    setLoanWithBuyOpt(false);
                  }
                }}
              >
                📤 {pickLang(lang, { fr: "Prêter (6m)", en: "Loan out (6m)", es: "Ceder (6m)", pt: "Emprestar (6m)", ru: "В аренду (6м)", de: "Ausleihen (6M)" })}
              </button>
            </div>
            {state.pendingLoanBuyOption && (() => {
              const effSellPrice = Math.round(state.pendingLoanBuyOption.price * (loanSaleSellOnPct === 25 ? 0.88 : loanSaleSellOnPct === 15 ? 0.95 : 1));
              return (
              <div className="schedule-box" style={{ marginTop: 8, marginBottom: 0, borderLeft: "3px solid var(--gold, #f59e0b)" }}>
                <div style={{ fontSize: 12, fontWeight: 700, overflowWrap: "anywhere" }}>
                  {pickLang(lang, {
                    fr: `💰 ${state.pendingLoanBuyOption.toTeam} lève l'option (${formatMoney(state.pendingLoanBuyOption.price)}) pour ${state.pendingLoanBuyOption.playerName}`,
                    en: `💰 ${state.pendingLoanBuyOption.toTeam} triggers the ${formatMoney(state.pendingLoanBuyOption.price)} buy option for ${state.pendingLoanBuyOption.playerName}`,
                    es: `💰 ${state.pendingLoanBuyOption.toTeam} activa la opción (${formatMoney(state.pendingLoanBuyOption.price)}) por ${state.pendingLoanBuyOption.playerName}`,
                    pt: `💰 ${state.pendingLoanBuyOption.toTeam} ativa a opção (${formatMoney(state.pendingLoanBuyOption.price)}) por ${state.pendingLoanBuyOption.playerName}`,
                    ru: `💰 ${state.pendingLoanBuyOption.toTeam} активирует опцию (${formatMoney(state.pendingLoanBuyOption.price)}) за ${state.pendingLoanBuyOption.playerName}`,
                    de: `💰 ${state.pendingLoanBuyOption.toTeam} zieht die Option (${formatMoney(state.pendingLoanBuyOption.price)}) für ${state.pendingLoanBuyOption.playerName}`
                  })}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}>
                  <select
                    className="select"
                    aria-label={pickLang(lang, { fr: "Clause revente vente", en: "Sale sell-on %", es: "Cláusula venta %", pt: "Cláusula venda %", ru: "Клаузула продажи %", de: "Verkaufs-Sell-on %" })}
                    value={loanSaleSellOnPct}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setLoanSaleSellOnPct(v === 15 || v === 25 ? v : 10);
                    }}
                    style={{ fontSize: 11.5, padding: "4px 6px", maxWidth: "100%" }}
                  >
                    <option value={10}>10% (100%)</option>
                    <option value={15}>15% (-5%)</option>
                    <option value={25}>25% (-12%)</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const res = resolveLoanBuyOption(state, true, loanSaleSellOnPct);
                      applyEngineAction(res);
                      if (res.ok) setLoanSaleSellOnPct(10);
                    }}
                  >
                    {pickLang(lang, {
                      fr: `✅ Vendre (+${formatMoney(effSellPrice)})`,
                      en: `✅ Sell (+${formatMoney(effSellPrice)})`,
                      es: `✅ Vender (+${formatMoney(effSellPrice)})`,
                      pt: `✅ Vender (+${formatMoney(effSellPrice)})`,
                      ru: `✅ Продать (+${formatMoney(effSellPrice)})`,
                      de: `✅ Verkaufen (+${formatMoney(effSellPrice)})`
                    })}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const res = counterLoanBuyOption(state);
                      applyEngineAction(res);
                      if (res.ok) setLoanSaleSellOnPct(10);
                    }}
                  >
                    {pickLang(lang, {
                      fr: "📈 Contre-offre (+10%)",
                      en: "📈 Counter (+10%)",
                      es: "📈 Contraoferta (+10%)",
                      pt: "📈 Contraproposta (+10%)",
                      ru: "📈 Контрпредложение (+10%)",
                      de: "📈 Gegenangebot (+10%)"
                    })}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const res = resolveLoanBuyOption(state, false);
                      applyEngineAction(res);
                      if (res.ok) setLoanSaleSellOnPct(10);
                    }}
                  >
                    {pickLang(lang, {
                      fr: "🔙 Refuser & rapatrier",
                      en: "🔙 Decline & recall",
                      es: "🔙 Rechazar y repatriar",
                      pt: "🔙 Recusar e repatriar",
                      ru: "🔙 Отклонить и вернуть",
                      de: "🔙 Ablehnen & zurückholen"
                    })}
                  </button>
                </div>
              </div>
              );
            })()}
            {loans.length > 0 && (
              <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                {loans.map((l) => (
                  <div key={l.playerName} className="muted" style={{ fontSize: 11.5, overflowWrap: "anywhere", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                      <span>
                        🔄 <strong>{l.playerName}</strong> → {l.toTeam} ({l.monthsLeft} {pickLang(lang, { fr: "mois restants", en: "months left", es: "meses rest.", pt: "meses rest.", ru: "мес. ост.", de: "Monate übrig" })})
                      </span>
                      {(l.buyOptionPrice ?? 0) > 0 && (
                        <span className="tag tag-gold" style={{ fontSize: 10 }}>
                          {pickLang(lang, { fr: "Option", en: "Option", es: "Opción", pt: "Opção", ru: "Опция", de: "Option" })} {formatMoney(l.buyOptionPrice!)}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ padding: "2px 7px", fontSize: 10.5 }}
                      disabled={getMajorRosterLockStatus(state.year, state.month).locked || ensureOrgBudget(state) < getLoanRecallFee(state.year)}
                      onClick={() => applyEngineAction(recallLoanEarly(state, l.playerName))}
                    >
                      {pickLang(lang, {
                        fr: `🔙 Rappeler (${formatMoney(getLoanRecallFee(state.year))})`,
                        en: `🔙 Recall (${formatMoney(getLoanRecallFee(state.year))})`,
                        es: `🔙 Recuperar (${formatMoney(getLoanRecallFee(state.year))})`,
                        pt: `🔙 Chamar (${formatMoney(getLoanRecallFee(state.year))})`,
                        ru: `🔙 Отозвать (${formatMoney(getLoanRecallFee(state.year))})`,
                        de: `🔙 Rückhol. (${formatMoney(getLoanRecallFee(state.year))})`
                      })}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* LOT FL / FN — Statut Salary Cap / Trade Block & Scénario de Vestiaire Mercato */}
      {state.contract && (() => {
        const capVal = computeTeamValuationSummary(state);
        const drama = state.pendingMercatoDrama;
        return (
          <div className="card" style={{ borderLeft: state.onTradeBlock || drama ? "3px solid #ef4444" : "3px solid var(--border)", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, overflowWrap: "anywhere" }}>
                📊 {pickLang(lang, { fr: "Valeur / Salaire", en: "Value / Salary", es: "Valor / Salario", pt: "Valor / Salário", ru: "Ценность / Зарплата", de: "Wert / Gehalt" })}: <strong>{capVal.valuePerSalaryScore.toFixed(2)}</strong> ({capVal.playerSalarySharePct}% {pickLang(lang, { fr: "du Cap", en: "of Cap", es: "del Cap", pt: "do Cap", ru: "кэпа", de: "vom Cap" })})
              </span>
              <span className={`tag ${state.onTradeBlock ? "tag-ko" : capVal.capStatus === "crunch" ? "tag-ko" : capVal.capStatus === "luxury" ? "tag-gold" : "tag-ok"}`}>
                {state.onTradeBlock
                  ? pickLang(lang, { fr: "⚠️ Trade Block", en: "⚠️ Trade Block", es: "⚠️ Trade Block", pt: "⚠️ Trade Block", ru: "⚠️ На обмене", de: "⚠️ Trade Block" })
                  : `${capVal.capUsagePct}% Cap`}
              </span>
            </div>
            {!state.onTradeBlock && !state.contract.benched && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(renegotiatePlayerContract(state, "raise"))}>
                  {pickLang(lang, { fr: "💰 +15% Salaire", en: "💰 +15% Raise", es: "💰 +15% Salario", pt: "💰 +15% Salário", ru: "💰 +15% ЗП", de: "💰 +15% Gehalt" })}
                </button>
                <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(renegotiatePlayerContract(state, "extend"))}>
                  {pickLang(lang, { fr: "✍️ +24m & Prime", en: "✍️ +24m & Bonus", es: "✍️ +24m y Prima", pt: "✍️ +24m e Bônus", ru: "✍️ +24м и Бонус", de: "✍️ +24M & Bonus" })}
                </button>
              </div>
            )}
            {drama && (
              <div className="schedule-box" style={{ marginTop: 8, marginBottom: 0, borderLeft: "3px solid #ef4444" }}>
                <div style={{ fontSize: 12.5, fontWeight: 800, overflowWrap: "anywhere" }}>{drama.title}</div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 2, overflowWrap: "anywhere" }}>{drama.detail}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {drama.kind === "trade_block" ? (
                    <>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "paycut"))}>
                        {pickLang(lang, { fr: "🤝 Baisse salaire (-20%)", en: "🤝 Take -20% paycut", es: "🤝 Bajar salario (-20%)", pt: "🤝 Reduzir salário (-20%)", ru: "🤝 Снизить зп (-20%)", de: "🤝 Gehalt -20%" })}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "force_trade"))}>
                        {pickLang(lang, { fr: "🚨 Trade forcé", en: "🚨 Force trade", es: "🚨 Traspaso forzado", pt: "🚨 Troca forçada", ru: "🚨 Принуд. трейд", de: "🚨 Zwangs-Trade" })}
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "reassure"))}>
                        {pickLang(lang, { fr: "🤝 Rassurer vestiaire", en: "🤝 Reassure team", es: "🤝 Calmar vestuario", pt: "🤝 Acalmar elenco", ru: "🤝 Успокоить состав", de: "🤝 Team beruhigen" })}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "trophies"))}>
                        {pickLang(lang, { fr: "🏆 Prioriser titres", en: "🏆 Focus trophies", es: "🏆 Priorizar títulos", pt: "🏆 Focar títulos", ru: "🏆 Фокус на трофеи", de: "🏆 Titel-Fokus" })}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "defend"))}>
                        {pickLang(lang, { fr: "🎙️ Défendre interview", en: "🎙️ Defend publicly", es: "🎙️ Defender en prensa", pt: "🎙️ Defender na mídia", ru: "🎙️ Защитить в СМИ", de: "🎙️ Im Interview verteidigen" })}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* LOT EX — Alerte Post-Roster Lock si Bench ou Kick (6 langues) */}
      {(() => {
        const lockInfo = getMajorRosterLockStatus(state.year, state.month);
        if (!lockInfo.locked || (state.contract && !state.contract.benched)) return null;
        return (
          <div className="card" style={{ borderLeft: "3px solid #f59e0b", background: "rgba(245,158,11,0.08)", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>
              🔒 {pickLang(lang, {
                fr: `ROSTER LOCK actif (${lockInfo.upcomingMajorName ?? "Major"})`,
                en: `ROSTER LOCK active (${lockInfo.upcomingMajorName ?? "Major"})`,
                es: `ROSTER LOCK activo (${lockInfo.upcomingMajorName ?? "Major"})`,
                pt: `ROSTER LOCK ativo (${lockInfo.upcomingMajorName ?? "Major"})`,
                ru: `Активен ROSTER LOCK (${lockInfo.upcomingMajorName ?? "Major"})`,
                de: `ROSTER LOCK aktiv (${lockInfo.upcomingMajorName ?? "Major"})`
              })}
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 2, overflowWrap: "anywhere" }}>
              {state.contract?.benched
                ? pickLang(lang, {
                    fr: "Sur le banc pendant le lock : tu conserves 45% de ton salaire. Regagne confiance/forme ou attends l'après-Major pour un transfert.",
                    en: "Benched during lock: you keep 45% of your salary. Regain trust/form or wait until after the Major for a transfer.",
                    es: "En el banquillo durante el lock: conservas el 45% de tu salario. Recupera confianza o espera tras el Major.",
                    pt: "No banco durante o lock: mantém 45% do salário. Recupere confiança ou espere após o Major.",
                    ru: "На скамейке во время лока: вы получаете 45% ЗП. Верните доверие или ждите конца мейджора.",
                    de: "Auf der Bank während des Locks: 45% Gehalt bleiben. Form zurückgewinnen oder nach dem Major wechseln."
                  })
                : pickLang(lang, {
                    fr: "Agent libre pendant le lock : tout Tryout ou transfert maintenant te rendra inéligible pour ce Major. Vise un Stand-in d'urgence (2800+ T2 / 3100+ T1) ou un pré-contrat pour l'après-Major.",
                    en: "Free agent during lock: any Tryout or transfer now makes you ineligible for this Major. Aim for an emergency Stand-in (2800+ T2 / 3100+ T1) or a post-Major pre-contract.",
                    es: "Agente libre durante el lock: cualquier Tryout ahora te deja fuera de este Major. Busca un Stand-in (2800+ T2 / 3100+ T1).",
                    pt: "Agente livre durante o lock: qualquer Tryout agora impede jogar este Major. Busque um Stand-in (2800+ T2 / 3100+ T1).",
                    ru: "Свободный агент во время лока: любой трай-аут закроет доступ к этому мейджору. Ищите стенд-ин (2800+ T2 / 3100+ T1).",
                    de: "Free Agent im Lock: Jeder Tryout sperrt dich für dieses Major. Suche einen Stand-in (2800+ T2 / 3100+ T1)."
                  })}
            </div>
          </div>
        );
      })()}

      {/* LOT DJ — Tryouts Pro (3 Matchs) */}
      {(!state.contract || state.contract.tier >= 2) && (() => {
        const tryoutTeams = getEraTeams(state.year).filter((t) => t.tier <= 2);
        const pending = state.pendingTryout;
        return (
          <div className="card" style={{ minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0 }}>🎯 {pickLang(lang, { fr: "Tryouts Pro (3 Matchs)", en: "Pro Tryouts (3 Matches)", es: "Pruebas Pro (3 Partidos)", pt: "Testes Pro (3 Partidas)", ru: "Про-просмотр (3 матча)", de: "Pro-Tryouts (3 Matches)" })}</h3>
                <div className="muted" style={{ fontSize: 12, overflowWrap: "anywhere" }}>
                  {pickLang(lang, { fr: "Tente un essai T1 (3100+ Elo) ou T2 (2800+ Elo) : 2W/3 & 1.08+ R moy. pour signer (+15% bonus).", en: "Try out for T1 (3100+ Elo) or T2 (2800+ Elo): win 2/3 with 1.08+ avg Rating to sign (+15% bonus).", es: "Prueba T1 (3100+ Elo) o T2 (2800+ Elo): 2W/3 y 1.08+ R para firmar (+15%).", pt: "Teste T1 (3100+ Elo) ou T2 (2800+ Elo): 2W/3 e 1.08+ R para assinar (+15%).", ru: "Трай-аут в T1 (3100+ Elo) или T2 (2800+ Elo): 2/3 побед и 1.08+ R (+15% бонус).", de: "Tryout für T1 (3100+ Elo) oder T2 (2800+ Elo): 2/3 Siege & 1.08+ R (+15% Bonus)." })}
                </div>
              </div>
              {pending && (
                <span className="tag tag-gold">
                  En cours : {pending.teamName} ({pending.matchesPlayed}/3)
                </span>
              )}
            </div>

            {pending ? (
              <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--gold, #f59e0b)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <TeamLogo teamName={pending.teamName} size={26} year={state.year} />
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ overflowWrap: "anywhere" }}>{pending.country} {pending.teamName} (Tier {pending.tier})</strong>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        Bilan : {pending.wins}W / {pending.matchesPlayed} matchs • Moy. :{" "}
                        {pending.matchesPlayed > 0 ? (pending.ratingSum / pending.matchesPlayed).toFixed(2) : "—"} R
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ whiteSpace: "normal", maxWidth: "100%" }}
                    disabled={state.ap < 1 || Boolean(state.banType || state.ended)}
                    onClick={() => applyEngineAction(playTryoutMatch(state))}
                  >
                    ▶ Jouer Match Tryout ({pending.matchesPlayed}/3)
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {tryoutTeams.slice(0, 12).map((team) => {
                  const minElo = team.tier === 1 ? 3100 : 2800;
                  const locked = state.elo < minElo || Boolean(state.banType || state.ended);
                  return (
                    <button
                      key={team.name}
                      type="button"
                      className={`btn btn-sm ${locked ? "" : "btn-primary"}`}
                      style={{ whiteSpace: "normal", maxWidth: "100%" }}
                      disabled={locked}
                      onClick={() => applyEngineAction(startProTryout(state, team.name))}
                    >
                      {team.country} {team.name} (T{team.tier}{locked ? ` • ${minElo} Elo` : ""})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* LOT CZ — Drop Merch Signature */}
      {(() => {
        const eligible = Boolean(contract && contract.tier <= 2 && state.fans >= 15000);
        const setupCost = contract?.tier === 1 ? 250 : 800;
        const drop = state.signatureDrop;
        const launchedThisSeason = drop?.launchYear === state.year;
        const items: ReadonlyArray<{ kind: "mousepad" | "jersey" | "mouse"; label: string }> = [
          { kind: "mousepad", label: "🖱️ Tapis Signature" },
          { kind: "jersey", label: "👕 Maillot Signature" },
          { kind: "mouse", label: "⚡ Souris Signature" }
        ];
        return (
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0 }}>🛍️ {pickLang(lang, { fr: "Drop Merch Signature", en: "Signature Merch Drop", es: "Drop Merch Signature", pt: "Drop Merch Signature", ru: "Именной мерч-дроп", de: "Signature-Merch-Drop" })}</h3>
                <div className="muted" style={{ fontSize: 12, overflowWrap: "anywhere" }}>
                  {pickLang(lang, { fr: `Disponible dès Tier 1 / Tier 2 avec ≥ 15 000 fans (${state.fans.toLocaleString("fr-FR")} fans • 1×/an • 1 AP`, en: `Available at Tier 1 / Tier 2 with ≥ 15,000 fans (${state.fans.toLocaleString("en-US")} fans • 1×/yr • 1 AP`, es: `Disponible desde Tier 1/2 con ≥ 15,000 fans (${state.fans.toLocaleString("en-US")} fans • 1×/año • 1 AP`, pt: `Disponível em Tier 1/2 com ≥ 15,000 fãs (${state.fans.toLocaleString("en-US")} fãs • 1×/ano • 1 AP`, ru: `Доступно в Tier 1/2 с ≥ 15,000 фан. (${state.fans.toLocaleString("en-US")} • 1×/год • 1 AP`, de: `Ab Tier 1/2 mit ≥ 15,000 Fans (${state.fans.toLocaleString("en-US")} Fans • 1×/J • 1 AP` })}{contract && contract.tier <= 2 ? ` • ${formatMoney(setupCost)}` : ""})
                </div>
              </div>
              <span className={`tag ${drop ? "tag-gold" : eligible ? "tag-ok" : ""}`}>
                {drop ? `Royalties : +${formatMoney(drop.baseMonthlyPay)}/mois` : eligible ? "✅ Éligible" : "🔒 T1/T2 & 15k+ fans"}
              </span>
            </div>

            {drop && (
              <div className="schedule-box" style={{ marginBottom: 10, borderLeft: "3px solid var(--gold, #f59e0b)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                  <strong style={{ overflowWrap: "anywhere" }}>{drop.itemName}</strong>
                  <span className="tag tag-gold">+{formatMoney(drop.baseMonthlyPay)}/mois</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                  Lancé en {String(drop.launchMonth + 1).padStart(2, "0")}/{drop.launchYear}
                  {drop.lastSpikeEvent ? ` • 🔥 Pic titre : ${drop.lastSpikeEvent}` : ""}
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {items.map((it) => {
                const isCurrent = drop?.kind === it.kind;
                return (
                  <button
                    key={it.kind}
                    type="button"
                    className={`btn btn-sm ${isCurrent ? "" : eligible && !launchedThisSeason ? "btn-primary" : ""}`}
                    style={{ whiteSpace: "normal", maxWidth: "100%" }}
                    disabled={!eligible || isCurrent || launchedThisSeason || state.ap < 1 || state.money < setupCost}
                    onClick={() => applyEngineAction(launchSignatureDrop(state, it.kind))}
                  >
                    {isCurrent ? `✓ ${it.label} (Actif)` : it.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Appel Stand-In d'Urgence T1 */}
      {(!state.contract || state.contract.tier >= 2) && (() => {
        const alreadyRolledThisMonth =
          state.pendingStandIn?.monthKey === currentMonthKey || state.lastStandInMonthKey === currentMonthKey;
        return (
          <div className="card" style={{ padding: "12px 16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <strong>🚨 Appel Stand-In d&apos;Urgence (2800+ T2/T3 • 3100+ T1)</strong>
                {(state.standInChampionCount ?? 0) > 0 && (
                  <span className="tag tag-gold">🦸 {state.standInChampionCount}× Stand-in Champion</span>
                )}
              </div>
              <button
                type="button"
                className={`btn btn-sm ${state.elo >= 2800 && !alreadyRolledThisMonth && !state.banType && !state.ended ? "btn-primary" : ""}`}
                disabled={state.elo < 2800 || alreadyRolledThisMonth || Boolean(state.banType || state.ended)}
                onClick={() => {
                  const res = rollStandInOffer(state);
                  if (!res.ok) {
                    notify(res.msg);
                    return;
                  }
                  onUpdate(res.next, res.msg);
                  notify(res.msg);
                }}
              >
                {state.elo < 2800 ? "🔒 " : "🔍 "}Chercher un appel Stand-in
              </button>
            </div>
            {state.pendingStandIn && (
              <div className="schedule-box" style={{ marginTop: 10, marginBottom: 0, borderLeftColor: "var(--gold, #f59e0b)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <TeamLogo teamName={state.pendingStandIn.teamName} size={24} year={state.year} />
                    <div>
                      <strong>{state.pendingStandIn.teamName}</strong> — <span>{state.pendingStandIn.eventName}</span>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        Tournoi Stand-in ({state.pendingStandIn.monthKey}) • -1 AP &amp; -14 ⚡
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={state.ap < 1}
                      onClick={() => {
                        const res = resolveStandInTournament(state, "disciplined");
                        if (!res.ok) {
                          notify(res.msg);
                          return;
                        }
                        onUpdate(res.next, res.msg);
                        notify(res.msg);
                      }}
                    >
                      🛡️ Jouer Discipliné (-1 AP)
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={state.ap < 1}
                      onClick={() => {
                        const res = resolveStandInTournament(state, "carry");
                        if (!res.ok) {
                          notify(res.msg);
                          return;
                        }
                        onUpdate(res.next, res.msg);
                        notify(res.msg);
                      }}
                    >
                      🔥 Carry Solo (-1 AP)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Grille des Offres */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
          <h3 style={{ margin: 0 }}>{pickLang(lang, { fr: `Offres des Équipes (${state.year})`, en: `Team Offers (${state.year})`, es: `Ofertas de Equipos (${state.year})`, pt: `Ofertas de Times (${state.year})`, ru: `Предложения команд (${state.year})`, de: `Team-Angebote (${state.year})` })}</h3>
          <span className="muted">{pickLang(lang, { fr: "15 T1 • 11 T2 • 6 T3 — Salaires réalistes par Tier", en: "15 T1 • 11 T2 • 6 T3 — Era-scaled tier salaries", es: "15 T1 • 11 T2 • 6 T3 — Salarios por Tier", pt: "15 T1 • 11 T2 • 6 T3 — Salários por Tier", ru: "15 T1 • 11 T2 • 6 T3 — Зарплаты по эрам", de: "15 T1 • 11 T2 • 6 T3 — Gehälter nach Tier" })}</span>
        </div>
        <div className="grid-auto">
          {getEraTeams(state.year).map((team) => {
            const rules = TIER_CONTRACT_RULES[team.tier];
            const eraSalRange = getEraScaledSalaryRange(rules.salaryRange, state.year);
            const isCurrent = contract?.teamName === team.name;
            const isTop5 = team.rank <= 5;
            const reqElo = team.tier === 1 ? 2850 : team.tier === 2 ? 2250 : 1650;
            const reqRating = team.tier === 1 ? 1.12 : team.tier === 2 ? 1.04 : 0;
            const canSign = state.elo >= reqElo && careerRating >= reqRating;
            return (
              <div key={team.name} className="schedule-box" style={{ marginBottom: 0, opacity: isCurrent || canSign ? 1 : 0.72 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <TeamLogo teamName={team.name} size={26} year={state.year} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <strong>{team.country} {team.name}</strong>
                      <span className="tag">T{team.tier}</span>
                      {isTop5 && <span className="tag tag-gold">#{team.rank}</span>}
                    </div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {formatMoney(eraSalRange[0])} – {formatMoney(eraSalRange[1])}/mois • {rules.minYears}–{rules.maxYears} ans
                    </div>
                  </div>
                </div>
                <div className="muted" style={{ fontSize: 11, marginBottom: 8 }}>
                  Objectif : Rating ≥ {isTop5 ? "1.16" : rules.minRating.toFixed(2)} • Chimie ≥ {isTop5 ? 70 : rules.minChemistry}%
                  {!canSign && !isCurrent && <><br />Requis : {reqElo} Elo{reqRating > 0 ? ` & ${reqRating.toFixed(2)} R` : ""}</>}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    className={`btn btn-sm ${isCurrent ? "" : canSign ? "btn-primary" : ""}`}
                    disabled={isCurrent || !canSign}
                    onClick={() => handleSign(team)}
                  >
                    {isCurrent ? "✅ Équipe actuelle" : canSign ? (state.ownTeam ? "Trahir & Signer" : `Signer${negBonus[team.name] ? " (+15%)" : ""}`) : state.elo < reqElo ? `🔒 ${reqElo} Elo` : `🔒 ${reqRating.toFixed(2)} R`}
                  </button>
                  {canSign && !isCurrent && !negTried[team.name] && (
                    <button
                      className="btn btn-sm"
                      onClick={() => handleNegotiate(team)}
                    >
                      💼 Négocier (+15%)
                    </button>
                  )}
                  {canSign && !isCurrent && state.ownTeam && (
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        onUpdate(
                          { ...state, loyaltyScore: clamp((state.loyaltyScore ?? 100) + 4, 0, 100) },
                          `🤝 Offre de ${team.name} refusée par fidélité envers ${state.ownTeam!.name} (+4 Loyauté).`
                        );
                        notify(`Offre refusée (+4 Loyauté) !`);
                      }}
                    >
                      Refuser
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Map Pool Personnel (Active Duty synced with mapPoolsByEra) */}
      {(() => {
        const activeMaps = getActiveMapPoolForDate(state.year, state.month);
        return (
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
              <div>
                <h3 style={{ margin: 0 }}>
                  🗺️ {pickLang(lang, { fr: `Map Pool Active Duty (${activeMaps.length} maps)`, en: `Active Duty Map Pool (${activeMaps.length} maps)`, es: `Map Pool Active Duty (${activeMaps.length} mapas)`, pt: `Map Pool Active Duty (${activeMaps.length} mapas)`, ru: `Мап-пул Active Duty (${activeMaps.length} карт)`, de: `Active Duty Map-Pool (${activeMaps.length} Maps)` })}
                </h3>
                <div className="muted">
                  {pickLang(lang, {
                    fr: "Entraîne les maps officielles de l'ère (-8 ⚡) pour monter leur maîtrise et impressionner les recruteurs",
                    en: "Practice official era maps (-8 ⚡) to boost mastery and impress scouts",
                    es: "Entrena los mapas oficiales de la era (-8 ⚡) para subir maestría",
                    pt: "Treine os mapas oficiais da era (-8 ⚡) para subir maestria",
                    ru: "Тренируйте актуальные карты эпохи (-8 ⚡), чтобы поднять мастерство",
                    de: "Trainiere offizielle Ära-Maps (-8 ⚡) für bessere Beherrschung"
                  })}
                </div>
              </div>
              <span className="tag">{activeMaps.length} maps</span>
            </div>
            <div className="grid-3">
              {activeMaps.map((m) => {
                const mastery = state.mapPool?.[m] ?? 42;
                const barColor = mastery >= 75 ? "var(--green)" : mastery >= 55 ? "var(--accent)" : "var(--ct)";
                return (
                  <div key={m} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: barColor }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>{m}</strong>
                      <span className={`tag ${mastery >= 75 ? "tag-ok" : ""}`}>{mastery}%</span>
                    </div>
                    <div className="stat-bar" style={{ margin: "6px 0 8px" }}>
                      <div className="stat-fill" style={{ width: `${mastery}%`, background: barColor }} />
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        className="btn btn-sm"
                        disabled={state.ap < 1 || state.stats.energy < 8 || mastery >= 100}
                        onClick={() => {
                          const nextMastery = clamp(mastery + 8);
                          onUpdate(
                            {
                              ...state,
                              ap: state.ap - 1,
                              mapPool: { ...(state.mapPool ?? {}), [m]: nextMastery },
                              stats: { ...state.stats, energy: clamp(state.stats.energy - 8), sense: clamp(state.stats.sense + 1) }
                            },
                            `🗺️ Session théorie ${m} (${mastery}% → ${nextMastery}%, -1 AP)`
                          );
                          notify(`${m}: ${nextMastery}% (+1 Sense)!`);
                        }}
                      >
                        {mastery >= 100
                          ? pickLang(lang, { fr: "✓ Maîtrisée", en: "✓ Mastered", es: "✓ Dominada", pt: "✓ Dominada", ru: "✓ Освоено", de: "✓ Gemeistert" })
                          : pickLang(lang, { fr: "Pratiquer (-1 AP, -8 ⚡)", en: "Practice (-1 AP, -8 ⚡)", es: "Practicar (-1 AP, -8 ⚡)", pt: "Treinar (-1 AP, -8 ⚡)", ru: "Практика (-1 AP, -8 ⚡)", de: "Üben (-1 AP, -8 ⚡)" })}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={(!state.contract && !state.academy && !state.ownTeam) || state.ap < 1 || state.stats.energy < 10 || mastery >= 100}
                        title={!state.contract && !state.academy && !state.ownTeam ? pickLang(lang, { fr: "Équipe requise", en: "Team required", es: "Equipo requerido", pt: "Time necessário", ru: "Нужна команда", de: "Team nötig" }) : undefined}
                        onClick={() => {
                          const res = runTeamMapScrim(state, m);
                          if (!res.ok) { notify(res.msg); return; }
                          onUpdate(res.next, res.msg);
                          notify(res.msg);
                        }}
                      >
                        🎯 {pickLang(lang, { fr: "Scrim Map (+10%)", en: "Map Scrim (+10%)", es: "Scrim Mapa (+10%)", pt: "Scrim Mapa (+10%)", ru: "Скрим (+10%)", de: "Map-Scrim (+10%)" })}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Agent / Manager & Sponsors Personnels (unifié avec perks Mercato r75) */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
          <h3 style={{ margin: 0 }}>
            🤝 {pickLang(lang, {
              fr: "Agent Esport & Sponsors Personnels",
              en: "Esports Agent & Personal Sponsors",
              es: "Agente Esport y Patrocinadores",
              pt: "Agente Esport e Patrocinadores",
              ru: "Киберспортивный агент и спонсоры",
              de: "Esports-Agent & Sponsoren"
            })}
          </h3>
          <span className="tag tag-gold">
            {(() => {
              const curTier = state.agentTier ?? 0;
              const tierLabel =
                curTier === 1
                  ? pickLang(lang, { fr: "Agent Local", en: "Local Agent", es: "Agente Local", pt: "Agente Local", ru: "Локальный агент", de: "Lokaler Agent" })
                  : curTier === 2
                    ? pickLang(lang, { fr: "Agent EU", en: "EU Agent", es: "Agente EU", pt: "Agente EU", ru: "EU-агент", de: "EU-Agent" })
                    : curTier === 3
                      ? pickLang(lang, { fr: "Agence Tier 1", en: "Tier 1 Agency", es: "Agencia Tier 1", pt: "Agência Tier 1", ru: "Агентство Tier 1", de: "Tier-1-Agentur" })
                      : pickLang(lang, { fr: "Sans Agent", en: "No Agent", es: "Sin Agente", pt: "Sem Agente", ru: "Без агента", de: "Ohne Agent" });
              const pk = getAgentMercatoPerks(state.agentTier);
              const aiTag = pickLang(lang, { fr: "IA", en: "AI", es: "IA", pt: "IA", ru: "ИИ", de: "KI" });
              const negTag = pickLang(lang, { fr: "négo", en: "raise", es: "mej.", pt: "aum.", ru: "ЗП", de: "Geh." });
              return pk.salaryBonusPct > 0
                ? `${tierLabel} • +${pk.salaryBonusPct}% ${negTag} / -${Math.round(pk.tradeBlockShield * 100)}% TB / +${Math.round(pk.proposalBoost * 100)}% ${aiTag}`
                : tierLabel;
            })()}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {AGENT_TIERS.map((ag) => {
            const owned = (state.agentTier ?? 0) >= ag.tier;
            const pk = getAgentMercatoPerks(ag.tier);
            const agName =
              ag.tier === 1
                ? pickLang(lang, { fr: "Agent Local", en: "Local Agent", es: "Agente Local", pt: "Agente Local", ru: "Локальный агент", de: "Lokaler Agent" })
                : ag.tier === 2
                  ? pickLang(lang, { fr: "Agent EU", en: "EU Agent", es: "Agente EU", pt: "Agente EU", ru: "EU-агент", de: "EU-Agent" })
                  : pickLang(lang, { fr: "Agence Tier 1", en: "Tier 1 Agency", es: "Agencia Tier 1", pt: "Agência Tier 1", ru: "Агентство Tier 1", de: "Tier-1-Agentur" });
            const commLabel = pickLang(lang, { fr: "comm.", en: "cut", es: "com.", pt: "com.", ru: "ком.", de: "Prov." });
            const negLabel = pickLang(lang, { fr: "négo", en: "raise", es: "mej.", pt: "aum.", ru: "ЗП", de: "Geh." });
            const cannotHire = owned || state.elo < ag.minElo || state.money < ag.signCost;
            return (
              <button
                key={ag.tier}
                className={`btn btn-sm ${owned ? "btn-primary" : ""}`}
                disabled={cannotHire}
                onClick={() => {
                  const res = hireAgent(state, ag.tier);
                  if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                  const msg = pickLang(lang, {
                    fr: `🤝 Agent recruté : ${agName} (+${pk.salaryBonusPct}% négo, -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% IA).`,
                    en: `🤝 Agent hired: ${agName} (+${pk.salaryBonusPct}% raise, -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% AI).`,
                    es: `🤝 Agente contratado: ${agName} (+${pk.salaryBonusPct}% mej., -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% IA).`,
                    pt: `🤝 Agente contratado: ${agName} (+${pk.salaryBonusPct}% aum., -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% IA).`,
                    ru: `🤝 Агент нанят: ${agName} (+${pk.salaryBonusPct}% ЗП, -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% ИИ).`,
                    de: `🤝 Agent verpflichtet: ${agName} (+${pk.salaryBonusPct}% Geh., -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% KI).`
                  });
                  onUpdate(res.next, msg);
                  notify(msg);
                }}
              >
                {owned
                  ? `✓ ${agName} (${ag.cutPct}% ${commLabel} · +${ag.negBonusPct}% ${pickLang(lang, { fr: "cont.", en: "sign", es: "cont.", pt: "cont.", ru: "контр.", de: "Vertr." })} / +${pk.salaryBonusPct}% ${negLabel})`
                  : `${agName} (${ag.cutPct}% ${commLabel} · +${ag.negBonusPct}% ${pickLang(lang, { fr: "cont.", en: "sign", es: "cont.", pt: "cont.", ru: "контр.", de: "Vertr." })} / +${pk.salaryBonusPct}% ${negLabel} · ${formatMoney(ag.signCost)}, ${ag.minElo}+ Elo)`}
              </button>
            );
          })}
        </div>
        {(() => {
          const agGoal = getAgentAnnualGoal(state);
          if (!agGoal.active) return null;
          const goalText =
            agGoal.code === "t3"
              ? pickLang(lang, { fr: "Rating ≥ 1.15 ou 1 Major", en: "Rating ≥ 1.15 or 1 Major", es: "Rating ≥ 1.15 o 1 Major", pt: "Rating ≥ 1.15 ou 1 Major", ru: "Рейтинг ≥ 1.15 или 1 Major", de: "Rating ≥ 1.15 oder 1 Major" })
              : agGoal.code === "t2"
                ? pickLang(lang, { fr: "Elo ≥ 2600 ou 1 S-Tier", en: "Elo ≥ 2600 or 1 S-Tier", es: "Elo ≥ 2600 o 1 S-Tier", pt: "Elo ≥ 2600 ou 1 S-Tier", ru: "Elo ≥ 2600 или 1 S-Tier", de: "Elo ≥ 2600 oder 1 S-Tier" })
                : pickLang(lang, { fr: "Rating ≥ 1.10", en: "Rating ≥ 1.10", es: "Rating ≥ 1.10", pt: "Rating ≥ 1.10", ru: "Рейтинг ≥ 1.10", de: "Rating ≥ 1.10" });
          return (
            <div className="schedule-box" style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12 }}>
              <span>
                🎯 {pickLang(lang, { fr: "Objectif annuel agent :", en: "Agent annual goal:", es: "Meta anual agente:", pt: "Meta anual agente:", ru: "Цель агента:", de: "Agent-Jahresziel:" })}{" "}
                <strong>{goalText}</strong> (+{formatMoney(agGoal.bonusCash)} / -3% {pickLang(lang, { fr: "comm.", en: "cut", es: "com.", pt: "com.", ru: "ком.", de: "Prov." })})
              </span>
              {agGoal.claimed ? (
                <span className="tag tag-ok">✓ {pickLang(lang, { fr: "Validé", en: "Claimed", es: "Cobrado", pt: "Resgatado", ru: "Получено", de: "Eingelöst" })}</span>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!agGoal.met}
                  onClick={() => applyEngineAction(claimAgentAnnualGoal(state))}
                >
                  🎁 {pickLang(lang, { fr: "Réclamer", en: "Claim", es: "Reclamar", pt: "Resgatar", ru: "Забрать", de: "Abholen" })}
                </button>
              )}
            </div>
          );
        })()}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 8 }}>
          {BRAND_SPONSORS.map((sp) => {
            const active = (state.activeBrandSponsors ?? []).find((a) => a.id === sp.id);
            return (
              <div key={sp.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                  <strong>{sp.name}</strong>
                  <span className={`tag ${sp.isRisky ? "tag-ko" : "tag-ok"}`}>{formatMoney(sp.monthlyCash)}/m</span>
                </div>
                <div className="muted" style={{ fontSize: "0.82rem", margin: "4px 0" }}>
                  Min {sp.minFans.toLocaleString()} fans • {sp.minStreams} stream(s)/mois • {sp.months} mois
                </div>
                <button
                  className={`btn btn-sm ${active ? "btn-primary" : ""}`}
                  disabled={Boolean(active) || state.fans < sp.minFans}
                  onClick={() => {
                    const res = signBrandSponsor(state, sp.id);
                    if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                    onUpdate(res.next, `💼 Sponsor signé : ${sp.name} (${formatMoney(sp.monthlyCash)}/mois).`);
                    notify(`Sponsor ${sp.name} signé !`);
                  }}
                >
                  {active ? `✓ Actif (${active.monthsLeft}m)` : "Signer Sponsor"}
                </button>
              </div>
            );
          })}
        </div>

        {(state.majorStickers ?? []).length > 0 && (
          <div style={{ marginTop: 12 }}>
            <strong>🏷️ Stickers de Major ({state.majorStickers?.length})</strong>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {(state.majorStickers ?? []).slice(0, 6).map((st, idx) => (
                <span key={`${st.year}-${idx}`} className="tag tag-gold">
                  {st.rarity} • {st.majorName} ({st.team}) — {formatMoney(st.passiveIncome)}/m ({st.monthsLeft}m)
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Offre Entrante Mercato */}
      {state.incomingOffer && (
        <div className="card" style={{ borderLeft: "3px solid var(--gold)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <strong>📩 Offre Entrante : {state.incomingOffer.country} {state.incomingOffer.teamName} (Tier {state.incomingOffer.tier})</strong>
              <div className="muted" style={{ fontSize: 12 }}>
                {formatMoney(state.incomingOffer.salary)}/mois • {state.incomingOffer.months} mois
              </div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const res = respondIncomingOffer(state, true);
                  if (res.ok) onUpdate(res.next, `📩 Offre acceptée : ${state.incomingOffer?.teamName} !`);
                }}
              >
                Accepter
              </button>
              <button
                className="btn btn-sm"
                onClick={() => {
                  const res = respondIncomingOffer(state, false);
                  if (res.ok) onUpdate(res.next, "📩 Offre entrante déclinée.");
                }}
              >
                Refuser
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scénario de Vestiaire (Internal Drama) */}
      {state.pendingLockerDrama && (
        <div className="card" style={{ borderLeft: "3px solid var(--red)" }}>
          <h3 style={{ margin: "0 0 4px" }}>🎭 Vestiaire — {state.pendingLockerDrama.title}</h3>
          <div className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>{state.pendingLockerDrama.desc}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {state.pendingLockerDrama.choices.map((ch, idx) => (
              <button
                key={idx}
                className="btn btn-sm btn-primary"
                onClick={() => {
                  onUpdate(resolveLockerDrama(state, idx), `🎭 Vestiaire résolu : ${ch.label}`);
                  notify("Décision de vestiaire appliquée !");
                }}
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stratbook Tactique */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>📘 {pickLang(lang, { fr: `Stratbook Tactique (${(state.stratbook ?? []).length}/4)`, en: `Tactical Stratbook (${(state.stratbook ?? []).length}/4)`, es: `Stratbook Táctico (${(state.stratbook ?? []).length}/4)`, pt: `Stratbook Tático (${(state.stratbook ?? []).length}/4)`, ru: `Тактический стратбук (${(state.stratbook ?? []).length}/4)`, de: `Taktik-Stratbook (${(state.stratbook ?? []).length}/4)` })}</h3>
          <span className="muted" style={{ fontSize: 12 }}>{pickLang(lang, { fr: "Bonus en Major & Structure", en: "Major & Org Bonus", es: "Bono Major y Club", pt: "Bônus Major e Org", ru: "Бонус для Major и клуба", de: "Major- & Org-Bonus" })}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 8 }}>
          {PRESET_STRATS.map((st) => {
            const cur = (state.stratbook ?? []).find((x) => x.id === st.id);
            const lvl = cur?.level ?? 0;
            return (
              <div key={st.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                  <strong>{st.name}</strong>
                  <span className="tag tag-gold">Lvl {lvl}/5</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>{st.map}</div>
                <button
                  className="btn btn-sm"
                  disabled={!canTrainStratbook(state).ok || state.ap < 1 || state.stats.energy < 10 || lvl >= 5}
                  title={!canTrainStratbook(state).ok ? canTrainStratbook(state).reason : undefined}
                  onClick={() => {
                    const res = trainStratbookEntry(state, st.id);
                    if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                    onUpdate(res.next, `📘 Strat ${st.name} améliorée (Lvl ${lvl + 1}/5) !`);
                  }}
                >
                  {lvl >= 5 ? "✓ Max" : pickLang(lang, { fr: "Travailler (-1 AP)", en: "Study (-1 AP)", es: "Estudiar (-1 AP)", pt: "Estudar (-1 AP)", ru: "Изучить (-1 AP)", de: "Üben (-1 AP)" })}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Aperçu DMs de Rivalité */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>🔥 {pickLang(lang, { fr: "DMs de Rivalité", en: "Rivalry DMs", es: "DMs de Rivalidad", pt: "DMs de Rivalidade", ru: "Личные сообщения (Райвалы)", de: "Rivalitäts-DMs" })}</h3>
          <span className="tag">{state.rivalDMs.length}</span>
        </div>
        {state.rivalDMs.length === 0 ? (
          <div className="muted">{pickLang(lang, { fr: "Aucun DM de rivalité pour le moment. Signe dans une équipe pour déclencher des réactions !", en: "No rivalry DMs yet. Sign with a team to trigger reactions!", es: "Sin DMs de rivalidad aún.", pt: "Sem DMs de rivalidade ainda.", ru: "Сообщений от соперников пока нет.", de: "Noch keine Rivalitäts-DMs." })}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {state.rivalDMs.slice(0, 5).map((dm) => (
              <div
                key={dm.id}
                className="schedule-box"
                style={{
                  marginBottom: 0,
                  borderLeftColor: dm.resolved ? "var(--muted, #64748b)" : "var(--red, #ef4444)",
                  opacity: dm.resolved ? 0.72 : 1
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                  <strong>
                    {dm.name} <span className="muted">({dm.teamName})</span>
                  </strong>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span className="tag tag-gold">
                      {(() => {
                        const sp = splitStars(dm.stars);
                        return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                      })()}
                    </span>
                    <span className={`tag ${dm.resolved ? "tag-ok" : "tag-ko"}`}>
                      {dm.resolved ? "Traité" : "Nouveau"}
                    </span>
                  </div>
                </div>
                <div className="muted" style={{ marginTop: 4 }}>« {dm.text} »</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
