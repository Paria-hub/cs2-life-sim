import { useState } from "react";
import { getTeamPalette } from "../data/teamHistory";

/**
 * Opt-in registry for authorized local player headshots placed in `public/players/`.
 * Example: `zywoo: "zywoo.webp"`. Unlisted or failed images cleanly fall back to
 * the built-in 16x16 Pixel Art portrait with zero network 404 errors.
 */
const PLAYER_PHOTO_FILES: Record<string, string> = {};

function isSafePhotoUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.startsWith("/cs2-life-sim/") && !trimmed.includes("..")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function getPhotoSrc(name: string, photoUrl?: string): string | null {
  if (photoUrl) return isSafePhotoUrl(photoUrl) ? photoUrl.trim() : null;
  const key = name.trim().toLowerCase();
  const file = PLAYER_PHOTO_FILES[key];
  return file ? `/cs2-life-sim/players/${file}` : null;
}

interface ProPortraitProps {
  name: string;
  flag: string;
  rating: number;
  size?: number;
  photoUrl?: string;
  teamName?: string;
}

interface PixelPreset {
  bg: string;
  skin: string;
  skinShade: string;
  hair: string;
  hairStyle: "short" | "fluffy" | "buzz" | "long" | "part";
  jersey: string;
  jerseyAccent: string;
  headset: string;
  beard?: boolean;
  glasses?: boolean;
}

const STAR_PRESETS: Record<string, PixelPreset> = {
  zywoo: {
    bg: "#171409",
    skin: "#f1c7a5",
    skinShade: "#d9a27b",
    hair: "#4a3222",
    hairStyle: "short",
    jersey: "#1f232c",
    jerseyAccent: "#facc15",
    headset: "#e89a2c"
  },
  donk: {
    bg: "#091820",
    skin: "#f6d5bc",
    skinShade: "#dfb090",
    hair: "#3b2c20",
    hairStyle: "long",
    jersey: "#111827",
    jerseyAccent: "#22d3ee",
    headset: "#22d3ee"
  },
  ropz: {
    bg: "#191509",
    skin: "#f3cfb4",
    skinShade: "#d9ab8a",
    hair: "#6b4b32",
    hairStyle: "part",
    jersey: "#1c2028",
    jerseyAccent: "#facc15",
    headset: "#94a3b8"
  },
  s1mple: {
    bg: "#16140a",
    skin: "#efc5a3",
    skinShade: "#d29d76",
    hair: "#7a5b3e",
    hairStyle: "short",
    jersey: "#141416",
    jerseyAccent: "#facc15",
    headset: "#f59e0b",
    beard: true
  },
  m0nesy: {
    bg: "#180d0f",
    skin: "#f5d3b9",
    skinShade: "#dba988",
    hair: "#362519",
    hairStyle: "fluffy",
    jersey: "#16161a",
    jerseyAccent: "#ef4444",
    headset: "#ef4444"
  },
  niko: {
    bg: "#071d18",
    skin: "#e9be9a",
    skinShade: "#c8966e",
    hair: "#2a1e16",
    hairStyle: "buzz",
    jersey: "#0f1c18",
    jerseyAccent: "#10b981",
    headset: "#10b981",
    beard: true
  },
  device: {
    bg: "#1a0b0e",
    skin: "#f2ccb0",
    skinShade: "#d6a481",
    hair: "#8c6d46",
    hairStyle: "part",
    jersey: "#190c0f",
    jerseyAccent: "#ef4444",
    headset: "#ef4444"
  },
  coldzera: {
    bg: "#0d1a14",
    skin: "#dfae84",
    skinShade: "#bf885c",
    hair: "#231a14",
    hairStyle: "buzz",
    jersey: "#12211a",
    jerseyAccent: "#facc15",
    headset: "#22c55e",
    beard: true
  },
  olofmeister: {
    bg: "#1b1106",
    skin: "#f2ccb0",
    skinShade: "#d4a17d",
    hair: "#9e7b47",
    hairStyle: "short",
    jersey: "#191208",
    jerseyAccent: "#f97316",
    headset: "#f97316"
  },
  get_right: {
    bg: "#131909",
    skin: "#f0c8a8",
    skinShade: "#d29f78",
    hair: "#6e5134",
    hairStyle: "short",
    jersey: "#171c0c",
    jerseyAccent: "#a3e635",
    headset: "#a3e635",
    glasses: true
  },
  f0rest: {
    bg: "#141a09",
    skin: "#ecc2a0",
    skinShade: "#ca9770",
    hair: "#4d3523",
    hairStyle: "buzz",
    jersey: "#171c0c",
    jerseyAccent: "#a3e635",
    headset: "#a3e635",
    beard: true
  }
};

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
}

