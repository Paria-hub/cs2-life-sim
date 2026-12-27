import { getBanTypeLabel, getProBanStatus, type BannedProDef } from "../../../data/bannedPros";
import { pickLang } from "../../../i18n/uiText";
import type { LangCode } from "../../../types/game";
import { ProPortrait } from "../../ProPortrait";
import { TeamLogo } from "../../TeamLogo";

interface Props {
  year: number;
  month: number;
  archivedBans: BannedProDef[];
  lang: LangCode;
}

export function HltvArchivedBansCard({ year, month, archivedBans, lang }: Props) {
  if (archivedBans.length === 0) return null;
  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
        <div>
          <h3 style={{ margin: 0 }}>🚨 {pickLang(lang, { fr: `Archives des Bans & Scandales (≤ ${year})`, en: `Bans & Scandals Archive (≤ ${year})`, es: `Archivo de Bans y Escándalos (≤ ${year})`, pt: `Arquivo de Bans e Escândalos (≤ ${year})`, ru: `Архив банов и скандалов (≤ ${year})`, de: `Bann- & Skandal-Archiv (≤ ${year})` })}</h3>
          <div className="muted" style={{ fontSize: 12 }}>{pickLang(lang, { fr: "Sanctions historiques VAC, Match-Fixing, LAN Cheat & Coach Bug (zéro spoiler avant la date du ban).", en: "Historical VAC, match-fixing, LAN cheat & coach bug sanctions (zero spoilers).", es: "Sanciones históricas (sin spoilers).", pt: "Sanções históricas (sem spoilers).", ru: "Исторические санкции (без спойлеров).", de: "Historische Sperren (ohne Spoiler)." })}</div>
        </div>
        <span className="tag tag-ko">
          {archivedBans.length} {pickLang(lang, { fr: "sanctions", en: "sanctions", es: "sanciones", pt: "sanções", ru: "санкций", de: "Sperren" })}
        </span>
      </div>
      <div className="grid-auto">
        {archivedBans.map((bp) => {
          const status = getProBanStatus(bp, year, month);
          const isRehab = status === "rehabilitated";
          return (
            <div
              key={bp.id}
              className="schedule-box"
              style={{ marginBottom: 0, display: "flex", gap: 10, alignItems: "flex-start" }}
            >
              <ProPortrait name={bp.name} flag={bp.flag} rating={1.0} size={42} teamName={bp.team} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                  <strong>{bp.flag} {bp.name}</strong>
                  <span className="tag tag-ko" style={{ fontSize: 9.5 }}>{getBanTypeLabel(bp.banType)}</span>
                  <span className={`tag ${isRehab ? "tag-ok" : "tag-gold"}`} style={{ fontSize: 9.5 }}>
                    {status === "scandal_now" ? "BREAKING" : isRehab ? pickLang(lang, { fr: "ÉLIGIBLE", en: "ELIGIBLE", es: "ELEGIBLE", pt: "ELEGÍVEL", ru: "ДОПУЩЕН", de: "FREIGEGEBEN" }) : pickLang(lang, { fr: "BANNI", en: "BANNED", es: "BANEADO", pt: "BANIDO", ru: "БАН", de: "GESPERRT" })}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 2, fontSize: 11.5 }}>
                  <TeamLogo teamName={bp.team} size={14} year={bp.banYear} />
                  <span className="muted">{bp.team} • {bp.banMonth + 1}/{bp.banYear} • {bp.duration}</span>
                </div>
                <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>{bp.summary}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
