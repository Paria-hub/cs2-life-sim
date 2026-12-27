import { useId, useState } from "react";
import { pickLang } from "../i18n/uiText";
import type { LangCode } from "../types/game";

interface Point {
  year: number;
  month: number;
  elo: number;
  rating: number;
}

export function CareerChartSvg({ points, label, lang = "fr" }: { points: Point[]; label: string; lang?: LangCode }) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [range, setRange] = useState<"12m" | "all">("all");
  const rawId = useId();
  const gradId = `cs2EloFill_${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const allClean = points.filter(
    (p) => Number.isFinite(p.elo) && Number.isFinite(p.rating) && Number.isFinite(p.year) && Number.isFinite(p.month)
  );
  if (allClean.length < 2) return null;

  const canFilter = allClean.length > 12;
  const cleanPoints = canFilter && range === "12m" ? allClean.slice(-12) : allClean;

  const w = 520;
  const h = 148;
  const padX = 18;
  const padTop = 14;
  const padBot = 20;
  const plotW = w - padX * 2;
  const plotH = h - padTop - padBot;

  const elos = cleanPoints.map((p) => p.elo);
  const minRaw = Math.min(...elos);
  const peakVal = Math.max(...elos);
  const minElo = minRaw - 50;
  const maxElo = peakVal + 50;
  const eloSpan = Math.max(100, maxElo - minElo);
  const netDelta = Math.round(cleanPoints[cleanPoints.length - 1]!.elo - cleanPoints[0]!.elo);

  const ratings = cleanPoints.map((p) => p.rating);
  const minR = Math.min(...ratings) - 0.12;
  const maxR = Math.max(...ratings) + 0.12;
  const rSpan = Math.max(0.24, maxR - minR);

  const xAt = (idx: number) => padX + (idx / Math.max(1, cleanPoints.length - 1)) * plotW;
  const yElo = (v: number) => padTop + plotH - ((v - minElo) / eloSpan) * plotH;
  const yRat = (v: number) => padTop + plotH - ((v - minR) / rSpan) * plotH;

  const eloCoords = cleanPoints.map((p, i) => `${xAt(i).toFixed(1)},${yElo(p.elo).toFixed(1)}`);
  const ratCoords = cleanPoints.map((p, i) => `${xAt(i).toFixed(1)},${yRat(p.rating).toFixed(1)}`);
  const areaPoints = [
    `${xAt(0).toFixed(1)},${(padTop + plotH).toFixed(1)}`,
    ...eloCoords,
    `${xAt(cleanPoints.length - 1).toFixed(1)},${(padTop + plotH).toFixed(1)}`
  ].join(" ");

  const peakIdx = elos.indexOf(peakVal);
  const activeIdx = selectedIdx !== null && selectedIdx < cleanPoints.length ? selectedIdx : cleanPoints.length - 1;
  const active = cleanPoints[activeIdx]!;

  return (
    <div className="schedule-box" style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12, marginBottom: 6 }}>
        <strong>📈 {label}</strong>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
          {canFilter && (
            <div style={{ display: "inline-flex", gap: 3 }} role="group" aria-label={pickLang(lang, { fr: "Période du graphique", en: "Chart range", es: "Rango del gráfico", pt: "Período do gráfico", ru: "Период графика", de: "Diagramm-Zeitraum" })}>
              <button
                type="button"
                className={`btn btn-sm ${range === "12m" ? "btn-primary" : ""}`}
                style={{ padding: "2px 6px", fontSize: 10 }}
                onClick={() => { setRange("12m"); setSelectedIdx(null); }}
              >
                {pickLang(lang, { fr: "12m", en: "12m", es: "12m", pt: "12m", ru: "12м", de: "12M" })}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${range === "all" ? "btn-primary" : ""}`}
                style={{ padding: "2px 6px", fontSize: 10 }}
                onClick={() => { setRange("all"); setSelectedIdx(null); }}
              >
                {pickLang(lang, { fr: "Tout", en: "All", es: "Todo", pt: "Tudo", ru: "Все", de: "Alle" })}
              </button>
            </div>
          )}
          <span className={`tag ${netDelta > 0 ? "tag-ok" : netDelta < 0 ? "tag-ko" : ""}`} style={{ fontSize: 10, fontFamily: "var(--mono)" }}>
            {netDelta > 0 ? `+${netDelta}` : `${netDelta}`} Elo
          </span>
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
      <svg viewBox={`0 0 ${w} ${h}`} role="group" aria-label={label} style={{ width: "100%", height: 132, display: "block" }}>
        <title>{label}</title>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent, #f59e0b)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent, #f59e0b)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => {
          const gy = padTop + plotH * t;
          return <line key={t} x1={padX} y1={gy} x2={w - padX} y2={gy} stroke="rgba(148,163,184,0.16)" strokeDasharray="3 4" />;
        })}
        <polygon points={areaPoints} fill={`url(#${gradId})`} />
        <polyline fill="none" stroke="#38bdf8" strokeWidth="1.6" strokeDasharray="4 3" points={ratCoords.join(" ")} opacity="0.85" />
        <polyline fill="none" stroke="var(--accent, #f59e0b)" strokeWidth="2.4" points={eloCoords.join(" ")} />
        <circle cx={xAt(peakIdx)} cy={yElo(cleanPoints[peakIdx]!.elo)} r="4" fill="var(--gold, #facc15)" stroke="#0b1019" strokeWidth="1.5" />
        <circle cx={xAt(activeIdx)} cy={yElo(active.elo)} r="4.5" fill="var(--accent, #f59e0b)" stroke="#fff" strokeWidth="1.5" />
        {cleanPoints.map((p, idx) => (
          <circle
            key={`${p.year}-${p.month}-${idx}`}
            cx={xAt(idx)}
            cy={yElo(p.elo)}
            r="9"
            fill="transparent"
            tabIndex={0}
            role="button"
            aria-label={`${String(p.month + 1).padStart(2, "0")}/${p.year}: ${p.elo} Elo, ${p.rating.toFixed(2)} Rating`}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setSelectedIdx(idx)}
            onFocus={() => setSelectedIdx(idx)}
            onClick={() => setSelectedIdx(idx)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedIdx(idx);
              }
            }}
          />
        ))}
        <text x={padX} y={h - 4} fill="var(--muted, #94a3b8)" fontSize="9.5" fontFamily="var(--mono)">
          {String(cleanPoints[0]!.month + 1).padStart(2, "0")}/{cleanPoints[0]!.year}
        </text>
        <text x={w - padX} y={h - 4} fill="var(--muted, #94a3b8)" fontSize="9.5" fontFamily="var(--mono)" textAnchor="end">
          {String(cleanPoints[cleanPoints.length - 1]!.month + 1).padStart(2, "0")}/{cleanPoints[cleanPoints.length - 1]!.year}
        </text>
        <text
          x={xAt(peakIdx)}
          y={Math.max(10, yElo(cleanPoints[peakIdx]!.elo) - 7)}
          fill="var(--gold, #facc15)"
          fontSize="9"
          fontFamily="var(--mono)"
          textAnchor={peakIdx === 0 ? "start" : peakIdx === cleanPoints.length - 1 ? "end" : "middle"}
        >
          MAX {peakVal}
        </text>
      </svg>
      <div className="muted" style={{ display: "flex", gap: 12, fontSize: 10.5, marginTop: 4 }}>
        <span style={{ color: "var(--accent, #f59e0b)" }}>● Elo</span>
        <span style={{ color: "#38bdf8" }}>┄ Rating</span>
        <span>↓ {minRaw} • ↑ {peakVal}</span>
      </div>
    </div>
  );
}
