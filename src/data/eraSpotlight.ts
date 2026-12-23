import type { PlayerState } from "../types/game";

export interface EraSpotlightPlayer {
  rank: 1 | 2 | 3;
  name: string;
  team: string;
  flag: string;
  rating: number;
  role: string;
}

export interface EraSpotlight {
  key: string;
  badge: string;
  subtitle: string;
  glowColor: string;
  isLive?: boolean;
  top3: readonly [EraSpotlightPlayer, EraSpotlightPlayer, EraSpotlightPlayer];
}

const ERA_SPOTLIGHTS: ReadonlyArray<{ maxYear: number; data: EraSpotlight }> = [
  {
    maxYear: 2014,
    data: {
      key: "2013-2014",
      badge: "CS:GO ORIGINS",
      subtitle: "NIP & FNATIC ERA",
      glowColor: "rgba(96, 165, 250, 0.28)",
      top3: [
        { rank: 1, name: "GeT_RiGhT", team: "Ninjas in Pyjamas", flag: "🇸🇪", rating: 1.26, role: "Lurker" },
        { rank: 2, name: "f0rest", team: "Ninjas in Pyjamas", flag: "🇸🇪", rating: 1.21, role: "Entry" },
        { rank: 3, name: "olofmeister", team: "FNATIC", flag: "🇸🇪", rating: 1.18, role: "Entry" }
      ]
    }
  },
  {
    maxYear: 2016,
    data: {
      key: "2015-2016",
      badge: "GOLDEN MAJORS",
      subtitle: "FNATIC & SK ERA",
      glowColor: "rgba(250, 204, 21, 0.28)",
      top3: [
        { rank: 1, name: "coldzera", team: "SK / MIBR", flag: "🇧🇷", rating: 1.28, role: "Lurker" },
        { rank: 2, name: "olofmeister", team: "FNATIC", flag: "🇸🇪", rating: 1.24, role: "Entry" },
        { rank: 3, name: "s1mple", team: "Team Liquid / NAVI", flag: "🇺🇦", rating: 1.24, role: "AWPer" }
      ]
    }
  },
  {
    maxYear: 2018,
    data: {
      key: "2017-2018",
      badge: "TITAN ERA",
      subtitle: "ASTRALIS & FAZE",
      glowColor: "rgba(239, 68, 68, 0.26)",
      top3: [
        { rank: 1, name: "s1mple", team: "NAVI", flag: "🇺🇦", rating: 1.34, role: "AWPer" },
        { rank: 2, name: "device", team: "Astralis", flag: "🇩🇰", rating: 1.24, role: "AWPer" },
        { rank: 3, name: "NiKo", team: "FaZe Clan", flag: "🇧🇦", rating: 1.26, role: "Entry" }
      ]
    }
  },
  {
    maxYear: 2020,
    data: {
      key: "2019-2020",
      badge: "ASTRALIS DYNASTY",
      subtitle: "PRIME RIVALRY",
      glowColor: "rgba(244, 63, 94, 0.26)",
      top3: [
        { rank: 1, name: "ZywOo", team: "Team Vitality", flag: "🇫🇷", rating: 1.30, role: "AWPer" },
        { rank: 2, name: "s1mple", team: "NAVI", flag: "🇺🇦", rating: 1.30, role: "AWPer" },
        { rank: 3, name: "device", team: "Astralis", flag: "🇩🇰", rating: 1.20, role: "AWPer" }
      ]
    }
  },
  {
    maxYear: 2022,
    data: {
      key: "2021-2022",
      badge: "GOAT ERA",
      subtitle: "NAVI & FAZE",
      glowColor: "rgba(245, 197, 66, 0.28)",
      top3: [
        { rank: 1, name: "s1mple", team: "NAVI", flag: "🇺🇦", rating: 1.29, role: "AWPer" },
        { rank: 2, name: "ZywOo", team: "Team Vitality", flag: "🇫🇷", rating: 1.28, role: "AWPer" },
        { rank: 3, name: "NiKo", team: "G2 Esports", flag: "🇧🇦", rating: 1.23, role: "Entry" }
      ]
    }
  },
  {
    maxYear: 2024,
    data: {
      key: "2023-2024",
      badge: "COUNTER-STRIKE 2",
      subtitle: "NEW GENERATION",
      glowColor: "rgba(34, 211, 238, 0.26)",
      top3: [
        { rank: 1, name: "donk", team: "Team Spirit", flag: "🇷🇺", rating: 1.36, role: "Entry" },
        { rank: 2, name: "m0NESY", team: "G2 Esports", flag: "🇷🇺", rating: 1.29, role: "AWPer" },
        { rank: 3, name: "ZywOo", team: "Team Vitality", flag: "🇫🇷", rating: 1.32, role: "AWPer" }
      ]
    }
  },
  {
    maxYear: 2026,
    data: {
      key: "2025",
      badge: "BACK-TO-BACK 2025",
      subtitle: "VITALITY & SPIRIT",
      glowColor: "rgba(250, 204, 21, 0.30)",
      top3: [
        { rank: 1, name: "ZywOo", team: "Team Vitality", flag: "🇫🇷", rating: 1.34, role: "AWPer" },
        { rank: 2, name: "donk", team: "Team Spirit", flag: "🇷🇺", rating: 1.35, role: "Entry" },
        { rank: 3, name: "ropz", team: "Team Vitality", flag: "🇪🇪", rating: 1.20, role: "Lurker" }
      ]
    }
  },
  {
    maxYear: 9999,
    data: {
      key: "2027+",
      badge: "SAISON 2027+",
      subtitle: "FALCONS, FURIA & VITALITY",
      glowColor: "rgba(232, 154, 44, 0.32)",
      top3: [
        { rank: 1, name: "ZywOo", team: "Team Vitality", flag: "🇫🇷", rating: 1.34, role: "AWPer" },
        { rank: 2, name: "m0NESY", team: "Falcons", flag: "🇷🇺", rating: 1.30, role: "AWPer" },
        { rank: 3, name: "donk", team: "Team Spirit", flag: "🇷🇺", rating: 1.35, role: "Entry" }
      ]
    }
  }
];

