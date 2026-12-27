import { pickLang } from "../../../i18n/uiText";
import {
  FANTASY_BUDGET,
  getFantasyMarket,
  resolveFantasyLeague,
  submitFantasyRoster,
  type FantasyProOption
} from "../../../engine/fantasyEngine";
import { broadcastDeskMatch, joinCasterDesk } from "../../../engine/marketAndDeskEngine";
import { formatMoney } from "../../../engine/utils";
import type { LangCode, PlayerState } from "../../../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function HltvFantasyAndDeskCard({ state, lang, onUpdate, notify }: Props) {
  return (
    <>
      {/* HLTV Fantasy League */}
      <div className="card" style={{ marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>🏅 {pickLang(lang, { fr: "HLTV Fantasy League (Budget 1 000 000 $)", en: "HLTV Fantasy League ($1,000,000 Budget)", es: "HLTV Fantasy League ($1,000,000)", pt: "HLTV Fantasy League ($1,000,000)", ru: "HLTV Fantasy League ($1,000,000)", de: "HLTV Fantasy League ($1,000,000)" })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: `Auto-draft 5 pros de l'ère ${state.year} et joue le classement Fantasy du mois.`, en: `Auto-draft 5 ${state.year} era pros and compete on the monthly Fantasy ladder.`, es: `Auto-draft de 5 pros de ${state.year}.`, pt: `Auto-draft de 5 pros de ${state.year}.`, ru: `Автодрафт 5 про-игроков ${state.year}.`, de: `Auto-Draft von 5 Profis (${state.year}).` })}
            </div>
          </div>
          {!state.fantasyTeam || state.fantasyTeam.eventKey !== `${state.year}-${String(state.month + 1).padStart(2, "0")}` ? (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const market = getFantasyMarket(state).sort((a, b) => a.cost - b.cost);
                const pick: FantasyProOption[] = [];
                let budget = FANTASY_BUDGET;
                for (const p of market) {
                  if (pick.length < 5 && p.cost <= budget) {
                    pick.push(p);
                    budget -= p.cost;
                  }
                }
                const res = submitFantasyRoster(state, pick, pick[0]?.name ?? "");
                if (!res.ok) { notify(res.reason ?? "Error"); return; }
                onUpdate(res.next, pickLang(lang, { fr: "🏅 Équipe HLTV Fantasy validée !", en: "🏅 HLTV Fantasy roster locked!", es: "🏅 ¡Equipo HLTV Fantasy confirmado!", pt: "🏅 Time HLTV Fantasy confirmado!", ru: "🏅 Состав HLTV Fantasy сохранён!", de: "🏅 HLTV-Fantasy-Roster bestätigt!" }));
                notify(pickLang(lang, { fr: "Roster Fantasy drafté !", en: "Fantasy roster drafted!", es: "¡Roster Fantasy drafteado!", pt: "Roster Fantasy montado!", ru: "Фэнтези-состав собран!", de: "Fantasy-Roster gedraftet!" }));
              }}
            >
              ⚡ Auto-Draft 5 Pros
            </button>
          ) : !state.fantasyTeam.resolved ? (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const res = resolveFantasyLeague(state);
                if (!res.ok) { notify(res.reason ?? "Error"); return; }
                onUpdate(res.next, `🏅 HLTV Fantasy: ${res.score} pts (+${formatMoney(res.prize, lang)})`);
                notify(`Fantasy: ${res.score} pts (+${formatMoney(res.prize, lang)})`);
              }}
            >
              ▶ {pickLang(lang, { fr: "Simuler Score Fantasy", en: "Sim Fantasy Score", es: "Simular Fantasy", pt: "Simular Fantasy", ru: "Сим. Fantasy", de: "Fantasy simulieren" })}
            </button>
          ) : (
            <span className="tag tag-gold">✓ {state.fantasyTeam.score ?? 0} pts</span>
          )}
        </div>
        {state.fantasyTeam && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {state.fantasyTeam.players.map((p) => (
              <span key={p.name} className="tag">
                {p.name === state.fantasyTeam?.captainName ? "👑 " : ""}{p.name} ({p.team})
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Desk Analyste / Caster HLTV */}
      <div className="card" style={{ marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>🎙️ {pickLang(lang, { fr: "Desk Analyste / Caster HLTV", en: "HLTV Analyst / Caster Desk", es: "Mesa Analista / Caster HLTV", pt: "Bancada Analista / Caster HLTV", ru: "Студия аналитики / Кастер HLTV", de: "HLTV Analysten- / Caster-Desk" })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Reconversion médias (26+ ans, 1 Major ou 15k fans) • jusqu'à 3 broadcasts/mois.", en: "Media career (26+ y/o, 1 Major or 15k fans) • up to 3 broadcasts/mo.", es: "Carrera en medios (26+ años, 1 Major o 15k fans) • hasta 3/mes.", pt: "Carreira de mídia (26+ anos, 1 Major ou 15k fans) • até 3/mês.", ru: "Медиа-карьера (26+ лет, 1 Major или 15k фан.) • до 3/мес.", de: "Medienkarriere (26+ J., 1 Major oder 15k Fans) • bis 3/Monat." })}
            </div>
          </div>
          {!state.casterDesk?.active ? (() => {
            const deskOk = state.age >= 26 || state.majorsWon >= 1 || state.fans >= 15000;
            return (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  className="btn btn-sm"
                  disabled={!deskOk}
                  onClick={() => {
                    const res = joinCasterDesk(state, "Analyst", lang);
                    if (!res.ok) { notify(res.reason ?? "Error"); return; }
                    onUpdate(res.next, pickLang(lang, { fr: "🎙️ Tu as rejoint le Desk HLTV en tant qu'Analyste !", en: "🎙️ Joined HLTV Desk as Analyst!", es: "🎙️ ¡Te uniste a HLTV Desk como Analista!", pt: "🎙️ Entrou na HLTV Desk como Analista!", ru: "🎙️ Ты стал аналитиком HLTV!", de: "🎙️ Als Analyst dem HLTV-Desk beigetreten!" }));
                  }}
                >
                  {deskOk ? "" : "🔒 "}{pickLang(lang, { fr: "Rejoindre Analyste", en: "Join as Analyst", es: "Unirse Analista", pt: "Entrar Analista", ru: "Аналитик", de: "Als Analyst beitreten" })}
                </button>
                <button
                  className={`btn btn-sm ${deskOk ? "btn-primary" : ""}`}
                  disabled={!deskOk}
                  onClick={() => {
                    const res = joinCasterDesk(state, "Caster", lang);
                    if (!res.ok) { notify(res.reason ?? "Error"); return; }
                    onUpdate(res.next, pickLang(lang, { fr: "🎙️ Tu as rejoint le Desk HLTV en tant que Caster !", en: "🎙️ Joined HLTV Desk as Caster!", es: "🎙️ ¡Te uniste a HLTV Desk como Caster!", pt: "🎙️ Entrou na HLTV Desk como Caster!", ru: "🎙️ Ты стал кастером HLTV!", de: "🎙️ Als Caster dem HLTV-Desk beigetreten!" }));
                  }}
                >
                  {deskOk ? "" : "🔒 "}{pickLang(lang, { fr: "Rejoindre Caster", en: "Join as Caster", es: "Unirse Caster", pt: "Entrar Caster", ru: "Кастер", de: "Als Caster beitreten" })}
                </button>
              </div>
            );
          })() : (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const res = broadcastDeskMatch(state, lang);
                if (!res.ok) { notify(res.reason ?? "Error"); return; }
                const roleLabel = state.casterDesk?.role === "Analyst"
                  ? pickLang(lang, { fr: "Analyste", en: "Analyst", es: "Analista", pt: "Analista", ru: "Аналитик", de: "Analyst" })
                  : pickLang(lang, { fr: "Caster", en: "Caster", es: "Caster", pt: "Caster", ru: "Кастер", de: "Caster" });
                onUpdate(res.next, pickLang(lang, {
                  fr: `🎙️ Émission ${roleLabel} (+${formatMoney(res.cash, lang)})`,
                  en: `🎙️ ${roleLabel} broadcast (+${formatMoney(res.cash, lang)})`,
                  es: `🎙️ Emisión ${roleLabel} (+${formatMoney(res.cash, lang)})`,
                  pt: `🎙️ Transmissão ${roleLabel} (+${formatMoney(res.cash, lang)})`,
                  ru: `🎙️ Эфир (${roleLabel}) (+${formatMoney(res.cash, lang)})`,
                  de: `🎙️ ${roleLabel}-Übertragung (+${formatMoney(res.cash, lang)})`
                }));
                notify(`+${formatMoney(res.cash, lang)} (${roleLabel})`);
              }}
            >
              🎙️ {pickLang(lang, { fr: "Commenter Match (-1 AP)", en: "Cast Match (-1 AP)", es: "Comentar Partido (-1 AP)", pt: "Comentar Jogo (-1 AP)", ru: "Комментировать (-1 AP)", de: "Match casten (-1 AP)" })} ({state.casterDesk.monthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}` ? state.casterDesk.broadcastsMonth : 0}/3)
            </button>
          )}
        </div>
      </div>
    </>
  );
}
