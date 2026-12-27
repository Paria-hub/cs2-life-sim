import { computeVrsEloSeries } from "../../../engine/r110InsightsEngine";
import { pickLang } from "../../../i18n/uiText";
import type { LangCode, PlayerState } from "../../../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
}

export function HltvVrsHistoryCard({ state, lang }: Props) {
  const pts = computeVrsEloSeries(state);
  const w = 320;
  const h = 88;
  const padX = 16;
  const padY = 12;
  const minElo = Math.min(...pts.map((p) => p.elo)) - 40;
  const maxElo = Math.max(...pts.map((p) => p.elo)) + 40;
  const span = Math.max(100, maxElo - minElo);

  const coords = pts.map((p, i) => {
    const x = padX + (i / Math.max(1, pts.length - 1)) * (w - padX * 2);
    const y = padY + (1 - (p.elo - minElo) / span) * (h - padY * 2);
    return { x, y, ...p };
  });

  const lineD = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const last = coords[coords.length - 1]!;
  const first = coords[0]!;
  const delta = last.elo - first.elo;

  return (
    <div className="card" style={{ marginTop: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 14 }}>
            📈 {pickLang(lang, {
              fr: "Historique Elo & Rang VRS (12 mois)",
              en: "Elo & VRS Rank History (12 mo)",
              es: "Historial Elo y VRS (12 meses)",
              pt: "Histórico Elo e VRS (12 meses)",
              ru: "История Elo и VRS (12 мес.)",
              de: "Elo- & VRS-Verlauf (12 Mon.)"
            })}
          </h3>
          <div className="muted" style={{ fontSize: 11.5 }}>
            {pickLang(lang, {
              fr: `Rang estimé #${last.estRank} • Évolution ${delta >= 0 ? "+" : ""}${delta} Elo`,
              en: `Est. Rank #${last.estRank} • Trend ${delta >= 0 ? "+" : ""}${delta} Elo`,
              es: `Rango est. #${last.estRank} • Tendencia ${delta >= 0 ? "+" : ""}${delta} Elo`,
              pt: `Rank est. #${last.estRank} • Tendência ${delta >= 0 ? "+" : ""}${delta} Elo`,
              ru: `Оцен. ранг #${last.estRank} • Тренд ${delta >= 0 ? "+" : ""}${delta} Elo`,
              de: `Gesch. Rang #${last.estRank} • Trend ${delta >= 0 ? "+" : ""}${delta} Elo`
            })}
          </div>
        </div>
        <span className={`tag ${delta >= 0 ? "tag-ok" : "tag-ko"}`} style={{ fontFamily: "var(--mono)" }}>
          {last.elo} Elo ({delta >= 0 ? "+" : ""}{delta})
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: "100%", height: "auto", maxHeight: 110, display: "block" }}
        role="img"
        aria-label={pickLang(lang, {
          fr: "Courbe d'évolution Elo 12 mois",
          en: "12-month Elo history chart",
          es: "Gráfico Elo 12 meses",
          pt: "Gráfico Elo 12 meses",
          ru: "График Elo за 12 месяцев",
          de: "12-Monats-Elo-Verlauf"
        })}
      >
        <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="var(--border)" strokeWidth="1" />
        <line x1={padX} y1={padY} x2={w - padX} y2={padY} stroke="var(--border)" strokeWidth="1" strokeDasharray="3 3" />
        <path d={lineD} fill="none" stroke="var(--gold)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c) => (
          <circle key={c.label} cx={c.x} cy={c.y} r="3" fill="var(--gold)" stroke="var(--card, #0f172a)" strokeWidth="1">
            <title>{`${c.label}: ${c.elo} Elo (#${c.estRank})`}</title>
          </circle>
        ))}
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, opacity: 0.72, fontFamily: "var(--mono)", paddingInline: 4 }}>
        <span>{first.label} ({first.elo})</span>
        <span>{last.label} ({last.elo})</span>
      </div>
    </div>
  );
}
