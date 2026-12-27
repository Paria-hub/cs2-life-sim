import { useEffect, useRef } from "react";
import { FAMILY_ORIGINS, STARTING_TRAITS, type Rarity } from "../../data/creatorData";
import { getFamilyText, getTraitText } from "../../i18n/creatorText";
import { pickLang } from "../../i18n/uiText";
import type { LangCode } from "../../types/game";

interface Props {
  onClose: () => void;
  lang?: LangCode;
}

const RARITY_COLOR: Record<Rarity, string> = {
  common: "var(--rarity-common)",
  rare: "var(--rarity-rare)",
  epic: "var(--rarity-epic)",
  legendary: "var(--rarity-legendary)",
  mythic: "var(--rarity-mythic)",
  secret: "var(--rarity-secret)"
};

export function DropsModal({ onClose, lang = "fr" }: Props) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (focusables.length === 1 || !dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
  }, []);

  return (
    <div className="modal-bg" onClick={onClose}>
      <div ref={dialogRef} className="card modal-box" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2>📊 {pickLang(lang, { fr: "Table des probabilités (Drops %)", en: "Drop Rates Table (%)", es: "Tabla de probabilidades (%)", pt: "Tabela de probabilidades (%)", ru: "Таблица шансов (%)", de: "Drop-Raten-Tabelle (%)" })}</h2>
          <button ref={closeBtnRef} className="btn btn-sm" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>
          {pickLang(lang, { fr: "Origines Familiales (10 spins)", en: "Family Origins (10 spins)", es: "Orígenes Familiares (10 giros)", pt: "Origens Familiares (10 giros)", ru: "Происхождение семьи (10 спинов)", de: "Familien-Herkunft (10 Spins)" })}
        </strong>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, margin: "8px 0 14px" }}>
          {(() => {
            const total = FAMILY_ORIGINS.reduce((acc, x) => acc + x.chance, 0);
            return FAMILY_ORIGINS.map((f) => {
              const fText = getFamilyText(f.id, lang, f);
              return (
              <div key={f.id} className="row" style={{ borderLeft: `3px solid ${RARITY_COLOR[f.rarity]}` }}>
                <div>
                  <strong>{fText.name}</strong>
                  <div className="muted">{fText.desc}</div>
                </div>
                <span className="tag" style={{ color: RARITY_COLOR[f.rarity] }}>
                  {f.rarity.toUpperCase()} • {((f.chance / total) * 100).toFixed(1)}%
                </span>
              </div>
              );
            });
          })()}
        </div>

        <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>
          {pickLang(lang, { fr: "Traits de départ (5 spins indépendants)", en: "Starting Traits (5 independent spins)", es: "Rasgos iniciales (5 giros)", pt: "Traços iniciais (5 giros)", ru: "Стартовые черты (5 спинов)", de: "Startmerkmale (5 unabhängige Spins)" })}
        </strong>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
          {(() => {
            const total = STARTING_TRAITS.reduce((acc, x) => acc + x.chance, 0);
            return STARTING_TRAITS.map((tr) => {
              const trText = getTraitText(tr.id, lang, tr);
              return (
              <div key={tr.id} className="row" style={{ borderLeft: `3px solid ${RARITY_COLOR[tr.rarity]}` }}>
                <div>
                  <strong>{trText.name}</strong>
                  <div className="muted">{trText.desc}</div>
                </div>
                <span className="tag" style={{ color: RARITY_COLOR[tr.rarity] }}>
                  {tr.rarity.toUpperCase()} • {((tr.chance / total) * 100).toFixed(1)}%
                </span>
              </div>
              );
            });
          })()}
        </div>
      </div>
    </div>
  );
}
