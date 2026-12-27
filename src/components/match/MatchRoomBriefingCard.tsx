import { useState } from "react";
import { ChevronDown, ChevronUp, Crosshair, Shield, Swords } from "lucide-react";
import type { MatchBriefing } from "../../engine/matchBriefingEngine";
import { pickLang } from "../../i18n/uiText";
import type { LangCode } from "../../types/game";

interface Props {
  briefing: MatchBriefing;
  lang: LangCode;
  derbyLabel?: string;
  rivalryName?: string;
}

export function MatchRoomBriefingCard({ briefing, lang, derbyLabel, rivalryName }: Props) {
  const [open, setOpen] = useState(true);
  const diffStr = briefing.eloDiff > 0 ? `+${briefing.eloDiff}` : `${briefing.eloDiff}`;
  const sideText =
    briefing.favoredSide === "CT"
      ? pickLang(lang, { fr: "Solide CT", en: "CT-favored", es: "Fuerte en CT", pt: "Forte no CT", ru: "Сильны за CT", de: "CT-stark" })
      : briefing.favoredSide === "T"
        ? pickLang(lang, { fr: "Solide T", en: "T-favored", es: "Fuerte en T", pt: "Forte no T", ru: "Сильны за T", de: "T-stark" })
        : pickLang(lang, { fr: "Équilibré", en: "Balanced", es: "Equilibrado", pt: "Equilibrado", ru: "Равный баланс", de: "Ausgeglichen" });

  const hasStakes = Boolean(derbyLabel || rivalryName);

  return (
    <div
      className="schedule-box"
      style={{
        marginBottom: 8,
        padding: "7px 10px",
        fontSize: 11.5,
        borderLeft: hasStakes ? "3px solid var(--red)" : "3px solid var(--accent)",
        minWidth: 0,
        maxWidth: "100%",
        boxSizing: "border-box"
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          width: "100%",
          background: "transparent",
          border: "none",
          color: "inherit",
          padding: 0,
          cursor: "pointer",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 6,
          fontSize: 11.5,
          fontWeight: 700,
          textAlign: "left"
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
          <Shield size={13} aria-hidden="true" />
          {pickLang(lang, {
            fr: "Briefing avant-match",
            en: "Pre-match briefing",
            es: "Informe previo",
            pt: "Briefing pré-jogo",
            ru: "Брифинг перед матчем",
            de: "Match-Briefing"
          })}
          <span className="tag" style={{ fontSize: 10, fontFamily: "var(--mono)" }}>
            {briefing.yourAvgElo} vs {briefing.oppAvgElo} ({diffStr})
          </span>
          <span className="muted" style={{ fontSize: 10.5, overflow: "hidden", textOverflow: "ellipsis", maxWidth: 160, whiteSpace: "nowrap" }}>
            {briefing.oppLabel || pickLang(lang, { fr: "Mix FACEIT", en: "FACEIT Mix", es: "Mix FACEIT", pt: "Mix FACEIT", ru: "Микс FACEIT", de: "FACEIT-Mix" })}
          </span>
        </span>
        {open ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
      </button>

      {open && (
        <div style={{ marginTop: 7, display: "flex", flexDirection: "column", gap: 6 }}>
          {hasStakes && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              {derbyLabel && (
                <span className="tag tag-gold" style={{ fontSize: 10, display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Swords size={11} aria-hidden="true" />
                  {pickLang(lang, { fr: "DERBY", en: "DERBY", es: "DERBI", pt: "DÉRBI", ru: "ДЕРБИ", de: "DERBY" })}: {derbyLabel}
                </span>
              )}
              {rivalryName && (
                <span className="tag tag-ko" style={{ fontSize: 10, display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Swords size={11} aria-hidden="true" />
                  {pickLang(lang, {
                    fr: `Rivalité : ${rivalryName} (enjeu mental)`,
                    en: `Rivalry: ${rivalryName} (mental stakes)`,
                    es: `Rivalidad: ${rivalryName} (presión mental)`,
                    pt: `Rivalidade: ${rivalryName} (pressão mental)`,
                    ru: `Принципиальный матч: ${rivalryName}`,
                    de: `Rivalität: ${rivalryName} (Mental-Einsatz)`
                  })}
                </span>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <span className="tag" style={{ fontSize: 10, fontFamily: "var(--mono)", display: "inline-flex", alignItems: "center", gap: 3 }}>
              <Shield size={10} aria-hidden="true" /> CT {briefing.ctStrengthPct}%
            </span>
            <span className="tag" style={{ fontSize: 10, fontFamily: "var(--mono)", display: "inline-flex", alignItems: "center", gap: 3 }}>
              <Crosshair size={10} aria-hidden="true" /> T {briefing.tStrengthPct}%
            </span>
            <span className="tag tag-gold" style={{ fontSize: 10 }}>{sideText}</span>
            {briefing.isTeamMatch && (
              <span className="muted" style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}>
                H2H: {briefing.h2hWins}{pickLang(lang, { fr: "V", en: "W", es: "V", pt: "V", ru: "В", de: "S" })}–{briefing.h2hLosses}{pickLang(lang, { fr: "D", en: "L", es: "D", pt: "D", ru: "П", de: "N" })}
              </span>
            )}
          </div>

          {briefing.mapIntel.length > 0 && (
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {briefing.mapIntel.map((m) => {
                const biasLabel =
                  m.bias === "Balanced"
                    ? pickLang(lang, { fr: "Équilibré", en: "Balanced", es: "Equilibrado", pt: "Equilibrado", ru: "Баланс", de: "Ausgeglichen" })
                    : m.bias;
                return (
                  <span
                    key={m.map}
                    className={`tag ${m.rec === "keep" ? "tag-ok" : m.rec === "ban" ? "tag-ko" : ""}`}
                    style={{ fontSize: 10, fontFamily: "var(--mono)" }}
                    title={`${m.map} • ${biasLabel}${m.winrate !== null ? ` • ${m.winrate}% (${m.played})` : ""}`}
                  >
                    {m.rec === "keep" ? "✓" : m.rec === "ban" ? "✕" : "•"} {m.map}
                    {m.winrate !== null ? ` ${m.winrate}%` : ""}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
