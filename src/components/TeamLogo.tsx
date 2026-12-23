import { TEAMS } from "../data/gameData";
import { getTeamPalette } from "../data/teamHistory";

interface Props {
  teamName: string;
  size?: number;
}

/**
 * Crisp 16x16 Pixel Art Team Emblem powered by the shared `TEAM_JERSEY_PALETTE`
 * (single source of truth with `<ProPortrait />`).
 */
export function TeamLogo({ teamName, size = 22 }: Props) {
  const found = TEAMS.find((t) => t.name === teamName);
  const palette = getTeamPalette(teamName);

  const bg = palette?.bg ?? found?.logo.bg ?? "#161d29";
  const fg = palette?.accent ?? found?.logo.fg ?? "#e59b2c";
  const jersey = palette?.jersey ?? "#0f172a";
  const shape = found?.logo.shape ?? "shield";
  const txt =
    found?.logo.txt ??
    (teamName.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "CS");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      role="img"
      aria-label={teamName}
      style={{
        verticalAlign: "middle",
        flexShrink: 0,
        imageRendering: "pixelated",
        borderRadius: Math.max(3, Math.round(size * 0.14))
      }}
    >
      {/* Background tile */}
      <rect x="0" y="0" width="16" height="16" fill={bg} />

      {/* Outer pixel frame per org silhouette */}
      {shape === "shield" && (
        <>
          <rect x="2" y="1" width="12" height="1" fill={fg} />
          <rect x="1" y="2" width="14" height="8" fill={fg} />
          <rect x="2" y="10" width="12" height="2" fill={fg} />
          <rect x="3" y="12" width="10" height="1" fill={fg} />
          <rect x="5" y="13" width="6" height="1" fill={fg} />
          <rect x="7" y="14" width="2" height="1" fill={fg} />
          <rect x="2" y="2" width="12" height="8" fill={bg} />
          <rect x="3" y="10" width="10" height="2" fill={bg} />
          <rect x="5" y="12" width="6" height="1" fill={bg} />
          <rect x="7" y="13" width="2" height="1" fill={bg} />
          <rect x="3" y="3" width="10" height="2" fill={jersey} opacity="0.65" />
        </>
      )}
      {shape === "hex" && (
        <>
          <rect x="4" y="1" width="8" height="1" fill={fg} />
          <rect x="2" y="2" width="12" height="2" fill={fg} />
          <rect x="1" y="4" width="14" height="8" fill={fg} />
          <rect x="2" y="12" width="12" height="2" fill={fg} />
          <rect x="4" y="14" width="8" height="1" fill={fg} />
          <rect x="4" y="2" width="8" height="12" fill={bg} />
          <rect x="2" y="4" width="12" height="8" fill={bg} />
          <rect x="3" y="4" width="10" height="2" fill={jersey} opacity="0.65" />
        </>
      )}
      {shape === "diamond" && (
        <>
          <rect x="7" y="1" width="2" height="1" fill={fg} />
          <rect x="5" y="2" width="6" height="2" fill={fg} />
          <rect x="3" y="4" width="10" height="2" fill={fg} />
          <rect x="1" y="6" width="14" height="4" fill={fg} />
          <rect x="3" y="10" width="10" height="2" fill={fg} />
          <rect x="5" y="12" width="6" height="2" fill={fg} />
          <rect x="7" y="14" width="2" height="1" fill={fg} />
          <rect x="7" y="2" width="2" height="12" fill={bg} />
          <rect x="5" y="4" width="6" height="8" fill={bg} />
          <rect x="3" y="6" width="10" height="4" fill={bg} />
        </>
      )}
      {shape === "circle" && (
        <>
          <rect x="5" y="1" width="6" height="1" fill={fg} />
          <rect x="3" y="2" width="10" height="1" fill={fg} />
          <rect x="2" y="3" width="12" height="2" fill={fg} />
          <rect x="1" y="5" width="14" height="6" fill={fg} />
          <rect x="2" y="11" width="12" height="2" fill={fg} />
          <rect x="3" y="13" width="10" height="1" fill={fg} />
          <rect x="5" y="14" width="6" height="1" fill={fg} />
          <rect x="5" y="2" width="6" height="12" fill={bg} />
          <rect x="3" y="3" width="10" height="10" fill={bg} />
          <rect x="2" y="5" width="12" height="6" fill={bg} />
        </>
      )}
      {shape === "slash" && (
        <>
          <rect x="1" y="1" width="14" height="14" fill={fg} />
          <rect x="2" y="2" width="12" height="12" fill={bg} />
          <rect x="2" y="11" width="3" height="3" fill={fg} opacity="0.28" />
          <rect x="5" y="8" width="3" height="3" fill={fg} opacity="0.22" />
          <rect x="11" y="2" width="3" height="3" fill={fg} opacity="0.28" />
        </>
      )}

      {/* Subtle top-pixel sheen */}
      <rect x="5" y="2" width="6" height="1" fill="#ffffff" opacity="0.16" />

      {/* Centered crisp emblem monogram */}
      <text
        x="8"
        y={txt.length === 1 ? 10.6 : 10.1}
        textAnchor="middle"
        fontSize={txt.length === 1 ? 7.2 : 5.4}
        fontWeight="900"
        fontFamily="monospace"
        fill={fg}
      >
        {txt}
      </text>
    </svg>
  );
}
