import { TEAMS } from "../data/gameData";

interface Props {
  teamName: string;
  size?: number;
}

export function TeamLogo({ teamName, size = 22 }: Props) {
  const found = TEAMS.find((t) => t.name === teamName);
  const cfg = found?.logo ?? {
    bg: "#161d29",
    fg: "#e59b2c",
    txt: teamName.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "CS",
    shape: "shield" as const
  };

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label={teamName} style={{ verticalAlign: "middle", flexShrink: 0 }}>
      {cfg.shape === "hex" && <polygon points="16,2 28,9 28,23 16,30 4,23 4,9" fill={cfg.bg} stroke={cfg.fg} strokeWidth="2.2" />}
      {cfg.shape === "diamond" && <polygon points="16,2 30,16 16,30 2,16" fill={cfg.bg} stroke={cfg.fg} strokeWidth="2.2" />}
      {cfg.shape === "circle" && <circle cx="16" cy="16" r="13.5" fill={cfg.bg} stroke={cfg.fg} strokeWidth="2.2" />}
      {cfg.shape === "slash" && <rect x="2" y="2" width="28" height="28" rx="6" fill={cfg.bg} stroke={cfg.fg} strokeWidth="2.2" />}
      {cfg.shape === "shield" && <path d="M16 2 L28 6.5 V15.5 C28 22.8 22.5 27.6 16 30 C9.5 27.6 4 22.8 4 15.5 V6.5 Z" fill={cfg.bg} stroke={cfg.fg} strokeWidth="2.2" />}
      <text x="16" y={cfg.txt.length === 1 ? 20.5 : 19.8} textAnchor="middle" fontSize={cfg.txt.length === 1 ? 14 : 10.5} fontWeight="900" fill={cfg.fg}>
        {cfg.txt}
      </text>
    </svg>
  );
}
