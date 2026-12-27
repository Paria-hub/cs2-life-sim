import type { LangCode, PlayerState } from "../types/game";
import { CAREER_ARC_DEFS } from "../engine/careerArcsEngine";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onChoose: (idx: 0 | 1 | 2) => void;
}

export function CareerArcCard({ state, lang, onChoose }: Props) {
  const arc = state.activeCareerArc;
  if (!arc) return null;
  const def = CAREER_ARC_DEFS[arc.kind];
  const ep = def.episodes[arc.episode - 1]!;
  const opp = arc.opponentOrTeam ?? state.contract?.teamName ?? "Vitality";
  const prompt = ep.prompt({ player: state.name, opp });

  return (
    <div className="schedule-box" style={{ borderLeftColor: "var(--gold)", background: "rgba(250, 204, 21, 0.08)", marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 4 }}>
        <strong style={{ color: "var(--gold)", fontSize: 12.5 }}>🎬 {def.label[lang] ?? def.label.en}</strong>
        <span className="tag tag-gold" style={{ fontSize: 10 }}>{arc.episode}/3</span>
      </div>
      <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 3 }}>{ep.title[lang] ?? ep.title.en}</div>
      <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>{prompt[lang] ?? prompt.en}</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {ep.choices.map((ch, idx) => (
          <button
            key={ch.id}
            type="button"
            className={`btn btn-sm ${idx === 0 ? "btn-primary" : ""}`}
            onClick={() => onChoose(idx as 0 | 1 | 2)}
          >
            {ch.label[lang] ?? ch.label.en}
          </button>
        ))}
      </div>
    </div>
  );
}
