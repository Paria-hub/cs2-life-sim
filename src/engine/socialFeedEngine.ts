import type { PlayerState, SocialPost } from "../types/game";
import { getEraTeams } from "../data/gameData";
import { getHackusationStage } from "./integrityEngine";

export const MAX_SOCIAL_POSTS = 60;

export function isPressSocialPost(p: SocialPost): boolean {
  return (
    p.handle === "@HLTVPress" ||
    p.handle === "@HLTVconfirmed" ||
    p.id.startsWith("press-") ||
    p.id.startsWith("nem-match-")
  );
}

export function getEraGoatCandidates(year: number): string[] {
  if (year <= 2014) return ["GeT_RiGhT", "f0rest", "kennyS", "Olofmeister", "JW"];
  if (year <= 2016) return ["coldzera", "FalleN", "olofmeister", "GeT_RiGhT", "s1mple"];
  if (year <= 2019) return ["dev1ce", "s1mple", "NiKo", "coldzera", "ZywOo"];
  if (year <= 2022) return ["s1mple", "ZywOo", "dev1ce", "NiKo", "ropz"];
  if (year <= 2024) return ["ZywOo", "s1mple", "donk", "m0NESY", "NiKo"];
  return ["ZywOo", "donk", "s1mple", "m0NESY", "ropz"];
}

export function appendSocialPosts(existing: SocialPost[] | undefined, incoming: SocialPost[]): SocialPost[] {
  const base = Array.isArray(existing) ? existing : [];
  const seen = new Set(base.map((p) => p.id));
  const fresh = incoming.filter((p) => !seen.has(p.id));
  return [...fresh, ...base].slice(0, MAX_SOCIAL_POSTS);
}

function makeSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function generateSocialPulse(state: PlayerState, nowTag?: string): SocialPost[] {
  const dateLabel = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const eraTeams = getEraTeams(state.year);
  const top1 = eraTeams[0]?.name ?? "NAVI";
  const top2 = eraTeams[1]?.name ?? "Team Vitality";
  const goats = getEraGoatCandidates(state.year);
  const goatA = goats[0] ?? "s1mple";
  const goatB = goats[1] ?? "ZywOo";
  const stamp = nowTag ?? `${state.year}-${state.month + 1}-${state.day}`;
  const seed = makeSeed(`${state.name}_${stamp}_${state.matchesPlayed}_${state.elo}`);

  const posts: SocialPost[] = [];
  const hackStage = getHackusationStage(state.hackusations ?? 0);

  // 1. GOAT Debate (strictly era-bounded)
  const playerInGoat = state.majorsWon >= 1 || state.elo >= 2800;
  posts.push({
    id: `goat_${stamp}_${seed % 997}`,
    author: "CS Pulse Debates",
    handle: "@CSPulseData",
    role: "analyst",
    verified: true,
    category: "goat",
    date: dateLabel,
    text: playerInGoat
      ? `Débat chaud en ${state.year} : ${goatA}, ${goatB} ou ${state.name} (${state.majorsWon} Major${state.majorsWon > 1 ? "s" : ""}) — qui a vraiment le plus haut peak ?`
      : `Débat de la saison ${state.year} : pour vous, qui est le vrai #1 historique à l'instant T entre ${goatA} et ${goatB} ?`,
    likes: 1800 + (seed % 4200),
    retweets: 320 + (seed % 900),
    poll: {
      options: playerInGoat ? [goatA, goatB, state.name] : [goatA, goatB],
      votes: playerInGoat ? [41, 37, 22] : [54, 46]
    }
  });

  // 2. Team of the Moment / Mercato rumor
  posts.push({
    id: `mercato_${stamp}_${(seed + 13) % 991}`,
    author: "Esport Leaks Insider",
    handle: "@CSInsiderFR",
    role: "insider",
    verified: true,
    category: "mercato",
    date: dateLabel,
    text: `🚨 SOURCES (${55 + (seed % 38)}% fiabilité) : ${top1} et ${top2} surveillent de très près les jeunes talents du Tier 2 pour le prochain mercato de ${state.year}.`,
    likes: 2400 + (seed % 5100),
    retweets: 640 + (seed % 1400)
  });

  // 3. Reaction to player's contract / betrayal / team
  if ((state.betrayedTeams?.length ?? 0) > 0) {
    const lastBetrayed = state.betrayedTeams![state.betrayedTeams!.length - 1]!;
    posts.push({
      id: `drama_betray_${stamp}_${lastBetrayed.name}`,
      author: "DramaCS",
      handle: "@DramaCSGO",
      role: "hater",
      verified: false,
      category: "drama",
      date: dateLabel,
      text: `🐍 Les anciens mates de ${state.name} chez ${lastBetrayed.name} n'ont toujours pas digéré son départ. Le prochain face-à-face va être électrique !`,
      likes: 1200 + (seed % 2800),
      retweets: 290 + (seed % 650)
    });
  } else if (state.contract) {
    posts.push({
      id: `team_${stamp}_${state.contract.teamName}`,
      author: `${state.contract.teamName} Fan Club`,
      handle: `@${state.contract.teamName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12)}Army`,
      role: "fan",
      verified: false,
      category: "results",
      date: dateLabel,
      text: `${state.name} sous le maillot de ${state.contract.teamName} : gros potentiel sur cette saison ${state.year}. Hâte de voir les prochains résultats en T${state.contract.tier} !`,
      likes: 450 + (seed % 1600),
      retweets: 85 + (seed % 320)
    });
  }

  // 4. Hackusations reaction (if >= 30%)
  if ((state.hackusations ?? 0) >= 30) {
    posts.push({
      id: `hack_${stamp}_${hackStage.id}`,
      author: "DemoReviewCS",
      handle: "@DemoWatchAC",
      role: "journalist",
      verified: true,
      category: "drama",
      date: dateLabel,
      text:
        hackStage.id === "clips"
          ? `⚠️ Plusieurs clips de ${state.name} font le tour de Reddit (${state.hackusations}% hackusations). Une POV / Handcam calmerait tout le monde.`
          : `🚨 ALERTE INTÉGRITÉ : ${state.name} atteint ${state.hackusations}% de hackusations (${hackStage.label}). Les admins regardent les démos.`,
      likes: 3100 + (seed % 6000),
      retweets: 820 + (seed % 1900)
    });
  }

  // 5. Recent HLTV Award reaction if applicable
  if (state.awardsHistory && state.awardsHistory.length > 0) {
    const lastAward = state.awardsHistory[state.awardsHistory.length - 1]!;
    if (lastAward.rank && lastAward.rank <= 20) {
      posts.push({
        id: `award_${lastAward.year}_${lastAward.rank}`,
        author: "HLTV Community",
        handle: "@HLTVUpdates",
        role: "journalist",
        verified: true,
        category: "results",
        date: dateLabel,
        text: `🏆 Top #${lastAward.rank} HLTV ${lastAward.year} pour ${state.name} ! La commu débat déjà : mérité ou sous-coté ?`,
        likes: 2100 + (seed % 3500),
        retweets: 410 + (seed % 850)
      });
    }
  }

  return posts;
}
