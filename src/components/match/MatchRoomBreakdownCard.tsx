import { Award } from "lucide-react";
import type { TacticalCallStats } from "../../engine/historyFilterEngine";
import { pickLang } from "../../i18n/uiText";
import type { LangCode } from "../../types/game";

interface Props {
  ctRating: number;
  tRating: number;
  openingWon: number;
  openingLost: number;
  tacticalStats: TacticalCallStats;
  highlightLabel?: string;
  lang: LangCode;
}

function clampPct(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
}

function barPct(val: number, max: number): number {
  if (!Number.isFinite(val) || !Number.isFinite(max) || val <= 0 || max <= 0) return 0;
  return Math.max(4, Math.min(100, Math.round((val / max) * 100)));
}

export function MatchRoomBreakdownCard({
  ctRating,
  tRating,
  openingWon,
  openingLost,
  tacticalStats,
  highlightLabel,
  lang
}: Props) {
  const safeCt = Number.isFinite(ctRating) ? Math.max(0, ctRating) : 1.0;
  const safeT = Number.isFinite(tRating) ? Math.max(0, tRating) : 1.0;
  const safeOpW = Number.isFinite(openingWon) ? Math.max(0, openingWon) : 0;
  const safeOpL = Number.isFinite(openingLost) ? Math.max(0, openingLost) : 0;
  const opTotal = safeOpW + safeOpL;
  const opPct = opTotal > 0 ? clampPct((safeOpW / opTotal) * 100) : 0;
  const safeReads = Number.isFinite(tacticalStats.reads) ? Math.max(0, tacticalStats.reads) : 0;
  const safeCountered = Number.isFinite(tacticalStats.countered) ? Math.max(0, tacticalStats.countered) : 0;
  const safeTotal = Number.isFinite(tacticalStats.total) ? Math.max(safeReads + safeCountered, tacticalStats.total) : 0;
  const callPct = safeTotal > 0 ? clampPct((safeReads / safeTotal) * 100) : 0;

  const rows: Array<{ label: string; value: string; pct: number; color: string }> = [
    {
      label: pickLang(lang, { fr: "Rating CT", en: "CT Rating", es: "Rating CT", pt: "Rating CT", ru: "Рейтинг CT", de: "CT-Rating" }),
      value: safeCt.toFixed(2),
      pct: barPct(safeCt, 2.0),
      color: "var(--ct, #38bdf8)"
    },
    {
      label: pickLang(lang, { fr: "Rating T", en: "T Rating", es: "Rating T", pt: "Rating T", ru: "Рейтинг T", de: "T-Rating" }),
      value: safeT.toFixed(2),
      pct: barPct(safeT, 2.0),
      color: "var(--gold, #facc15)"
    }
  ];

  if (opTotal > 0) {
    rows.push({
      label: pickLang(lang, { fr: "Duels d'ouverture", en: "Opening duels", es: "Duelos de apertura", pt: "Duelos de abertura", ru: "Энтри-дуэли", de: "Eröffnungsduelle" }),
      value: `${safeOpW}–${safeOpL} (${opPct}%)`,
      pct: opPct,
      color: opPct >= 50 ? "var(--green, #22c55e)" : "var(--red, #ef4444)"
    });
  }

  if (safeTotal > 0) {
    rows.push({
      label: pickLang(lang, { fr: "Calls tactiques", en: "Tactical calls", es: "Llamadas tácticas", pt: "Calls táticas", ru: "Тактические коллы", de: "Taktik-Calls" }),
      value: `✓${safeReads} / ✕${safeCountered} (${callPct}%)`,
      pct: callPct,
      color: callPct >= 50 ? "var(--green, #22c55e)" : "var(--accent, #f97316)"
    });
  }

  return (
    <div
      role="region"
      className="schedule-box"
      style={{ marginTop: 8, marginBottom: 8, padding: "8px 10px", display: "flex", flexDirection: "column", gap: 6 }}
      aria-label={pickLang(lang, {
        fr: "Analyse post-match",
        en: "Post-match breakdown",
        es: "Análisis postpartido",
        pt: "Análise pós-jogo",
        ru: "Разбор матча",
        de: "Match-Analyse"
      })}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--accent)" }}>
          {pickLang(lang, {
            fr: "Breakdown Post-Match",
            en: "Post-Match Breakdown",
            es: "Desglose Postpartido",
            pt: "Análise Pós-Jogo",
            ru: "Разбор после матча",
            de: "Post-Match-Analyse"
          })}
        </div>
        {highlightLabel && (
          <span className="tag tag-gold" style={{ fontSize: 10, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Award size={11} aria-hidden="true" />
            {highlightLabel}
          </span>
        )}
      </div>
      {rows.map((r) => (
        <div key={r.label} style={{ display: "grid", gridTemplateColumns: "minmax(96px, 128px) 1fr auto", alignItems: "center", gap: 8, fontSize: 11 }}>
          <span className="muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
          <div
            role="progressbar"
            aria-label={r.label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={r.pct}
            style={{ height: 7, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}
          >
            <div style={{ width: `${r.pct}%`, height: "100%", borderRadius: 999, background: r.color, transition: "width 0.25s ease" }} />
          </div>
          <span style={{ fontFamily: "var(--mono)", fontWeight: 700, fontSize: 10.5 }}>{r.value}</span>
        </div>
      ))}
    </div>
  );
}
