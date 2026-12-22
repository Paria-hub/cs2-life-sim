import { useState } from "react";
import { clamp, formatMoney, rand } from "../../engine/utils";
import type { PlayerState } from "../../types/game";

interface CompDef {
  id: string;
  name: string;
  type: "ONLINE" | "LAN" | "MAJOR";
  minElo: number;
  minPrac: number;
  cost: number;
  prize: number;
  fans: number;
  grantsSTier?: boolean;
  isMajor?: boolean;
}

const COMPS: readonly CompDef[] = [
  { id: "local_online", name: "Cup Online Communauté", type: "ONLINE", minElo: 1200, minPrac: 0, cost: 0, prize: 350, fans: 220 },
  { id: "lan_fr", name: "LAN Régionale FR", type: "LAN", minElo: 1650, minPrac: 15, cost: 140, prize: 1100, fans: 950 },
  { id: "eu_cct", name: "CCT Europe Series", type: "ONLINE", minElo: 2100, minPrac: 25, cost: 0, prize: 2600, fans: 1800 },
  { id: "eu_closed_qual", name: "Online Qualifier Closed EU", type: "ONLINE", minElo: 2300, minPrac: 35, cost: 0, prize: 4200, fans: 2800 },
  { id: "dreamhack_lan", name: "Open LAN Europe", type: "LAN", minElo: 2450, minPrac: 45, cost: 380, prize: 6500, fans: 4200, grantsSTier: true },
  { id: "major_cs", name: "MAJOR CS (Qualification Finale)", type: "MAJOR", minElo: 2800, minPrac: 65, cost: 600, prize: 25000, fans: 18000, grantsSTier: true, isMajor: true }
];

const COACHES = [
  { id: "coach_t3", name: "Coach T3", monthlyCost: 180, winBonus: 6, desc: "Relecture de démos & bases tactiques" },
  { id: "coach_t2", name: "Coach T2", monthlyCost: 420, winBonus: 10, desc: "Préparation anti-strat & protocols" },
  { id: "coach_t1", name: "Coach T1 Élite", monthlyCost: 950, winBonus: 14, desc: "Staff pro, mentale & execs LAN" }
] as const;