function getFallbackPreset(name: string): PixelPreset {
  const h = hashName(name);
  const skins: Array<[string, string]> = [
    ["#f4d0b5", "#d9a784"],
    ["#ebc09c", "#cc9871"],
    ["#dfa97e", "#bf8256"],
    ["#b8825a", "#93623e"]
  ];
  const hairs = ["#231914", "#4a3222", "#6e4d30", "#9c7847", "#362519"];
  const styles: PixelPreset["hairStyle"][] = ["short", "fluffy", "buzz", "part", "long"];
  const jerseys: Array<[string, string, string]> = [
    ["#181c26", "#4b95ea", "#0d1626"],
    ["#1f1b10", "#facc15", "#171409"],
    ["#1f1012", "#ef4444", "#170b0d"],
    ["#0e1f19", "#10b981", "#081713"],
    ["#1c1424", "#a78bfa", "#120d1a"]
  ];
  const sk = skins[h % skins.length]!;
  const j = jerseys[(h >>> 3) % jerseys.length]!;
  return {
    bg: j[2],
    skin: sk[0],
    skinShade: sk[1],
    hair: hairs[(h >>> 5) % hairs.length]!,
    hairStyle: styles[(h >>> 7) % styles.length]!,
    jersey: j[0],
    jerseyAccent: j[1],
    headset: j[1],
    beard: (h & 32) === 32,
    glasses: (h & 64) === 64
  };
}

function getRatingBorder(rating: number): string {
  if (rating >= 1.28) return "#f5c542";
  if (rating >= 1.15) return "#e89a2c";
  if (rating >= 1.02) return "#4b95ea";
  return "#475569";
}

/**
 * Crisp 16x16 Pixel Art Portrait (with opt-in authorized photo override from `public/players/`).
 */
