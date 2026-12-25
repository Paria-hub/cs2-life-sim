import { useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { COACH_DEFS, getLocalLansForPlayer, ONLINE_CUPS, type LocalLanDef, type OnlineCupDef } from "../../data/tournamentsData";
import { computeMapPoolWinrates, INTL_BOOTCAMPS, startIntlBootcamp } from "../../engine/realismMissionsExportEngine";
import { findActiveNemesisRivalry } from "../../engine/captainAndTryoutEngine";
import { clamp, formatMoney, rand } from "../../engine/utils";
import { isPlayerRosterIncomplete } from "../../engine/mercatoEngine";
import { getActiveMapPoolForDate } from "../../data/mapPoolsByEra";
import {
  prepareLanTravel,
  recordRivalryResult,
  resolvePostMatchInterview,
  startMajorBootcamp
} from "../../engine/proCareerEngine";
import {
  playNextMajorBracketMatch,
  startMajorBracket
} from "../../engine/majorBracketEngine";
import { canPlayOpenQualifier, canRunMajorMediaDay, playOpenQualifierMatch, runMajorMediaDay } from "../../engine/rmrAndInvestmentsEngine";
import { inferRegionFromOrigin, playRegionalEvent, REGION_LABELS, REGIONAL_EVENTS, transferCompetitiveRegion } from "../../engine/regionalAndNewgenEngine";
import { playAllStarShowmatch } from "../../engine/mentorsAndCraftEngine";
import { adjustSeasonFatigue, skipMinorEventForRecovery } from "../../engine/grandSlamAndCareerProEngine";
import { getMajorCoinProgress, mintPlayerAutograph, triggerSignatureTitleSpike } from "../../engine/signatureAndAwardsEngine";
import { playCsfx } from "../../engine/sound";
import type { PlayerState } from "../../types/game";

const COACH_MIN_ELO = 2000;

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

export function CompsTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [travel, setTravel] = useState<"eco" | "comfort">("eco");
  const [modeFilter, setModeFilter] = useState<"ALL" | "ONLINE" | "LAN">("ALL");
  const [levelFilter, setLevelFilter] = useState<"ALL" | "AMATEUR" | "SEMI_PRO">("ALL");
  const [preferredMap, setPreferredMap] = useState<string>("");
  const [tacticalTimeout, setTacticalTimeout] = useState<boolean>(false);
  const activeCoachId = state.activeCoachId ?? null;
  const activeMapPool = getActiveMapPoolForDate(state.year, state.month);
  const mapPoolWinrates = computeMapPoolWinrates(state);
  const mapWinrateByName = new Map(mapPoolWinrates.map((m) => [m.map, m]));
  const activeRivalry = findActiveNemesisRivalry(state);

  const activeCoach = COACH_DEFS.find((c) => c.id === activeCoachId) ?? null;
  const coachesUnlocked = state.elo >= COACH_MIN_ELO;
  const localLans = getLocalLansForPlayer(state.origin);
  const currentTeam = state.contract?.teamName ?? state.ownTeam?.name ?? "Mix";
  const slamCount = (state.grandSlamProgress ?? []).filter((g) => g.won && g.teamName === currentTeam).length;
  const coinProgress = getMajorCoinProgress(state);

  const visibleOnline = ONLINE_CUPS.filter((c) => (levelFilter === "ALL" || c.level === levelFilter) && (!c.minYear || state.year >= c.minYear));
  const visibleLans = localLans.filter((l) => levelFilter === "ALL" || l.level === levelFilter);

  const toggleCoach = (coach: typeof COACH_DEFS[number]) => {
    if (!coachesUnlocked) {
      notify(`Débloqué à Faceit Lvl 10 (${COACH_MIN_ELO} Elo) !`);
      return;
    }
    if (activeCoachId === coach.id) {
      onUpdate({ ...state, activeCoachId: null }, `🧠 Coach licencié : ${coach.name} (mois en cours déjà dû)`);
      notify(`Coach licencié : ${coach.name} (salaire du mois en cours maintenu)`);
      return;
    }
    if (state.money < coach.monthlyCost) {
      notify(`Solde insuffisant pour embaucher ${coach.name} (${formatMoney(coach.monthlyCost)}/mois).`);
      return;
    }
    const nextDue = Math.max(state.coachDueThisMonth ?? 0, coach.monthlyCost);
    onUpdate({ ...state, activeCoachId: coach.id, coachDueThisMonth: nextDue }, `🧠 Coach recruté : ${coach.name} (+${coach.winBonus}% win • ${formatMoney(coach.monthlyCost)}/mois dû)`);
    notify(`Coach recruté : ${coach.name} (+${coach.winBonus}% win)`);
  };

  const runPrac = () => {
    if (state.ap <= 0 || state.stats.energy < 14) return;
    onUpdate({
      ...state,
      ap: state.ap - 1,
      pracLevel: clamp(state.pracLevel + 14),
      stats: { ...state.stats, energy: clamp(state.stats.energy - 14), sense: clamp(state.stats.sense + 1) }
    }, "🎯 PRAC d'équipe (+14% PRAC, +1 Sense)");
  };

  const playOnline = (c: OnlineCupDef) => {
    if (state.ap <= 0) return;
    if (isPlayerRosterIncomplete(state)) {
      notify(pickLang(lang, { fr: "⚠️ Effectif incomplet (4/5) — recrute un 5e joueur dans Contrats.", en: "⚠️ Incomplete roster (4/5) — add a 5th player in Contracts.", es: "⚠️ Plantilla incompleta (4/5).", pt: "⚠️ Elenco incompleto (4/5).", ru: "⚠️ Неполный состав (4/5).", de: "⚠️ Unvollständiges Roster (4/5)." }));
      return;
    }
    if (state.elo < c.minElo) { notify(`Elo insuffisant (${c.minElo}+ requis) !`); return; }
    if (state.pracLevel < c.minPrac) { notify(`PRAC insuffisant (${c.minPrac}% requis) !`); return; }
    const cost = state.contract ? 0 : c.entryFee;
    if (state.money < cost) { notify(`Budget insuffisant (${formatMoney(cost)}) !`); return; }
    const coachBonus = activeCoach ? activeCoach.winBonus : 0;
    const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
    const bootcampBonus = state.bootcampPrep?.monthKey === mk ? 6 : 0;
    const prob = clamp(Math.round(48 + (state.pracLevel - 30) * 0.3 + (state.stats.aim - 50) * 0.35 - state.tiltLevel * 0.25 + coachBonus + bootcampBonus), 18, 88);
    const won = Math.random() * 100 < prob;
    const gain = won ? c.prize : rand(0, Math.round(c.prize * 0.15));
    const fansGain = won ? c.fans : Math.round(c.fans * 0.25);

    onUpdate({
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money - cost + gain) * 100) / 100,
      totalEarned: state.totalEarned + gain,
      fans: state.fans + fansGain,
      stats: { ...state.stats, energy: clamp(state.stats.energy - 12) }
    }, won ? `🏆 Victoire ${c.name} (+${formatMoney(gain)})` : `Participation ${c.name} (${formatMoney(gain)})`);
    notify(won ? `🏆 Champion : ${c.name} !` : `Éliminé de ${c.name}`);
  };

  const playLan = (lan: LocalLanDef & { isLocal: boolean; travelCost: number }) => {
    if (state.ap <= 0) return;
    if (isPlayerRosterIncomplete(state)) {
      notify(pickLang(lang, { fr: "⚠️ Effectif incomplet (4/5) — recrute un 5e joueur dans Contrats.", en: "⚠️ Incomplete roster (4/5) — add a 5th player in Contracts.", es: "⚠️ Plantilla incompleta (4/5).", pt: "⚠️ Elenco incompleto (4/5).", ru: "⚠️ Неполный состав (4/5).", de: "⚠️ Unvollständiges Roster (4/5)." }));
      return;
    }
    if (state.elo < lan.minElo) { notify(`Elo insuffisant (${lan.minElo}+ requis) !`); return; }
    if (state.pracLevel < lan.minPrac) { notify(`PRAC insuffisant (${lan.minPrac}% requis) !`); return; }
    const comfortFee = travel === "comfort" ? 180 : 0;
    const totalCost = (state.contract ? 0 : lan.entryFee + lan.travelCost) + comfortFee;
    if (state.money < totalCost) { notify(`Budget insuffisant (${formatMoney(totalCost)}) !`); return; }
    const coachBonus = activeCoach ? activeCoach.winBonus : 0;
    const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
    const bootcampBonus = state.bootcampPrep?.monthKey === mk ? 6 : 0;
    const travelBonus = state.lanTravelState?.monthKey === mk && state.lanTravelState.prepPaid ? 3 : 0;
    const prob = clamp(Math.round(46 + (state.pracLevel - 25) * 0.3 + (state.stats.aim - 50) * 0.35 - state.tiltLevel * 0.22 + (travel === "comfort" ? 5 : 0) + coachBonus + bootcampBonus + travelBonus), 18, 88);
    const won = Math.random() * 100 < prob;
    const gain = won ? lan.prize : rand(0, Math.round(lan.prize * 0.15));
    const fansGain = won ? lan.fans : Math.round(lan.fans * 0.25);

    const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
    const ledgerUpdate = [...(state.orgLedger ?? [])];
    if (totalCost > 0) {
      ledgerUpdate.unshift({ id: `lan-cost-${Date.now()}`, date: dateStr, label: `Frais/Voyage ${lan.name}`, amount: -totalCost, kind: "travel" });
    }
    if (gain > 0) {
      ledgerUpdate.unshift({ id: `lan-prz-${Date.now()}`, date: dateStr, label: `Cashprize ${lan.name}`, amount: gain, kind: "prize" });
    }

    const baseAfterLan: PlayerState = {
      ...state,
      ap: state.ap - 1,
      lansPlayed: state.lansPlayed + 1,
      money: Math.round((state.money - totalCost + gain) * 100) / 100,
      totalEarned: state.totalEarned + gain,
      fans: state.fans + fansGain,
      orgLedger: ledgerUpdate.slice(0, 30),
      ownTeam: state.ownTeam && won ? { ...state.ownTeam, localLanWins: state.ownTeam.localLanWins + 1 } : state.ownTeam,
      pendingInterview: { opponent: lan.name, eventName: lan.city, won },
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - (travel === "eco" ? 20 : 12)),
        form: clamp(state.stats.form + (travel === "comfort" ? 4 : 0))
      }
    };
    const nextLanState = adjustSeasonFatigue(
      recordRivalryResult(baseAfterLan, lan.name, won),
      travel === "comfort" ? 10 : 16
    );
    onUpdate(nextLanState, won ? `🏆 Victoire LAN ${lan.name} (${lan.city}) (+${formatMoney(gain)})` : `LAN ${lan.name} (${lan.city}) terminée (${formatMoney(gain)})`);
    notify(won ? `🏆 Champion LAN : ${lan.name} !` : `Éliminé de ${lan.name}`);
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>{tr(lang, "Online Cups, LANs Locales & PRAC")}</h2>
          <div className="muted" style={{ fontSize: 12 }}>
            {pickLang(lang, {
              fr: "Tournois Amateur & Semi-Pro — les Qualifiers Major & S-Tier sont gérés par ton Coach dans l'onglet Structure.",
              en: "Amateur & Semi-Pro tournaments — Major & S-Tier Qualifiers are managed by your Coach in the Structure tab.",
              es: "Torneos Amateur y Semi-Pro — los Qualifiers Major y S-Tier los gestiona tu Coach en la pestaña Estructura.",
              pt: "Torneios Amador e Semi-Pro — os Qualifiers Major e S-Tier são geridos pelo teu Coach na aba Estrutura.",
              ru: "Любительские и Semi-Pro турниры — Major и S-Tier квалификации управляются тренером во вкладке Структура."
            })}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className="tag tag-ok">PRAC : {state.pracLevel}%</span>
          <span className="tag tag-gold" title="Gagne 4 Big Events/Majors sur 10 pour $200,000 bonus joueur ($1M Grand Slam)">
            🏆 Grand Slam {slamCount}/4{(state.grandSlamWins ?? 0) > 0 ? ` (${state.grandSlamWins}×)` : ""}
          </span>
          {(state.seasonDerbyWins ?? 0) > 0 && (
            <span className="tag">⚔️ Derbies: {state.seasonDerbyWins}</span>
          )}
          {(state.standInChampionCount ?? 0) > 0 && (
            <span className="tag">🦸 Stand-in: {state.standInChampionCount}</span>
          )}
          <span className={`tag ${(state.seasonFatigue ?? 0) >= 60 ? "tag-ko" : ""}`}>
            🩺 Fatigue {state.seasonFatigue ?? 0}%
          </span>
          <button
            type="button"
            className="btn btn-sm"
            disabled={state.ap < 1 || (state.seasonFatigue ?? 0) <= 0}
            onClick={() => {
              const res = skipMinorEventForRecovery(state);
              if (!res.ok) { notify(res.msg); return; }
              onUpdate(res.next, res.msg);
              notify(res.msg);
            }}
          >
            🧘 Skip C-Tier (-25% Fatigue)
          </button>
          {activeCoach && <span className="tag tag-gold">🧠 {activeCoach.name} (+{activeCoach.winBonus}% win)</span>}
          <select className="select" value={travel} onChange={(e) => setTravel(e.target.value as "eco" | "comfort")}>
            <option value="eco">{pickLang(lang, { fr: "Voyage LAN : Éco", en: "LAN Travel: Eco", es: "Viaje LAN: Eco", pt: "Viagem LAN: Eco", ru: "Поездка LAN: Эко" })}</option>
            <option value="comfort">{pickLang(lang, { fr: "Voyage LAN : Confort (+180 $, +Forme)", en: "LAN Travel: Comfort (+$180, +Form)", es: "Viaje LAN: Confort (+180 $, +Forma)", pt: "Viagem LAN: Conforto (+180 $, +Forma)", ru: "Поездка LAN: Комфорт (+180 $, +Форма)" })}</option>
          </select>
          <button className="btn btn-primary btn-sm" disabled={state.ap <= 0 || state.stats.energy < 14} onClick={runPrac}>🎯 PRAC (-1 AP)</button>
          <button
            className="btn btn-sm"
            disabled={!state.contract && !state.academy && !state.ownTeam}
            onClick={() => {
              const pool = getActiveMapPoolForDate(state.year, state.month);
              const res = startMajorBootcamp(state, "Major / IEM Prep", "Top Rival", pool.slice(0, 2));
              if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
              onUpdate(res.next, `🎯 Bootcamp & Anti-Strat (${pool.slice(0, 2).join(", ")}) prêt !`);
              notify("Bootcamp Anti-Strat activé (+8% PRAC, bonus map) !");
            }}
          >
            {(!state.contract && !state.academy && !state.ownTeam) ? "🔒 " : "🏕️ "}Bootcamp Anti-Strat (-2 AP)
          </button>
          <button
            className="btn btn-sm"
            disabled={!state.contract && state.lansPlayed < 1}
            onClick={() => {
              const res = prepareLanTravel(state);
              if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
              onUpdate(res.next, "✈️ Logistique LAN / Visa préparée (0 jetlag).");
              notify("Voyage LAN & Visa validés !");
            }}
          >
            {(!state.contract && state.lansPlayed < 1) ? "🔒 " : "✈️ "}Prep Visa / Jetlag
          </button>
          {INTL_BOOTCAMPS.map((b) => (
            <button
              key={b.region}
              type="button"
              className="btn btn-sm"
              disabled={(!state.contract && !state.ownTeam) || state.money < b.cost}
              onClick={() => {
                const res = startIntlBootcamp(state, b.region);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
              title={b.label}
            >
              {(!state.contract && !state.ownTeam) ? "🔒 " : "🌍 "}{b.region} (${b.cost})
            </button>
          ))}
        </div>
      </div>

      {state.pendingInterview && (
        <div className="schedule-box" style={{ marginBottom: 12, borderLeftColor: "var(--gold)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <strong>🎙️ Interview Post-Match — {state.pendingInterview.opponent} ({state.pendingInterview.won ? "Victoire" : "Défaite"})</strong>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button className="btn btn-sm" onClick={() => onUpdate(resolvePostMatchInterview(state, "humble"), "🎙️ Interview humble (+Rép, +Fans)")}>🤝 Humble</button>
              <button className="btn btn-sm" onClick={() => onUpdate(resolvePostMatchInterview(state, "analytical"), "🎙️ Interview analytique (+Rép, +Fans)")}>🧠 Analytique</button>
              <button className="btn btn-sm btn-danger" onClick={() => onUpdate(resolvePostMatchInterview(state, "trashtalk"), "🔥 Trashtalk en interview (+Buzz 𝕏 Pulse !)")}>🔥 Trashtalk</button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {(["ALL", "ONLINE", "LAN"] as const).map((m) => (
          <button key={m} className={`btn btn-sm ${modeFilter === m ? "btn-primary" : ""}`} onClick={() => setModeFilter(m)}>
            {m === "ALL" ? pickLang(lang, { fr: "Tous formats", en: "All formats", es: "Todos los formatos", pt: "Todos os formatos", ru: "Все форматы" }) : m === "ONLINE" ? "🌐 Online" : "🏟️ LAN Offline"}
          </button>
        ))}
        <span className="muted" style={{ alignSelf: "center" }}>•</span>
        {(["ALL", "AMATEUR", "SEMI_PRO"] as const).map((lv) => (
          <button key={lv} className={`btn btn-sm ${levelFilter === lv ? "btn-primary" : ""}`} onClick={() => setLevelFilter(lv)}>
            {lv === "ALL" ? "Tous niveaux" : lv === "AMATEUR" ? "Amateur" : "Semi-Pro"}
          </button>
        ))}
      </div>

      {/* Online Cups */}
      {(modeFilter === "ALL" || modeFilter === "ONLINE") && (
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ marginBottom: 8 }}>🌐 Tournois Online</h3>
          <div className="grid-auto">
            {visibleOnline.map((c) => {
              const ok = state.elo >= c.minElo && state.pracLevel >= c.minPrac && state.ap > 0;
              const cost = state.contract ? 0 : c.entryFee;
              const lockLabel = state.elo < c.minElo ? `🔒 Elo ${c.minElo}` : state.pracLevel < c.minPrac ? `🔒 PRAC ${c.minPrac}%` : "Participer (-1 AP)";
              return (
                <div key={c.id} className="schedule-box" style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                    <strong>{c.name}</strong>
                    <span className="tag">{c.level === "AMATEUR" ? "AMATEUR" : "SEMI-PRO"}</span>
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                    Elo {c.minElo}+ • PRAC {c.minPrac}% • Frais : {cost === 0 ? "Gratuit" : formatMoney(cost)} • Prix : {formatMoney(c.prize)}
                  </div>
                  <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={!ok || isPlayerRosterIncomplete(state)} onClick={() => playOnline(c)}>
                    {isPlayerRosterIncomplete(state) ? "⚠️ 4/5" : lockLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Local & Travel LANs */}
      {(modeFilter === "ALL" || modeFilter === "LAN") && (
        <div>
          <h3 style={{ marginBottom: 8 }}>🏟️ LANs Offline ({state.originFlag} locales en priorité • voyages à tes frais)</h3>
          <div className="grid-auto">
            {visibleLans.map((lan) => {
              const ok = state.elo >= lan.minElo && state.pracLevel >= lan.minPrac && state.ap > 0;
              const entry = state.contract ? 0 : lan.entryFee;
              const travelFee = state.contract ? 0 : lan.travelCost;
              const lockLabel = state.elo < lan.minElo ? `🔒 Elo ${lan.minElo}` : state.pracLevel < lan.minPrac ? `🔒 PRAC ${lan.minPrac}%` : "S'inscrire (-1 AP)";
              return (
                <div key={lan.id} className="schedule-box" style={{ marginBottom: 0, borderColor: lan.isLocal ? "rgba(56, 193, 114, 0.45)" : undefined }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                    <strong>{lan.flag} {lan.name}</strong>
                    <span className={`tag ${lan.level === "SEMI_PRO" ? "tag-gold" : ""}`}>
                      {lan.isLocal ? "LOCALE" : "VOYAGE"} • {lan.level === "AMATEUR" ? "AM" : "SEMI"}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                    {lan.city} • Elo {lan.minElo}+ • PRAC {lan.minPrac}%
                  </div>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    Entrée : {entry === 0 ? "Prise en charge" : formatMoney(entry)} • Voyage : {travelFee === 0 ? "0 $" : formatMoney(travelFee)} • Prix : {formatMoney(lan.prize)}
                  </div>
                  <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={!ok || isPlayerRosterIncomplete(state)} onClick={() => playLan(lan)}>
                    {isPlayerRosterIncomplete(state) ? "⚠️ 4/5" : lockLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Major Live Bracket (Swiss + Playoffs + Overtime) */}
      <div style={{ marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h3 style={{ margin: 0 }}>🏆 Major Live Bracket (Swiss + Playoffs + OT)</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              Phase Suisse (3W = Playoffs, 3L = Out) → Quarts, Demis, Finale BO3/BO5 avec Overtime MR3 & MVP/EVP.
            </div>
            {activeRivalry && (
              <div style={{ marginTop: 6 }}>
                <span className="tag tag-ko" style={{ fontSize: 11 }}>
                  ⚔️ Rivalité Active : {activeRivalry.rivalName}
                </span>
              </div>
            )}
          </div>
          {(!state.activeMajorBracket || state.activeMajorBracket.stage === "done") ? (
            <button
              className="btn btn-primary btn-sm"
              disabled={state.ap < 1 || isPlayerRosterIncomplete(state) || (!state.contract && !state.openQualifierState?.qualified)}
              onClick={() => {
                if (isPlayerRosterIncomplete(state)) {
                  notify(pickLang(lang, { fr: "⚠️ Effectif incomplet (4/5) — recrute un 5e joueur dans Contrats.", en: "⚠️ Incomplete roster (4/5) — add a 5th player in Contracts.", es: "⚠️ Plantilla incompleta (4/5).", pt: "⚠️ Elenco incompleto (4/5).", ru: "⚠️ Неполный состав (4/5).", de: "⚠️ Unvollständiges Roster (4/5)." }));
                  return;
                }
                const res = startMajorBracket(state, `CS Major ${state.year}`);
                if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                onUpdate(res.next, `🏆 Entrée en Phase Suisse du CS Major ${state.year} (-1 AP) !`);
                notify("Major Bracket lancé !");
              }}
            >
              {(!state.contract && !state.openQualifierState?.qualified) ? "🔒 " : "🏆 "}Lancer Major Bracket (-1 AP)
            </button>
          ) : (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <select
                className="select"
                aria-label="Map Veto"
                value={preferredMap}
                onChange={(e) => setPreferredMap(e.target.value)}
                style={{ fontSize: 12, padding: "4px 6px", maxWidth: "100%" }}
              >
                <option value="">🗺️ Map aléatoire</option>
                {activeMapPool.map((mapName) => {
                  const mr = mapWinrateByName.get(mapName);
                  return (
                    <option key={mapName} value={mapName}>
                      {mr && mr.total > 0
                        ? `Pick: ${mapName} (${mr.winrate}% • +3% win)`
                        : `Pick: ${mapName} (+3% win)`}
                    </option>
                  );
                })}
              </select>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 11.5,
                  cursor: state.activeMajorBracket?.timeoutUsed ? "not-allowed" : "pointer",
                  opacity: state.activeMajorBracket?.timeoutUsed ? 0.5 : 1
                }}
              >
                <input
                  type="checkbox"
                  checked={!state.activeMajorBracket?.timeoutUsed && tacticalTimeout}
                  disabled={Boolean(state.activeMajorBracket?.timeoutUsed)}
                  onChange={(e) => setTacticalTimeout(e.target.checked)}
                />
                {state.activeMajorBracket?.timeoutUsed ? "⏸️ Pause utilisée (0)" : "⏸️ Pause Tactique (+4%, 1×/Major)"}
              </label>
              <button
                className="btn btn-primary btn-sm"
                disabled={isPlayerRosterIncomplete(state) || state.ap < 1}
                onClick={() => {
                  if (isPlayerRosterIncomplete(state)) {
                    notify(pickLang(lang, { fr: "⚠️ Effectif incomplet (4/5) — recrute un 5e joueur dans Contrats.", en: "⚠️ Incomplete roster (4/5) — add a 5th player in Contracts.", es: "⚠️ Plantilla incompleta (4/5).", pt: "⚠️ Elenco incompleto (4/5).", ru: "⚠️ Неполный состав (4/5).", de: "⚠️ Unvollständiges Roster (4/5)." }));
                    return;
                  }
                  const res = playNextMajorBracketMatch(state, undefined, {
                    preferredMap: preferredMap || undefined,
                    tacticalTimeout: !state.activeMajorBracket?.timeoutUsed && tacticalTimeout
                  });
                setTacticalTimeout(false);
                if (!res.ok || !res.match) { notify(res.reason ?? "Impossible"); return; }
                const m = res.match;
                let nextState = res.next;
                const nextBr = nextState.activeMajorBracket;
                const extraMsgs: string[] = [];

                const reachedPlayoffs = Boolean(
                  nextBr &&
                  (nextBr.champion ||
                    (nextBr.stage !== "swiss" && nextBr.stage !== "done") ||
                    (nextBr.stage === "done" && nextBr.swissWins >= 3))
                );
                if (nextBr && reachedPlayoffs) {
                  const alreadyMinted = (nextState.playerAutographs ?? []).some(
                    (a) => a.year === nextState.year && a.majorName === nextBr.majorName
                  );
                  if (!alreadyMinted) {
                    const mintRes = mintPlayerAutograph(nextState, nextBr.majorName);
                    if (mintRes.ok) {
                      nextState = mintRes.next;
                      extraMsgs.push(mintRes.msg);
                    }
                  }
                }

                if (nextBr?.champion) {
                  playCsfx("major_win");
                  if (nextState.signatureDrop) {
                    const spike = triggerSignatureTitleSpike(nextState, nextBr.majorName);
                    nextState = spike.next;
                    if (spike.bonus > 0) {
                      extraMsgs.push(`🛍️ Spike Signature Drop : +${formatMoney(spike.bonus)}`);
                    }
                  }
                }

                const baseLog = `🏆 [${m.roundLabel}] vs ${m.opponent} : ${m.scoreUs}-${m.scoreThem}${m.overtimes > 0 ? ` (${m.overtimes} OT)` : ""} • Rating ${m.rating.toFixed(2)}`;
                onUpdate(nextState, extraMsgs.length > 0 ? `${baseLog} • ${extraMsgs.join(" • ")}` : baseLog);
                notify(
                  extraMsgs.length > 0
                    ? `${m.won ? "✅ Victoire" : "❌ Défaite"} ${m.scoreUs}-${m.scoreThem} • ${extraMsgs[0]}`
                    : `${m.won ? "✅ Victoire" : "❌ Défaite"} ${m.scoreUs}-${m.scoreThem} (${m.rating.toFixed(2)} Rating)`
                );
              }}
            >
              ▶ Jouer Match ({state.activeMajorBracket.stage.toUpperCase()})
            </button>
            </div>
          )}
        </div>
        <div className="schedule-box" style={{ marginBottom: 10, padding: "10px 12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
            <strong style={{ fontSize: 12.5 }}>
              🪙 Coin Major : Bronze → Argent → Or → Diamant
            </strong>
            <span className="tag tag-gold">
              {coinProgress.tier} ({coinProgress.score}/{coinProgress.maxScore} • {coinProgress.pct}%)
            </span>
          </div>
          <div className="stat-bar" style={{ height: 7, marginTop: 0, marginBottom: 6 }}>
            <div
              className="stat-fill"
              style={{
                width: `${coinProgress.pct}%`,
                background: coinProgress.tier === "Diamant" ? "#38bdf8" : coinProgress.tier === "Or" ? "var(--gold)" : coinProgress.tier === "Argent" ? "#cbd5e1" : "#cd7f32"
              }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 11 }}>
            <span className="muted">{coinProgress.nextHint}</span>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {(["Bronze", "Argent", "Or", "Diamant"] as const).map((tierLabel) => (
                <span
                  key={tierLabel}
                  className={`tag ${coinProgress.tier === tierLabel ? "tag-gold" : ""}`}
                  style={{ fontSize: 9.5 }}
                >
                  {tierLabel}
                </span>
              ))}
            </div>
          </div>
        </div>
        {state.activeMajorBracket && (
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            {state.activeMajorBracket.champion && (
              <div
                style={{
                  marginBottom: 8,
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--gold)",
                  background: "linear-gradient(135deg, rgba(250, 204, 21, 0.2), rgba(234, 179, 8, 0.06))",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <strong style={{ color: "var(--gold)", fontSize: 13 }}>
                    🏆 CÉRÉMONIE TROPHÉE &amp; MÉDAILLE MVP
                  </strong>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    {state.activeMajorBracket.majorName} • Trophée soulevé sur scène ! (+100 000 $)
                  </div>
                </div>
                <span className="tag tag-gold">
                  {state.activeMajorBracket.mvpEarned
                    ? "🏅 MÉDAILLE MVP"
                    : state.activeMajorBracket.evpEarned
                      ? "🥈 EVP"
                      : "🏆 CHAMPION"}
                </span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
              <strong>{state.activeMajorBracket.majorName} • Swiss {state.activeMajorBracket.swissWins}-{state.activeMajorBracket.swissLosses}</strong>
              <span className={`tag ${state.activeMajorBracket.champion ? "tag-gold" : state.activeMajorBracket.eliminated ? "tag-ko" : "tag-ok"}`}>
                {state.activeMajorBracket.champion
                  ? `🏆 CHAMPION${state.activeMajorBracket.mvpEarned ? " + MVP" : ""}`
                  : state.activeMajorBracket.eliminated
                    ? "❌ Éliminé"
                    : state.activeMajorBracket.stage.toUpperCase()}
              </span>
            </div>
            {state.activeMajorBracket.matches.map((m, idx) => (
              <div key={idx} className="row" style={{ fontSize: 12, padding: "4px 6px" }}>
                <span><strong>{m.roundLabel}</strong> vs {m.opponent}</span>
                <span>{m.scoreUs}-{m.scoreThem}{m.overtimes > 0 ? ` (OT×${m.overtimes})` : ""} • R {m.rating.toFixed(2)} • ADR {m.adr} • KAST {m.kast}%</span>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          <button
            className="btn btn-sm"
            disabled={!canPlayOpenQualifier(state).ok || isPlayerRosterIncomplete(state) || state.ap < 1}
            title={!canPlayOpenQualifier(state).ok ? canPlayOpenQualifier(state).reason : undefined}
            onClick={() => {
              if (isPlayerRosterIncomplete(state)) {
                notify("⚠️ Effectif incomplet (4/5).");
                return;
              }
              const res = playOpenQualifierMatch(state);
              if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
              const oq = res.next.openQualifierState;
              onUpdate(res.next, `🎯 Open Qualifier RMR : ${res.won ? "Victoire" : "Défaite"} (${oq?.wins ?? 0}-${oq?.losses ?? 0})`);
              notify(oq?.qualified ? "✅ Qualifié RMR / Major !" : res.won ? "Victoire Open Qualifier !" : "Défaite Open Qualifier");
            }}
          >
            {!canPlayOpenQualifier(state).ok ? "🔒 " : "🎯 "}Open Qualifier RMR (-1 AP){state.openQualifierState ? ` (${state.openQualifierState.wins}W-${state.openQualifierState.losses}L)` : ""}
          </button>
          <button
            className="btn btn-sm"
            disabled={!canRunMajorMediaDay(state).ok || state.ap < 1}
            title={!canRunMajorMediaDay(state).ok ? canRunMajorMediaDay(state).reason : undefined}
            onClick={() => {
              const res = runMajorMediaDay(state);
              if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
              onUpdate(res.next, "📸 Media Day Major complété (+Fans, +Rép, +Stickers) !");
              notify("Media Day Major validé !");
            }}
          >
            {!canRunMajorMediaDay(state).ok ? "🔒 " : "📸 "}Media Day Major (-1 AP)
          </button>
          <button
            className="btn btn-sm"
            disabled={(!state.contract || state.contract.tier > 2) || state.ap < 1}
            onClick={() => {
              const res = playAllStarShowmatch(state);
              if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
              onUpdate(res.next, `⭐ HLTV All-Star Showmatch : ${res.won ? "Victoire (+1 500 $)" : "Joué (+400 $)"} !`);
              notify(res.won ? "⭐ Victoire All-Star !" : "All-Star terminé !");
            }}
          >
            ⭐ All-Star Showmatch (1×/an)
          </button>
        </div>
      </div>

      {/* Scènes Régionales & Transfert International */}
      <div style={{ marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>🌍 Scènes Régionales ({REGION_LABELS[state.competitiveRegion ?? inferRegionFromOrigin(state.origin)]})</h3>
            {(state.languageBarrierMonths ?? 0) > 0 && (
              <div className="muted" style={{ fontSize: 11.5, color: "var(--gold)" }}>
                🗣️ Barrière linguistique ({state.languageBarrierMonths} mois restant(s))
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(["EU", "NA", "SA", "CIS", "ASIA"] as const).map((reg) => (
              <button
                key={reg}
                className={`btn btn-sm ${(state.competitiveRegion ?? inferRegionFromOrigin(state.origin)) === reg ? "btn-primary" : ""}`}
                onClick={() => {
                  const res = transferCompetitiveRegion(state, reg);
                  if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                  onUpdate(res.next, `✈️ Transfert international vers ${REGION_LABELS[reg]} !`);
                  notify(`Région changée : ${REGION_LABELS[reg]}`);
                }}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>
        <div className="grid-auto">
          {REGIONAL_EVENTS.filter((e) => e.region === (state.competitiveRegion ?? inferRegionFromOrigin(state.origin))).map((ev) => (
            <div key={ev.id} className="schedule-box" style={{ marginBottom: 0 }}>
              <strong>{ev.name}</strong>
              <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>
                Min {ev.minElo} Elo • Cashprize {formatMoney(ev.prize)}
              </div>
              <button
                className="btn btn-primary btn-sm"
                disabled={isPlayerRosterIncomplete(state) || state.elo < ev.minElo || state.ap < 1}
                onClick={() => {
                  if (isPlayerRosterIncomplete(state)) {
                    notify("⚠️ Effectif incomplet (4/5).");
                    return;
                  }
                  const res = playRegionalEvent(state, ev.id);
                  if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                  onUpdate(res.next, `🌍 ${ev.name} : ${res.won ? "Victoire" : "Défaite"} (+${formatMoney(res.prize)})`);
                  notify(res.won ? `🏆 Champion ${ev.name} !` : `Éliminé de ${ev.name}`);
                }}
              >
                Jouer (-1 AP)
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Paid Coaches */}
      <div style={{ marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>🧠 Coachs Payants</h3>
          <span className={`tag ${coachesUnlocked ? "tag-ok" : "tag-gold"}`}>
            {coachesUnlocked ? "Débloqué (Faceit Lvl 10)" : `🔒 Faceit Lvl 10 / ${COACH_MIN_ELO} Elo requis (${state.elo}/${COACH_MIN_ELO})`}
          </span>
        </div>
        <div className="grid-auto">
          {COACH_DEFS.map((coach) => {
            const isHired = activeCoachId === coach.id;
            return (
              <div key={coach.id} className="schedule-box" style={{ marginBottom: 0, borderColor: isHired ? "var(--gold)" : undefined }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <strong>{coach.name}</strong>
                  <span className={`tag ${isHired ? "tag-gold" : "tag-ok"}`}>+{coach.winBonus}% win</span>
                </div>
                <div className="muted" style={{ marginTop: 4 }}>{coach.monthlyCost} $/mois • {coach.desc}</div>
                <button
                  className={`btn btn-sm ${isHired ? "btn-danger" : "btn-primary"}`}
                  style={{ marginTop: 8 }}
                  disabled={!coachesUnlocked}
                  onClick={() => toggleCoach(coach)}
                >
                  {!coachesUnlocked ? `🔒 Elo ${COACH_MIN_ELO}` : isHired ? "Licencier" : `Recruter (${coach.monthlyCost} $/mois)`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
