import { getEraTeams, isRealHltvPro, PRO_PLAYERS } from "../data/gameData";
import { getTeamRosterForYear } from "../data/rostersByEra";
import { getPlayerSnapshotForYear, resolvePlayerEraState } from "../data/teamHistory";
import { stepSeededRng, randIntWithRng } from "./seedRngEngine";
import { clamp, getCareerRating } from "./utils";
import type { PlayerState } from "../types/game";

// ── LOT CZ — Signature Merch Drop & Contract Extra Clauses ───────────────────
const SIGNATURE_LABELS: Record<"mousepad" | "jersey" | "mouse", string> = {
  mousepad: "Tapis Signature XL",
  jersey: "Maillot Édition Collector",
  mouse: "Souris Wireless Édition Pro"
};

export function launchSignatureDrop(
  state: PlayerState,
  kind: "mousepad" | "jersey" | "mouse"
): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.contract || state.contract.tier > 2) {
    return { ok: false, next: state, msg: "Contrat Pro Tier 1 ou Tier 2 requis." };
  }
  if (state.fans < 15000) {
    return { ok: false, next: state, msg: "15 000+ fans requis pour lancer un drop Signature." };
  }
  if (state.signatureDrop?.kind === kind) {
    return { ok: false, next: state, msg: "Tu commercialises déjà ce drop Signature." };
  }
  if (state.signatureDrop && state.signatureDrop.launchYear === state.year) {
    return { ok: false, next: state, msg: "Un seul lancement / changement Signature par saison." };
  }
  if (state.ap < 1) {
    return { ok: false, next: state, msg: "1 AP requis pour lancer un drop Signature." };
  }
  const setupCost = state.contract.tier === 1 ? 250 : 800;
  if (state.money < setupCost) {
    return { ok: false, next: state, msg: `$${setupCost} requis pour lancer la série.` };
  }
  const isFirstEver = !state.signatureDrop;
  const baseMonthlyPay = clamp(Math.round(state.fans / 85), 180, 2400);
  const itemName = `${state.name} × ${SIGNATURE_LABELS[kind]}`;

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money - setupCost) * 100) / 100,
      fans: state.fans + (isFirstEver ? 1200 : 0),
      signatureDrop: {
        itemName,
        kind,
        launchYear: state.year,
        launchMonth: state.month,
        baseMonthlyPay
      },
      stats: { ...state.stats, rep: clamp(state.stats.rep + (isFirstEver ? 3 : 0), 0, 100) }
    },
    msg: `🛍️ Drop Signature lancé : ${itemName} (+$${baseMonthlyPay}/mois de royalties) !`
  };
}

export function tickSignatureDropMonthly(state: PlayerState): { next: PlayerState; earned: number; log?: string } {
  if (!state.signatureDrop) return { next: state, earned: 0 };
  const dynamicRoyalty = clamp(
    Math.round((state.fans / 85) * (state.contract?.tier === 1 ? 1.15 : 1.0)),
    state.signatureDrop.baseMonthlyPay,
    3200
  );
  return {
    next: {
      ...state,
      money: Math.round((state.money + dynamicRoyalty) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + dynamicRoyalty) * 100) / 100,
      signatureDrop: { ...state.signatureDrop, baseMonthlyPay: dynamicRoyalty }
    },
    earned: dynamicRoyalty,
    log: `🛍️ Royalties ${state.signatureDrop.itemName} : +$${dynamicRoyalty}`
  };
}

export function triggerSignatureTitleSpike(state: PlayerState, eventName: string): { next: PlayerState; bonus: number } {
  if (!state.signatureDrop) return { next: state, bonus: 0 };
  const bonus = Math.round(state.signatureDrop.baseMonthlyPay * 0.65);
  return {
    next: {
      ...state,
      money: Math.round((state.money + bonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + bonus) * 100) / 100,
      signatureDrop: { ...state.signatureDrop, lastSpikeEvent: eventName }
    },
    bonus
  };
}

