interface Point {
  year: number;
  month: number;
  elo: number;
  rating: number;
}

export function CareerChartSvg({ points, label }: { points: Point[]; label: string }) {
  if (points.length < 2) return null;
  const w = 520;
  const h = 130;
  const pad = 16;
  const elos = points.map((p) => p.elo);
  const minElo = Math.min(...elos) - 50;
  const maxElo = Math.max(...elos) + 50;
  const span = Math.max(100, maxElo - minElo);

  const coords = points.map((p, idx) => {
    const x = pad + (idx / Math.max(1, points.length - 1)) * (w - pad * 2);
    const y = h - pad - ((p.elo - minElo) / span) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const latest = points[points.length - 1]!;
  return (
    <div className="schedule-box" style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
        <strong>📈 {label}</strong>
        <span className="tag tag-gold">{latest.elo} Elo • {latest.rating.toFixed(2)} Rating</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: 110, display: "block" }}>
        <polyline
          fill="none"
          stroke="var(--accent, #f59e0b)"
          strokeWidth="2.5"
          points={coords.join(" ")}
        />
      </svg>
    </div>
  );
}
