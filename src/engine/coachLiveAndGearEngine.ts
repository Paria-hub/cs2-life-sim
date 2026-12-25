import { getActiveMapPoolForDate } from "../data/mapPoolsByEra";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { clamp, formatMoney } from "./utils";
import type { PlayerState } from "../types/game";

// ── Lot M: Mode Coach Live BO3 ───────────────────────────────────────────────
export function startLiveCoachBo3(state: PlayerState): { ok: boolean; next: PlayerState; reason?: string } {
  if (!state.isCoach && !state.ownTeam?.org) {
    return { ok: false, next: state, reason: "Rôle Coach (HoF) ou Structure requise." };
  }
  if (state.liveCoachMatch && !state.liveCoachMatch.finished) {
    return { ok: false, next: state, reason: "Match Coach BO3 déjà en cours." };
  }
  if (state.ap < 1) return { ok: false, next: state, reason: "1 AP requis." };

  const pool = getActiveMapPoolForDate(state.year, state.month);
  const maps = [pool[0] ?? "Mirage", pool[1] ?? "Inferno", pool[2] ?? "Nuke"];
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      liveCoachMatch: {
        mapNames: maps,
        mapIndex: 0,
        scoreUs: 0,
        scoreThem: 0,
        momentum: 50,
        timeoutsLeft: 2,
        finished: false,
        won: false
      }
    }
  };
}

export function stepLiveCoachBo3(
  state: PlayerState,
  useTimeout: boolean
): { ok: boolean; next: PlayerState; mapWon?: boolean; reason?: string } {
  const m = state.liveCoachMatch;
  if (!m || m.finished) return { ok: false, next: state, reason: "Aucun match Coach actif." };
  if (useTimeout && m.timeoutsLeft <= 0) return { ok: false, next: state, reason: "Plus de timeouts." };

  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + m.mapIndex);
  const timeoutBoost = useTimeout ? 0.14 : 0;
  const stratBoost = (state.stratbook?.reduce((s, st) => s + st.level, 0) ?? 0) * 0.008;
  const winProb = clamp(0.48 + (state.stats.sense - 55) * 0.003 + timeoutBoost + stratBoost + (m.momentum - 50) * 0.002, 0.25, 0.85);
  const mapWon = rng() < winProb;

  const scoreUs = m.scoreUs + (mapWon ? 1 : 0);
  const scoreThem = m.scoreThem + (mapWon ? 0 : 1);
  const finished = scoreUs >= 2 || scoreThem >= 2;
  const won = scoreUs >= 2;
  const prize = finished && won ? randIntWithRng(rng, 1200, 3500) : 0;
  const awardCoach = finished && won && rng() < 0.25;

  return {
    ok: true,
    mapWon,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      money: Math.round((state.money + prize) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
      coachAwards: (state.coachAwards ?? 0) + (awardCoach ? 1 : 0),
      liveCoachMatch: {
        ...m,
        mapIndex: finished ? m.mapIndex : m.mapIndex + 1,
        scoreUs,
        scoreThem,
        momentum: clamp(m.momentum + (mapWon ? 15 : -12) + (useTimeout ? 12 : 0), 10, 95),
        timeoutsLeft: useTimeout ? m.timeoutsLeft - 1 : m.timeoutsLeft,
        finished,
        won
      }
    }
  };
}

// ── Lot N: Équipement & Config Pro ───────────────────────────────────────────
export interface ProGearDef {
  id: string;
  name: string;
  cost: number;
  aimBonus: number;
  hzUpgrade?: 240 | 360 | 540;
}

export const PRO_GEAR_ITEMS: readonly ProGearDef[] = [
  { id: "mouse_superlight", name: "Kit Patins Verre + Bungee Pro (8kHz)", cost: 160, aimBonus: 2 },
  { id: "pad_artisan", name: "Grip Tape Pro & Manchette Esport", cost: 90, aimBonus: 1 },
  { id: "mon_360hz", name: "Calibration Couleur & Low-Blur Lab", cost: 580, aimBonus: 3, hzUpgrade: 360 },
  { id: "mon_540hz", name: "Kit Overdrive & Dock LAN Pro (540Hz)", cost: 950, aimBonus: 4, hzUpgrade: 540 }
];

