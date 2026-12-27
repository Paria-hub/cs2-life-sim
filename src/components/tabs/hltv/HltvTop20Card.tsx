import { pickLang } from "../../../i18n/uiText";
import type { HltvTop20Entry } from "../../../engine/signatureAndAwardsEngine";
import type { LangCode } from "../../../types/game";

interface Props {
  year: number;
  currentYear: number;
  startYear: number;
  effectiveTop20Year: number;
  playerRank: number | null;
  deltaToTop1: number;
  entries: ReadonlyArray<HltvTop20Entry>;
  lang: LangCode;
  onSelectYear: (yr: number) => void;
}

export function HltvTop20Card({
  year,
  currentYear,
  startYear,
  effectiveTop20Year,
  playerRank,
  deltaToTop1,
  entries,
  lang,
  onSelectYear
}: Props) {
  const youBadge = pickLang(lang, { fr: "TOI", en: "YOU", es: "TÚ", pt: "VC", ru: "ВЫ", de: "DU" });
  return (
    <div className="card" style={{ padding: "12px 16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <div>
          <h3 style={{ margin: 0 }}>🏆 HLTV Top 20 Players of the Year ({year})</h3>
          <div className="muted" style={{ fontSize: 11.5 }}>
            {pickLang(lang, {
              fr: "Classement #1–#20 borné à l'ère (historique + Newgens)",
              en: "#1–#20 era-bounded ranking (historical + Newgens)",
              es: "Ranking #1–#20 de la era (histórico + Newgens)",
              pt: "Ranking #1–#20 da era (histórico + Newgens)",
              ru: "Рейтинг #1–#20 по эпохе (история + Ньюгены)",
              de: "Ära-gebundenes #1–#20 Ranking (historisch + Newgens)"
            })}
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span className={`tag ${playerRank ? "tag-gold" : ""}`}>
            {playerRank
              ? `${pickLang(lang, { fr: "Ton rang", en: "Your rank", es: "Tu rango", pt: "Teu rank", ru: "Твой ранг", de: "Dein Rang" })}: #${playerRank}`
              : pickLang(lang, { fr: "Hors Top 20", en: "Outside Top 20", es: "Fuera del Top 20", pt: "Fora do Top 20", ru: "Вне Топ-20", de: "Außerhalb Top 20" })}
          </span>
          <span
            className="tag"
            style={{ fontFamily: "var(--mono)" }}
            title={pickLang(lang, { fr: "Écart de Rating vs #1 mondial", en: "Rating gap vs world #1", es: "Diferencia de Rating vs #1", pt: "Diferença de Rating vs #1", ru: "Отрыв рейтинга от #1", de: "Rating-Abstand zu #1" })}
          >
            {pickLang(lang, { fr: "Δ vs #1 :", en: "Δ vs #1:", es: "Δ vs #1:", pt: "Δ vs #1:", ru: "Δ к #1:", de: "Δ zu #1:" })}{" "}
            {deltaToTop1 > 0 ? `+${deltaToTop1.toFixed(2)}` : deltaToTop1.toFixed(2)}
          </span>
          <div style={{ display: "inline-flex", gap: 4 }}>
            {(currentYear > startYear ? [currentYear, currentYear - 1] : [currentYear]).map((yr) => (
              <button
                key={yr}
                type="button"
                className={`btn btn-sm ${effectiveTop20Year === yr ? "btn-primary" : ""}`}
                onClick={() => onSelectYear(yr)}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 300, overflowY: "auto", paddingRight: 2 }}>
        {entries.map((entry) => (
          <div
            key={`${year}-${entry.rank}-${entry.name}`}
            className="row"
            style={{
              padding: "6px 10px",
              background: entry.isPlayer ? "var(--accent-soft)" : undefined,
              borderColor: entry.isPlayer ? "var(--gold)" : entry.rank <= 3 ? "rgba(250, 204, 21, 0.28)" : "var(--border)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: "1 1 190px" }}>
              <span
                style={{
                  width: 28,
                  fontFamily: "var(--mono)",
                  fontWeight: 900,
                  fontSize: 12,
                  color: entry.rank === 1 ? "var(--gold)" : entry.rank <= 5 ? "var(--accent)" : "var(--muted)",
                  flexShrink: 0
                }}
              >
                #{entry.rank}
              </span>
              <span style={{ fontWeight: entry.isPlayer ? 800 : 700, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {entry.flag} {entry.name}
              </span>
              {entry.isPlayer && <span className="tag tag-gold" style={{ fontSize: 9.5 }}>{youBadge}</span>}
              <span className="muted" style={{ fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {entry.team}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap", fontFamily: "var(--mono)", fontSize: 10.5 }}>
              <span className={`tag ${entry.rating >= 1.2 ? "tag-gold" : ""}`}>R {entry.rating.toFixed(2)}</span>
              <span className="tag">{entry.mvps} MVP</span>
              <span className="tag">{entry.evps} EVP</span>
              <span className="tag">{entry.bigEvents} BE</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
