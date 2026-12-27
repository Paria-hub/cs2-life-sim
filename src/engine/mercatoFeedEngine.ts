import { getEraTeams, isRealHltvPro, PRO_PLAYERS } from "../data/gameData";
import { resolvePlayerEraState } from "../data/teamHistory";
import { formatMoney } from "./utils";
import type { PlayerState } from "../types/game";

export interface HltvMercatoFeedItem {
  id: string;
  player: string;
  from: string;
  to: string;
  tag: "OFFICIEL" | "PRÊT" | "RUMEUR" | "TRIAL";
  note: string;
  confidence?: number;
  isReal: boolean;
}

export function buildRealHltvMercatoFeed(
  state: PlayerState,
  rumorSeed = 0
): HltvMercatoFeedItem[] {
  const items: HltvMercatoFeedItem[] = [];
  const usedPlayers = new Set<string>();
  const rosters = state.worldState?.rosters;

  const findLiveTeam = (playerName: string): string | null => {
    if (!rosters) return null;
    for (const [tm, list] of Object.entries(rosters)) {
      if (list.some((p) => p.name.toLowerCase() === playerName.toLowerCase())) return tm;
    }
    return null;
  };

  const knownNames = new Set<string>([state.name, ...PRO_PLAYERS.filter(isRealHltvPro).map((p) => p.name)]);
  if (rosters) {
    for (const list of Object.values(rosters)) {
      for (const m of list) knownNames.add(m.name);
    }
  }
  const escapeReg = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const extractPlayersFromSummary = (summary: string): string[] => {
    const found: string[] = [];
    for (const kn of knownNames) {
      if (kn.length < 2) continue;
      const re = new RegExp(`(^|[^A-Za-z0-9_])${escapeReg(kn)}($|[^A-Za-z0-9_])`, "i");
      if (re.test(summary)) found.push(kn);
    }
    const regexHit = summary.match(/([A-Za-z0-9_.\-]{2,20})\s*(?:→|↔|\bprêté\b)/i)?.[1];
    if (regexHit && !found.some((f) => f.toLowerCase() === regexHit.toLowerCase())) found.push(regexHit);
    return found;
  };

  for (const mv of (state.mercatoHistory ?? []).slice(0, 4)) {
    const matched = extractPlayersFromSummary(mv.summary);
    for (const mn of matched) usedPlayers.add(mn.toLowerCase());
    items.push({
      id: `real-${mv.id}`,
      player: matched[0] ?? mv.mode.toUpperCase(),
      from: mv.mode === "ai_trade" ? "IA ↔ IA" : mv.mode.toUpperCase(),
      to: mv.summary,
      tag: "OFFICIEL",
      note: `${mv.summary}${mv.cashDelta ? ` (${mv.cashDelta >= 0 ? "+" : ""}${formatMoney(mv.cashDelta)})` : ""}`,
      isReal: true
    });
  }

  for (const ln of (state.activeLoans ?? []).slice(0, 2)) {
    if (items.length >= 6) break;
    const pLow = ln.playerName.toLowerCase();
    if (usedPlayers.has(pLow)) continue;
    usedPlayers.add(pLow);
    items.push({
      id: `loan-${ln.playerName}-${ln.toTeam}`,
      player: ln.playerName,
      from: ln.fromTeam,
      to: ln.toTeam,
      tag: "PRÊT",
      note: `Prêt actif (${ln.monthsLeft}m restants${ln.buyOptionPrice ? ` • OA ${formatMoney(ln.buyOptionPrice)}` : ""})`,
      isReal: true
    });
  }

  const eraTeams = getEraTeams(state.year);
  const eraNames = new Set(eraTeams.map((t) => t.name));
  const pool = PRO_PLAYERS.filter(
    (p) => isRealHltvPro(p) && p.eraStart <= state.year && p.eraEnd >= state.year
  );
  const teamPool = eraTeams.slice(0, Math.min(18, eraTeams.length));
  const alt = (state.startYear ?? state.year) < 2026;
  let cursor = Math.abs(rumorSeed * 7 + state.month * 3 + state.year);
  let tries = 0;
  while (items.length < 4 && pool.length > 0 && teamPool.length >= 2 && tries < pool.length * 2) {
    tries++;
    const pro = pool[cursor % pool.length]!;
    cursor += 3;
    const pKey = pro.name.toLowerCase();
    if (usedPlayers.has(pKey)) continue;
    usedPlayers.add(pKey);
    const liveTeam = findLiveTeam(pro.name);
    const resolvedEraTeam = resolvePlayerEraState(pro.name, pro.team, state.year, alt).displayTeam;
    const fromTeam = liveTeam ?? (eraNames.has(resolvedEraTeam) ? resolvedEraTeam : resolvedEraTeam || "Free Agent");
    const destCandidates = teamPool.filter((t) => t.name !== fromTeam);
    if (destCandidates.length === 0) continue;
    const dest = destCandidates[(cursor + tries) % destCandidates.length]!;
    const isTrial = (cursor + tries) % 3 === 0;
    const conf = 35 + ((cursor * 13 + tries * 17) % 50);
    items.push({
      id: `rumor-${state.year}-${rumorSeed}-${pro.id}`,
      player: pro.name,
      from: fromTeam,
      to: dest.name,
      tag: isTrial ? "TRIAL" : "RUMEUR",
      confidence: isTrial ? undefined : conf,
      note: isTrial
        ? `Essai privé évoqué avec ${dest.name} (aucun transfert acté).`
        : `Piste suivie par des insiders HLTV (fiabilité ${conf}% — non confirmé).`,
      isReal: false
    });
  }
  return items;
}