const COACH_MIN_ELO = 2000;

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function CompsTab({ state, onUpdate, notify }: Props) {
  const [travel, setTravel] = useState<"eco" | "comfort">("eco");
  const activeCoachId = state.activeCoachId ?? null;

  const activeCoach = COACHES.find((c) => c.id === activeCoachId) ?? null;
  const coachesUnlocked = state.elo >= COACH_MIN_ELO;

  const toggleCoach = (coach: typeof COACHES[number]) => {
    if (!coachesUnlocked) {
      notify(`Débloqué à Faceit Lvl 10 (${COACH_MIN_ELO} Elo) !`);
      return;
    }
    if (activeCoachId === coach.id) {
      onUpdate({ ...state, activeCoachId: null }, `🧠 Coach licencié : ${coach.name}`);
      notify(`Coach licencié : ${coach.name}`);
      return;
    }
    onUpdate({ ...state, activeCoachId: coach.id }, `🧠 Coach recruté : ${coach.name} (+${coach.winBonus}% win)`);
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

  const playComp = (c: CompDef) => {
    if (state.ap <= 0) return;
    if (state.elo < c.minElo) { notify(`Elo insuffisant (${c.minElo}+ requis) !`); return; }
    if (state.pracLevel < c.minPrac) { notify(`PRAC insuffisant (${c.minPrac}% requis) !`); return; }
    const isLan = c.type === "LAN" || c.type === "MAJOR";
    const travelCost = isLan && travel === "comfort" ? 180 : 0;
    const totalCost = (state.contract ? 0 : c.cost) + travelCost;
    if (state.money < totalCost) { notify(`Budget insuffisant (${formatMoney(totalCost)}) !`); return; }
    const coachBonus = activeCoach ? activeCoach.winBonus : 0;
    const prob = clamp(Math.round(48 + (state.pracLevel - 30) * 0.3 + (state.stats.aim - 50) * 0.35 - state.tiltLevel * 0.25 + (travel === "comfort" ? 5 : 0) + coachBonus), 18, 88);
    const won = Math.random() * 100 < prob;
    const gain = won ? c.prize : rand(0, Math.round(c.prize * 0.15));
    const wonMajor = won && Boolean(c.isMajor);
    const wonSTier = won && Boolean(c.grantsSTier);
    const mvpChance = clamp(Math.round(35 + (state.stats.aim - 60) * 0.6 + (state.stats.clutch - 55) * 0.4), 25, 85);
    const wonMvp = wonMajor && Math.random() * 100 < mvpChance;
    const mvpFansBonus = wonMvp ? 5000 : 0;
    const totalFansGain = (won ? c.fans : Math.round(c.fans * 0.25)) + mvpFansBonus;

    let logMsg = won ? `🏆 Victoire ${c.name} (+${formatMoney(gain)})` : `Participation ${c.name} (${formatMoney(gain)})`;
    let toastMsg = won ? `🏆 Champion : ${c.name} !` : `Éliminé de ${c.name}`;

    if (wonMajor) {
      logMsg = wonMvp
        ? `🏆👑 MAJOR CHAMPION : ${c.name} (+${formatMoney(gain)}) • ⭐ MVP HLTV (+${mvpFansBonus.toLocaleString("fr-FR")} fans) !`
        : `🏆👑 MAJOR CHAMPION : ${c.name} (+${formatMoney(gain)}, +1 Major, +1 S-Tier)`;
      toastMsg = wonMvp ? `🏆 MAJOR CHAMPION & ⭐ MVP HLTV !` : `🏆 MAJOR CHAMPION : ${c.name} !`;
    } else if (wonSTier) {
      logMsg = `🏆 Trophée S-Tier : ${c.name} (+${formatMoney(gain)}, +1 S-Tier)`;
      toastMsg = `🏆 Trophée S-Tier : ${c.name} !`;
    }

    onUpdate({
      ...state,
      ap: state.ap - 1,
      lansPlayed: isLan ? state.lansPlayed + 1 : state.lansPlayed,
      majorsWon: wonMajor ? state.majorsWon + 1 : state.majorsWon,
      sTierWins: wonSTier ? state.sTierWins + 1 : state.sTierWins,
      mvps: wonMvp ? state.mvps + 1 : state.mvps,
      money: Math.round((state.money - totalCost + gain) * 100) / 100,
      totalEarned: state.totalEarned + gain,
      fans: state.fans + totalFansGain,
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - (isLan && travel === "eco" ? 22 : 12)),
        form: clamp(state.stats.form + (travel === "comfort" ? 4 : 0))
      }
    }, logMsg);
    notify(toastMsg);
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <h2>LAN / Cups &amp; PRAC</h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className="tag tag-ok">PRAC : {state.pracLevel}%</span>
          <span className="tag tag-gold">🏆 Majors : {state.majorsWon} • S-Tier : {state.sTierWins} • MVP : {state.mvps}</span>
          {activeCoach && <span className="tag tag-gold">🧠 {activeCoach.name} (+{activeCoach.winBonus}% win)</span>}
          <select className="select" value={travel} onChange={(e) => setTravel(e.target.value as "eco" | "comfort")}>
            <option value="eco">Voyage LAN : Éco</option>
            <option value="comfort">Voyage LAN : Confort (+180 $, +Forme)</option>
          </select>
          <button className="btn btn-primary btn-sm" disabled={state.ap <= 0 || state.stats.energy < 14} onClick={runPrac}>🎯 PRAC (-1 AP)</button>
        </div>
      </div>

      <div className="grid-auto">
        {COMPS.map((c) => {
          const ok = state.elo >= c.minElo && state.pracLevel >= c.minPrac && state.ap > 0;
          const cost = state.contract ? 0 : c.cost;
          const lockLabel = state.elo < c.minElo
            ? `🔒 Elo ${c.minElo}`
            : state.pracLevel < c.minPrac
              ? `🔒 PRAC ${c.minPrac}%`
              : "Participer (-1 AP)";
          return (
            <div key={c.id} className="schedule-box" style={{ marginBottom: 0, borderColor: c.isMajor ? "var(--gold)" : undefined }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{c.name}</strong>
                <span className={`tag ${c.type === "LAN" || c.type === "MAJOR" ? "tag-gold" : ""}`}>{c.type}</span>
              </div>
              <div className="muted">Elo {c.minElo}+ • PRAC {c.minPrac}% • Frais : {cost === 0 ? "Gratuit" : formatMoney(cost)} • Prix : {formatMoney(c.prize)}</div>
              <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={!ok} onClick={() => playComp(c)}>
                {lockLabel}
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>🧠 Coachs Payants</h3>
          <span className={`tag ${coachesUnlocked ? "tag-ok" : "tag-gold"}`}>
            {coachesUnlocked ? "Débloqué (Faceit Lvl 10)" : `🔒 Faceit Lvl 10 / ${COACH_MIN_ELO} Elo requis (${state.elo}/${COACH_MIN_ELO})`}
          </span>
        </div>
        <div className="grid-auto">
          {COACHES.map((coach) => {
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
