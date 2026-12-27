import { ORGANIZER_BADGE, type CalendarEventDef } from "../../../data/eventCalendar";
import { pickLang } from "../../../i18n/uiText";
import type { LangCode } from "../../../types/game";

interface Props {
  year: number;
  events: ReadonlyArray<CalendarEventDef>;
  monthShort: readonly string[];
  lang: LangCode;
  onClose: () => void;
}

export function HltvCalendarModal({ year, events, monthShort, lang, onClose }: Props) {
  const dayUnit = pickLang(lang, { fr: "j", en: "d", es: "d", pt: "d", ru: "д", de: "T" });
  return (
    <div
      className="modal-bg"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${pickLang(lang, { fr: "Calendrier HLTV", en: "HLTV Calendar", es: "Calendario HLTV", pt: "Calendário HLTV", ru: "Календарь HLTV", de: "HLTV-Kalender" })} ${year}`}
    >
      <div className="card modal-box" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0 }}>
              📅{" "}
              {pickLang(lang, {
                fr: "Calendrier HLTV",
                en: "HLTV Calendar",
                es: "Calendario HLTV",
                pt: "Calendário HLTV",
                ru: "Календарь HLTV",
                de: "HLTV-Kalender"
              })}{" "}
              {year}
            </h2>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, {
                fr: "Tournois adaptés à l'ère courante.",
                en: "Tournaments adapted to the selected era.",
                es: "Torneos adaptados a la era seleccionada.",
                pt: "Torneios adaptados à era selecionada.",
                ru: "Турниры выбранной эпохи.",
                de: "Turniere passend zur gewählten Ära."
              })}
            </div>
          </div>
          <button
            className="btn btn-sm"
            onClick={onClose}
            aria-label={pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}
          >
            ✕
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 420, overflowY: "auto" }}>
          {events.map((ev) => {
            const badge = ORGANIZER_BADGE[ev.organizer];
            return (
              <div key={ev.id} className="row" style={{ padding: "8px 10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 4,
                      background: badge.bg,
                      color: badge.fg,
                      fontFamily: "var(--mono)",
                      fontSize: 9,
                      fontWeight: 900,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0
                    }}
                  >
                    {badge.short}
                  </span>
                  <div>
                    <strong style={{ fontSize: 13 }}>{ev.name}</strong>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {ev.day} {monthShort[ev.month]} {year} • {ev.durationDays} {dayUnit}
                    </div>
                  </div>
                </div>
                <span className={`tag ${ev.category === "major" ? "tag-gold" : ev.category === "awards" ? "tag-ok" : ""}`}>
                  {ev.category.toUpperCase()}
                </span>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <button className="btn btn-primary btn-sm" onClick={onClose}>
            {pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}
          </button>
        </div>
      </div>
    </div>
  );
}
