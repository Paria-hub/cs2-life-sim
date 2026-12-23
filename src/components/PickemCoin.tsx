interface PickemCoinProps {
  year: number;
  medal: string;
  size?: number;
}

const MEDAL_PALETTES: Record<string, { rim: string; rimDark: string; inner: string; hi: string }> = {
  Bronze: { rim: "#c47f45", rimDark: "#6b3d1a", inner: "#2e1c11", hi: "#f3c79e" },
  Argent: { rim: "#cbd5e1", rimDark: "#64748b", inner: "#1e293b", hi: "#f8fafc" },
  Or: { rim: "#f5c542", rimDark: "#9a6c08", inner: "#2b2109", hi: "#fef08a" },
  Diamant: { rim: "#7dd3fc", rimDark: "#1d4ed8", inner: "#0c1f3a", hi: "#e0f2fe" }
};

function getCityColor(year: number): string {
  if (year <= 2015) return "#e59a2e";
  if (year <= 2018) return "#ef4444";
  if (year === 2019) return "#38bdf8";
  if (year === 2021) return "#fbbf24";
  if (year === 2022) return "#22c55e";
  if (year === 2023) return "#60a5fa";
  if (year === 2024) return "#2dd4bf";
  return "#a78bfa";
}

function normalizeMedal(medal: string): string {
  if (medal.includes("Diamant") || medal.includes("Diamond")) return "Diamant";
  if (medal.includes("Or") || medal.includes("Gold")) return "Or";
  if (medal.includes("Argent") || medal.includes("Silver")) return "Argent";
  return "Bronze";
}

/**
 * Crisp 16x16 Pixel Art Valve CS:GO / CS2 Major Pick'Em Trophy:
 * - 2014–2018: metallic triangular / shield trophy
 * - 2019–2026: engraved circular Major Coin with city accent
 */
export function PickemCoin({ year, medal, size = 34 }: PickemCoinProps) {
  const key = normalizeMedal(medal);
  const pal = MEDAL_PALETTES[key] ?? MEDAL_PALETTES.Bronze!;
  const accent = getCityColor(year);
  const isLegacyTriangle = year <= 2018;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Pick'Em Coin ${year} ${key}`}
      style={{ flexShrink: 0, display: "block", imageRendering: "pixelated" }}
    >
      {isLegacyTriangle ? (
        <>
          <rect x="2" y="2" width="12" height="2" fill={pal.rim} />
          <rect x="3" y="4" width="10" height="2" fill={pal.rim} />
          <rect x="4" y="6" width="8" height="2" fill={pal.rimDark} />
          <rect x="5" y="8" width="6" height="2" fill={pal.rimDark} />
          <rect x="6" y="10" width="4" height="2" fill={pal.rimDark} />
          <rect x="7" y="12" width="2" height="2" fill={pal.rimDark} />
          <rect x="4" y="3" width="8" height="2" fill={pal.inner} />
          <rect x="5" y="5" width="6" height="2" fill={accent} opacity="0.85" />
          <rect x="6" y="7" width="4" height="2" fill={pal.inner} />
          <rect x="7" y="9" width="2" height="1" fill={pal.hi} />
          <rect x="3" y="2" width="5" height="1" fill={pal.hi} />
        </>
      ) : (
        <>
          <rect x="5" y="1" width="6" height="1" fill={pal.rim} />
          <rect x="3" y="2" width="10" height="1" fill={pal.rim} />
          <rect x="2" y="3" width="12" height="2" fill={pal.rim} />
          <rect x="1" y="5" width="14" height="6" fill={pal.rimDark} />
          <rect x="2" y="11" width="12" height="2" fill={pal.rimDark} />
          <rect x="3" y="13" width="10" height="1" fill={pal.rimDark} />
          <rect x="5" y="14" width="6" height="1" fill={pal.rimDark} />
          <rect x="4" y="3" width="8" height="10" fill={pal.inner} />
          <rect x="3" y="4" width="10" height="8" fill={pal.inner} />
          <rect x="5" y="5" width="6" height="6" fill={accent} opacity="0.8" />
          <rect x="6" y="6" width="4" height="4" fill={pal.hi} opacity="0.85" />
          <rect x="7" y="7" width="2" height="2" fill={pal.inner} />
          <rect x="5" y="2" width="4" height="1" fill={pal.hi} />
        </>
      )}
    </svg>
  );
}