export function ProPortrait({ name, flag, rating, size = 48, photoUrl, teamName }: ProPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const borderColor = getRatingBorder(rating);

  const resolvedPhoto = getPhotoSrc(name, photoUrl);
  if (resolvedPhoto && !imgFailed) {
    return (
      <img
        src={resolvedPhoto}
        alt={`${name} (${flag})`}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        style={{
          width: size,
          height: size,
          objectFit: "cover",
          objectPosition: "top center",
          imageRendering: "pixelated",
          borderRadius: Math.max(6, Math.round(size * 0.16)),
          flexShrink: 0,
          display: "block",
          border: `1.5px solid ${borderColor}`,
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.45)"
        }}
      />
    );
  }

  const basePreset = STAR_PRESETS[name.trim().toLowerCase()] ?? getFallbackPreset(name);
  const teamPalette = getTeamPalette(teamName);
  const p: PixelPreset = teamPalette
    ? {
        ...basePreset,
        bg: teamPalette.bg,
        jersey: teamPalette.jersey,
        jerseyAccent: teamPalette.accent,
        headset: teamPalette.headset
      }
    : basePreset;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`${name} (${flag}) ${rating.toFixed(2)} R`}
      style={{
        imageRendering: "pixelated",
        borderRadius: Math.max(6, Math.round(size * 0.16)),
        flexShrink: 0,
        display: "block",
        border: `1.5px solid ${borderColor}`,
        background: p.bg,
        boxShadow: "0 4px 10px rgba(0, 0, 0, 0.4)"
      }}
    >
      {/* Background subtle pixel sheen */}
      <rect x="0" y="0" width="16" height="16" fill={p.bg} />
      <rect x="2" y="1" width="12" height="1" fill="#ffffff" opacity="0.06" />

      {/* Jersey & shoulders */}
      <rect x="2" y="12" width="12" height="4" fill={p.jersey} />
      <rect x="1" y="13" width="14" height="3" fill={p.jersey} />
      <rect x="4" y="12" width="8" height="1" fill={p.jerseyAccent} />
      <rect x="6" y="13" width="4" height="1" fill={p.jerseyAccent} opacity="0.7" />
      <rect x="7" y="10" width="2" height="2" fill={p.skinShade} />

      {/* Face base */}
      <rect x="5" y="4" width="6" height="6" fill={p.skin} />
      <rect x="5" y="9" width="6" height="1" fill={p.skinShade} />
      <rect x="4" y="6" width="1" height="2" fill={p.skinShade} />
      <rect x="11" y="6" width="1" height="2" fill={p.skinShade} />

      {/* Hair styles */}
      {p.hairStyle === "buzz" && (
        <>
          <rect x="5" y="3" width="6" height="2" fill={p.hair} />
          <rect x="4" y="4" width="1" height="1" fill={p.hair} />
          <rect x="11" y="4" width="1" height="1" fill={p.hair} />
        </>
      )}
      {p.hairStyle === "short" && (
        <>
          <rect x="4" y="2" width="8" height="2" fill={p.hair} />
          <rect x="4" y="4" width="2" height="1" fill={p.hair} />
          <rect x="10" y="4" width="2" height="1" fill={p.hair} />
        </>
      )}
      {p.hairStyle === "part" && (
        <>
          <rect x="4" y="2" width="8" height="2" fill={p.hair} />
          <rect x="4" y="4" width="3" height="1" fill={p.hair} />
          <rect x="11" y="4" width="1" height="1" fill={p.hair} />
        </>
      )}
      {p.hairStyle === "fluffy" && (
        <>
          <rect x="4" y="2" width="8" height="2" fill={p.hair} />
          <rect x="3" y="3" width="10" height="2" fill={p.hair} />
          <rect x="5" y="4" width="2" height="1" fill={p.hair} />
        </>
      )}
      {p.hairStyle === "long" && (
        <>
          <rect x="4" y="2" width="8" height="2" fill={p.hair} />
          <rect x="3" y="4" width="2" height="5" fill={p.hair} />
          <rect x="11" y="4" width="2" height="5" fill={p.hair} />
          <rect x="4" y="4" width="2" height="1" fill={p.hair} />
        </>
      )}

      {/* Gaming headset */}
      <rect x="3" y="5" width="1" height="3" fill={p.headset} />
      <rect x="12" y="5" width="1" height="3" fill={p.headset} />
      <rect x="4" y="1" width="8" height="1" fill="#334155" />
      <rect x="3" y="2" width="1" height="3" fill="#334155" />
      <rect x="12" y="2" width="1" height="3" fill="#334155" />
      {/* Headset mic boom */}
      <rect x="4" y="8" width="2" height="1" fill="#475569" />

      {/* Eyes */}
      <rect x="6" y="6" width="1" height="1" fill="#0f172a" />
      <rect x="9" y="6" width="1" height="1" fill="#0f172a" />

      {/* Optional glasses */}
      {p.glasses && (
        <>
          <rect x="5" y="6" width="1" height="1" fill="#94a3b8" />
          <rect x="7" y="6" width="2" height="1" fill="#94a3b8" />
          <rect x="10" y="6" width="1" height="1" fill="#94a3b8" />
        </>
      )}

      {/* Optional beard / mouth */}
      {p.beard ? (
        <>
          <rect x="5" y="8" width="6" height="2" fill={p.hair} opacity="0.85" />
          <rect x="7" y="8" width="2" height="1" fill="#7c2d12" opacity="0.7" />
        </>
      ) : (
        <rect x="7" y="8" width="2" height="1" fill="#9a5b40" />
      )}
    </svg>
  );
}