export function buyProGear(state: PlayerState, gearId: string): { ok: boolean; next: PlayerState; reason?: string } {
  const def = PRO_GEAR_ITEMS.find((g) => g.id === gearId);
  if (!def) return { ok: false, next: state, reason: "Équipement inconnu." };
  const cfg = state.proConfig ?? { dpi: 400, sens: 2.0, res: "4:3 Stretched" as const, hz: 144 as const, gearOwned: [] };
  if (cfg.gearOwned.includes(gearId)) return { ok: false, next: state, reason: "Déjà possédé." };
  if (state.money < def.cost) return { ok: false, next: state, reason: `Requiert ${formatMoney(def.cost)}.` };

  const nextHz = def.hzUpgrade && def.hzUpgrade > cfg.hz ? def.hzUpgrade : cfg.hz;
  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - def.cost) * 100) / 100,
      stats: { ...state.stats, aim: clamp(state.stats.aim + def.aimBonus, 10, 100) },
      proConfig: { ...cfg, hz: nextHz, gearOwned: [...cfg.gearOwned, gearId] }
    }
  };
}

export function updateProSettings(
  state: PlayerState,
  patch: Partial<{ dpi: number; sens: number; res: "4:3 Stretched" | "16:9 Native" | "16:10" }>
): PlayerState {
  const cfg = state.proConfig ?? { dpi: 400, sens: 2.0, res: "4:3 Stretched" as const, hz: 144 as const, gearOwned: [] };
  return {
    ...state,
    proConfig: {
      ...cfg,
      dpi: patch.dpi !== undefined ? clamp(Math.round(patch.dpi), 200, 3200) : cfg.dpi,
      sens: patch.sens !== undefined ? clamp(Number(patch.sens.toFixed(2)), 0.3, 6.0) : cfg.sens,
      res: patch.res ?? cfg.res
    }
  };
}

// ── Lot O: Scénarios de Vestiaire (Internal Drama) ───────────────────────────
const LOCKER_DRAMAS = [
  {
    id: "ego_clash",
    title: "Conflit d'ego dans le vestiaire",
    desc: "Deux coéquipiers se disputent les spots stars sur Mirage et menacent de tilt.",
    choices: [
      { label: "Médiation ferme (IGL)", chemDelta: 8, trustDelta: 4, repDelta: 1 },
      { label: "Laisser faire en prac", chemDelta: -6, trustDelta: -2, repDelta: 0 }
    ]
  },
  {
    id: "role_swap",
    title: "Demande de changement de rôle",
    desc: "Ton entry fragger veut passer lurker pour booster ses stats HLTV.",
    choices: [
      { label: "Tester le swap en scrim", chemDelta: 5, trustDelta: 3, repDelta: 1 },
      { label: "Refuser pour l'équilibre", chemDelta: -3, trustDelta: 2, repDelta: 0 }
    ]
  }
];

export function rollLockerDramaIfContract(state: PlayerState): PlayerState {
  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.month * 13 + state.year + state.matchesPlayed);
  if (!state.contract || state.pendingLockerDrama || rng() > 0.22) return state;
  const picked = LOCKER_DRAMAS[randIntWithRng(rng, 0, LOCKER_DRAMAS.length - 1)]!;
  return { ...state, pendingLockerDrama: picked };
}

export function resolveLockerDrama(state: PlayerState, choiceIdx: number): PlayerState {
  const drama = state.pendingLockerDrama;
  if (!drama) return state;
  const ch = drama.choices[choiceIdx] ?? drama.choices[0]!;
  const nextContract = state.contract
    ? {
        ...state.contract,
        trust: clamp(state.contract.trust + ch.trustDelta, 0, 100),
        teammates: state.contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity + ch.chemDelta, 0, 100) }))
      }
    : null;
  return {
    ...state,
    pendingLockerDrama: null,
    contract: nextContract,
    stats: { ...state.stats, rep: clamp(state.stats.rep + ch.repDelta, 0, 100) }
  };
}

// ── Lot P: Seed de Run ───────────────────────────────────────────────────────
export function generateRunSeed(year: number, role: string): string {
  const randHex = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");
  return `CS2-${year}-${role.slice(0, 3).toUpperCase()}-${randHex}`;
}
