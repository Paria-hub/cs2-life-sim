import { useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { generateCoachProposals, getEffectiveOrgTier, getOrgTreasury, getTierObjectives } from "../../engine/coachProposals";
import { getActiveCoachDef } from "../../data/tournamentsData";
import { grantMajorSticker } from "../../engine/proCareerEngine";
import {
  canFoundEndgameOrg,
  foundEndgameOrg,
  generateOrgScoutPool,
  playOrgTeamMatch,
  recruitOrgPlayer
} from "../../engine/orgOwnerEngine";
import { buyRealEstate, REAL_ESTATE_DEFS } from "../../engine/rmrAndInvestmentsEngine";
import { draftNewgenIntoOrg, generateNewgensForYear, inferRegionFromOrigin } from "../../engine/regionalAndNewgenEngine";
import { startLiveCoachBo3, stepLiveCoachBo3 } from "../../engine/coachLiveAndGearEngine";
import { buyGamingHouseUpgrade, GAMING_HOUSE_UPGRADES } from "../../engine/overwatchAndUpgradesEngine";
import { releaseOrgRosterMember } from "../../engine/coachRosterMgmtEngine";
import { adjustSeasonFatigue, awardNamedMvpMedal, recordGrandSlamEventResult } from "../../engine/grandSlamAndCareerProEngine";
import { triggerSignatureTitleSpike } from "../../engine/signatureAndAwardsEngine";
import { applyDerbyOutcome, findActiveDerby, getDerbyRivalForTeam } from "../../engine/standInDerbyPinsEngine";
import { buildAnnualSeasonSnapshot, buildMercatoCsv, computeTeamValuationSummary, extendTeammateContract } from "../../engine/mercatoEngine";
import { clamp, computeEraSalaryMultiplier, formatMoney, rand } from "../../engine/utils";
import type { CoachProposal, OrgLedgerEntry, PlayerState } from "../../types/game";
import { TeamLogo } from "../TeamLogo";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

const TIER_LABEL: Record<0 | 3 | 2 | 1, string> = {
  0: "Amateur / Mix",
  3: "Tier 3",
  2: "Tier 2",
  1: "Tier 1"
};

export function StructureTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [newOrgName, setNewOrgName] = useState(`${state.name} Esports`);
  const [newOrgTag, setNewOrgTag] = useState("ORG");
  const [mercatoFilter, setMercatoFilter] = useState<"all" | "buyout" | "sell" | "3team" | "ai">("all");
  const tier = getEffectiveOrgTier(state);
  const treasury = getOrgTreasury(state);
  const tierObj = getTierObjectives(state);
  const activeCoach = getActiveCoachDef(state.activeCoachId);
  const coachName = state.ownTeam?.coach?.name ?? activeCoach?.name ?? "Staff / Coach";
  const orgName = state.contract?.teamName ?? state.ownTeam?.org?.name ?? state.ownTeam?.name ?? `${state.name} Stack`;
  const ledger = state.orgLedger ?? [];
  const proposals = state.coachProposals ?? [];
  const pendingProposals = proposals.filter((p) => p.status === "pending");
  const valuation = computeTeamValuationSummary(state);
  const seasonSnap = buildAnnualSeasonSnapshot(state);

  const currentMonthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const proposalsRefreshedThisMonth = state.coachProposalMonthKey === currentMonthKey;

  const handleRefreshProposals = () => {
    if (proposalsRefreshedThisMonth) {
      notify("Propositions déjà envoyées par le coach ce mois-ci (1×/mois).");
      return;
    }
    const fresh = generateCoachProposals(state);
    const nonPending = proposals.filter((p) => p.status !== "pending").slice(0, 6);
    onUpdate(
      { ...state, coachProposals: [...fresh, ...nonPending], coachProposalMonthKey: currentMonthKey },
      `🧠 ${coachName} t'a envoyé ${fresh.length} proposition(s) de tournoi.`
    );
    notify(`${fresh.length} nouvelle(s) proposition(s) du coach !`);
  };

  const handleAcceptProposal = (prop: CoachProposal) => {
    if (state.ap <= 0) {
      notify("Plus d'AP disponible aujourd'hui (1 AP requis).");
      return;
    }
    const currentHalfYearKey = `${state.year}-H${state.month < 6 ? 1 : 2}`;
    const oqQualified = Boolean(
      state.openQualifierState?.qualified &&
      state.openQualifierState.halfYearKey === currentHalfYearKey
    );
    if (prop.tier === "MAJOR" && state.majorRosterLockedUntil && !oqQualified) {
      notify(`⚠️ Valve Roster Lock (${state.majorRosterLockedUntil}) : gagne d'abord l'Open Qualifier / RMR dans Compétitions !`);
      return;
    }
    const playerPays = !state.contract;
    const totalCost = playerPays ? prop.entryFee + prop.travelCost : 0;
    if (state.money < totalCost) {
      notify(`Budget insuffisant (${formatMoney(totalCost, lang)} requis).`);
      return;
    }

    const coachBonus = (activeCoach?.winBonus ?? 0) + (state.ownTeam?.coach?.bonus ?? 0);
    const winProb = clamp(
      Math.round(46 + (state.pracLevel - 30) * 0.25 + (state.stats.aim - 50) * 0.35 + coachBonus + prop.winBonus - state.tiltLevel * 0.2),
      18,
      86
    );
    const won = Math.random() * 100 < winProb;
    const prizeGain = won ? prop.prize : rand(0, Math.round(prop.prize * 0.12));
    const orgCut = state.ownTeam?.org ? Math.round(prizeGain * 0.3) : state.contract ? Math.round(prizeGain * 0.4) : prizeGain;
    const playerCut = prizeGain - (state.ownTeam?.org || state.contract ? orgCut : 0);

    const isMajor = prop.tier === "MAJOR";
    const isSTier = prop.tier === "T1" || isMajor;
    const wonMajor = won && isMajor;
    const wonSTier = won && isSTier;
    const wonMvp = wonMajor && Math.random() < 0.45;
    const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;

    const newLedger: OrgLedgerEntry[] = [...ledger];
    if (prop.entryFee > 0) {
      newLedger.unshift({ id: `led-fee-${Date.now()}`, date: dateStr, label: `Inscription ${prop.eventName}`, amount: -prop.entryFee, kind: "entry" });
    }
    if (prop.travelCost > 0) {
      newLedger.unshift({ id: `led-trv-${Date.now()}`, date: dateStr, label: `Voyage ${prop.location}`, amount: -prop.travelCost, kind: "travel" });
    }
    if (prizeGain > 0) {
      newLedger.unshift({ id: `led-prz-${Date.now()}`, date: dateStr, label: `Cashprize ${prop.eventName}`, amount: orgCut, kind: "prize" });
    }

    const nextProposals = proposals.map((p) =>
      p.id === prop.id ? { ...p, status: won ? ("won" as const) : ("lost" as const) } : p
    );

    const nextOwnTeam = state.ownTeam
      ? {
          ...state.ownTeam,
          localLanWins: won && prop.format === "LAN" ? state.ownTeam.localLanWins + 1 : state.ownTeam.localLanWins,
          org: state.ownTeam.org
            ? { ...state.ownTeam.org, treasury: Math.max(0, state.ownTeam.org.treasury + orgCut - prop.entryFee - prop.travelCost) }
            : undefined
        }
      : state.ownTeam;

    const baseNext: PlayerState = {
      ...state,
      ap: state.ap - 1,
      lansPlayed: prop.format === "LAN" ? state.lansPlayed + 1 : state.lansPlayed,
      majorsWon: wonMajor ? state.majorsWon + 1 : state.majorsWon,
      sTierWins: wonSTier ? state.sTierWins + 1 : state.sTierWins,
      mvps: wonMvp ? state.mvps + 1 : state.mvps,
      money: Math.round((state.money - totalCost + playerCut) * 100) / 100,
      totalEarned: state.totalEarned + playerCut,
      fans: state.fans + (won ? prop.fans : Math.round(prop.fans * 0.25)) + (wonMvp ? 5000 : 0),
      coachProposals: nextProposals,
      orgLedger: newLedger.slice(0, 30),
      ownTeam: nextOwnTeam,
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - (prop.format === "LAN" ? 18 : 12)),
        form: clamp(state.stats.form + (won ? 4 : -1))
      }
    };
    let finalNext = isMajor ? grantMajorSticker(baseNext, prop.eventName, wonMajor) : baseNext;
    finalNext = adjustSeasonFatigue(finalNext, isSTier ? 15 : 8);
    let extraTag = "";
    if (wonMvp) {
      const mvpR = Number((1.18 + Math.max(0, state.stats.aim - 55) * 0.004).toFixed(2));
      finalNext = awardNamedMvpMedal(finalNext, state.year, prop.eventName, mvpR);
      extraTag += ` • ⭐ MVP (${mvpR} R)`;
    }
    if (wonSTier) {
      const spikeRes = triggerSignatureTitleSpike(finalNext, prop.eventName);
      finalNext = spikeRes.next;
      if (spikeRes.bonus > 0) extraTag += ` • 🛍️ Merch +${formatMoney(spikeRes.bonus, lang)}`;
    }
    if (isSTier) {
      const teamLabel = state.contract?.teamName ?? state.ownTeam?.name ?? "Mix";
      const gsRes = recordGrandSlamEventResult(finalNext, prop.eventName, teamLabel, wonSTier, lang);
      finalNext = gsRes.next;
      if (gsRes.message) extraTag += ` • ${gsRes.message}`;
      if (isMajor && finalNext.majorRosterLockedUntil) {
        finalNext = { ...finalNext, majorRosterLockedUntil: undefined };
      }
      const derbyRival = getDerbyRivalForTeam(state.contract?.teamName, state.year);
      const propMentionsOtherMatchup =
        /\bvs\b/i.test(prop.eventName) &&
        (!derbyRival || !prop.eventName.toLowerCase().includes(derbyRival.toLowerCase()));
      const activeDerby =
        derbyRival && !propMentionsOtherMatchup
          ? findActiveDerby(state.contract?.teamName, derbyRival, state.year)
          : null;
      if (activeDerby) {
        finalNext = applyDerbyOutcome(finalNext, activeDerby.label, wonSTier);
        extraTag += ` • ⚔️ ${activeDerby.label}`;
      }
    }
    onUpdate(
      finalNext,
      won
        ? `🏆 Coach [${prop.eventName}] : Victoire ! (+${formatMoney(playerCut, lang)} perso, +${formatMoney(orgCut, lang)} structure)${extraTag}`
        : `📉 Coach [${prop.eventName}] : Éliminé (+${formatMoney(playerCut, lang)}).${extraTag}`
    );
    notify(won ? `🏆 Victoire : ${prop.eventName} !` : `Éliminé de ${prop.eventName}.`);
  };

  const handleDeclineProposal = (prop: CoachProposal) => {
    const nextProposals = proposals.map((p) =>
      p.id === prop.id ? { ...p, status: "declined" as const } : p
    );
    onUpdate({ ...state, coachProposals: nextProposals }, `🚫 Proposition refusée : ${prop.eventName}`);
    notify(`Proposition refusée : ${prop.eventName}`);
  };

  const handlePromoteOwnTeam = () => {
    if (!state.ownTeam || !tierObj.allDone) return;
    const nextTier = tier === 0 ? 3 : tier === 3 ? 2 : tier === 2 ? 1 : 1;
    onUpdate(
      {
        ...state,
        ownTeam: { ...state.ownTeam, tier: nextTier as 0 | 3 | 2 | 1 },
        fans: state.fans + (nextTier === 1 ? 15000 : nextTier === 2 ? 4500 : 1200)
      },
      `🚀 ${state.ownTeam.name} passe en ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]} !`
    );
    notify(`Promotion validée : ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]} !`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Org Header & Treasury */}
      <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <TeamLogo teamName={orgName} size={40} year={state.year} />
          <div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <span className="tag tag-gold">{TIER_LABEL[tier]}</span>
              <span className="tag">{state.contract ? "Sous contrat" : state.ownTeam ? "Ta structure" : "Indépendant"}</span>
            </div>
            <h2 style={{ marginTop: 4, marginBottom: 0 }}>{tr(lang, "Structure —")} {orgName}</h2>
            <div className="muted" style={{ fontSize: 12 }}>{pickLang(lang, { fr: "Coach référent :", en: "Head Coach:", es: "Coach principal:", pt: "Coach principal:", ru: "Главный тренер:", de: "Chefcoach:" })} <strong>{coachName}</strong> • HLTV {state.year}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div className="schedule-box" style={{ marginBottom: 0, padding: "8px 14px", textAlign: "right" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase" }}>{pickLang(lang, { fr: "Trésorerie Structure", en: "Org Treasury", es: "Tesorería del Club", pt: "Tesouraria da Org", ru: "Казна клуба", de: "Org-Kasse" })}</div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 20, fontWeight: 900, color: treasury >= 0 ? "var(--green)" : "var(--red)" }}>
              {formatMoney(treasury, lang)}
            </div>
          </div>
          <button className="btn btn-primary btn-sm" disabled={!state.contract && !state.academy && !state.ownTeam} onClick={handleRefreshProposals}>
            📩 {pickLang(lang, { fr: "Demander des tournois au Coach", en: "Request tournaments from Coach", es: "Pedir torneos al Coach", pt: "Pedir torneios ao Coach", ru: "Запросить турниры у тренера", de: "Turniere beim Coach anfragen" })}
          </button>
        </div>
      </div>

      {/* LOT ED — Valeur d'Équipe & Mercato Mondial */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
          <h3 style={{ margin: 0 }}>💼 {pickLang(lang, { fr: "Valeur d'Équipe & Mercato Mondial", en: "Team Valuation & Global Mercato", es: "Valor del Equipo y Mercato", pt: "Valor da Equipe e Mercato", ru: "Оценка состава и рынок", de: "Teamwert & Weltmarkt" })}</h3>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <span className="tag" style={{ fontFamily: "var(--mono)" }}>
              {pickLang(lang, {
                fr: `Ère ×${computeEraSalaryMultiplier(state.year).toFixed(2)}`,
                en: `Era ×${computeEraSalaryMultiplier(state.year).toFixed(2)}`,
                es: `Era ×${computeEraSalaryMultiplier(state.year).toFixed(2)}`,
                pt: `Era ×${computeEraSalaryMultiplier(state.year).toFixed(2)}`,
                ru: `Эра ×${computeEraSalaryMultiplier(state.year).toFixed(2)}`,
                de: `Ära ×${computeEraSalaryMultiplier(state.year).toFixed(2)}`
              })}
            </span>
            {(state.totalOrgPrizeMoney ?? 0) > 0 && (
              <span className="tag tag-ok" style={{ fontFamily: "var(--mono)" }}>
                {pickLang(lang, {
                  fr: `Dotations : +${formatMoney(state.totalOrgPrizeMoney ?? 0, lang)}`,
                  en: `Prizes: +${formatMoney(state.totalOrgPrizeMoney ?? 0, lang)}`,
                  es: `Premios: +${formatMoney(state.totalOrgPrizeMoney ?? 0, lang)}`,
                  pt: `Prêmios: +${formatMoney(state.totalOrgPrizeMoney ?? 0, lang)}`,
                  ru: `Призовые: +${formatMoney(state.totalOrgPrizeMoney ?? 0, lang)}`,
                  de: `Preisgeld: +${formatMoney(state.totalOrgPrizeMoney ?? 0, lang)}`
                })}
              </span>
            )}
            <span className="tag tag-gold">{state.year}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, minWidth: 0 }}>
          <div className="schedule-box" style={{ marginBottom: 0, flex: "1 1 150px", minWidth: 0, padding: "8px 10px" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase" }}>
              {pickLang(lang, { fr: "Valeur totale du 5", en: "Total roster value", es: "Valor total del 5", pt: "Valor total do 5", ru: "Стоимость состава", de: "Kader-Gesamtwert" })}
            </div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 16, fontWeight: 900, color: "var(--gold)" }}>
              {formatMoney(valuation.totalValue, lang)}
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, flex: "1 1 150px", minWidth: 0, padding: "8px 10px" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase" }}>
              {pickLang(lang, { fr: "Masse salariale / mois", en: "Monthly payroll", es: "Masa salarial / mes", pt: "Folha salarial / mês", ru: "Зарплаты / месяц", de: "Gehälter / Monat" })}
            </div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 16, fontWeight: 900, color: valuation.ffpStatus === "red" ? "var(--red)" : valuation.ffpStatus === "tight" ? "var(--gold)" : "var(--green)" }}>
              {formatMoney(valuation.monthlyPayroll, lang)}
            </div>
            <div style={{ marginTop: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 700 }}>
                <span>
                  {valuation.ffpStatus === "red"
                    ? pickLang(lang, { fr: "FFP Rouge", en: "FFP Red", es: "FFP Rojo", pt: "FFP Vermelho", ru: "FFP Красный", de: "FFP Rot" })
                    : valuation.ffpStatus === "tight"
                      ? pickLang(lang, { fr: "FFP Tendu", en: "FFP Tight", es: "FFP Ajustado", pt: "FFP Apertado", ru: "FFP Напряжённо", de: "FFP Knapp" })
                      : pickLang(lang, { fr: "FFP Sain", en: "FFP Healthy", es: "FFP Sano", pt: "FFP Saudável", ru: "FFP Норма", de: "FFP Gesund" })}
                </span>
                <span style={{ fontFamily: "var(--mono)" }}>{valuation.payrollRatioPct}%</span>
              </div>
              <div style={{ height: 5, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden", marginTop: 2 }}>
                <div style={{ height: "100%", width: `${Math.min(100, valuation.payrollRatioPct)}%`, background: valuation.ffpStatus === "red" ? "#ef4444" : valuation.ffpStatus === "tight" ? "#f59e0b" : "#22c55e" }} />
              </div>
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, flex: "1 1 170px", minWidth: 0, padding: "8px 10px" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase" }}>
              {pickLang(lang, { fr: "Salary Cap Structure", en: "Org Salary Cap", es: "Salary Cap Club", pt: "Salary Cap Clube", ru: "Потолок зарплат", de: "Salary Cap Verein" })}
            </div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 13, fontWeight: 900, color: valuation.capStatus === "crunch" ? "var(--red)" : valuation.capStatus === "luxury" ? "var(--gold)" : "var(--green)" }}>
              {formatMoney(valuation.monthlyPayroll, lang)} / {formatMoney(valuation.salaryCap, lang)}
            </div>
            <div style={{ marginTop: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 700 }}>
                <span>
                  {valuation.capStatus === "crunch"
                    ? pickLang(lang, { fr: "Cap Crunch", en: "Cap Crunch", es: "Cap Crunch", pt: "Cap Crunch", ru: "Кризис кэпа", de: "Cap Crunch" })
                    : valuation.capStatus === "luxury"
                      ? pickLang(lang, { fr: "Taxe de luxe", en: "Luxury Tax", es: "Impuesto Lujo", pt: "Taxa de Luxo", ru: "Налог роскоши", de: "Luxussteuer" })
                      : pickLang(lang, { fr: "Sous le cap", en: "Under Cap", es: "Bajo el cap", pt: "Abaixo do cap", ru: "Под потолком", de: "Unter dem Cap" })}
                </span>
                <span style={{ fontFamily: "var(--mono)" }}>{valuation.capUsagePct}%</span>
              </div>
              <div style={{ height: 5, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden", marginTop: 2 }}>
                <div style={{ height: "100%", width: `${Math.min(100, valuation.capUsagePct)}%`, background: valuation.capStatus === "crunch" ? "#ef4444" : valuation.capStatus === "luxury" ? "#f59e0b" : "#22c55e" }} />
              </div>
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, flex: "1 1 150px", minWidth: 0, padding: "8px 10px" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase" }}>
              📅 {pickLang(lang, { fr: `Carrière · ${seasonSnap.year}`, en: `Career · ${seasonSnap.year}`, es: `Carrera · ${seasonSnap.year}`, pt: `Carreira · ${seasonSnap.year}`, ru: `Карьера · ${seasonSnap.year}`, de: `Karriere · ${seasonSnap.year}` })}
            </div>
            <div
              style={{ fontFamily: "var(--mono)", fontSize: 12.5, fontWeight: 800, marginTop: 2 }}
              title={pickLang(lang, {
                fr: "Basé sur les 24 derniers mouvements mercato enregistrés (hors trades IA↔IA).",
                en: "Based on up to the last 24 recorded transfer moves (excluding AI↔AI swaps).",
                es: "Basado en los últimos 24 movimientos registrados (sin IA↔IA).",
                pt: "Baseado nos últimos 24 movimentos registrados (sem IA↔IA).",
                ru: "По последним 24 записанным сделкам (без ИИ↔ИИ).",
                de: "Basierend auf bis zu 24 erfassten Transfers (ohne KI↔KI)."
              })}
            >
              {seasonSnap.winratePct}% WR · {seasonSnap.avgRating.toFixed(2)} R · {seasonSnap.mercatoDealsThisYear} {pickLang(lang, { fr: `Moves ${seasonSnap.year}`, en: `Moves ${seasonSnap.year}`, es: `Mov. ${seasonSnap.year}`, pt: `Mov. ${seasonSnap.year}`, ru: `сд. ${seasonSnap.year}`, de: `Deals ${seasonSnap.year}` })}
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, flex: "1 1 150px", minWidth: 0, padding: "8px 10px" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase" }}>
              {pickLang(lang, { fr: "Balance nette mercato", en: "Net transfer balance", es: "Balance neto mercato", pt: "Balanço líquido mercato", ru: "Чистый баланс трансферов", de: "Netto-Transferbilanz" })}
            </div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 16, fontWeight: 900, color: valuation.netMercatoBalance >= 0 ? "var(--green)" : "var(--red)" }}>
              {valuation.netMercatoBalance >= 0 ? `+${formatMoney(valuation.netMercatoBalance, lang)}` : formatMoney(valuation.netMercatoBalance, lang)}
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, flex: "1 1 150px", minWidth: 0, padding: "8px 10px" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase" }}>
              {pickLang(lang, { fr: "Fins de contrat (< 6m)", en: "Expiring contracts (< 6m)", es: "Fin de contrato (< 6m)", pt: "Fim de contrato (< 6m)", ru: "Истекают (< 6м)", de: "Auslaufend (< 6M)" })}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2, wordBreak: "break-word", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              {valuation.expiringSoon.length === 0
                ? pickLang(lang, { fr: "Aucune", en: "None", es: "Ninguno", pt: "Nenhum", ru: "Нет", de: "Keine" })
                : valuation.expiringSoon.map((e) => (
                    <span key={e.name} style={{ display: "inline-flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                      {e.name} ({e.monthsLeft}m)
                      {state.captainRank && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: "2px 6px", fontSize: 10 }}
                          onClick={() => {
                            const res = extendTeammateContract(state, e.name, 12);
                            if (!res.ok) { notify(res.msg); return; }
                            onUpdate(res.next, res.msg);
                            notify(res.msg);
                          }}
                        >
                          ✍️ +12m
                        </button>
                      )}
                    </span>
                  ))}
            </div>
          </div>
        </div>
        {(state.majorsWon > 0 || state.sTierWins > 0) && (
          <div className="schedule-box" style={{ marginBottom: 0, borderLeft: "3px solid var(--gold, #f59e0b)", background: "rgba(245,158,11,0.08)", fontSize: 12, fontWeight: 700, overflowWrap: "anywhere" }}>
            {(() => {
              const bonusPct = Math.min(60, state.majorsWon * 15 + Math.min(6, state.sTierWins) * 5);
              return pickLang(lang, {
                fr: `🏆 Bonus Cap +${bonusPct}% débloqué (${state.majorsWon} Major / ${state.sTierWins} S-Tier)`,
                en: `🏆 Cap Bonus +${bonusPct}% unlocked (${state.majorsWon} Major / ${state.sTierWins} S-Tier)`,
                es: `🏆 Bono Cap +${bonusPct}% desbloqueado (${state.majorsWon} Major / ${state.sTierWins} S-Tier)`,
                pt: `🏆 Bônus Cap +${bonusPct}% desbloqueado (${state.majorsWon} Major / ${state.sTierWins} S-Tier)`,
                ru: `🏆 Бонус кэпа +${bonusPct}% открыт (${state.majorsWon} Major / ${state.sTierWins} S-Tier)`,
                de: `🏆 Cap-Bonus +${bonusPct}% freigeschaltet (${state.majorsWon} Major / ${state.sTierWins} S-Tier)`
              });
            })()}
          </div>
        )}
        {valuation.pendingInstallmentDebt > 0 && (
          <div className="schedule-box" style={{ marginBottom: 0, borderLeft: "3px solid #f59e0b", background: "rgba(245,158,11,0.08)", fontSize: 12, overflowWrap: "anywhere" }}>
            {pickLang(lang, {
              fr: `💳 Dette échelonnée : ${formatMoney(valuation.pendingInstallmentDebt, lang)} (~${formatMoney(Math.min(valuation.pendingInstallmentDebt, Math.max(10_000, Math.round(valuation.pendingInstallmentDebt / 6))), lang)}/mois)`,
              en: `💳 Installment debt: ${formatMoney(valuation.pendingInstallmentDebt, lang)} (~${formatMoney(Math.min(valuation.pendingInstallmentDebt, Math.max(10_000, Math.round(valuation.pendingInstallmentDebt / 6))), lang)}/mo)`,
              es: `💳 Deuda a plazos: ${formatMoney(valuation.pendingInstallmentDebt, lang)} (~${formatMoney(Math.min(valuation.pendingInstallmentDebt, Math.max(10_000, Math.round(valuation.pendingInstallmentDebt / 6))), lang)}/mes)`,
              pt: `💳 Dívida parcelada: ${formatMoney(valuation.pendingInstallmentDebt, lang)} (~${formatMoney(Math.min(valuation.pendingInstallmentDebt, Math.max(10_000, Math.round(valuation.pendingInstallmentDebt / 6))), lang)}/mês)`,
              ru: `💳 Долг рассрочки: ${formatMoney(valuation.pendingInstallmentDebt, lang)} (~${formatMoney(Math.min(valuation.pendingInstallmentDebt, Math.max(10_000, Math.round(valuation.pendingInstallmentDebt / 6))), lang)}/мес)`,
              de: `💳 Ratenschuld: ${formatMoney(valuation.pendingInstallmentDebt, lang)} (~${formatMoney(Math.min(valuation.pendingInstallmentDebt, Math.max(10_000, Math.round(valuation.pendingInstallmentDebt / 6))), lang)}/Mon.)`
            })}
          </div>
        )}
        {(() => {
          const outClauses = Object.entries(state.sellOnClauses ?? {});
          const inClauses = Object.entries(state.incomingSellOnClauses ?? {});
          if (outClauses.length === 0 && inClauses.length === 0) return null;
          return (
            <div className="schedule-box" style={{ marginBottom: 0, display: "flex", flexDirection: "column", gap: 4, fontSize: 11.5, overflowWrap: "anywhere" }}>
              {outClauses.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                  <strong style={{ color: "var(--gold)" }}>
                    {pickLang(lang, { fr: "Clauses dues :", en: "Sell-on owed:", es: "Cláusulas debidas:", pt: "Cláusulas devidas:", ru: "Долг по клаузулам:", de: "Weiterverkauf fällig:" })}
                  </strong>
                  {outClauses.map(([pKey, cl]) => (
                    <span key={`out-${pKey}`} className="tag tag-gold" style={{ fontSize: 10.5 }}>
                      {pKey} → {cl.club} ({cl.pct}%)
                    </span>
                  ))}
                </div>
              )}
              {inClauses.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                  <strong style={{ color: "var(--green)" }}>
                    {pickLang(lang, { fr: "Clauses à encaisser :", en: "Sell-on receivable:", es: "Por cobrar:", pt: "A receber:", ru: "К получению:", de: "Weiterverkauf-Guthaben:" })}
                  </strong>
                  {inClauses.map(([pKey, cl]) => (
                    <span key={`in-${pKey}`} className="tag tag-ok" style={{ fontSize: 10.5 }}>
                      {pKey} ({cl.buyerClub}, {cl.pct}%)
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
            <div className="muted" style={{ fontSize: 11, fontWeight: 700 }}>
              {pickLang(lang, { fr: "Derniers transferts mondiaux", en: "Recent global transfers", es: "Últimos fichajes globales", pt: "Últimas transferências globais", ru: "Последние трансферы мира", de: "Letzte Welt-Transfers" })}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {(
                [
                  ["all", { fr: "Tous", en: "All", es: "Todos", pt: "Todos", ru: "Все", de: "Alle" }],
                  ["buyout", { fr: "Buyouts", en: "Buyouts", es: "Buyouts", pt: "Buyouts", ru: "Выкупы", de: "Buyouts" }],
                  ["sell", { fr: "Ventes", en: "Sales", es: "Ventas", pt: "Vendas", ru: "Продажи", de: "Verkäufe" }],
                  ["3team", { fr: "3-Équipes", en: "3-Team", es: "3-Equipos", pt: "3-Times", ru: "3-Команды", de: "3-Teams" }],
                  ["ai", { fr: "IA", en: "AI", es: "IA", pt: "IA", ru: "ИИ", de: "KI" }]
                ] as const
              ).map(([fid, labels]) => (
                <button
                  key={fid}
                  type="button"
                  className={`btn btn-sm ${mercatoFilter === fid ? "btn-primary" : ""}`}
                  style={{ padding: "2px 7px", fontSize: 10 }}
                  onClick={() => setMercatoFilter(fid)}
                >
                  {pickLang(lang, labels)}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-sm"
                style={{ padding: "2px 7px", fontSize: 10 }}
                disabled={(state.mercatoHistory ?? []).length === 0}
                onClick={() => {
                  const csv = buildMercatoCsv(state.mercatoHistory);
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `cs2-mercato-${state.name.replace(/[^a-z0-9_-]/gi, "_")}-${state.year}.csv`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                  notify(pickLang(lang, {
                    fr: "📥 Historique mercato exporté (.csv)",
                    en: "📥 Transfer ledger exported (.csv)",
                    es: "📥 Historial mercato exportado (.csv)",
                    pt: "📥 Histórico mercato exportado (.csv)",
                    ru: "📥 История трансферов экспортирована (.csv)",
                    de: "📥 Transferliste exportiert (.csv)"
                  }));
                }}
              >
                {pickLang(lang, { fr: "📥 Export CSV", en: "📥 Export CSV", es: "📥 Exportar CSV", pt: "📥 Exportar CSV", ru: "📥 Экспорт CSV", de: "📥 CSV-Export" })}
              </button>
            </div>
          </div>
          {(() => {
            const filteredMoves = valuation.recentGlobalMoves.filter((mv) => {
              if (mercatoFilter === "all") return true;
              if (mercatoFilter === "buyout") return mv.mode === "buyout" || mv.mode === "2team" || mv.mode === "counter";
              if (mercatoFilter === "sell") return mv.mode === "sell";
              if (mercatoFilter === "3team") return mv.mode === "3team";
              return mv.mode === "ai_trade";
            });
            return filteredMoves.length === 0 ? (
              <div className="muted" style={{ fontSize: 12 }}>
                {pickLang(lang, { fr: "Aucun transfert dans cette catégorie", en: "No transfers in this category", es: "Sin traspasos en esta categoría", pt: "Sem transferências nesta categoria", ru: "Нет трансферов в этой категории", de: "Keine Transfers in dieser Kategorie" })}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 180, overflowY: "auto", minWidth: 0 }}>
                {filteredMoves.slice(0, 8).map((mv) => (
                  <div key={mv.id} className="row" style={{ padding: "5px 8px", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
                    <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                      {String(mv.month + 1).padStart(2, "0")}/{mv.year}
                    </span>
                    <span style={{ fontSize: 11.5, flex: "1 1 180px", minWidth: 0, wordBreak: "break-word" }}>{mv.summary}</span>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Coach Tournament Proposals */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
          <div>
            <h3 style={{ margin: 0 }}>{pickLang(lang, { fr: `Propositions du Coach (${pendingProposals.length} en attente)`, en: `Coach Proposals (${pendingProposals.length} pending)`, es: `Propuestas del Coach (${pendingProposals.length})`, pt: `Propostas do Coach (${pendingProposals.length})`, ru: `Предложения тренера (${pendingProposals.length})`, de: `Coach-Vorschläge (${pendingProposals.length})` })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {tier === 0 || tier === 3
                ? "Niveau Amateur/T3 : LANs locales & ESEA uniquement (zéro Open Qualifier Major)."
                : tier === 2
                  ? "Niveau Tier 2 : accès aux Qualifiers Major (Minor / RMR / VRS selon l'ère)."
                  : "Niveau Tier 1 : invitations S-Tier & Majors HLTV."}
            </div>
          </div>
        </div>

        {pendingProposals.length === 0 ? (
          <div className="schedule-box muted" style={{ marginBottom: 0 }}>
            Aucune proposition en attente. Clique sur « Demander des tournois au Coach » pour recevoir des invitations adaptées à ton Tier et à l&apos;ère {state.year}.
          </div>
        ) : (
          <div className="grid-auto">
            {pendingProposals.map((p) => {
              const playerPays = !state.contract;
              const cost = playerPays ? p.entryFee + p.travelCost : 0;
              const canAccept = state.ap > 0 && state.money >= cost;
              const pIsSTierOrMajor = p.tier === "T1" || p.tier === "MAJOR";
              const pRival = pIsSTierOrMajor ? getDerbyRivalForTeam(state.contract?.teamName, state.year) : null;
              const pDerby = pRival ? findActiveDerby(state.contract?.teamName, pRival, state.year) : null;
              return (
                <div key={p.id} className="schedule-box" style={{ marginBottom: 0, borderColor: p.tier === "MAJOR" || p.tier === "MAJOR_QUAL" ? "var(--gold)" : undefined }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <strong>{p.country} {p.eventName}</strong>
                    <span className={`tag ${p.format === "LAN" ? "tag-gold" : ""}`}>{p.format}</span>
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                    {p.location} • {p.minReqLabel}
                  </div>
                  {pDerby && (
                    <div style={{ marginTop: 4 }}>
                      <span className="tag">⚔️ {pDerby.label}</span>
                    </div>
                  )}
                  <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>
                    Frais : <strong>{cost === 0 ? "Pris en charge / Gratuit" : formatMoney(cost, lang)}</strong> • Cashprize : <strong style={{ color: "var(--green)" }}>{formatMoney(p.prize, lang)}</strong>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                    <button className="btn btn-primary btn-sm" disabled={!canAccept} onClick={() => handleAcceptProposal(p)}>
                      Accepter (-1 AP)
                    </button>
                    <button className="btn btn-sm" onClick={() => handleDeclineProposal(p)}>
                      Refuser
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tier-Up Objectives */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h3 style={{ margin: 0 }}>{pickLang(lang, { fr: `Objectifs de Progression — ${tierObj.nextTierLabel}`, en: `Progression Goals — ${tierObj.nextTierLabel}`, es: `Objetivos — ${tierObj.nextTierLabel}`, pt: `Objetivos — ${tierObj.nextTierLabel}`, ru: `Цели прогресса — ${tierObj.nextTierLabel}`, de: `Aufstiegsziele — ${tierObj.nextTierLabel}` })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {tierObj.isSignedOrg ? "Objectifs contractuels de ta structure actuelle." : "Valide ces objectifs pour faire monter ta propre équipe."}
            </div>
          </div>
          {!tierObj.isSignedOrg && state.ownTeam && tier !== 1 && (
            <button className="btn btn-primary btn-sm" disabled={!tierObj.allDone} onClick={handlePromoteOwnTeam}>
              {tierObj.allDone ? "🚀 Valider la montée de Tier" : "Objectifs incomplets"}
            </button>
          )}
        </div>
        <div className="grid-auto">
          {tierObj.objectives.map((obj) => (
            <div key={obj.id} className="row" style={{ borderColor: obj.done ? "rgba(56, 193, 114, 0.5)" : "var(--border)" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 12.5 }}>{obj.done ? "✅" : "⏳"} {obj.label}</div>
                <div className="muted" style={{ fontSize: 11 }}>Cible : {obj.target}</div>
              </div>
              <span className={`tag ${obj.done ? "tag-ok" : ""}`}>{obj.current}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Endgame: Mode Propriétaire de Structure */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h3 style={{ margin: 0 }}>🏢 {pickLang(lang, { fr: "Mode Propriétaire de Structure (Endgame)", en: "Org Owner Mode (Endgame)", es: "Modo Dueño de Club (Endgame)", pt: "Modo Dono de Org (Endgame)", ru: "Режим владельца клуба (Endgame)", de: "Org-Eigentümer-Modus (Endgame)" })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              Fonde ta propre org (12 000 $), recrute un roster de 5 joueurs, gère la trésorerie et vise le Major !
            </div>
          </div>
          {state.ownTeam?.org && (
            <span className="tag tag-gold">
              Prestige {state.ownTeam.org.prestige}/100 • Trésorerie {formatMoney(state.ownTeam.org.treasury, lang)}
            </span>
          )}
        </div>

        {!state.ownTeam?.org ? (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input className="input" value={newOrgName} onChange={(e) => setNewOrgName(e.target.value)} placeholder="Nom de l'org" maxLength={28} />
            <input className="input" style={{ width: 80 }} value={newOrgTag} onChange={(e) => setNewOrgTag(e.target.value)} placeholder="TAG" maxLength={4} />
            <button
              className="btn btn-primary btn-sm"
              disabled={!canFoundEndgameOrg(state).ok}
              onClick={() => {
                const res = foundEndgameOrg(state, newOrgName, newOrgTag);
                if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                onUpdate(res.next, `🏢 Structure fondée : [${newOrgTag.toUpperCase()}] ${newOrgName} !`);
                notify(`Structure ${newOrgName} fondée !`);
              }}
            >
              {canFoundEndgameOrg(state).ok ? pickLang(lang, { fr: "Fonder ma Structure (12 000 $)", en: "Found my Org ($12,000)", es: "Fundar Club ($12,000)", pt: "Fundar Org ($12,000)", ru: "Основать клуб ($12,000)", de: "Org gründen ($12,000)" }) : `🔒 ${lang === "fr" ? canFoundEndgameOrg(state).reason : pickLang(lang, { fr: "12 000 $ requis pour fonder ta structure.", en: "$12,000 required to found your org.", es: "$12,000 requeridos.", pt: "$12,000 necessários.", ru: "Нужно $12,000.", de: "$12,000 erforderlich." })}`}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span className="tag tag-ok">Roster : {state.ownTeam.members.length}/5</span>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const res = playOrgTeamMatch(state, false);
                  if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                  onUpdate(res.next, res.won ? `🏆 Victoire Org (+${formatMoney(res.prize, lang)})` : `📉 Défaite Org (+${formatMoney(res.prize, lang)})`);
                  notify(res.won ? `🏆 Victoire Org ! (+${formatMoney(res.prize, lang)})` : "Défaite en tournoi Org");
                }}
              >
                🎮 Match Tournoi Org (-1 AP)
              </button>
              <button
                className="btn btn-sm"
                disabled={state.ownTeam.org.prestige < 60}
                onClick={() => {
                  const res = playOrgTeamMatch(state, true);
                  if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                  onUpdate(res.next, res.won ? `🏆 MAJOR ORG GAGNÉ ! (+${formatMoney(res.prize, lang)})` : `Circuit Major Org terminé`);
                  notify(res.won ? "🏆 TON ORG EST CHAMPIONNE DU MAJOR !" : "Éliminé du Circuit Major");
                }}
              >
                {state.ownTeam.org.prestige >= 60 ? "🏆 Circuit Major (-1 AP)" : "🔒 Circuit Major (60+ Prestige)"}
              </button>
            </div>

            {state.ownTeam.members.length > 1 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                {state.ownTeam.members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const res = releaseOrgRosterMember(state, m.id);
                      if (!res.ok) { notify(res.msg); return; }
                      onUpdate(res.next, res.msg);
                      notify(res.msg);
                    }}
                    title="Transférer / Libérer (+$250 Trésorerie)"
                  >
                    💼 Vendre {m.name} (+$250)
                  </button>
                ))}
              </div>
            )}

            {state.ownTeam.members.length < 5 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 8 }}>
                {generateOrgScoutPool(`${state.year}-${state.month}`).map((cand) => (
                  <div key={cand.id} className="schedule-box" style={{ marginBottom: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                      <strong>{cand.flag} {cand.name}</strong>
                      <span className="tag">{cand.role} • {cand.elo}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>
                      Salaire demandé : {formatMoney(cand.askSalary, lang)}/mois
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => {
                          const res = recruitOrgPlayer(state, cand, 100);
                          if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                          onUpdate(res.next, `🤝 ${cand.name} recruté dans ${state.ownTeam?.name} !`);
                          notify(`${cand.name} recruté !`);
                        }}
                      >
                        Signer 100%
                      </button>
                      <button
                        className="btn btn-sm"
                        disabled={state.negotiationResults?.[cand.id] === "lost"}
                        onClick={() => {
                          const res = recruitOrgPlayer(state, cand, 85);
                          if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                          if (!res.accepted) {
                            onUpdate(res.next, `❌ ${cand.name} a refusé -15% salaire.`);
                            notify(res.reason ?? "Refusé");
                            return;
                          }
                          onUpdate(res.next, `🤝 ${cand.name} recruté à -15% salaire !`);
                          notify(`${cand.name} a accepté -15% !`);
                        }}
                      >
                        {state.negotiationResults?.[cand.id] === "lost" ? "Négo refusée" : "Négo -15%"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {state.year >= 2027 && state.ownTeam.members.length < 5 && (state.newgenPool ?? generateNewgensForYear(state.year, state.competitiveRegion ?? inferRegionFromOrigin(state.origin))).length > 0 && (
              <div style={{ marginTop: 8 }}>
                <strong>🌟 Pépites Newgens & Draft Académie (2027+)</strong>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                  {(state.newgenPool ?? generateNewgensForYear(state.year, state.competitiveRegion ?? inferRegionFromOrigin(state.origin))).map((ng) => (
                    <button
                      key={ng.id}
                      className="btn btn-sm"
                      onClick={() => {
                        const withPool = state.newgenPool ? state : { ...state, newgenPool: generateNewgensForYear(state.year, state.competitiveRegion ?? inferRegionFromOrigin(state.origin)) };
                        const res = draftNewgenIntoOrg(withPool, ng.id);
                        if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                        onUpdate(res.next, `🌟 Pépite draftée : ${ng.flag} ${ng.name} (${ng.age} ans, Pot. ${ng.potential}) !`);
                        notify(`${ng.name} rejoint ton Org !`);
                      }}
                    >
                      {ng.flag} {ng.name} ({ng.age}a • {ng.role} • {ng.elo} Elo) — 600 $
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode Coach Live BO3 */}
      {(state.isCoach || state.ownTeam?.org) && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            <div>
              <h3 style={{ margin: 0 }}>🎧 Mode Coach Live BO3</h3>
              <div className="muted" style={{ fontSize: 12 }}>
                Gère le BO3 map par map, appelle des pauses tactiques et décroche le trophée Coach of the Year ({state.coachAwards ?? 0}🏆).
              </div>
            </div>
            {!state.liveCoachMatch || state.liveCoachMatch.finished ? (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const res = startLiveCoachBo3(state);
                  if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                  onUpdate(res.next, "🎧 Coaching Live BO3 démarré (-1 AP) !");
                }}
              >
                ▶ Lancer BO3 Coach (-1 AP)
              </button>
            ) : (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const res = stepLiveCoachBo3(state, false);
                    if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                    onUpdate(res.next, `🎧 Map ${res.mapWon ? "gagnée" : "perdue"} (${res.next.liveCoachMatch?.scoreUs}-${res.next.liveCoachMatch?.scoreThem})`);
                  }}
                >
                  ▶ Jouer Map ({state.liveCoachMatch.mapNames[state.liveCoachMatch.mapIndex] ?? "Decider"})
                </button>
                <button
                  className="btn btn-sm"
                  disabled={state.liveCoachMatch.timeoutsLeft <= 0}
                  onClick={() => {
                    const res = stepLiveCoachBo3(state, true);
                    if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                    onUpdate(res.next, `⏸ Timeout tactique + Map ${res.mapWon ? "gagnée" : "perdue"} !`);
                  }}
                >
                  ⏸ Timeout ({state.liveCoachMatch.timeoutsLeft})
                </button>
              </div>
            )}
          </div>
          {state.liveCoachMatch && (
            <div className="row" style={{ fontSize: 12.5 }}>
              <span>Maps : {state.liveCoachMatch.mapNames.join(" • ")}</span>
              <strong>
                Score : {state.liveCoachMatch.scoreUs} - {state.liveCoachMatch.scoreThem} • Momentum {state.liveCoachMatch.momentum}%
                {state.liveCoachMatch.finished ? (state.liveCoachMatch.won ? " • 🏆 VICTOIRE" : " • ❌ DÉFAITE") : ""}
              </strong>
            </div>
          )}
        </div>
      )}

      {/* Gaming House & Investissements Pro */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>🏠 {pickLang(lang, { fr: "Gaming House & Investissements Pro", en: "Gaming House & Pro Investments", es: "Gaming House e Inversiones", pt: "Gaming House e Investimentos", ru: "Игровой дом и инвестиции", de: "Gaming House & Investments" })}</h3>
          <span className="tag tag-ok">{(state.ownedRealEstate ?? []).length}/{REAL_ESTATE_DEFS.length}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 8 }}>
          {REAL_ESTATE_DEFS.map((re) => {
            const owned = (state.ownedRealEstate ?? []).includes(re.id);
            return (
              <div key={re.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                  <strong>{re.name}</strong>
                  <span className="tag tag-gold">{formatMoney(re.cost, lang)}</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>{re.desc}</div>
                <button
                  className="btn btn-sm"
                  disabled={owned || state.money < re.cost}
                  onClick={() => {
                    const res = buyRealEstate(state, re.id);
                    if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                    onUpdate(res.next, `🏠 Achat : ${re.name} (${formatMoney(re.cost, lang)}) !`);
                    notify(`${re.name} acheté !`);
                  }}
                >
                  {owned ? `✓ ${tr(lang, "Possédé")}` : tr(lang, "Acheter")}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* LOT BA — Gaming House Upgrades */}
      <div className="card">
        <h3 style={{ marginBottom: 10 }}>🏢 {pickLang(lang, { fr: "Améliorations Gaming House", en: "Gaming House Upgrades", es: "Mejoras Gaming House", pt: "Melhorias Gaming House", ru: "Улучшения Gaming House", de: "Gaming House Upgrades" })}</h3>
        <div className="grid-auto">
          {GAMING_HOUSE_UPGRADES.map((u) => {
            const owned = (state.gamingHouseUpgrades ?? []).includes(u.id);
            return (
              <div key={u.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{u.name}</strong>
                  <span className="tag tag-gold">{formatMoney(u.cost, lang)}</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>{u.desc}</div>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={owned || (!state.ownTeam && !state.contract) || state.money < u.cost}
                  onClick={() => {
                    const res = buyGamingHouseUpgrade(state, u.id);
                    if (!res.ok) { notify(res.msg); return; }
                    onUpdate(res.next, res.msg);
                    notify(res.msg);
                  }}
                >
                  {owned ? pickLang(lang, { fr: "✓ Installée", en: "✓ Installed", es: "✓ Instalada", pt: "✓ Instalada", ru: "✓ Установлено", de: "✓ Installiert" }) : (!state.ownTeam && !state.contract) ? "🔒 Org / Pro" : pickLang(lang, { fr: "Installer", en: "Install", es: "Instalar", pt: "Instalar", ru: "Установить", de: "Installieren" })}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Financial Ledger */}
      <div className="card">
        <h3 style={{ marginBottom: 10 }}>{pickLang(lang, { fr: "Journal Financier de la Structure", en: "Organization Financial Ledger", es: "Libro Financiero", pt: "Livro Financeiro", ru: "Финансовый журнал", de: "Finanzbuch der Organisation" })}</h3>
        {ledger.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5 }}>{pickLang(lang, { fr: "Aucun mouvement financier enregistré pour le moment.", en: "No financial entries recorded yet.", es: "Sin movimientos registrados.", pt: "Sem movimentações ainda.", ru: "Финансовых записей пока нет.", de: "Noch keine Einträge." })}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 240, overflowY: "auto" }}>
            {ledger.map((entry) => (
              <div key={entry.id} className="row" style={{ padding: "7px 10px" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11 }}>{entry.date}</span>
                  <strong style={{ fontSize: 12.5 }}>{entry.label}</strong>
                  <span className="tag" style={{ fontSize: 9.5 }}>{entry.kind.toUpperCase()}</span>
                </div>
                <span style={{ fontFamily: "var(--mono)", fontWeight: 800, color: entry.amount >= 0 ? "var(--green)" : "var(--red)" }}>
                  {entry.amount >= 0 ? `+${formatMoney(entry.amount, lang)}` : formatMoney(entry.amount, lang)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
