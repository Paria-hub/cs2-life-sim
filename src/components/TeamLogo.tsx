import { useState } from "react";
import { TEAMS } from "../data/gameData";
import { getTeamPalette } from "../data/teamHistory";
import { getTeamPixelLogo } from "../data/teamPixelLogos";

/**
 * Opt-in registry for crisp 32x32 / 48x48 pixel-art team logos placed in `public/teams/`.
 * Example: `"team-vitality": "team-vitality.png"`.
 * Unlisted or failed assets cleanly fall back to the built-in SVG emblem with zero 404 errors.
 */
const TEAM_LOGO_FILES: Record<string, string> = {};

function toTeamSlug(teamName: string): string {
  return teamName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface Props {
  teamName: string;
  size?: number;
}

/**
 * Crisp 16x16 Pixel Art Team Emblem rendered from pixel matrices (`teamPixelLogos.ts`)
 * and unified with `TEAM_JERSEY_PALETTE` (single source of truth with `<ProPortrait />`).
 */
export function TeamLogo({ teamName, size = 22 }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = toTeamSlug(teamName);
  const file = TEAM_LOGO_FILES[slug];

  if (file && !imgFailed) {
    return (
      <img
        src={`/cs2-life-sim/teams/${file}`}
        alt={teamName}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        style={{
          width: size,
          height: size,
          objectFit: "contain",
          imageRendering: "pixelated",
          verticalAlign: "middle",
          flexShrink: 0,
          display: "block"
        }}
      />
    );
  }

  const sprite = getTeamPixelLogo(teamName);

  if (sprite) {
    const rects: Array<{ x: number; y: number; fill: string }> = [];
    sprite.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === "#") rects.push({ x, y, fill: sprite.accent });
        else if (ch === "W") rects.push({ x, y, fill: sprite.secondary });
        else if (ch === "D") rects.push({ x, y, fill: "#090b10" });
      }
    });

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
          display: "block",
          background: sprite.bg,
          outline: "1px solid rgba(255,255,255,0.08)",
          outlineOffset: -1,
          borderRadius: size >= 32 ? 4 : 2
        }}
      >
        <rect x="0" y="0" width="16" height="16" fill={sprite.bg} />
        {rects.map((r) => (
          <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width="1" height="1" fill={r.fill} />
        ))}
      </svg>
    );
  }

  // Fallback for custom player-created stacks
  const found = TEAMS.find((t) => t.name === teamName);
  const palette = getTeamPalette(teamName);
  const bg = palette?.bg ?? found?.logo.bg ?? "#161d29";
  const fg = palette?.accent ?? found?.logo.fg ?? "#e59b2c";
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
      <rect x="0" y="0" width="16" height="16" fill={bg} />
      <rect x="1" y="1" width="14" height="14" fill={fg} />
      <rect x="2" y="2" width="12" height="12" fill={bg} />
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
