import type { LangCode } from "../types/game";
import { pickLang } from "../i18n/uiText";
import { APP_VERSION, getPatchItemText, getPatchSummary, PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";

export function UpdateBanner({
  lang,
  activeRevision,
  onRefresh,
  onOpenPatchNotes
}: {
  lang: LangCode;
  activeRevision: string;
  onRefresh: () => void;
  onOpenPatchNotes: () => void;
}) {
  return (
    <div className="update-banner" role="status" aria-live="polite">
      <div className="update-banner-text">
        <span className="tag tag-gold" style={{ background: "#facc15", color: "#0b1019", fontWeight: 900 }}>
          UPDATE v{APP_VERSION}
        </span>
        <span className="update-banner-msg">
          {pickLang(lang, {
            fr: `Nouvelle mise à jour prête (${activeRevision}) — Actualise pour appliquer.`,
            en: `New update ready (${activeRevision}) — Refresh to apply.`,
            es: `Nueva actualización lista (${activeRevision}) — Actualiza para aplicar.`,
            pt: `Nova atualização pronta (${activeRevision}) — Atualiza para aplicar.`,
            ru: `Доступно обновление (${activeRevision}) — Обнови страницу.`,
            de: `Neues Update bereit (${activeRevision}) — Zum Anwenden aktualisieren.`
          })}
        </span>
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
        <button type="button" className="btn btn-primary btn-sm" style={{ background: "#facc15", color: "#0b1019", borderColor: "#facc15" }} onClick={onRefresh}>
          {pickLang(lang, { fr: "↻ Actualiser", en: "↻ Refresh", es: "↻ Actualizar", pt: "↻ Atualizar", ru: "↻ Обновить", de: "↻ Aktualisieren" })}
        </button>
        <button type="button" className="btn btn-sm" onClick={onOpenPatchNotes}>
          Patch Notes
        </button>
      </div>
    </div>
  );
}

export function PatchNotesModal({ lang, onClose }: { lang: LangCode; onClose: () => void }) {
  return (
    <div className="modal-bg" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Patch Notes V${APP_VERSION}`}>
      <div className="card modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: 0 }}>📝 Patch Notes — V{APP_VERSION}</h2>
            <div className="muted" style={{ fontSize: 11.5, fontFamily: "var(--mono)" }}>
              {pickLang(lang, { fr: "Dernière révision :", en: "Latest revision:", es: "Última revisión:", pt: "Última revisão:", ru: "Последняя ревизия:", de: "Letzte Revision:" })} {PATCH_REVISION} • {pickLang(lang, { fr: "Nouveautés en haut", en: "Newest first", es: "Más recientes arriba", pt: "Mais recentes no topo", ru: "Сначала новые", de: "Neueste zuerst" })}
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {PATCH_NOTES.map((entry, idx) => (
            <div key={entry.version} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: idx === 0 ? "var(--accent)" : "var(--border-strong)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <strong style={{ fontFamily: "var(--mono)", color: idx === 0 ? "var(--accent)" : "var(--text)" }}>V{entry.version}</strong>
                <span className={`tag ${idx === 0 ? "tag-gold" : ""}`}>{entry.tag} • {entry.date}</span>
              </div>
              <div className="muted" style={{ marginBottom: 8 }}>{getPatchSummary(entry, lang)}</div>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 6, fontSize: 12.2 }}>
                {[...entry.items].reverse().map((it, i) => (
                  <li key={i} style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                    <span className={`tag ${it.type === "new" ? "tag-ok" : it.type === "fix" ? "tag-ko" : it.type === "ui" ? "tag-gold" : ""}`} style={{ fontSize: 9.5, flexShrink: 0 }}>
                      {it.type.toUpperCase()}
                    </span>
                    <span>{getPatchItemText(it, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
