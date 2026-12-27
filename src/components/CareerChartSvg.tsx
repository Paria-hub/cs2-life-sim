import { useState } from "react";

interface Point {
  year: number;
  month: number;
  elo: number;
  rating: number;
}

export function CareerChartSvg({ points, label }: { points: Point[]; label: string }) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  if (points.length < 2) return null;

  const w = 520;
  const h = 148;
  const padX = 18;
  const padTop = 14;
  const padBot = 20;
  const plotW = w - padX * 2;
  const plotH = h - padTop - padBot;

  const elos = points.map((p) => p.elo);
  const minElo = Math.min(...elos) - 50;
  const maxElo = Math.max(...elos) + 50;
  const eloSpan = Math.max(100, maxElo - minElo);

  const ratings = points.map((p) => p.rating);
  const minR = Math.max(0.4, Math.min(...ratings) - 0.12);
  const maxR = Math.min(2.2, Math.max(...ratings) + 0.12);
  const rSpan = Math.max(0.3, maxR - minR);

  const xAt = (idx: number) => padX + (idx / Math.max(1, points.length - 1)) * plotW;
  const yElo = (v: number) => padTop + plotH - ((v - minElo) / eloSpan) * plotH;
  const yRat = (v: number) => padTop + plotH - ((v - minR) / rSpan) * plotH;

  const eloCoords = points.map((p, i) => `${xAt(i).toFixed(1)},${yElo(p.elo).toFixed(1)}`);
  const ratCoords = points.map((p, i) => `${xAt(i).toFixed(1)},${yRat(p.rating).toFixed(1)}`);
  const areaPoints = [
    `${xAt(0).toFixed(1)},${(padTop + plotH).toFixed(1)}`,
    ...eloCoords,
    `${xAt(points.length - 1).toFixed(1)},${(padTop + plotH).toFixed(1)}`
  ].join(" ");

  const peakIdx = elos.indexOf(Math.max(...elos));
  const activeIdx = selectedIdx !== null && selectedIdx < points.length ? selectedIdx : points.length - 1;
  const active = points[activeIdx]!;

  return (
    <div className="schedule-box" style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12, marginBottom: 6 }}>
        <strong>📈 {label}</strong>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span className="tag" style={{ fontSize: 10, fontFamily: "var(--mono)" }}>
            {String(active.month + 1).padStart(2, "0")}/{active.year}
          </span>
          <span className="tag tag-gold" style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}>
            {active.elo} Elo
          </span>
          <span className="tag" style={{ fontSize: 10.5, fontFamily: "var(--mono)", borderColor: "#38bdf8", color: "#38bdf8" }}>
            {active.rating.toFixed(2)} R
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: 132, display: "block" }}>
        <defs>
          <linearGradient id="cs2EloFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent, #f59e0b)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent, #f59e0b)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => {
          const gy = padTop + plotH * t;
          return <line key={t} x1={padX} y1={gy} x2={w - padX} y2={gy} stroke="rgba(148,163,184,0.16)" strokeDasharray="3 4" />;
        })}
        <polygon points={areaPoints} fill="url(#cs2EloFill)" />
        <polyline fill="none" stroke="#38bdf8" strokeWidth="1.6" strokeDasharray="4 3" points={ratCoords.join(" ")} opacity="0.85" />
        <polyline fill="none" stroke="var(--accent, #f59e0b)" strokeWidth="2.4" points={eloCoords.join(" ")} />
        <circle cx={xAt(peakIdx)} cy={yElo(points[peakIdx]!.elo)} r="4" fill="var(--gold, #facc15)" stroke="#0b1019" strokeWidth="1.5" />
        <circle cx={xAt(activeIdx)} cy={yElo(active.elo)} r="4.5" fill="var(--accent, #f59e0b)" stroke="#fff" strokeWidth="1.5" />
        {points.map((p, idx) => (
          <circle
            key={`${p.year}-${p.month}-${idx}`}
            cx={xAt(idx)}
            cy={yElo(p.elo)}
            r="9"
            fill="transparent"
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setSelectedIdx(idx)}
            onClick={() => setSelectedIdx(idx)}
          />
        ))}
        <text x={padX} y={h - 4} fill="var(--muted, #94a3b8)" fontSize="9.5" fontFamily="var(--mono)">
          {String(points[0]!.month + 1).padStart(2, "0")}/{points[0]!.year}
        </text>
        <text x={w - padX} y={h - 4} fill="var(--muted, #94a3b8)" fontSize="9.5" fontFamily="var(--mono)" textAnchor="end">
          {String(points[points.length - 1]!.month + 1).padStart(2, "0")}/{points[points.length - 1]!.year}
        </text>
        <text x={xAt(peakIdx)} y={Math.max(10, yElo(points[peakIdx]!.elo) - 7)} fill="var(--gold, #facc15)" fontSize="9" fontFamily="var(--mono)" textAnchor="middle">
          Peak {points[peakIdx]!.elo}
        </text>
      </svg>
      <div className="muted" style={{ display: "flex", gap: 12, fontSize: 10.5, marginTop: 4 }}>
        <span style={{ color: "var(--accent, #f59e0b)" }}>● Elo</span>
        <span style={{ color: "#38bdf8" }}>┄ Rating</span>
        <span>Min {Math.min(...elos)} • Max {Math.max(...elos)}</span>
      </div>
    </div>
  );
}
