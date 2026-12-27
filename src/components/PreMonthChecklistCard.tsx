import { computePreMonthChecklist, type ChecklistItem } from "../engine/em26InsightsEngine";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onNavigate: (tab: NonNullable<ChecklistItem["targetTab"]>) => void;
}

export function PreMonthChecklistCard({ state, lang, onNavigate }: Props) {
  const items = computePreMonthChecklist(state, lang);
  const alerts = items.filter((i) => i.severity === "alert").length;
  const warns = items.filter((i) => i.severity === "warn").length;

  return (
    <div
      className="schedule-box"
      style={{
        marginTop: 10,
        marginBottom: 0,
        borderLeft: `3px solid ${alerts > 0 ? "var(--red)" : warns > 0 ? "var(--gold)" : "var(--green)"}`
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
        <strong style={{ fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          {pickLang(lang, {
            fr: "Checklist pré-mois",
            en: "Pre-month checklist",
            es: "Checklist pre-mes",
            pt: "Checklist pré-mês",
            ru: "Чек-лист месяца",
            de: "Monats-Checkliste"
          })}
        </strong>
        <span className={`tag ${alerts > 0 ? "tag-ko" : warns > 0 ? "tag-gold" : "tag-ok"}`} style={{ fontSize: 10 }}>
          {alerts > 0
            ? pickLang(lang, { fr: `${alerts} alerte(s)`, en: `${alerts} alert(s)`, es: `${alerts} alerta(s)`, pt: `${alerts} alerta(s)`, ru: `Тревог: ${alerts}`, de: `${alerts} Warnung(en)` })
            : warns > 0
              ? pickLang(lang, { fr: `${warns} à vérifier`, en: `${warns} to check`, es: `${warns} por revisar`, pt: `${warns} p/ checar`, ru: `Проверить: ${warns}`, de: `${warns} prüfen` })
              : pickLang(lang, { fr: "Prêt", en: "Ready", es: "Listo", pt: "Pronto", ru: "Готово", de: "Bereit" })}
        </span>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {items.map((it) => {
          const icon = it.severity === "alert" ? "🚨" : it.severity === "warn" ? "⚠️" : "✅";
          const cls = `tag ${it.severity === "alert" ? "tag-ko" : it.severity === "warn" ? "tag-gold" : "tag-ok"}`;
          return it.targetTab ? (
            <button
              key={it.id}
              type="button"
              className={cls}
              style={{ fontSize: 10.5, cursor: "pointer", background: "transparent" }}
              onClick={() => onNavigate(it.targetTab!)}
            >
              {icon} {it.label}
            </button>
          ) : (
            <span key={it.id} className={cls} style={{ fontSize: 10.5 }}>
              {icon} {it.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
