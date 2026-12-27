import type { BroadcastDeskReport } from "../../engine/broadcastDeskEngine";
import { pickLang } from "../../i18n/uiText";
import type { LangCode } from "../../types/game";

interface Props {
  desk: BroadcastDeskReport;
  usLabel: string;
  enemyLabel: string;
  lang: LangCode;
}

export function BroadcastDeskCard({ desk, usLabel, enemyLabel, lang }: Props) {
  return (
    <section
      className="schedule-box"
      role="region"
      aria-label={pickLang(lang, {
        fr: "Broadcast Desk pré-match",
        en: "Pre-match Broadcast Desk",
        es: "Broadcast Desk previo",
        pt: "Broadcast Desk pré-jogo",
        ru: "Предматчевая студия",
        de: "Pre-Match Broadcast Desk"
      })}
      style={{
        marginBottom: 8,
        padding: "8px 10px",
        borderLeft: `3px solid ${desk.tag === "major" ? "var(--gold)" : desk.tag === "derby" || desk.tag === "rivalry" ? "var(--red)" : "var(--ct)"}`
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <strong style={{ fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            📺 Broadcast Desk
          </strong>
          <span className={`tag ${desk.tag === "major" ? "tag-gold" : desk.tag === "derby" || desk.tag === "rivalry" ? "tag-ko" : ""}`} style={{ fontSize: 9.5 }}>
            {desk.tagLabel}
          </span>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 10.5, fontFamily: "var(--mono)" }}>
          <span className="tag tag-ok">
            {pickLang(lang, { fr: "Match", en: "Match", es: "Partido", pt: "Partida", ru: "Матч", de: "Match" })} {desk.winChanceMatch}%
          </span>
          <span className="tag">
            {pickLang(lang, { fr: "Map", en: "Map", es: "Mapa", pt: "Mapa", ru: "Карта", de: "Map" })} {desk.winChanceMap}%
          </span>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          gap: 8,
          alignItems: "center",
          marginBottom: 8,
          fontSize: 11.5
        }}
      >
        <div style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          <strong>{usLabel}</strong>{" "}
          <span style={{ color: "var(--gold)", fontFamily: "var(--mono)", fontWeight: 800 }}>
            {desk.oddsUs.toFixed(2)}
          </span>
        </div>
        <span className="muted" style={{ fontSize: 10, fontWeight: 700 }}>VS</span>
        <div style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "right" }}>
          <span style={{ color: "var(--text-secondary)", fontFamily: "var(--mono)", fontWeight: 700 }}>
            {desk.oddsEnemy.toFixed(2)}
          </span>{" "}
          <strong>{enemyLabel}</strong>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 8 }}>
        {desk.bars.map((b) => (
          <div key={b.id} style={{ fontSize: 10.5 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2, fontFamily: "var(--mono)" }}>
              <span style={{ color: b.us >= b.enemy ? "var(--green)" : "var(--text-secondary)", fontWeight: 700 }}>{b.us}</span>
              <span className="muted" style={{ fontFamily: "var(--font)", fontWeight: 600 }}>{b.label}</span>
              <span style={{ color: b.enemy > b.us ? "var(--red)" : "var(--text-secondary)", fontWeight: 700 }}>{b.enemy}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3 }}>
              <div className="stat-bar" style={{ height: 4, marginTop: 0, display: "flex", justifyContent: "flex-end" }}>
                <div className="stat-fill" style={{ width: `${b.us}%`, background: "var(--gold)" }} />
              </div>
              <div className="stat-bar" style={{ height: 4, marginTop: 0 }}>
                <div className="stat-fill" style={{ width: `${b.enemy}%`, background: "var(--red)" }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 11, color: "var(--text-secondary)", lineHeight: 1.35 }}>
        🎙️ <strong style={{ color: "var(--text)" }}>{desk.casterName}:</strong>{" "}
        <em>&ldquo;{desk.casterQuote}&rdquo;</em>
      </div>
    </section>
  );
}
