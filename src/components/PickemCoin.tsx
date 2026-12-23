import { useId } from "react";

interface PickemCoinProps {
  year: number;
  medal: string;
  size?: number;
}

const MEDAL_PALETTES: Record<string, { rim: string; rimDark: string; inner: string; glow: string; label: string }> = {
  Bronze: { rim: "#c47f45", rimDark: "#6b3d1a", inner: "#2e1c11", glow: "#c47f45", label: "B" },
  Argent: { rim: "#cbd5e1", rimDark: "#64748b", inner: "#1e293b", glow: "#94a3b8", label: "S" },
  Or: { rim: "#f5c542", rimDark: "#9a6c08", inner: "#2b2109", glow: "#f5c542", label: "G" },
  Diamant: { rim: "#7dd3fc", rimDark: "#1d4ed8", inner: "#0c1f3a", glow: "#38bdf8", label: "D" }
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
 * Era-accurate Valve CS:GO / CS2 Major Pick'Em Trophy:
 * - 2014–2018: CS:GO metallic triangular / shield trophy
 * - 2019–2026: Engraved circular Major Coin with city accent
 */
export function PickemCoin({ year, medal, size = 34 }: PickemCoinProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const key = normalizeMedal(medal);
  const pal = MEDAL_PALETTES[key] ?? MEDAL_PALETTES.Bronze!;
  const accent = getCityColor(year);
  const isLegacyTriangle = year <= 2018;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={`Pick'Em Coin ${year} ${key}`}
      style={{ flexShrink: 0, display: "block" }}
    >
      <defs>
        <linearGradient id={`pc-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pal.rim} />
          <stop offset="100%" stopColor={pal.rimDark} />
        </linearGradient>
        <radialGradient id={`pc-in-${uid}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
          <stop offset="70%" stopColor={pal.inner} />
        </radialGradient>
      </defs>

      {isLegacyTriangle ? (
        <>
          <polygon
            points="32,58 7,12 57,12"
            fill={`url(#pc-rim-${uid})`}
            stroke={pal.rimDark}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="32,49 14,17 50,17"
            fill={`url(#pc-in-${uid})`}
            stroke={pal.rim}
            strokeWidth="1"
            strokeOpacity="0.65"
          />
          <text
            x="32"
            y="30"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="11"
            fontWeight="800"
            fontFamily="var(--mono)"
          >
            {String(year).slice(2)}
          </text>
          <text
            x="32"
            y="40"
            textAnchor="middle"
            fill={pal.rim}
            fontSize="8"
            fontWeight="700"
            fontFamily="var(--mono)"
          >
            {pal.label}
          </text>
        </>
      ) : (
        <>
          <circle cx="32" cy="32" r="28" fill={`url(#pc-rim-${uid})`} stroke={pal.rimDark} strokeWidth="2" />
          <circle cx="32" cy="32" r="22" fill={`url(#pc-in-${uid})`} stroke={pal.rim} strokeWidth="1.2" strokeOpacity="0.7" />
          <circle cx="32" cy="32" r="17" fill="none" stroke={accent} strokeWidth="1" strokeDasharray="3 2" strokeOpacity="0.75" />
          <text
            x="32"
            y="30"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="11.5"
            fontWeight="800"
            fontFamily="var(--mono)"
          >
            {String(year).slice(2)}
          </text>
          <text
            x="32"
            y="42"
            textAnchor="middle"
            fill={pal.rim}
            fontSize="8.5"
            fontWeight="700"
            fontFamily="var(--mono)"
          >
            {key.slice(0, 3).toUpperCase()}
          </text>
        </>
      )}
    </svg>
  );
}