export function negotiateContractExtraClause(
  state: PlayerState,
  clause: "mvp_bonus" | "anti_poach"
): { ok: boolean; next: PlayerState; msg: string } {
  const c = state.contract;
  if (!c) return { ok: false, next: state, msg: "Contrat pro actif requis." };
  if (c.benched) return { ok: false, next: state, msg: "Impossible de renégocier depuis le banc." };
  if (clause === "mvp_bonus" && c.mvpBonus) return { ok: false, next: state, msg: "Clause Prime MVP déjà signée." };
  if (clause === "anti_poach" && c.antiPoach) return { ok: false, next: state, msg: "Clause Anti-Poach déjà signée." };
  if (state.stats.rep < 35 && getCareerRating(state) < 1.06) {
    return { ok: false, next: state, msg: "35+ Rép ou 1.06+ Rating requis pour cette clause." };
  }

  if (clause === "mvp_bonus") {
    const mvpBonus = c.tier === 1 ? 1200 : c.tier === 2 ? 700 : 400;
    return {
      ok: true,
      next: { ...state, contract: { ...c, mvpBonus, trust: clamp(c.trust + 2, 0, 100) } },
      msg: `⭐ Clause Prime MVP signée : +$${mvpBonus} par médaille MVP !`
    };
  }
  const bumpedSalary = Math.round(c.salary * 1.08);
  return {
    ok: true,
    next: {
      ...state,
      contract: {
        ...c,
        antiPoach: true,
        salary: bumpedSalary,
        buyoutClause: Math.round((c.buyoutClause ?? c.salary * 6) * 1.35)
      }
    },
    msg: `🛡️ Clause Anti-Poach signée : salaire porté à $${bumpedSalary}/mois !`
  };
}

// ── LOT DB — Detailed Era-Bounded HLTV Top 20 Players of the Year ────────────
export interface HltvTop20Entry {
  rank: number;
  name: string;
  team: string;
  flag: string;
  rating: number;
  mvps: number;
  evps: number;
  bigEvents: number;
  isPlayer: boolean;
}

