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
import { buyGamingHouseUpgrade, GAMING_HOUSE_UPGRADES, getGamingHouseUpgradeText } from "../../engine/overwatchAndUpgradesEngine";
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
  const tierObj = getTierObjectives(state, lang);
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
      notify(pickLang(lang, {
        fr: "Propositions déjà envoyées par le coach ce mois-ci (1×/mois).",
        en: "Coach proposals already sent this month (1×/mo).",
        es: "Propuestas del coach ya enviadas este mes (1×/mes).",
        pt: "Propostas do coach já enviadas neste mês (1×/mês).",
        ru: "Предложения тренера уже отправлены в этом месяце (1×/мес).",
        de: "Coach-Vorschläge diesen Monat bereits gesendet (1×/Mon.)."
      }));
      return;
    }
    const fresh = generateCoachProposals(state, lang);
    const nonPending = proposals.filter((p) => p.status !== "pending").slice(0, 6);
    onUpdate(
      { ...state, coachProposals: [...fresh, ...nonPending], coachProposalMonthKey: currentMonthKey },
      pickLang(lang, {
        fr: `🧠 ${coachName} t'a envoyé ${fresh.length} proposition(s) de tournoi.`,
        en: `🧠 ${coachName} sent you ${fresh.length} tournament proposal(s).`,
        es: `🧠 ${coachName} te envió ${fresh.length} propuesta(s) de torneo.`,
        pt: `🧠 ${coachName} enviou ${fresh.length} proposta(s) de torneio.`,
        ru: `🧠 ${coachName} отправил ${fresh.length} предлож. турниров.`,
        de: `🧠 ${coachName} hat dir ${fresh.length} Turniervorschlag/-vorschläge gesendet.`
      })
    );
    notify(pickLang(lang, {
      fr: `${fresh.length} nouvelle(s) proposition(s) du coach !`,
      en: `${fresh.length} new coach proposal(s)!`,
      es: `¡${fresh.length} nueva(s) propuesta(s) del coach!`,
      pt: `${fresh.length} nova(s) proposta(s) do coach!`,
      ru: `Новые предложения тренера: ${fresh.length}!`,
      de: `${fresh.length} neue(r) Coach-Vorschlag/-Vorschläge!`
    }));
  };

  const handleAcceptProposal = (prop: CoachProposal) => {
    if (state.ap <= 0) {
      notify(pickLang(lang, {
        fr: "Plus d'AP disponible aujourd'hui (1 AP requis).",
        en: "No AP left today (1 AP required).",
        es: "Sin AP hoy (se requiere 1 AP).",
        pt: "Sem AP hoje (1 AP necessário).",
        ru: "Нет AP на сегодня (нужен 1 AP).",
        de: "Keine AP mehr übrig (1 AP benötigt)."
      }));
      return;
    }
    const currentHalfYearKey = `${state.year}-H${state.month < 6 ? 1 : 2}`;
    const oqQualified = Boolean(
      state.openQualifierState?.qualified &&
      state.openQualifierState.halfYearKey === currentHalfYearKey
    );
    if (prop.tier === "MAJOR" && state.majorRosterLockedUntil && !oqQualified) {
      notify(pickLang(lang, {
        fr: `⚠️ Valve Roster Lock (${state.majorRosterLockedUntil}) : gagne d'abord l'Open Qualifier / RMR dans Compétitions !`,
        en: `⚠️ Valve Roster Lock (${state.majorRosterLockedUntil}): win the Open Qualifier / RMR in Comps first!`,
        es: `⚠️ Valve Roster Lock (${state.majorRosterLockedUntil}): ¡gana antes el Open Qualifier / RMR en Torneos!`,
        pt: `⚠️ Valve Roster Lock (${state.majorRosterLockedUntil}): vença antes o Open Qualifier / RMR em Torneios!`,
        ru: `⚠️ Valve Roster Lock (${state.majorRosterLockedUntil}): сначала выиграй Open Qualifier / RMR в турнирах!`,
        de: `⚠️ Valve Roster Lock (${state.majorRosterLockedUntil}): gewinne zuerst den Open Qualifier / RMR!`
      }));
      return;
    }
    const playerPays = !state.contract;
    const totalCost = playerPays ? prop.entryFee + prop.travelCost : 0;
    if (state.money < totalCost) {
      notify(pickLang(lang, {
        fr: `Budget insuffisant (${formatMoney(totalCost, lang)} requis).`,
        en: `Insufficient funds (${formatMoney(totalCost, lang)} required).`,
        es: `Saldo insuficiente (${formatMoney(totalCost, lang)} requeridos).`,
        pt: `Saldo insuficiente (${formatMoney(totalCost, lang)} necessários).`,
        ru: `Недостаточно средств (нужно ${formatMoney(totalCost, lang)}).`,
        de: `Nicht genug Geld (${formatMoney(totalCost, lang)} benötigt).`
      }));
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
      newLedger.unshift({
        id: `led-fee-${Date.now()}`,
        date: dateStr,
        label: pickLang(lang, { fr: `Inscription ${prop.eventName}`, en: `Entry ${prop.eventName}`, es: `Inscripción ${prop.eventName}`, pt: `Inscrição ${prop.eventName}`, ru: `Взнос ${prop.eventName}`, de: `Startgeld ${prop.eventName}` }),
        amount: -prop.entryFee,
        kind: "entry"
      });
    }
    if (prop.travelCost > 0) {
      newLedger.unshift({
        id: `led-trv-${Date.now()}`,
        date: dateStr,
        label: pickLang(lang, { fr: `Voyage ${prop.location}`, en: `Travel ${prop.location}`, es: `Viaje ${prop.location}`, pt: `Viagem ${prop.location}`, ru: `Перелёт ${prop.location}`, de: `Reise ${prop.location}` }),
        amount: -prop.travelCost,
        kind: "travel"
      });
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
        finalNext = applyDerbyOutcome(finalNext, activeDerby.label, wonSTier, lang);
        extraTag += ` • ⚔️ ${activeDerby.label}`;
      }
    }
    onUpdate(
      finalNext,
      won
        ? pickLang(lang, {
            fr: `🏆 Coach [${prop.eventName}] : Victoire ! (+${formatMoney(playerCut, lang)} perso, +${formatMoney(orgCut, lang)} structure)${extraTag}`,
            en: `🏆 Coach [${prop.eventName}]: Victory! (+${formatMoney(playerCut, lang)} you, +${formatMoney(orgCut, lang)} org)${extraTag}`,
            es: `🏆 Coach [${prop.eventName}]: ¡Victoria! (+${formatMoney(playerCut, lang)} tú, +${formatMoney(orgCut, lang)} club)${extraTag}`,
            pt: `🏆 Coach [${prop.eventName}]: Vitória! (+${formatMoney(playerCut, lang)} vc, +${formatMoney(orgCut, lang)} org)${extraTag}`,
            ru: `🏆 Тренер [${prop.eventName}]: Победа! (+${formatMoney(playerCut, lang)} тебе, +${formatMoney(orgCut, lang)} клуб)${extraTag}`,
            de: `🏆 Coach [${prop.eventName}]: Sieg! (+${formatMoney(playerCut, lang)} du, +${formatMoney(orgCut, lang)} Org)${extraTag}`
          })
        : pickLang(lang, {
            fr: `📉 Coach [${prop.eventName}] : Éliminé (+${formatMoney(playerCut, lang)}).${extraTag}`,
            en: `📉 Coach [${prop.eventName}]: Eliminated (+${formatMoney(playerCut, lang)}).${extraTag}`,
            es: `📉 Coach [${prop.eventName}]: Eliminado (+${formatMoney(playerCut, lang)}).${extraTag}`,
            pt: `📉 Coach [${prop.eventName}]: Eliminado (+${formatMoney(playerCut, lang)}).${extraTag}`,
            ru: `📉 Тренер [${prop.eventName}]: Вылет (+${formatMoney(playerCut, lang)}).${extraTag}`,
            de: `📉 Coach [${prop.eventName}]: Ausgeschieden (+${formatMoney(playerCut, lang)}).${extraTag}`
          })
    );
    notify(won
      ? pickLang(lang, { fr: `🏆 Victoire : ${prop.eventName} !`, en: `🏆 Victory: ${prop.eventName}!`, es: `🏆 Victoria: ${prop.eventName}!`, pt: `🏆 Vitória: ${prop.eventName}!`, ru: `🏆 Победа: ${prop.eventName}!`, de: `🏆 Sieg: ${prop.eventName}!` })
      : pickLang(lang, { fr: `Éliminé de ${prop.eventName}.`, en: `Eliminated from ${prop.eventName}.`, es: `Eliminado de ${prop.eventName}.`, pt: `Eliminado de ${prop.eventName}.`, ru: `Вылет из ${prop.eventName}.`, de: `Ausgeschieden aus ${prop.eventName}.` }));
  };

  const handleDeclineProposal = (prop: CoachProposal) => {
    const nextProposals = proposals.map((p) =>
      p.id === prop.id ? { ...p, status: "declined" as const } : p
    );
    const msg = pickLang(lang, {
      fr: `Proposition refusée : ${prop.eventName}`,
      en: `Proposal declined: ${prop.eventName}`,
      es: `Propuesta rechazada: ${prop.eventName}`,
      pt: `Proposta recusada: ${prop.eventName}`,
      ru: `Предложение отклонено: ${prop.eventName}`,
      de: `Vorschlag abgelehnt: ${prop.eventName}`
    });
    onUpdate({ ...state, coachProposals: nextProposals }, `🚫 ${msg}`);
    notify(msg);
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
      `🚀 ${state.ownTeam.name} → ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]} !`
    );
    notify(pickLang(lang, {
      fr: `Promotion validée : ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]} !`,
      en: `Promotion confirmed: ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]}!`,
      es: `¡Ascenso confirmado: ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]}!`,
      pt: `Promoção confirmada: ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]}!`,
      ru: `Повышение: ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]}!`,
      de: `Aufstieg bestätigt: ${TIER_LABEL[nextTier as 0 | 3 | 2 | 1]}!`
    }));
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
              <span className="tag">{state.contract ? pickLang(lang, { fr: "Sous contrat", en: "Signed", es: "Con contrato", pt: "Sob contrato", ru: "На контракте", de: "Unter Vertrag" }) : state.ownTeam ? pickLang(lang, { fr: "Ta structure", en: "Your org", es: "Tu club", pt: "Sua org", ru: "Твой клуб", de: "Deine Org" }) : pickLang(lang, { fr: "Indépendant", en: "Independent", es: "Independiente", pt: "Independente", ru: "Свободный", de: "Unabhängig" })}</span>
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
                            const res = extendTeammateContract(state, e.name, 12, lang);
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
                ? pickLang(lang, {
                    fr: "Niveau Amateur/T3 : LANs locales & ESEA uniquement (zéro Open Qualifier Major).",
                    en: "Amateur/T3 level: local LANs & ESEA only (no Major Open Qualifiers).",
                    es: "Nivel Amateur/T3: solo LAN locales y ESEA (sin Open Qualifier Major).",
                    pt: "Nível Amador/T3: apenas LANs locais e ESEA (sem Open Qualifier Major).",
                    ru: "Уровень Аматор/T3: только локальные LAN и ESEA (без открытых квал на Major).",
                    de: "Amateur-/T3-Level: nur lokale LANs & ESEA (keine Major-Open-Qualifiers)."
                  })
                : tier === 2
                  ? pickLang(lang, {
                      fr: "Niveau Tier 2 : accès aux Qualifiers Major (Minor / RMR / VRS selon l'ère).",
                      en: "Tier 2 level: access to Major Qualifiers (Minor / RMR / VRS by era).",
                      es: "Nivel Tier 2: acceso a Qualifiers Major (Minor / RMR / VRS según era).",
                      pt: "Nível Tier 2: acesso aos Qualifiers Major (Minor / RMR / VRS por era).",
                      ru: "Уровень Tier 2: доступ к квалам Major (Minor / RMR / VRS по эпохе).",
                      de: "Tier-2-Level: Zugang zu Major-Qualifiers (Minor / RMR / VRS je Ära)."
                    })
                  : pickLang(lang, {
                      fr: "Niveau Tier 1 : invitations S-Tier & Majors HLTV.",
                      en: "Tier 1 level: S-Tier & HLTV Major invitations.",
                      es: "Nivel Tier 1: invitaciones S-Tier y Majors HLTV.",
                      pt: "Nível Tier 1: convites S-Tier e Majors HLTV.",
                      ru: "Уровень Tier 1: приглашения на S-Tier и HLTV Majors.",
                      de: "Tier-1-Level: S-Tier- & HLTV-Major-Einladungen."
                    })}
            </div>
          </div>
        </div>

        {pendingProposals.length === 0 ? (
          <div className="schedule-box muted" style={{ marginBottom: 0 }}>
            {pickLang(lang, {
              fr: `Aucune proposition en attente. Clique sur « Demander des tournois au Coach » pour recevoir des invitations adaptées à ton Tier et à l'ère ${state.year}.`,
              en: `No pending proposals. Click "Ask Coach for Tournaments" to receive invites tailored to your Tier and the ${state.year} era.`,
              es: `Sin propuestas pendientes. Pulsa «Pedir torneos al Coach» para recibir invitaciones acordes a tu Tier y al año ${state.year}.`,
              pt: `Sem propostas pendentes. Clique em «Pedir torneios ao Coach» para receber convites do seu Tier em ${state.year}.`,
              ru: `Нет активных предложений. Нажми «Запросить турниры», чтобы получить приглашения для твоего тира в ${state.year} г.`,
              de: `Keine offenen Vorschläge. Klicke auf „Coach nach Turnieren fragen“ für passende Einladungen (${state.year}).`
            })}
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
                    {pickLang(lang, { fr: "Frais", en: "Fees", es: "Coste", pt: "Custos", ru: "Взнос", de: "Kosten" })} : <strong>{cost === 0 ? pickLang(lang, { fr: "Pris en charge / Gratuit", en: "Covered / Free", es: "Cubierto / Gratis", pt: "Coberto / Grátis", ru: "Оплачено / Бесплатно", de: "Gedeckt / Gratis" }) : formatMoney(cost, lang)}</strong> • Cashprize : <strong style={{ color: "var(--green)" }}>{formatMoney(p.prize, lang)}</strong>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                    <button className="btn btn-primary btn-sm" disabled={!canAccept} onClick={() => handleAcceptProposal(p)}>
                      {pickLang(lang, { fr: "Accepter (-1 AP)", en: "Accept (-1 AP)", es: "Aceptar (-1 AP)", pt: "Aceitar (-1 AP)", ru: "Принять (-1 AP)", de: "Annehmen (-1 AP)" })}
                    </button>
                    <button className="btn btn-sm" onClick={() => handleDeclineProposal(p)}>
                      {pickLang(lang, { fr: "Refuser", en: "Decline", es: "Rechazar", pt: "Recusar", ru: "Отклонить", de: "Ablehnen" })}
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
              {tierObj.isSignedOrg
                ? pickLang(lang, { fr: "Objectifs contractuels de ta structure actuelle.", en: "Contractual goals for your current org.", es: "Objetivos contractuales de tu club actual.", pt: "Objetivos contratuais da sua org atual.", ru: "Контрактные цели твоего клуба.", de: "Vertragsziele deiner aktuellen Org." })
                : pickLang(lang, { fr: "Valide ces objectifs pour faire monter ta propre équipe.", en: "Complete these goals to promote your own team.", es: "Completa estos objetivos para ascender tu equipo.", pt: "Conclua estas metas para promover seu time.", ru: "Выполни цели для повышения своей команды.", de: "Erfülle diese Ziele für den Aufstieg deines Teams." })}
            </div>
          </div>
          {!tierObj.isSignedOrg && state.ownTeam && tier !== 1 && (
            <button className="btn btn-primary btn-sm" disabled={!tierObj.allDone} onClick={handlePromoteOwnTeam}>
              {tierObj.allDone
                ? pickLang(lang, { fr: "🚀 Valider la montée de Tier", en: "🚀 Confirm Tier Promotion", es: "🚀 Confirmar ascenso", pt: "🚀 Confirmar promoção", ru: "🚀 Повысить тир", de: "🚀 Tier-Aufstieg bestätigen" })
                : pickLang(lang, { fr: "Objectifs incomplets", en: "Goals incomplete", es: "Objetivos incompletos", pt: "Metas incompletas", ru: "Цели не выполнены", de: "Ziele offen" })}
            </button>
          )}
        </div>
        <div className="grid-auto">
          {tierObj.objectives.map((obj) => (
            <div key={obj.id} className="row" style={{ borderColor: obj.done ? "rgba(56, 193, 114, 0.5)" : "var(--border)" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 12.5 }}>{obj.done ? "✅" : "⏳"} {obj.label}</div>
                <div className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Cible", en: "Target", es: "Meta", pt: "Meta", ru: "Цель", de: "Ziel" })}: {obj.target}</div>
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
              {pickLang(lang, {
                fr: `Fonde ta propre org (${formatMoney(12000, lang)}), recrute un roster de 5 joueurs, gère la trésorerie et vise le Major !`,
                en: `Found your own org (${formatMoney(12000, lang)}), sign a 5-player roster, manage treasury and aim for the Major!`,
                es: `Funda tu propio club (${formatMoney(12000, lang)}), ficha a 5 jugadores, gestiona la caja y ve a por el Major!`,
                pt: `Funde sua própria org (${formatMoney(12000, lang)}), monte um elenco de 5, gerencie o caixa e mire o Major!`,
                ru: `Основай свой клуб (${formatMoney(12000, lang)}), собери состав из 5 игроков, управляй бюджетом и бери Major!`,
                de: `Gründe deine eigene Org (${formatMoney(12000, lang)}), stelle 5 Spieler auf, verwalte die Kasse und hol dir das Major!`
              })}
            </div>
          </div>
          {state.ownTeam?.org && (
            <span className="tag tag-gold">
              {pickLang(lang, { fr: "Prestige", en: "Prestige", es: "Prestigio", pt: "Prestígio", ru: "Престиж", de: "Prestige" })} {state.ownTeam.org.prestige}/100 • {pickLang(lang, { fr: "Trésorerie", en: "Treasury", es: "Caja", pt: "Caixa", ru: "Казна", de: "Kasse" })} {formatMoney(state.ownTeam.org.treasury, lang)}
            </span>
          )}
        </div>

        {!state.ownTeam?.org ? (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input className="input" value={newOrgName} onChange={(e) => setNewOrgName(e.target.value)} placeholder={pickLang(lang, { fr: "Nom de l'org", en: "Org name", es: "Nombre del club", pt: "Nome da org", ru: "Название клуба", de: "Org-Name" })} maxLength={28} />
            <input className="input" style={{ width: 80 }} value={newOrgTag} onChange={(e) => setNewOrgTag(e.target.value)} placeholder="TAG" maxLength={4} />
            <button
              className="btn btn-primary btn-sm"
              disabled={!canFoundEndgameOrg(state, lang).ok}
              onClick={() => {
                const res = foundEndgameOrg(state, newOrgName, newOrgTag, lang);
                if (!res.ok) { notify(res.reason ?? "Error"); return; }
                const msg = pickLang(lang, {
                  fr: `Structure fondée : [${newOrgTag.toUpperCase()}] ${newOrgName} !`,
                  en: `Org founded: [${newOrgTag.toUpperCase()}] ${newOrgName}!`,
                  es: `Club fundado: [${newOrgTag.toUpperCase()}] ${newOrgName}!`,
                  pt: `Org fundada: [${newOrgTag.toUpperCase()}] ${newOrgName}!`,
                  ru: `Клуб основан: [${newOrgTag.toUpperCase()}] ${newOrgName}!`,
                  de: `Org gegründet: [${newOrgTag.toUpperCase()}] ${newOrgName}!`
                });
                onUpdate(res.next, `🏢 ${msg}`);
                notify(msg);
              }}
            >
              {canFoundEndgameOrg(state, lang).ok
                ? pickLang(lang, {
                    fr: `Fonder ma Structure (${formatMoney(12000, lang)})`,
                    en: `Found my Org (${formatMoney(12000, lang)})`,
                    es: `Fundar Club (${formatMoney(12000, lang)})`,
                    pt: `Fundar Org (${formatMoney(12000, lang)})`,
                    ru: `Основать клуб (${formatMoney(12000, lang)})`,
                    de: `Org gründen (${formatMoney(12000, lang)})`
                  })
                : `🔒 ${pickLang(lang, {
                    fr: `${formatMoney(12000, lang)} requis pour fonder ta structure.`,
                    en: `${formatMoney(12000, lang)} required to found your org.`,
                    es: `${formatMoney(12000, lang)} requeridos para fundar tu club.`,
                    pt: `${formatMoney(12000, lang)} necessários para fundar sua org.`,
                    ru: `Нужно ${formatMoney(12000, lang)} для создания клуба.`,
                    de: `${formatMoney(12000, lang)} nötig, um deine Org zu gründen.`
                  })}`}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span className="tag tag-ok">Roster : {state.ownTeam.members.length}/5</span>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const res = playOrgTeamMatch(state, false, lang);
                  if (!res.ok) { notify(res.reason ?? "Error"); return; }
                  onUpdate(
                    res.next,
                    res.won
                      ? pickLang(lang, { fr: `🏆 Victoire Org (+${formatMoney(res.prize, lang)})`, en: `🏆 Org Victory (+${formatMoney(res.prize, lang)})`, es: `🏆 Victoria Club (+${formatMoney(res.prize, lang)})`, pt: `🏆 Vitória Org (+${formatMoney(res.prize, lang)})`, ru: `🏆 Победа клуба (+${formatMoney(res.prize, lang)})`, de: `🏆 Org-Sieg (+${formatMoney(res.prize, lang)})` })
                      : pickLang(lang, { fr: `📉 Défaite Org (+${formatMoney(res.prize, lang)})`, en: `📉 Org Defeat (+${formatMoney(res.prize, lang)})`, es: `📉 Derrota Club (+${formatMoney(res.prize, lang)})`, pt: `📉 Derrota Org (+${formatMoney(res.prize, lang)})`, ru: `📉 Поражение клуба (+${formatMoney(res.prize, lang)})`, de: `📉 Org-Niederlage (+${formatMoney(res.prize, lang)})` })
                  );
                  notify(
                    res.won
                      ? pickLang(lang, { fr: `🏆 Victoire Org ! (+${formatMoney(res.prize, lang)})`, en: `🏆 Org Victory! (+${formatMoney(res.prize, lang)})`, es: `🏆 ¡Victoria Club! (+${formatMoney(res.prize, lang)})`, pt: `🏆 Vitória Org! (+${formatMoney(res.prize, lang)})`, ru: `🏆 Победа клуба! (+${formatMoney(res.prize, lang)})`, de: `🏆 Org-Sieg! (+${formatMoney(res.prize, lang)})` })
                      : pickLang(lang, { fr: "Défaite en tournoi Org", en: "Org tournament defeat", es: "Derrota en torneo de club", pt: "Derrota em torneio da org", ru: "Поражение на турнире клуба", de: "Org-Turnier-Niederlage" })
                  );
                }}
              >
                {pickLang(lang, { fr: "🎮 Match Tournoi Org (-1 AP)", en: "🎮 Org Tournament Match (-1 AP)", es: "🎮 Partido Torneo Club (-1 AP)", pt: "🎮 Jogo Torneio Org (-1 AP)", ru: "🎮 Матч турнира клуба (-1 AP)", de: "🎮 Org-Turniermatch (-1 AP)" })}
              </button>
              <button
                className="btn btn-sm"
                disabled={state.ownTeam.org.prestige < 60}
                onClick={() => {
                  const res = playOrgTeamMatch(state, true, lang);
                  if (!res.ok) { notify(res.reason ?? "Error"); return; }
                  onUpdate(
                    res.next,
                    res.won
                      ? pickLang(lang, { fr: `🏆 MAJOR ORG GAGNÉ ! (+${formatMoney(res.prize, lang)})`, en: `🏆 ORG MAJOR WON! (+${formatMoney(res.prize, lang)})`, es: `🏆 ¡MAJOR DEL CLUB GANADO! (+${formatMoney(res.prize, lang)})`, pt: `🏆 MAJOR DA ORG VENCIDO! (+${formatMoney(res.prize, lang)})`, ru: `🏆 MAJOR КЛУБА ВЫИГРАН! (+${formatMoney(res.prize, lang)})`, de: `🏆 ORG-MAJOR GEWONNEN! (+${formatMoney(res.prize, lang)})` })
                      : pickLang(lang, { fr: "Circuit Major Org terminé", en: "Org Major Circuit ended", es: "Circuito Major finalizado", pt: "Circuito Major encerrado", ru: "Путь на Major завершён", de: "Org-Major-Run beendet" })
                  );
                  notify(
                    res.won
                      ? pickLang(lang, { fr: "🏆 TON ORG EST CHAMPIONNE DU MAJOR !", en: "🏆 YOUR ORG WON THE MAJOR!", es: "🏆 ¡TU CLUB ES CAMPEÓN DEL MAJOR!", pt: "🏆 SUA ORG É CAMPEÃ DO MAJOR!", ru: "🏆 ТВОЙ КЛУБ ВЫИГРАЛ MAJOR!", de: "🏆 DEINE ORG IST MAJOR-CHAMPION!" })
                      : pickLang(lang, { fr: "Éliminé du Circuit Major", en: "Eliminated from Major Circuit", es: "Eliminado del Circuito Major", pt: "Eliminado do Circuito Major", ru: "Вылет с Major-турнира", de: "Aus dem Major ausgeschieden" })
                  );
                }}
              >
                {state.ownTeam.org.prestige >= 60
                  ? pickLang(lang, { fr: "🏆 Circuit Major (-1 AP)", en: "🏆 Major Circuit (-1 AP)", es: "🏆 Circuito Major (-1 AP)", pt: "🏆 Circuito Major (-1 AP)", ru: "🏆 Путь к Major (-1 AP)", de: "🏆 Major-Circuit (-1 AP)" })
                  : pickLang(lang, { fr: "🔒 Circuit Major (60+ Prestige)", en: "🔒 Major Circuit (60+ Prestige)", es: "🔒 Circuito Major (60+ Prestigio)", pt: "🔒 Circuito Major (60+ Prestígio)", ru: "🔒 Путь к Major (60+ престижа)", de: "🔒 Major-Circuit (60+ Prestige)" })}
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
                      const res = releaseOrgRosterMember(state, m.id, lang);
                      if (!res.ok) { notify(res.msg); return; }
                      onUpdate(res.next, res.msg);
                      notify(res.msg);
                    }}
                    title={pickLang(lang, { fr: `Transférer / Libérer (+${formatMoney(250, lang)} Trésorerie)`, en: `Transfer / Release (+${formatMoney(250, lang)} Treasury)`, es: `Traspasar / Liberar (+${formatMoney(250, lang)} Caja)`, pt: `Transferir / Liberar (+${formatMoney(250, lang)} Caixa)`, ru: `Продать / отпустить (+${formatMoney(250, lang)} казна)`, de: `Verkaufen / Entlassen (+${formatMoney(250, lang)} Kasse)` })}
                  >
                    💼 {pickLang(lang, { fr: "Vendre", en: "Sell", es: "Vender", pt: "Vender", ru: "Продать", de: "Verkaufen" })} {m.name} (+{formatMoney(250, lang)})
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
                      {pickLang(lang, {
                        fr: `Salaire demandé : ${formatMoney(cand.askSalary, lang)}/mois`,
                        en: `Asking salary: ${formatMoney(cand.askSalary, lang)}/mo`,
                        es: `Salario pedido: ${formatMoney(cand.askSalary, lang)}/mes`,
                        pt: `Salário pedido: ${formatMoney(cand.askSalary, lang)}/mês`,
                        ru: `Запрос ЗП: ${formatMoney(cand.askSalary, lang)}/мес`,
                        de: `Gehaltswunsch: ${formatMoney(cand.askSalary, lang)}/Mon.`
                      })}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => {
                          const res = recruitOrgPlayer(state, cand, 100, lang);
                          if (!res.ok) { notify(res.reason ?? "Error"); return; }
                          onUpdate(res.next, pickLang(lang, {
                            fr: `🤝 ${cand.name} recruté dans ${state.ownTeam?.name} !`,
                            en: `🤝 ${cand.name} signed for ${state.ownTeam?.name}!`,
                            es: `🤝 ${cand.name} fichado por ${state.ownTeam?.name}!`,
                            pt: `🤝 ${cand.name} contratado por ${state.ownTeam?.name}!`,
                            ru: `🤝 ${cand.name} подписан в ${state.ownTeam?.name}!`,
                            de: `🤝 ${cand.name} für ${state.ownTeam?.name} verpflichtet!`
                          }));
                          notify(pickLang(lang, {
                            fr: `${cand.name} recruté !`,
                            en: `${cand.name} signed!`,
                            es: `¡${cand.name} fichado!`,
                            pt: `${cand.name} contratado!`,
                            ru: `${cand.name} подписан!`,
                            de: `${cand.name} verpflichtet!`
                          }));
                        }}
                      >
                        {pickLang(lang, { fr: "Signer 100%", en: "Sign 100%", es: "Fichar 100%", pt: "Assinar 100%", ru: "Подписать 100%", de: "100% verpflichten" })}
                      </button>
                      <button
                        className="btn btn-sm"
                        disabled={state.negotiationResults?.[cand.id] === "lost"}
                        onClick={() => {
                          const res = recruitOrgPlayer(state, cand, 85, lang);
                          if (!res.ok) { notify(res.reason ?? "Error"); return; }
                          if (!res.accepted) {
                            onUpdate(res.next, pickLang(lang, {
                              fr: `❌ ${cand.name} a refusé -15% salaire.`,
                              en: `❌ ${cand.name} declined -15% salary.`,
                              es: `❌ ${cand.name} rechazó -15% de salario.`,
                              pt: `❌ ${cand.name} recusou -15% de salário.`,
                              ru: `❌ ${cand.name} отклонил -15% ЗП.`,
                              de: `❌ ${cand.name} lehnte -15% Gehalt ab.`
                            }));
                            notify(res.reason ?? pickLang(lang, { fr: "Refusé", en: "Declined", es: "Rechazado", pt: "Recusado", ru: "Отказ", de: "Abgelehnt" }));
                            return;
                          }
                          onUpdate(res.next, pickLang(lang, {
                            fr: `🤝 ${cand.name} recruté à -15% salaire !`,
                            en: `🤝 ${cand.name} signed at -15% salary!`,
                            es: `🤝 ¡${cand.name} fichado con -15%!`,
                            pt: `🤝 ${cand.name} contratado com -15%!`,
                            ru: `🤝 ${cand.name} подписан на -15% ЗП!`,
                            de: `🤝 ${cand.name} mit -15% Gehalt verpflichtet!`
                          }));
                          notify(pickLang(lang, {
                            fr: `${cand.name} a accepté -15% !`,
                            en: `${cand.name} accepted -15%!`,
                            es: `¡${cand.name} aceptó -15%!`,
                            pt: `${cand.name} aceitou -15%!`,
                            ru: `${cand.name} принял -15%!`,
                            de: `${cand.name} hat -15% akzeptiert!`
                          }));
                        }}
                      >
                        {state.negotiationResults?.[cand.id] === "lost"
                          ? pickLang(lang, { fr: "Négo refusée", en: "Offer rejected", es: "Rechazado", pt: "Recusado", ru: "Отказ", de: "Abgelehnt" })
                          : pickLang(lang, { fr: "Négo -15%", en: "Offer -15%", es: "Negociar -15%", pt: "Negociar -15%", ru: "Торг -15%", de: "Verh. -15%" })}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {state.year >= 2027 && state.ownTeam.members.length < 5 && (state.newgenPool ?? generateNewgensForYear(state.year, state.competitiveRegion ?? inferRegionFromOrigin(state.origin))).length > 0 && (
              <div style={{ marginTop: 8 }}>
                <strong>🌟 {pickLang(lang, { fr: "Pépites Newgens & Draft Académie (2027+)", en: "Newgen Prodigies & Academy Draft (2027+)", es: "Promesas Newgen y Draft (2027+)", pt: "Prodígios Newgen e Draft (2027+)", ru: "Ньюгены и драфт академии (2027+)", de: "Newgen-Talente & Draft (2027+)" })}</strong>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                  {(state.newgenPool ?? generateNewgensForYear(state.year, state.competitiveRegion ?? inferRegionFromOrigin(state.origin))).map((ng) => (
                    <button
                      key={ng.id}
                      className="btn btn-sm"
                      onClick={() => {
                        const withPool = state.newgenPool ? state : { ...state, newgenPool: generateNewgensForYear(state.year, state.competitiveRegion ?? inferRegionFromOrigin(state.origin)) };
                        const res = draftNewgenIntoOrg(withPool, ng.id, lang);
                        if (!res.ok) { notify(res.reason ?? "Error"); return; }
                        onUpdate(res.next, pickLang(lang, {
                          fr: `🌟 Pépite draftée : ${ng.flag} ${ng.name} (${ng.age} ans, Pot. ${ng.potential}) !`,
                          en: `🌟 Prodigy drafted: ${ng.flag} ${ng.name} (${ng.age} y/o, Pot. ${ng.potential})!`,
                          es: `🌟 Promesa drafteada: ${ng.flag} ${ng.name} (${ng.age} años, Pot. ${ng.potential})!`,
                          pt: `🌟 Prodígio draftado: ${ng.flag} ${ng.name} (${ng.age} anos, Pot. ${ng.potential})!`,
                          ru: `🌟 Драфт: ${ng.flag} ${ng.name} (${ng.age} лет, Пот. ${ng.potential})!`,
                          de: `🌟 Talent gedraftet: ${ng.flag} ${ng.name} (${ng.age} J., Pot. ${ng.potential})!`
                        }));
                        notify(pickLang(lang, {
                          fr: `${ng.name} rejoint ton Org !`,
                          en: `${ng.name} joined your Org!`,
                          es: `¡${ng.name} se unió a tu club!`,
                          pt: `${ng.name} entrou na sua org!`,
                          ru: `${ng.name} присоединился к клубу!`,
                          de: `${ng.name} trat deiner Org bei!`
                        }));
                      }}
                    >
                      {ng.flag} {ng.name} ({ng.age} • {ng.role} • {ng.elo} Elo) — {formatMoney(600, lang)}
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
              <h3 style={{ margin: 0 }}>🎧 {pickLang(lang, { fr: "Mode Coach Live BO3", en: "Live BO3 Coach Mode", es: "Modo Coach BO3 en vivo", pt: "Modo Coach BO3 ao vivo", ru: "Режим тренера BO3", de: "Live-BO3-Coach-Modus" })}</h3>
              <div className="muted" style={{ fontSize: 12 }}>
                {pickLang(lang, {
                  fr: `Gère le BO3 map par map, appelle des pauses tactiques et décroche le trophée Coach of the Year (${state.coachAwards ?? 0}🏆).`,
                  en: `Manage the BO3 map by map, call tactical timeouts and chase Coach of the Year (${state.coachAwards ?? 0}🏆).`,
                  es: `Gestiona el BO3 mapa a mapa, pide pausas tácticas y busca el premio Coach of the Year (${state.coachAwards ?? 0}🏆).`,
                  pt: `Gerencie o BO3 mapa a mapa, peça pausas táticas e busque o prêmio Coach of the Year (${state.coachAwards ?? 0}🏆).`,
                  ru: `Веди BO3 карта за картой, бери тактические паузы и борись за награду Coach of the Year (${state.coachAwards ?? 0}🏆).`,
                  de: `Steuere das BO3 Map für Map, nimm Taktikpausen und jage Coach of the Year (${state.coachAwards ?? 0}🏆).`
                })}
              </div>
            </div>
            {!state.liveCoachMatch || state.liveCoachMatch.finished ? (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const res = startLiveCoachBo3(state, lang);
                  if (!res.ok) { notify(res.reason ?? "Error"); return; }
                  onUpdate(res.next, pickLang(lang, {
                    fr: "🎧 Coaching Live BO3 démarré (-1 AP) !",
                    en: "🎧 Live BO3 coaching started (-1 AP)!",
                    es: "🎧 Coaching BO3 en vivo iniciado (-1 AP)!",
                    pt: "🎧 Coaching BO3 ao vivo iniciado (-1 AP)!",
                    ru: "🎧 Коучинг BO3 начат (-1 AP)!",
                    de: "🎧 Live-BO3-Coaching gestartet (-1 AP)!"
                  }));
                }}
              >
                {pickLang(lang, { fr: "▶ Lancer BO3 Coach (-1 AP)", en: "▶ Start Coach BO3 (-1 AP)", es: "▶ Iniciar BO3 Coach (-1 AP)", pt: "▶ Iniciar BO3 Coach (-1 AP)", ru: "▶ Начать BO3 тренера (-1 AP)", de: "▶ Coach-BO3 starten (-1 AP)" })}
              </button>
            ) : (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const res = stepLiveCoachBo3(state, false, lang);
                    if (!res.ok) { notify(res.reason ?? "Error"); return; }
                    onUpdate(res.next, pickLang(lang, {
                      fr: `🎧 Map ${res.mapWon ? "gagnée" : "perdue"} (${res.next.liveCoachMatch?.scoreUs}-${res.next.liveCoachMatch?.scoreThem})`,
                      en: `🎧 Map ${res.mapWon ? "won" : "lost"} (${res.next.liveCoachMatch?.scoreUs}-${res.next.liveCoachMatch?.scoreThem})`,
                      es: `🎧 Mapa ${res.mapWon ? "ganado" : "perdido"} (${res.next.liveCoachMatch?.scoreUs}-${res.next.liveCoachMatch?.scoreThem})`,
                      pt: `🎧 Mapa ${res.mapWon ? "vencido" : "perdido"} (${res.next.liveCoachMatch?.scoreUs}-${res.next.liveCoachMatch?.scoreThem})`,
                      ru: `🎧 Карта ${res.mapWon ? "выиграна" : "проиграна"} (${res.next.liveCoachMatch?.scoreUs}-${res.next.liveCoachMatch?.scoreThem})`,
                      de: `🎧 Map ${res.mapWon ? "gewonnen" : "verloren"} (${res.next.liveCoachMatch?.scoreUs}-${res.next.liveCoachMatch?.scoreThem})`
                    }));
                  }}
                >
                  ▶ {pickLang(lang, { fr: "Jouer Map", en: "Play Map", es: "Jugar Mapa", pt: "Jogar Mapa", ru: "Играть карту", de: "Map spielen" })} ({state.liveCoachMatch.mapNames[state.liveCoachMatch.mapIndex] ?? "Decider"})
                </button>
                <button
                  className="btn btn-sm"
                  disabled={state.liveCoachMatch.timeoutsLeft <= 0}
                  onClick={() => {
                    const res = stepLiveCoachBo3(state, true, lang);
                    if (!res.ok) { notify(res.reason ?? "Error"); return; }
                    onUpdate(res.next, pickLang(lang, {
                      fr: `⏸ Timeout tactique + Map ${res.mapWon ? "gagnée" : "perdue"} !`,
                      en: `⏸ Tactical timeout + Map ${res.mapWon ? "won" : "lost"}!`,
                      es: `⏸ Pausa táctica + Mapa ${res.mapWon ? "ganado" : "perdido"}!`,
                      pt: `⏸ Pausa tática + Mapa ${res.mapWon ? "vencido" : "perdido"}!`,
                      ru: `⏸ Тактический тайм-аут + карта ${res.mapWon ? "выиграна" : "проиграна"}!`,
                      de: `⏸ Taktikpause + Map ${res.mapWon ? "gewonnen" : "verloren"}!`
                    }));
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
                {state.liveCoachMatch.finished
                  ? state.liveCoachMatch.won
                    ? pickLang(lang, { fr: " • 🏆 VICTOIRE", en: " • 🏆 VICTORY", es: " • 🏆 VICTORIA", pt: " • 🏆 VITÓRIA", ru: " • 🏆 ПОБЕДА", de: " • 🏆 SIEG" })
                    : pickLang(lang, { fr: " • ❌ DÉFAITE", en: " • ❌ DEFEAT", es: " • ❌ DERROTA", pt: " • ❌ DERROTA", ru: " • ❌ ПОРАЖЕНИЕ", de: " • ❌ NIEDERLAGE" })
                  : ""}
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
                    if (!res.ok) { notify(res.reason ?? "Error"); return; }
                    onUpdate(res.next, pickLang(lang, {
                      fr: `🏠 Achat : ${re.name} (${formatMoney(re.cost, lang)}) !`,
                      en: `🏠 Purchased: ${re.name} (${formatMoney(re.cost, lang)})!`,
                      es: `🏠 Comprado: ${re.name} (${formatMoney(re.cost, lang)})!`,
                      pt: `🏠 Comprado: ${re.name} (${formatMoney(re.cost, lang)})!`,
                      ru: `🏠 Куплено: ${re.name} (${formatMoney(re.cost, lang)})!`,
                      de: `🏠 Gekauft: ${re.name} (${formatMoney(re.cost, lang)})!`
                    }));
                    notify(pickLang(lang, {
                      fr: `${re.name} acheté !`,
                      en: `${re.name} purchased!`,
                      es: `¡${re.name} comprado!`,
                      pt: `${re.name} comprado!`,
                      ru: `${re.name} куплено!`,
                      de: `${re.name} gekauft!`
                    }));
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
                  <strong>{getGamingHouseUpgradeText(u.id, lang).name}</strong>
                  <span className="tag tag-gold">{formatMoney(u.cost, lang)}</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>{getGamingHouseUpgradeText(u.id, lang).desc}</div>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={owned || (!state.ownTeam && !state.contract) || state.money < u.cost}
                  onClick={() => {
                    const res = buyGamingHouseUpgrade(state, u.id, lang);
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
