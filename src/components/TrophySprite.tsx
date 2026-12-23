export type TrophyKind = "major" | "lan" | "mvp" | "top20" | "award" | "slam";

interface TrophySpriteProps {
  kind: TrophyKind;
  label: string;
  size?: number;
  tier?: "gold" | "silver" | "bronze";
}

interface TrophyMatrix {
  rows: readonly string[];
  colors: Record<string, string>;
}

const MATRICES: Record<TrophyKind, readonly string[]> = {
  // Golden Major Cup (iconic star + wings + pedestal)
  major: [
    "................",
    "..##..WWWW..##..",
    ".####GGGGGG####.",
    ".###GWWWWWWG###.",
    "..##GGWGGWGG##..",
    "..##GGGGGGGG##..",
    "...#GGDDDDGG#...",
    "....#GGGGGG#....",
    ".....#GGGG#.....",
    "......#GG#......",
    "......#GG#......",
    ".....#GGGG#.....",
    "....#WWWWWW#....",
    "...#DDDDDDDD#...",
    "...##########...",
    "................"
  ],
  // Big Event / S-Tier LAN Trophy (tall Katowice/Cologne shield cup)
  lan: [
    "................",
    "......WWWW......",
    ".....#GGGG#.....",
    "....#GWWWWG#....",
    "...#GDDDDDDG#...",
    "...#GWWGGWWG#...",
    "...#GGGGGGGG#...",
    "....#GGDDGG#....",
    ".....#GGGG#.....",
    "......#GG#......",
    "......#GG#......",
    ".....#GGGG#.....",
    "....#GWWWWG#....",
    "....#DDDDDD#....",
    "...##########...",
    "................"
  ],
  // HLTV MVP Medal (crimson/blue ribbon + gold star)
  mvp: [
    "................",
    "...RRR....RRR...",
    "...RRRR..RRRR...",
    "....RRRRRRRR....",
    ".....RRRRRR.....",
    "......#GG#......",
    "....#GGGGGG#....",
    "...#GWWWWWWG#...",
    "...#GGWGGWGG#...",
    "..#GGGGGGGGGG#..",
    "...#GGWWWWGG#...",
    "...#GDDDDDDG#...",
    "....#GGGGGG#....",
    ".....######.....",
    "................",
    "................"
  ],
  // HLTV Top 20 Plaque
  top20: [
    "................",
    "....########....",
    "...#WWWWWWWW#...",
    "..#GGDDDDDDGG#..",
    "..#GWWWWWWWWG#..",
    "..#GDDDDDDDDG#..",
    "..#GWWGGGGWWG#..",
    "..#GGGGGGGGGG#..",
    "..#GDDDDDDDDG#..",
    "..#GGGGGGGGGG#..",
    "...#GWWWWWWG#...",
    "....#GGGGGG#....",
    ".....#DDDD#.....",
    "......####......",
    "................",
    "................"
  ],
  // ESL / Intel Grand Slam — unmistakable angled 3D gold bullion ingot (lingot d'or)
  slam: [
    "................",
    "................",
    "........######..",
    "......##WWWWWW#.",
    "....##WWGGGGGGW#",
    "..##WWGGGGGGWWG#",
    ".#WWGGGGGGWWGGD#",
    ".#GGGGGGWWGGGDD#",
    ".#GGGGGGGGGGDD#.",
    ".#DDDDDDDDDDD#..",
    ".#GGGGGGGGGDD#..",
    "..#GGGGGGGGD#...",
    "...#DDDDDDD#....",
    "....#######.....",
    "................",
    "................"
  ],
  // HLTV Panel Award (vertical obelisk crystal trophy)
  award: [
    "................",
    ".......WW.......",
    "......WWWW......",
    ".....#WWWW#.....",
    ".....#GGGG#.....",
    "....#GWWWWG#....",
    "....#GGDDGG#....",
    ".....#GGGG#.....",
    ".....#GWWG#.....",
    ".....#GGGG#.....",
    "....#GGGGGG#....",
    "....#DDDDDD#....",
    "...#GWWWWWWG#...",
    "...#DDDDDDDD#...",
    "...##########...",
    "................"
  ]
};

function getPalette(kind: TrophyKind, tier: "gold" | "silver" | "bronze"): Record<string, string> {
  if (kind === "major" || kind === "slam") {
    return { "#": "#92400e", G: "#f59e0b", W: "#fef08a", D: "#78350f", R: "#dc2626" };
  }
  if (kind === "mvp") {
    return { "#": "#92400e", G: "#facc15", W: "#fef9c3", D: "#78350f", R: "#e11d48" };
  }
  if (kind === "top20") {
    if (tier === "gold") return { "#": "#92400e", G: "#facc15", W: "#fef08a", D: "#78350f", R: "#dc2626" };
    if (tier === "silver") return { "#": "#475569", G: "#cbd5e1", W: "#f8fafc", D: "#1e293b", R: "#38bdf8" };
    return { "#": "#7c2d12", G: "#d97706", W: "#fed7aa", D: "#451a03", R: "#fb923c" };
  }
  if (kind === "award") {
    return { "#": "#1e3a8a", G: "#60a5fa", W: "#e0f2fe", D: "#0f172a", R: "#38bdf8" };
  }
  // lan (Big Event)
  return { "#": "#475569", G: "#38bdf8", W: "#e0f2fe", D: "#0f172a", R: "#22d3ee" };
}

export function getTrophyMatrix(kind: TrophyKind, tier: "gold" | "silver" | "bronze" = "gold"): TrophyMatrix {
  return { rows: MATRICES[kind], colors: getPalette(kind, tier) };
}

/**
 * Crisp 16x16 Pixel Art HLTV Trophy / Medal sprite.
 */
export function TrophySprite({ kind, label, size = 24, tier = "gold" }: TrophySpriteProps) {
  const { rows, colors } = getTrophyMatrix(kind, tier);
  const pixels: Array<{ x: number; y: number; fill: string }> = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (!ch || ch === ".") continue;
      const fill = colors[ch];
      if (fill) pixels.push({ x, y, fill });
    }
  });

  return (
    <span
      title={label}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size + 6,
        height: size + 6,
        borderRadius: 6,
        background: "rgba(255,255,255,0.03)",
        border: "1px solid var(--border)",
        flexShrink: 0
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        role="img"
        aria-label={label}
        style={{ imageRendering: "pixelated", display: "block" }}
      >
        {pixels.map((p) => (
          <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width="1" height="1" fill={p.fill} />
        ))}
      </svg>
    </span>
  );
}
