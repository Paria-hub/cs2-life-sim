import { useEffect } from "react";
import { FAMILY_ORIGINS, STARTING_TRAITS, type Rarity } from "../../data/creatorData";

interface Props {
  onClose: () => void;
}

const RARITY_COLOR: Record<Rarity, string> = {
  common: "var(--rarity-common)",
  rare: "var(--rarity-rare)",
  epic: "var(--rarity-epic)",
  legendary: "var(--rarity-legendary)",
  mythic: "var(--rarity-mythic)",
  secret: "var(--rarity-secret)"
};

export function DropsModal({ onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="card modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2>📊 Table des probabilités (Drops %)</h2>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>

        <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>Origines Familiales (10 spins)</strong>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, margin: "8px 0 14px" }}>
          {(() => {
            const total = FAMILY_ORIGINS.reduce((acc, x) => acc + x.chance, 0);
            return FAMILY_ORIGINS.map((f) => (
              <div key={f.id} className="row" style={{ borderLeft: `3px solid ${RARITY_COLOR[f.rarity]}` }}>
                <div>
                  <strong>{f.name}</strong>
                  <div className="muted">{f.desc}</div>
                </div>
                <span className="tag" style={{ color: RARITY_COLOR[f.rarity] }}>
                  {f.rarity.toUpperCase()} • {((f.chance / total) * 100).toFixed(1)}%
                </span>
              </div>
            ));
          })()}
        </div>

        <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>Traits de départ (5 spins indépendants)</strong>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
          {(() => {
            const total = STARTING_TRAITS.reduce((acc, x) => acc + x.chance, 0);
            return STARTING_TRAITS.map((tr) => (
              <div key={tr.id} className="row" style={{ borderLeft: `3px solid ${RARITY_COLOR[tr.rarity]}` }}>
                <div>
                  <strong>{tr.name}</strong>
                  <div className="muted">{tr.desc}</div>
                </div>
                <span className="tag" style={{ color: RARITY_COLOR[tr.rarity] }}>
                  {tr.rarity.toUpperCase()} • {((tr.chance / total) * 100).toFixed(1)}%
                </span>
              </div>
            ));
          })()}
        </div>
      </div>
    </div>
  );
}
