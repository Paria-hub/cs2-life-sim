import type { RadarAxis } from "../engine/em26InsightsEngine";

interface Props {
  axes: RadarAxis[];
  size?: number;
  title?: string;
}

export function RadarChartSvg({ axes, size = 200, title }: Props) {
  if (axes.length < 3) return null;
  const cx = size / 2;
  const cy = size / 2 + 2;
  const maxR = size * 0.31;
  const labelR = maxR + 20;
  const rings = [0.33, 0.66, 1];

  const pt = (idx: number, radius: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius
    };
  };

  const polygonStr = (vals: number[]) =>
    vals
      .map((v, i) => {
        const p = pt(i, maxR * Math.max(0.05, Math.min(1, v / 100)));
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ");

  const ariaLabel = axes.map((a) => `${a.label} ${a.value}`).join(", ");

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
      {title && (
        <span className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          {title}
        </span>
      )}
      <svg
        width={size}
        height={size - 16}
        viewBox={`0 0 ${size} ${size - 16}`}
        role="img"
        aria-label={ariaLabel}
        style={{ maxWidth: "100%", height: "auto", overflow: "visible" }}
      >
        {rings.map((r) => (
          <polygon
            key={r}
            points={axes.map((_, i) => {
              const p = pt(i, maxR * r);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(" ")}
            fill="none"
            stroke="var(--text-secondary)"
            strokeOpacity={r === 1 ? 0.45 : 0.25}
            strokeWidth={r === 1 ? 1.2 : 0.8}
          />
        ))}
        {axes.map((_, i) => {
          const p = pt(i, maxR);
          return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="var(--border)" strokeWidth={0.8} />;
        })}
        <polygon
          points={polygonStr(axes.map((a) => a.value))}
          fill="rgba(250, 204, 21, 0.22)"
          stroke="var(--gold)"
          strokeWidth={1.8}
        />
        {axes.map((a, i) => {
          const p = pt(i, maxR * Math.max(0.05, Math.min(1, a.value / 100)));
          const lp = pt(i, labelR);
          return (
            <g key={a.label}>
              <circle cx={p.x} cy={p.y} r={2.8} fill="var(--gold)" />
              <text
                x={lp.x}
                y={lp.y - 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={9.5}
                fill="var(--text-secondary)"
                fontWeight={600}
              >
                {a.label}
              </text>
              <text
                x={lp.x}
                y={lp.y + 8}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={9}
                fill="var(--text)"
                fontFamily="var(--mono)"
                fontWeight={700}
              >
                {a.value}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
