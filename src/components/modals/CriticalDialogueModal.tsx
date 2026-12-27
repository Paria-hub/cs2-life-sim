import { resolveCriticalDialogue } from "../../engine/chemistryAndAttitudeEngine";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onCommit: (next: PlayerState, log?: { text: string; kind: PlayerState["logs"][number]["kind"] }) => void;
  notify: (msg: string) => void;
}

export function CriticalDialogueModal({ state, onCommit, notify }: Props) {
  const dlg = state.pendingCriticalDialogue;
  if (state.ended || !dlg) return null;

  const attitude = state.attitudeScore ?? 78;
  const kindBadge =
    dlg.kind === "ultimatum"
      ? "ULTIMATUM"
      : dlg.kind === "locker_crisis"
        ? "VESTIAIRE"
        : dlg.kind === "discipline"
          ? "DISCIPLINE"
          : dlg.kind === "captain_offer"
            ? "CAPITANAT"
            : "DÉBRIEF";

  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-label={dlg.title}>
      <div className="card modal-box" style={{ maxWidth: 560, borderTop: "3px solid var(--accent)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span className="tag tag-gold">{kindBadge}</span>
            <span className="tag">🎙️ {dlg.speaker}</span>
          </div>
          <span className={`tag ${attitude >= 75 ? "tag-ok" : attitude < 45 ? "tag-ko" : "tag-gold"}`}>
            🎭 Attitude {attitude}%
          </span>
        </div>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>{dlg.title}</h2>
        <p className="muted" style={{ fontSize: 13.5, lineHeight: 1.5, marginBottom: 16 }}>
          {dlg.prompt}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {dlg.choices.map((ch) => {
            const toneLabel = ch.tone === "leader" ? "👑 LEADER" : ch.tone === "toxic" ? "☣️ TOXIQUE" : "⚖️ NEUTRE";
            const toneClass = ch.tone === "leader" ? "tag-ok" : ch.tone === "toxic" ? "tag-ko" : "";
            return (
              <button
                key={ch.id}
                type="button"
                className={`dialogue-choice-btn tone-${ch.tone}`}
                onClick={() => {
                  const res = resolveCriticalDialogue(state, ch.id);
                  const logKind: PlayerState["logs"][number]["kind"] =
                    ch.tone === "toxic" || res.log.includes("KICKÉ") || res.log.includes("BENCH")
                      ? "bad"
                      : ch.tone === "leader" || res.log.includes("Capitaine")
                        ? "good"
                        : "normal";
                  onCommit(res.next, { text: res.log, kind: logKind });
                  notify(res.log);
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 13.5 }}>{ch.label}</strong>
                  <span className={`tag ${toneClass}`} style={{ fontSize: 10 }}>{toneLabel}</span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 11 }}>
                  <span className={`tag ${ch.attitudeDelta > 0 ? "tag-ok" : ch.attitudeDelta < 0 ? "tag-ko" : ""}`}>
                    Attitude {ch.attitudeDelta >= 0 ? `+${ch.attitudeDelta}` : ch.attitudeDelta}
                  </span>
                  <span className={`tag ${ch.chemDelta > 0 ? "tag-ok" : ch.chemDelta < 0 ? "tag-ko" : ""}`}>
                    Chimie {ch.chemDelta >= 0 ? `+${ch.chemDelta}` : ch.chemDelta}
                  </span>
                  {ch.trustDelta !== 0 && (
                    <span className="tag">Confiance {ch.trustDelta > 0 ? `+${ch.trustDelta}` : ch.trustDelta}</span>
                  )}
                  {ch.repDelta !== 0 && (
                    <span className="tag">Rép {ch.repDelta > 0 ? `+${ch.repDelta}` : ch.repDelta}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