export function buildHltvYearTop20(
  state: PlayerState,
  targetYear = state.year
): { year: number; entries: HltvTop20Entry[]; playerRank: number | null; deltaToTop1: number } {
  const alt = (state.startYear ?? state.year) < 2027;
  const eraTeams = getEraTeams(targetYear);
  const eraTeamNames = new Set(eraTeams.map((t) => t.name));
  const seenNames = new Set<string>([state.name.toLowerCase()]);
  const rows: Omit<HltvTop20Entry, "rank">[] = [];

  const rosterTeamByPlayer = new Map<string, string>();
  const rosterFill: Array<{ name: string; flag: string; team: string; rating: number }> = [];
  for (const t of eraTeams) {
    const roster = getTeamRosterForYear(t.name, targetYear);
    if (!roster) continue;
    for (const member of roster) {
      if (!rosterTeamByPlayer.has(member.name.toLowerCase())) {
        rosterTeamByPlayer.set(member.name.toLowerCase(), t.name);
      }
      rosterFill.push({ name: member.name, flag: member.flag, team: t.name, rating: member.rating });
    }
  }

  for (const pro of PRO_PLAYERS) {
    if (!isRealHltvPro(pro)) continue;
    if (targetYear < pro.eraStart || targetYear > pro.eraEnd) continue;
    const resolved = resolvePlayerEraState(pro.name, pro.team, targetYear, alt);
    if (resolved.retired) continue;
    const snap = getPlayerSnapshotForYear(pro.name, targetYear, alt);
    const t20 = snap.top20.find((t) => t.year === targetYear);
    const eraRating = Number(
      clamp(pro.baseRating + (t20 ? (21 - t20.rank) * 0.004 : -0.04), 0.94, 1.42).toFixed(2)
    );
    const mvpsYear =
      snap.majors.filter((m) => m.year === targetYear && m.mvp).length +
      snap.bigEvents.filter((e) => e.year === targetYear && e.mvp).length;
    const safeTeam = eraTeamNames.has(resolved.displayTeam)
      ? resolved.displayTeam
      : (rosterTeamByPlayer.get(pro.name.toLowerCase()) ?? "Scene Pro");
    seenNames.add(pro.name.toLowerCase());
    rows.push({
      name: pro.name,
      team: safeTeam,
      flag: pro.flag,
      rating: eraRating,
      mvps: mvpsYear,
      evps: mvpsYear > 0 ? mvpsYear + 2 : Math.max(0, Math.round((eraRating - 1.05) * 14)),
      bigEvents: clamp(Math.round(8 + (eraRating - 1.0) * 15), 5, 16),
      isPlayer: false
    });
  }

  for (const member of rosterFill.sort((a, b) => b.rating - a.rating)) {
    if (rows.length >= 24) break;
    const key = member.name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    const eraR = Number(clamp(member.rating, 0.95, 1.3).toFixed(2));
    rows.push({
      name: member.name,
      team: member.team,
      flag: member.flag,
      rating: eraR,
      mvps: eraR >= 1.2 ? 1 : 0,
      evps: Math.max(0, Math.round((eraR - 1.02) * 12)),
      bigEvents: clamp(Math.round(8 + (eraR - 1.0) * 14), 5, 15),
      isPlayer: false
    });
  }

  for (const ng of state.newgenPool ?? []) {
    if (targetYear >= 2027 && !seenNames.has(ng.name.toLowerCase())) {
      seenNames.add(ng.name.toLowerCase());
      const ngR = Number(clamp(1.0 + (ng.potential - 75) * 0.009, 0.96, 1.24).toFixed(2));
      rows.push({
        name: ng.name,
        team: `Academy (${ng.region})`,
        flag: ng.flag,
        rating: ngR,
        mvps: ngR >= 1.18 ? 1 : 0,
        evps: Math.max(1, Math.round((ngR - 1.0) * 10)),
        bigEvents: 8,
        isPlayer: false
      });
    }
  }

  const playerR = Number(getCareerRating(state).toFixed(2));
  const playerTeam = state.contract?.teamName ?? state.ownTeam?.name ?? state.academy?.parentTeam ?? "Free Agent";
  rows.push({
    name: state.name,
    team: playerTeam,
    flag: state.originFlag,
    rating: playerR,
    mvps: state.mvps,
    evps: Math.max(state.mvps, Math.round(state.sTierWins * 1.5)),
    bigEvents: Math.max(state.lansPlayed, Math.round(state.matchesPlayed / 4)),
    isPlayer: true
  });

  const sorted = rows
    .sort((a, b) => b.rating - a.rating || b.mvps - a.mvps || Number(b.isPlayer) - Number(a.isPlayer))
    .slice(0, 20)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  const playerEntry = sorted.find((e) => e.isPlayer);
  const top1Rating = sorted[0]?.rating ?? playerR;
  return {
    year: targetYear,
    entries: sorted,
    playerRank: playerEntry ? playerEntry.rank : null,
    deltaToTop1: Number((playerR - top1Rating).toFixed(2))
  };
}

// ── LOT DE — Player Autograph Stickers, Playoffs Souvenir Packages & Coin ─────
const PLAYOFF_SOUVENIRS: Record<string, string> = {
  Mirage: "Souvenir AWP | Desert Hydra",
  Dust2: "Souvenir AK-47 | Gold Arabesque",
  Inferno: "Souvenir M4A1-S | Welcome to the Jungle",
  Overpass: "Souvenir AWP | Dragon Lore (Legacy)",
  Nuke: "Souvenir M4A1-S | Control Panel",
  Ancient: "Souvenir AK-47 | Panthera Onca",
  Anubis: "Souvenir M4A4 | Eye of Horus",
  Cache: "Souvenir M4A4 | Radiation Hazard",
  Vertigo: "Souvenir M4A1-S | Imminent Danger",
  Train: "Souvenir M4A4 | Coalition",
  Cobblestone: "Souvenir AWP | Dragon Lore"
};

