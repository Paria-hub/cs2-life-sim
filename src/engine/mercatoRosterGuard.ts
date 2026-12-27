import type { PlayerState, RoleId, Teammate } from "../types/game";
import { clamp } from "./utils";

const ALL_ROLES: RoleId[] = ["AWPer", "IGL", "Entry", "Lurker", "Support"];

export function getProtectedLoanNames(state: PlayerState): Set<string> {
  const names = new Set((state.activeLoans ?? []).map((l) => l.playerName.toLowerCase()));
  if (state.pendingLoanBuyOption?.playerName) {
    names.add(state.pendingLoanBuyOption.playerName.toLowerCase());
  }
  return names;
}

export function getActiveRosterCount(state: PlayerState): number {
  if (!state.contract) return 5;
  if (state.contract.benched) return 4; // player on bench cannot queue as active 5
  return Math.min(5, 1 + state.contract.teammates.length);
}

export function isPlayerRosterIncomplete(state: PlayerState): boolean {
  return Boolean(state.contract && !state.contract.benched && state.contract.teammates.length < 4);
}

export function ensureFiveActiveRoster(
  worldState: PlayerState["worldState"],
  teamName: string,
  year: number,
  month: number,
  fallbackFlag = "🇪🇺",
  fallbackRole: RoleId = "Entry"
): PlayerState["worldState"] {
  if (!worldState?.rosters?.[teamName]) return worldState;
  const list = [...worldState.rosters[teamName]!];
  if (list.length >= 5) return worldState;
  const clean = teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "");
  const tag = clean.slice(0, 3).toUpperCase() || "CLB";
  const allUsed = new Set(
    Object.values(worldState.rosters).flatMap((r) => r.map((m) => m.name.toLowerCase()))
  );
  let seq = 1;
  while (list.length < 5) {
    let fillName = `Academy ${tag}-${month + 1}-${seq}`;
    while (allUsed.has(fillName.toLowerCase())) {
      seq++;
      fillName = `Academy ${tag}-${month + 1}-${seq}`;
    }
    allUsed.add(fillName.toLowerCase());
    list.push({
      name: fillName,
      flag: fallbackFlag,
      role: fallbackRole,
      rating: year <= 2016 ? 0.96 : 0.99
    });
    seq++;
  }
  return {
    ...worldState,
    rosters: {
      ...worldState.rosters,
      [teamName]: list
    }
  };
}

export function normalizeWorldRosterToFive(
  worldState: PlayerState["worldState"],
  teamName: string,
  year: number,
  month: number,
  protectedNames: Set<string>,
  fallbackFlag = "🇪🇺",
  fallbackRole: RoleId = "Entry"
): PlayerState["worldState"] {
  if (!worldState?.rosters?.[teamName]) return worldState;
  const list = [...worldState.rosters[teamName]!];
  while (list.length > 5) {
    let dropIdx = list.findIndex((m) => m.name.startsWith("Academy ") && !protectedNames.has(m.name.toLowerCase()));
    if (dropIdx === -1) {
      let lowest = Infinity;
      for (let i = 0; i < list.length; i++) {
        const m = list[i]!;
        if (!protectedNames.has(m.name.toLowerCase()) && m.rating < lowest) {
          lowest = m.rating;
          dropIdx = i;
        }
      }
    }
    if (dropIdx === -1) break;
    list.splice(dropIdx, 1);
  }
  const trimmedWorld = { ...worldState, rosters: { ...worldState.rosters, [teamName]: list } };
  return ensureFiveActiveRoster(trimmedWorld, teamName, year, month, fallbackFlag, fallbackRole);
}

export function fillPlayerRosterEmergency(
  state: PlayerState,
  method: "academy" | "free_agent" | "standin"
): { ok: boolean; next: PlayerState; msg: string } {
  const c = state.contract;
  if (!c) return { ok: false, next: state, msg: "Aucun contrat actif." };
  if (c.teammates.length >= 4) {
    return { ok: false, next: state, msg: "Effectif déjà complet (5/5)." };
  }
  const existing = new Set([state.name.toLowerCase(), ...c.teammates.map((m) => m.name.toLowerCase())]);
  const tag = (c.teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "").slice(0, 3) || "CLB").toUpperCase();
  let seq = 1;
  const prefix = method === "academy" ? `Academy ${tag}` : method === "standin" ? `Stand-in ${tag}` : `FA ${tag}`;
  let name = `${prefix}-${state.month + 1}-${seq}`;
  while (existing.has(name.toLowerCase())) {
    seq++;
    name = `${prefix}-${state.month + 1}-${seq}`;
  }
  const role: RoleId = ALL_ROLES.find((r) => r !== state.role && !c.teammates.some((m) => m.role === r)) ?? "Support";
  const rating = method === "free_agent" ? 1.03 : method === "academy" ? 0.99 : 0.97;
  const affinity = method === "standin" ? 45 : method === "academy" ? 62 : 55;
  const mate: Teammate = {
    id: `${method === "standin" ? "standin" : method === "academy" ? "acad" : "fa"}_${state.year}_${state.month}_${seq}`,
    name,
    flag: state.originFlag,
    role,
    age: method === "academy" ? 17 : 21,
    affinity,
    rating
  };
  const nextMates = [...c.teammates, mate];
  let nextWorld = state.worldState;
  if (nextWorld?.rosters?.[c.teamName]) {
    const cur = [...nextWorld.rosters[c.teamName]!];
    if (!cur.some((r) => r.name.toLowerCase() === mate.name.toLowerCase())) {
      cur.push({ name: mate.name, flag: mate.flag, role: mate.role, rating: mate.rating });
      nextWorld = { ...nextWorld, rosters: { ...nextWorld.rosters, [c.teamName]: cur } };
    }
    nextWorld = normalizeWorldRosterToFive(
      nextWorld,
      c.teamName,
      state.year,
      state.month,
      new Set([
        state.name.toLowerCase(),
        mate.name.toLowerCase(),
        ...c.teammates.map((m) => m.name.toLowerCase()),
        ...getProtectedLoanNames(state)
      ]),
      state.originFlag,
      role
    );
  }
  const trustDelta = method === "standin" ? -5 : 0;
  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld,
      contract: {
        ...c,
        trust: clamp(c.trust + trustDelta, 0, 100),
        teammates: nextMates
      }
    },
    msg:
      method === "academy"
        ? `🎓 ${name} promu de l'Academy (5/5).`
        : method === "standin"
          ? `🚨 Stand-in ${name} appelé en urgence (5/5, -5 confiance/chimie).`
          : `✍️ Agent libre ${name} signé à $0 buyout (5/5).`
  };
}
