import { useId, useState } from "react";

/**
 * Opt-in registry for authorized local player headshots placed in `public/players/`.
 * Example: `zywoo: "zywoo.webp"`. Unlisted or failed images cleanly fall back to
 * the built-in studio SVG portrait with zero network 404 errors.
 */
const PLAYER_PHOTO_FILES: Record<string, string> = {};

function getPhotoSrc(name: string, photoUrl?: string): string | null {
  if (photoUrl) return photoUrl;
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
}

const STUDIO_PALETTES = [
  { bg1: "#253652", bg2: "#0d131f", rim: "#38bdf8", jersey: "#1e293b", accent: "#38bdf8" },
  { bg1: "#3d2e14", bg2: "#120f0b", rim: "#facc15", jersey: "#211d14", accent: "#facc15" },
  { bg1: "#3a1e24", bg2: "#140b0e", rim: "#f43f5e", jersey: "#221519", accent: "#fb7185" },
  { bg1: "#18362e", bg2: "#0a1412", rim: "#34d399", jersey: "#13221e", accent: "#10b981" },
  { bg1: "#2c2246", bg2: "#0f0d1a", rim: "#a78bfa", jersey: "#1b1629", accent: "#a78bfa" },
  { bg1: "#3b2718", bg2: "#140e0a", rim: "#fb923c", jersey: "#221710", accent: "#e59b2c" }
] as const;

function hashName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "CS";
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function getRatingColor(rating: number): string {
  if (rating >= 1.25) return "#facc15";
  if (rating >= 1.12) return "#38c172";
  if (rating >= 1.0) return "#60a5fa";
  return "#f87171";
}

export function ProPortrait({ name, flag, rating, size = 48, photoUrl }: ProPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const palette = STUDIO_PALETTES[hashName(name) % STUDIO_PALETTES.length] ?? STUDIO_PALETTES[0]!;
  const initials = getInitials(name);
  const ratingColor = getRatingColor(rating);
  const shortPlate = name.length > 8 ? name.slice(0, 8) : name;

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
          borderRadius: Math.max(8, Math.round(size * 0.2)),
          flexShrink: 0,
          display: "block",
          border: `1.5px solid ${ratingColor}99`,
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.45)"
        }}
      />
    );
  }

  const bgGradId = `pp-bg-${uid}`;
  const rimGradId = `pp-rim-${uid}`;
  const skinGradId = `pp-skin-${uid}`;
  const clipId = `pp-clip-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      role="img"
      aria-label={`${name} (${flag}) rating ${rating.toFixed(2)}`}
      style={{
        borderRadius: Math.max(8, Math.round(size * 0.2)),
        flexShrink: 0,
        display: "block",
        border: `1.5px solid ${palette.rim}55`,
        boxShadow: `0 4px 12px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255,255,255,0.06)`
      }}
    >
      <defs>
        <radialGradient id={bgGradId} cx="50%" cy="34%" r="72%">
          <stop offset="0%" stopColor={palette.bg1} />
          <stop offset="70%" stopColor={palette.bg2} />
          <stop offset="100%" stopColor="#070a0f" />
        </radialGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.rim} stopOpacity="0.9" />
          <stop offset="50%" stopColor={palette.rim} stopOpacity="0.25" />
          <stop offset="100%" stopColor={palette.rim} stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id={skinGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="80" height="80" rx="14" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Studio radial backdrop */}
        <rect x="0" y="0" width="80" height="80" fill={`url(#${bgGradId})`} />

        {/* Subtle studio rim light arc */}
        <circle cx="40" cy="34" r="24" fill="none" stroke={`url(#${rimGradId})`} strokeWidth="2.5" opacity="0.55" />
        <ellipse cx="40" cy="14" rx="28" ry="12" fill={palette.rim} opacity="0.1" />

        {/* Shoulders / Jersey silhouette */}
        <path
          d="M9 80 C10 61, 22 53, 40 53 C58 53, 70 61, 71 80 Z"
          fill={palette.jersey}
          stroke={palette.rim}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        {/* Jersey collar & accent stripes */}
        <path d="M31 54 L40 63 L49 54" fill="none" stroke={palette.accent} strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        <path d="M18 68 L29 60" stroke={palette.accent} strokeWidth="1.4" opacity="0.45" />
        <path d="M62 68 L51 60" stroke={palette.accent} strokeWidth="1.4" opacity="0.45" />

        {/* Neck */}
        <rect x="34" y="45" width="12" height="11" rx="4" fill="#64748b" />

        {/* Head silhouette with studio highlight */}
        <ellipse cx="40" cy="32" rx="14.5" ry="16.5" fill={`url(#${skinGradId})`} />
        {/* Hair / headset top contour */}
        <path
          d="M25.5 30 C25.5 18, 33 13, 40 13 C47 13, 54.5 18, 54.5 30 C52 24, 46 21, 40 21 C34 21, 28 24, 25.5 30 Z"
          fill="#0f172a"
          opacity="0.92"
        />
        {/* Pro headset earcups */}
        <rect x="22.5" y="27" width="4" height="11" rx="2" fill="#0b0e14" stroke={palette.rim} strokeWidth="1" />
        <rect x="53.5" y="27" width="4" height="11" rx="2" fill="#0b0e14" stroke={palette.rim} strokeWidth="1" />
        {/* Subtle left rim light on face */}
        <path d="M27.5 28 C27 36, 30 43, 35 46" fill="none" stroke={palette.rim} strokeWidth="1.2" opacity="0.6" />

        {/* Initials emblem on jersey */}
        <text
          x="40"
          y="71.5"
          textAnchor="middle"
          fontSize="11"
          fontWeight="900"
          letterSpacing="0.8"
          fill="#f8fafc"
          opacity="0.92"
        >
          {initials}
        </text>

        {/* Bottom nameplate bar */}
        <rect x="0" y="65" width="80" height="15" fill="rgba(7, 10, 15, 0.82)" />
        <line x1="0" y1="65" x2="80" y2="65" stroke={palette.rim} strokeOpacity="0.45" strokeWidth="1" />
        <text x="5" y="75.2" fontSize="8.5" fontWeight="800" fill="#e9eef7">
          {shortPlate}
        </text>

        {/* Top-left flag pill */}
        <rect x="3" y="3" width="18" height="14" rx="4" fill="rgba(7, 10, 15, 0.72)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
        <text x="12" y="13" textAnchor="middle" fontSize="9.5">
          {flag}
        </text>

        {/* Rating badge (bottom-right) */}
        <rect
          x="49"
          y="66.5"
          width="28"
          height="11.5"
          rx="3.5"
          fill="#0b0e14"
          stroke={ratingColor}
          strokeWidth="1"
        />
        <text
          x="63"
          y="74.8"
          textAnchor="middle"
          fontSize="8"
          fontWeight="900"
          fontFamily="Consolas, monospace"
          fill={ratingColor}
        >
          {rating.toFixed(2)}
        </text>
      </g>
    </svg>
  );
}
