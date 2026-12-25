import { clamp, formatMoney, rand } from "./utils";
import type { OrgLedgerEntry, OwnTeamState, PlayerState, RoleId } from "../types/game";

export interface ScoutCandidate {
  id: string;
  name: string;
  flag: string;
  role: RoleId;
  elo: number;
  askSalary: number;
}

const SCOUT_NAMES = [
  "k0nfigJr", "zyx", "m0rk", "neptune", "slayy", "kairo", "vortex", "jok3r", "frost", "blaze",
  "s1mpleton", "nikoV", "b1tStar", "ropzey", "flamezito", "torzsius", "spinxer", "jimpphatJr"
];
const SCOUT_FLAGS = ["🇫🇷", "🇩🇪", "🇩🇰", "🇸🇪", "🇺🇦", "🇵🇱", "🇧🇷", "🇷🇺", "🇪🇸", "🇫🇮"];
const ROLES: readonly RoleId[] = ["AWPer", "Entry", "IGL", "Lurker", "Support"];

export function canFoundEndgameOrg(state: PlayerState): { ok: boolean; reason?: string } {
  if (state.banType || state.ended) return { ok: false, reason: "Carrière terminée ou bannie." };
  if (state.ownTeam?.org) return { ok: false, reason: "Tu possèdes déjà une structure." };
  if (state.money < 12000) return { ok: false, reason: "12 000 $ requis pour fonder ta structure." };
  if (state.age < 24 && !state.isCoach && state.majorsWon === 0 && state.elo < 2000) {
    return { ok: false, reason: "Requis : 24+ ans, ou Coach HoF, ou Major, ou 2000+ Elo." };
  }
  return { ok: true };
}

export function foundEndgameOrg(
  state: PlayerState,
  rawName: string,
  rawTag: string
): { ok: boolean; next: PlayerState; reason?: string } {
  const gate = canFoundEndgameOrg(state);
  if (!gate.ok) return { ok: false, next: state, reason: gate.reason };

  const name = rawName.trim().slice(0, 28) || `${state.name} Esports`;
  const tag = (rawTag.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) || "ORG");
  const initialTreasury = 12000;
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;

  const nextOwn: OwnTeamState = state.ownTeam
    ? {
        ...state.ownTeam,
        name,
        tag,
        tier: (state.ownTeam.tier === 0 ? 3 : state.ownTeam.tier) as 0 | 3 | 2 | 1,
        org: { name, treasury: initialTreasury, revenueSplit: 0.25, prestige: 20 }
      }
    : {
        name,
        tag,
        tier: 3,
        members: [],
        localLanWins: 0,
        eseaDiv: "Open",
        eseaWins: 0,
        createdAt: dateStr,
        org: { name, treasury: initialTreasury, revenueSplit: 0.25, prestige: 20 }
      };

  const entry: OrgLedgerEntry = {
    id: `org-init-${Date.now()}`,
    date: dateStr,
    label: `Capital initial [${tag}] ${name}`,
    amount: initialTreasury,
    kind: "sponsor"
  };

  return {
    ok: true,
    next: {
      ...state,
      contract: null,
      academy: null,
      money: Math.round((state.money - initialTreasury) * 100) / 100,
      ownTeam: nextOwn,
      orgLedger: [entry, ...(state.orgLedger ?? [])].slice(0, 30)
    }
  };
}

export function generateOrgScoutPool(seedKey: string): ScoutCandidate[] {
  let h = 0;
  for (let i = 0; i < seedKey.length; i++) h = (h * 31 + seedKey.charCodeAt(i)) | 0;
  const pick = (n: number, mod: number) => Math.abs((h + n * 7919) % mod);

  return Array.from({ length: 5 }, (_, i) => {
    const elo = 1850 + pick(i + 1, 850);
    const askSalary = Math.round(450 + ((elo - 1800) / 900) * 1900);
    return {
      id: `scout_${seedKey}_${i}`,
      name: SCOUT_NAMES[pick(i + 3, SCOUT_NAMES.length)] ?? `Talent${i}`,
      flag: SCOUT_FLAGS[pick(i + 7, SCOUT_FLAGS.length)] ?? "🇪🇺",
      role: ROLES[i % ROLES.length] ?? "Entry",
      elo,
      askSalary
    };
  });
}