export function mintPlayerAutograph(
  state: PlayerState,
  majorName: string,
  customRng?: () => number
): { ok: boolean; next: PlayerState; msg: string } {
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 17 + (state.playerAutographs?.length ?? 0));
  const existing = state.playerAutographs ?? [];
  if (existing.some((a) => a.year === state.year && a.majorName === majorName)) {
    return { ok: false, next: state, msg: `Autographe déjà gravé pour ${majorName}.` };
  }
  const roll = rng();
  const rarity: "Paper" | "Holo" | "Gold" = roll < 0.14 ? "Gold" : roll < 0.45 ? "Holo" : "Paper";
  const value = rarity === "Gold" ? 185 : rarity === "Holo" ? 48 : 8;
  const entry = { id: `auto-${state.year}-${existing.length}`, majorName, year: state.year, rarity, value };

  return {
    ok: true,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      souvenirTokens: (state.souvenirTokens ?? 0) + 1,
      playerAutographs: [entry, ...existing].slice(0, 24),
      fans: state.fans + (rarity === "Gold" ? 1400 : 500)
    },
    msg: `✍️ Sticker Autographe "${state.originFlag} ${state.name}" (${rarity} • $${value}) + 1 Jeton Souvenir débloqué !`
  };
}

export function openPlayoffSouvenirDrop(
  state: PlayerState,
  mapName: string,
  customRng?: () => number
): { ok: boolean; next: PlayerState; msg: string } {
  const tokens = state.souvenirTokens ?? 0;
  const useToken = tokens >= 1;
  const price = 45;
  if (!useToken && state.money < price) {
    return { ok: false, next: state, msg: "1 Jeton Souvenir ou $45 requis." };
  }
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.skins.length * 13);
  const float = Number((0.02 + rng() * 0.44).toFixed(4));
  const wear = float < 0.07 ? "FN" : float < 0.15 ? "MW" : float < 0.38 ? "FT" : "WW";
  const baseName = PLAYOFF_SOUVENIRS[mapName] ?? "Souvenir AWP | Desert Hydra";
  const roll = rng();
  // Negative EV on $45 cash opens (~$15.58 EV) to prevent infinite money exploit; Tokens keep celebratory odds
  const rarity: "gold" | "red" | "purple" | "blue" = useToken
    ? (roll < 0.05 ? "gold" : roll < 0.2 ? "red" : roll < 0.55 ? "purple" : "blue")
    : (roll < 0.01 ? "gold" : roll < 0.05 ? "red" : roll < 0.25 ? "purple" : "blue");
  const value = useToken
    ? (rarity === "gold" ? 650 : rarity === "red" ? 140 : rarity === "purple" ? 26 : 8)
    : (rarity === "gold" ? 420 : rarity === "red" ? 110 : rarity === "purple" ? 18 : 4.5);
  const skin = {
    id: `souv-${Date.now()}-${randIntWithRng(rng, 100, 999)}`,
    name: `${baseName} [${mapName}]`,
    rarity,
    value,
    float,
    wear: wear as "FN" | "MW" | "FT" | "WW",
    statTrak: false,
    kills: 0
  };
  return {
    ok: true,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      souvenirTokens: useToken ? tokens - 1 : tokens,
      money: useToken ? state.money : Math.round((state.money - price) * 100) / 100,
      skins: [skin, ...state.skins].slice(0, 60)
    },
    msg: `📦 Souvenir Playoffs (${mapName}) : ${skin.name} (${wear}, $${value}) !`
  };
}

export function getMajorCoinProgress(state: PlayerState): {
  tier: "Bronze" | "Argent" | "Or" | "Diamant";
  score: number;
  maxScore: number;
  pct: number;
  nextHint: string;
} {
  const medalPts = (state.pickemMedals ?? []).length * 2;
  const playoffPts = state.activeMajorBracket?.champion ? 4 : state.activeMajorBracket?.stage && state.activeMajorBracket.stage !== "swiss" ? 2 : 0;
  const majorPts = state.majorsWon * 3;
  const score = clamp(medalPts + playoffPts + majorPts, 0, 12);
  const tier = score >= 10 ? "Diamant" : score >= 6 ? "Or" : score >= 3 ? "Argent" : "Bronze";
  const nextHint =
    tier === "Diamant"
      ? "Coin Diamant Max débloqué !"
      : tier === "Or"
        ? "Encore 1 Major ou Pick'Em Or+ pour le Diamant"
        : tier === "Argent"
          ? "Atteins les Playoffs Major / Pick'Em pour passer Or"
          : "Participe à un Pick'Em ou Major Bracket pour monter Argent";
  return { tier, score, maxScore: 12, pct: Math.round((score / 12) * 100), nextHint };
}
