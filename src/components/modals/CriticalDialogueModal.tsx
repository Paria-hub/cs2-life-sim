import { getLocalizedCriticalDialogue, resolveCriticalDialogue } from "../../engine/chemistryAndAttitudeEngine";
import { getCareerRating } from "../../engine/utils";
import { pickLang } from "../../i18n/uiText";
import type { LangCode, PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  lang?: LangCode;
  onCommit: (next: PlayerState, log?: { text: string; kind: PlayerState["logs"][number]["kind"] }) => void;
  notify: (msg: string) => void;
}

export function CriticalDialogueModal({ state, lang = "fr", onCommit, notify }: Props) {
  const rawDlg = state.pendingCriticalDialogue;
  if (state.ended || !rawDlg) return null;
  const dlg = getLocalizedCriticalDialogue(rawDlg, lang, getCareerRating(state));

  const attitude = state.attitudeScore ?? 78;
  const kindBadge =
    dlg.kind === "ultimatum"
      ? "ULTIMATUM"
      : dlg.kind === "locker_crisis"
        ? pickLang(lang, { fr: "VESTIAIRE", en: "LOCKER ROOM", es: "VESTUARIO", pt: "VESTIÁRIO", ru: "РАЗДЕВАЛКА", de: "KABINE" })
        : dlg.kind === "discipline"
          ? pickLang(lang, { fr: "DISCIPLINE", en: "DISCIPLINE", es: "DISCIPLINA", pt: "DISCIPLINA", ru: "ДИСЦИПЛИНА", de: "DISZIPLIN" })
          : dlg.kind === "captain_offer"
            ? pickLang(lang, { fr: "CAPITANAT", en: "CAPTAINCY", es: "CAPITANÍA", pt: "CAPITANIA", ru: "КАПИТАНСТВО", de: "KAPITÄN" })
            : pickLang(lang, { fr: "DÉBRIEF", en: "DEBRIEF", es: "ANÁLISIS", pt: "DEBRIEF", ru: "РАЗБОР", de: "DEBRIEF" });

  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-label={dlg.title}>
      <div className="card modal-box" style={{ maxWidth: 560, borderTop: "3px solid var(--accent)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span className="tag tag-gold">{kindBadge}</span>
            <span className="tag">🎙️ {dlg.speaker}</span>
          </div>
          <span className={`tag ${attitude >= 75 ? "tag-ok" : attitude < 45 ? "tag-ko" : "tag-gold"}`}>
            🎭 {pickLang(lang, { fr: "Attitude", en: "Attitude", es: "Actitud", pt: "Atitude", ru: "Настрой", de: "Einstellung" })} {attitude}%
          </span>
        </div>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>{dlg.title}</h2>
        <p className="muted" style={{ fontSize: 13.5, lineHeight: 1.5, marginBottom: 16 }}>
          {dlg.prompt}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {dlg.choices.map((ch) => {
            const toneLabel =
              ch.tone === "leader"
                ? `👑 ${pickLang(lang, { fr: "LEADER", en: "LEADER", es: "LÍDER", pt: "LÍDER", ru: "ЛИДЕР", de: "LEADER" })}`
                : ch.tone === "toxic"
                  ? `☣️ ${pickLang(lang, { fr: "TOXIQUE", en: "TOXIC", es: "TÓXICO", pt: "TÓXICO", ru: "ТОКСИК", de: "TOXISCH" })}`
                  : `⚖️ ${pickLang(lang, { fr: "NEUTRE", en: "NEUTRAL", es: "NEUTRAL", pt: "NEUTRO", ru: "НЕЙТРАЛЬНО", de: "NEUTRAL" })}`;
            const toneClass = ch.tone === "leader" ? "tag-ok" : ch.tone === "toxic" ? "tag-ko" : "";
            return (
              <button
                key={ch.id}
                type="button"
                className={`dialogue-choice-btn tone-${ch.tone}`}
                onClick={() => {
                  const res = resolveCriticalDialogue(state, ch.id, lang);
                  const logKind: PlayerState["logs"][number]["kind"] =
                    ch.tone === "toxic" || res.log.includes("💥") || res.log.includes("🪑") || res.log.includes("⚠️")
                      ? "bad"
                      : ch.tone === "leader" || res.log.includes("🎖️") || res.log.includes("✅")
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
                    {pickLang(lang, { fr: "Attitude", en: "Attitude", es: "Actitud", pt: "Atitude", ru: "Настрой", de: "Einstellung" })} {ch.attitudeDelta >= 0 ? `+${ch.attitudeDelta}` : ch.attitudeDelta}
                  </span>
                  <span className={`tag ${ch.chemDelta > 0 ? "tag-ok" : ch.chemDelta < 0 ? "tag-ko" : ""}`}>
                    {pickLang(lang, { fr: "Chimie", en: "Chem", es: "Quím.", pt: "Quím.", ru: "Сыгр.", de: "Chemie" })} {ch.chemDelta >= 0 ? `+${ch.chemDelta}` : ch.chemDelta}
                  </span>
                  {ch.trustDelta !== 0 && (
                    <span className="tag">
                      {pickLang(lang, { fr: "Confiance", en: "Trust", es: "Conf.", pt: "Conf.", ru: "Дов.", de: "Vertr." })} {ch.trustDelta > 0 ? `+${ch.trustDelta}` : ch.trustDelta}
                    </span>
                  )}
                  {ch.repDelta !== 0 && (
                    <span className="tag">
                      {pickLang(lang, { fr: "Rép", en: "Rep", es: "Rep", pt: "Rep", ru: "Реп", de: "Ruf" })} {ch.repDelta > 0 ? `+${ch.repDelta}` : ch.repDelta}
                    </span>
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