export function recruitOrgPlayer(
  state: PlayerState,
  candidate: ScoutCandidate,
  offerPct: 85 | 100
): { ok: boolean; accepted: boolean; next: PlayerState; reason?: string } {
  const org = state.ownTeam?.org;
  if (!state.ownTeam || !org) return { ok: false, accepted: false, next: state, reason: "Fonde d'abord ta structure." };
  if (state.ownTeam.members.length >= 5) return { ok: false, accepted: false, next: state, reason: "Roster complet (5/5)." };
  if (state.ownTeam.members.some((m) => m.name === candidate.name)) {
    return { ok: false, accepted: false, next: state, reason: "Joueur déjà dans le roster." };
  }

  const signBonus = Math.round(candidate.askSalary * (offerPct / 100));
  const safeTreasury = Number.isFinite(org.treasury) ? org.treasury : 0;
  if (safeTreasury < signBonus) {
    return { ok: false, accepted: false, next: state, reason: `Trésorerie insuffisante (${formatMoney(signBonus)}).` };
  }
  if (offerPct === 85 && state.negotiationResults?.[candidate.id] === "lost") {
    return { ok: false, accepted: false, next: state, reason: `${candidate.name} a déjà refusé ta négo (-15%).` };
  }

  const accepted = offerPct === 100 || Math.random() < clamp(0.45 + org.prestige * 0.005, 0.45, 0.85);
  if (!accepted) {
    return {
      ok: true,
      accepted: false,
      next: { ...state, negotiationResults: { ...(state.negotiationResults ?? {}), [candidate.id]: "lost" } },
      reason: `${candidate.name} a refusé la baisse de salaire.`
    };
  }

  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const ledgerEntry: OrgLedgerEntry = {
    id: `sign-${Date.now()}`,
    date: dateStr,
    label: `Signature ${candidate.name} (${candidate.role})`,
    amount: -signBonus,
    kind: "salary"
  };

  return {
    ok: true,
    accepted: true,
    next: {
      ...state,
      ownTeam: {
        ...state.ownTeam,
        members: [
          ...state.ownTeam.members,
          { id: candidate.id, name: candidate.name, flag: candidate.flag, role: candidate.role, elo: candidate.elo }
        ],
        org: { ...org, treasury: Math.max(0, safeTreasury - signBonus) }
      },
      orgLedger: [ledgerEntry, ...(state.orgLedger ?? [])].slice(0, 30)
    }
  };
}

export function playOrgTeamMatch(
  state: PlayerState,
  isMajorRun: boolean
): { ok: boolean; won: boolean; prize: number; next: PlayerState; reason?: string } {
  const own = state.ownTeam;
  const org = own?.org;
  if (!own || !org) return { ok: false, won: false, prize: 0, next: state, reason: "Structure requise." };
  if (own.members.length < 3) return { ok: false, won: false, prize: 0, next: state, reason: "Recrute au moins 3 joueurs." };
  if (state.ap < 1) return { ok: false, won: false, prize: 0, next: state, reason: "1 AP requis." };
  if (isMajorRun && org.prestige < 60) {
    return { ok: false, won: false, prize: 0, next: state, reason: "60+ Prestige requis pour le circuit Major." };
  }

  const avgElo = own.members.reduce((s, m) => s + m.elo, 0) / own.members.length;
  const winProb = clamp(0.42 + (avgElo - 2000) / 1400 + org.prestige * 0.002 + (state.isCoach ? 0.06 : 0), 0.25, 0.82);
  const won = Math.random() < winProb;
  const basePrize = isMajorRun ? (won ? rand(18000, 45000) : rand(1500, 4000)) : won ? rand(1800, 5500) : rand(0, 400);
  const ownerCut = Math.round(basePrize * org.revenueSplit);
  const orgTreasuryGain = basePrize - ownerCut;
  const prestigeDelta = won ? (isMajorRun ? 10 : 5) : -2;
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;

  const nextLedger = basePrize > 0
    ? [
        {
          id: `org-match-${Date.now()}`,
          date: dateStr,
          label: `${isMajorRun ? "Circuit Major" : "Tournoi Org"} (${won ? "W" : "L"})`,
          amount: orgTreasuryGain,
          kind: "prize" as const
        },
        ...(state.orgLedger ?? [])
      ].slice(0, 30)
    : state.orgLedger;

  return {
    ok: true,
    won,
    prize: basePrize,
    next: {
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money + ownerCut) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + ownerCut) * 100) / 100,
      majorsWon: isMajorRun && won ? state.majorsWon + 1 : state.majorsWon,
      ownTeam: {
        ...own,
        org: {
          ...org,
          treasury: Math.max(0, org.treasury + orgTreasuryGain),
          prestige: clamp(org.prestige + prestigeDelta, 0, 100)
        }
      },
      orgLedger: nextLedger
    }
  };
}

export function tickOrgMonthlyPayroll(state: PlayerState): { next: PlayerState; log: string | null } {
  const org = state.ownTeam?.org;
  if (!state.ownTeam || !org || state.ownTeam.members.length === 0) return { next: state, log: null };

  const payroll = state.ownTeam.members.reduce((sum, m) => sum + Math.round(350 + Math.max(0, m.elo - 1800) * 1.4), 0);
  const safeTreasury = Number.isFinite(org.treasury) ? org.treasury : 0;
  const nextTreasury = Math.max(0, safeTreasury - payroll);
  const dateStr = `1/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const entry: OrgLedgerEntry = {
    id: `payroll-${state.year}-${state.month}`,
    date: dateStr,
    label: `Salaires roster (${state.ownTeam.members.length} joueurs)`,
    amount: -payroll,
    kind: "salary"
  };

  return {
    next: {
      ...state,
      ownTeam: {
        ...state.ownTeam,
        org: { ...org, treasury: nextTreasury }
      },
      orgLedger: [entry, ...(state.orgLedger ?? [])].slice(0, 30)
    },
    log: `🏢 Salaires Structure [${state.ownTeam.tag}] : -${formatMoney(payroll)} (Trésorerie : ${formatMoney(nextTreasury)}).`
  };
}
