import type { EventChoice, EventChoiceFx, NarrativeEventDef } from "../../data/eventsData";
import { pickLang } from "../../i18n/uiText";
import type { LangCode } from "../../types/game";

interface EventModalProps {
  event: NarrativeEventDef;
  onChoice: (fx: EventChoiceFx, label: string) => void;
  lang?: LangCode;
}

const CATEGORY_COLOR: Record<string, string> = {
  SCANDALE: "var(--red)",
  LAN: "var(--gold)",
  SPONSOR: "var(--green)",
  FACEIT: "var(--accent)",
  "ÉQUIPE": "var(--ct)",
  "SANTÉ": "#f97316",
  "PATCH CS2": "#38bdf8",
  "REDDIT / X": "#a78bfa",
  "VIE RÉELLE": "#94a3b8"
};

function resolveChoice(choice: EventChoice): { fx: EventChoiceFx; label: string } {
  if (!choice.check || !choice.fail) {
    return { fx: choice.success.fx, label: choice.success.text };
  }
  const passChance = Math.max(15, Math.min(85, 100 - choice.check.base));
  const passed = Math.random() * 100 < passChance;
  const outcome = passed ? choice.success : choice.fail;
  return { fx: outcome.fx, label: outcome.text };
}

export function EventModal({ event, onChoice, lang = "fr" }: EventModalProps) {
  const accentColor = CATEGORY_COLOR[event.category] ?? "var(--accent)";
  const isDanger = event.category === "SCANDALE";

  return (
    <div className="modal-bg">
      <div
        className="card modal-box"
        style={{
          maxWidth: 560,
          borderTop: `3px solid ${accentColor}`,
          background: "var(--surface)"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginBottom: 10
          }}
        >
          <span
            className="tag"
            style={{
              color: accentColor,
              borderColor: accentColor,
              fontFamily: "var(--mono)",
              fontWeight: 700,
              letterSpacing: "0.05em"
            }}
          >
            {event.category}
          </span>
          {event.requiresContract && (
            <span className="tag" style={{ fontSize: 10 }}>{pickLang(lang, { fr: "CONTRAT ACTIF", en: "ACTIVE CONTRACT", es: "CONTRATO ACTIVO", pt: "CONTRATO ATIVO", ru: "АКТИВНЫЙ КОНТРАКТ", de: "AKTIVER VERTRAG" })}</span>
          )}
        </div>

        <h2 style={{ fontSize: 19, marginBottom: 8, color: "var(--text)" }}>
          {event.title}
        </h2>
        <p
          className="muted"
          style={{
            fontSize: 13.5,
            lineHeight: 1.5,
            marginBottom: 18,
            color: "var(--text-secondary)"
          }}
        >
          {event.desc}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {event.choices.map((choice, idx) => {
            const hasBanRisk = Boolean(choice.fail?.fx.ban);
            const borderColor = hasBanRisk
              ? "var(--red)"
              : isDanger
                ? "var(--border-strong)"
                : "var(--border)";

            return (
              <button
                key={`${event.id}-${idx}`}
                type="button"
                className="row"
                onClick={() => {
                  const res = resolveChoice(choice);
                  onChoice(res.fx, res.label);
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  cursor: "pointer",
                  padding: "12px 14px",
                  background: "var(--surface-2)",
                  border: `1px solid ${borderColor}`,
                  borderLeft: `3px solid ${hasBanRisk ? "var(--red)" : accentColor}`,
                  borderRadius: "var(--radius)",
                  color: "var(--text)",
                  transition: "border-color 0.15s ease, background 0.15s ease"
                }}
              >
                <div style={{ flex: 1, paddingRight: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 3 }}>
                    {choice.title}
                  </div>
                  <div
                    className="muted"
                    style={{
                      fontSize: 11.5,
                      fontFamily: "var(--mono)",
                      color: hasBanRisk ? "var(--red)" : "var(--muted)"
                    }}
                  >
                    {choice.hint}
                  </div>
                </div>
                {hasBanRisk ? (
                  <span
                    className="tag"
                    style={{
                      color: "var(--red)",
                      borderColor: "var(--red)",
                      fontSize: 10,
                      whiteSpace: "nowrap"
                    }}
                  >
                    {pickLang(lang, { fr: "RISQUE BAN", en: "BAN RISK", es: "RIESGO BAN", pt: "RISCO BAN", ru: "РИСК БАНА", de: "BAN-RISIKO" })}
                  </span>
                ) : choice.check ? (
                  <span
                    className="tag"
                    style={{
                      color: "var(--accent)",
                      fontSize: 10,
                      whiteSpace: "nowrap"
                    }}
                  >
                    TEST {choice.check.stat.toUpperCase()}
                  </span>
                ) : (
                  <span className="tag" style={{ fontSize: 10, whiteSpace: "nowrap" }}>
                    {pickLang(lang, { fr: "SÛR", en: "SAFE", es: "SEGURO", pt: "SEGURO", ru: "БЕЗОПАСНО", de: "SICHER" })}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