export function getEraSpotlight(year: number): EraSpotlight {
  return (ERA_SPOTLIGHTS.find((e) => year <= e.maxYear) ?? ERA_SPOTLIGHTS[ERA_SPOTLIGHTS.length - 1]!).data;
}

function shortTeamLabel(name: string): string {
  return name
    .replace(/^Team\s+/i, "")
    .replace(/\s+Esports$/i, "")
    .replace(/\s+Clan$/i, "")
    .replace(/\s+Gaming$/i, "")
    .toUpperCase()
    .slice(0, 12);
}

/**
 * Dynamic Butterfly Effect resolver for StartScreen Hero Spotlight.
 * - Empty slot / no live worldState -> canonical HLTV era spotlight.
 * - Active save with worldState -> top 3 live teams & top 3 players (including the user if eligible),
 *   even if the player is still Solo Queue / Amateur.
 */
export function resolveHeroSpotlight(eraYear: number, selectedSave?: PlayerState | null): EraSpotlight {
  const base = getEraSpotlight(eraYear);
  const ws = selectedSave?.worldState;
  if (!selectedSave || !ws || Object.keys(ws.teams).length < 3) {
    return base;
  }

  const topTeams = Object.entries(ws.teams)
    .sort((a, b) => (b[1].points - a[1].points) || (a[1].rank - b[1].rank))
    .slice(0, 3)
    .map(([name]) => name);

  const labelA = shortTeamLabel(topTeams[0] ?? "VITALITY");
  const labelB = shortTeamLabel(topTeams[1] ?? "SPIRIT");
  const labelC = shortTeamLabel(topTeams[2] ?? "NAVI");
  const subtitle = `${labelA}, ${labelB} & ${labelC}`;

  const candidates: Array<{ name: string; team: string; flag: string; rating: number; role: string }> = [];
  const seen = new Set<string>();
  for (const [teamName, roster] of Object.entries(ws.rosters)) {
    const teamRank = ws.teams[teamName]?.rank ?? 32;
    const rankBonus = teamRank <= 5 ? 0.04 : teamRank <= 10 ? 0.02 : 0;
    for (const p of roster) {
      if (seen.has(p.name)) continue;
      seen.add(p.name);
      candidates.push({
        name: p.name,
        team: teamName,
        flag: p.flag,
        rating: Number((p.rating + rankBonus).toFixed(2)),
        role: p.role
      });
    }
  }

  if (selectedSave.matchesPlayed >= 5) {
    const userRating = selectedSave.ratingSum / selectedSave.matchesPlayed;
    if (userRating >= 1.15) {
      const displayName = seen.has(selectedSave.name) ? `${selectedSave.name} (Vous)` : selectedSave.name;
      candidates.push({
        name: displayName,
        team: selectedSave.contract?.teamName ?? selectedSave.ownTeam?.name ?? "Free Agent",
        flag: selectedSave.originFlag,
        rating: Number(userRating.toFixed(2)),
        role: selectedSave.role
      });
    }
  }

  candidates.sort((a, b) => b.rating - a.rating);
  const top3Players: [EraSpotlightPlayer, EraSpotlightPlayer, EraSpotlightPlayer] =
    candidates.length >= 3
      ? [
          { rank: 1, ...candidates[0]! },
          { rank: 2, ...candidates[1]! },
          { rank: 3, ...candidates[2]! }
        ]
      : [base.top3[0], base.top3[1], base.top3[2]];

  return {
    key: `live-${selectedSave.year}-${labelA}-${labelB}-${labelC}`,
    badge: `SAISON ${selectedSave.year} • LIVE WORLD`,
    subtitle,
    glowColor: base.glowColor,
    isLive: true,
    top3: top3Players
  };
}
