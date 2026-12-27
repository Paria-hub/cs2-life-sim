import { computeNemesisSummary, computeSeasonObjectives } from "../engine/r110InsightsEngine";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
}

export function SeasonObjectivesCard({ state, lang }: Props) {
  const objectives = computeSeasonObjectives(state, lang);
  const nemesis = computeNemesisSummary(state, lang);
  const doneCount = objectives.filter((o) => o.done).length;

  return (
    <div className="schedule-box" style={{ marginTop: 0, marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
        <strong style={{ fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          🎯 {pickLang(lang, {
            fr: `Objectifs Saison ${state.year}`,
            en: `Season ${state.year} Goals`,
            es: `Objetivos ${state.year}`,
            pt: `Metas ${state.year}`,
            ru: `Цели сезона ${state.year}`,
            de: `Saisonziele ${state.year}`
          })}
        </strong>
        <span className={`tag ${doneCount === objectives.length ? "tag-gold" : ""}`} style={{ fontSize: 10 }}>
          {doneCount}/{objectives.length}
        </span>
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        {objectives.map((o) => (
          <div key={o.id}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, gap: 6 }}>
              <span>{o.done ? "✅ " : ""}{o.label}</span>
              <span className="muted" style={{ fontFamily: "var(--mono)" }}>
                {o.current}{o.unit}/{o.target}{o.unit} • {o.rewardLabel}
              </span>
            </div>
            <div className="stat-bar" style={{ height: 5, marginTop: 3 }}>
              <div className="stat-fill" style={{ width: `${o.pct}%`, background: o.done ? "var(--green)" : "var(--gold)" }} />
            </div>
          </div>
        ))}
      </div>
      {nemesis && (
        <div style={{ marginTop: 8, paddingTop: 6, borderTop: "1px solid var(--border)", fontSize: 11, display: "flex", justifyContent: "space-between", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <strong style={{ color: "var(--red, #f87171)" }}>⚔️ {nemesis.badge}</strong>
          <span className="muted">{nemesis.hint}</span>
        </div>
      )}
    </div>
  );
}
