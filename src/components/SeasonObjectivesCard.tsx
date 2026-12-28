import { computeNemesisSummary, computeSeasonObjectives } from "../engine/r110InsightsEngine";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onClaim?: (objectiveId: string) => void;
}

export function SeasonObjectivesCard({ state, lang, onClaim }: Props) {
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, gap: 6, flexWrap: "wrap" }}>
              <span>{o.claimed ? "🏆 " : o.done ? "✅ " : ""}{o.label}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span className="muted" style={{ fontFamily: "var(--mono)" }}>
                  {o.current}{o.unit}/{o.target}{o.unit} • {o.rewardLabel}
                </span>
                {o.done && !o.claimed && onClaim && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: "2px 8px", fontSize: 10 }}
                    onClick={() => onClaim(o.id)}
                  >
                    {pickLang(lang, { fr: "Réclamer", en: "Claim", es: "Cobrar", pt: "Resgatar", ru: "Забрать", de: "Abholen" })}
                  </button>
                )}
                {o.claimed && (
                  <span className="tag tag-ok" style={{ fontSize: 9.5 }}>
                    ✓
                  </span>
                )}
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
