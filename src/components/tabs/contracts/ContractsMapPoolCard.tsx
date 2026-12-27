import { getActiveMapPoolForDate } from "../../../data/mapPoolsByEra";
import { runTeamMapScrim } from "../../../engine/grandSlamAndCareerProEngine";
import { clamp } from "../../../engine/utils";
import type { LangCode } from "../../../i18n";
import { pickLang } from "../../../i18n/uiText";
import type { PlayerState } from "../../../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function ContractsMapPoolCard({ state, lang, onUpdate, notify }: Props) {
  const activeMaps = getActiveMapPoolForDate(state.year, state.month);
  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        <div>
          <h3 style={{ margin: 0 }}>
            🗺️ {pickLang(lang, { fr: `Map Pool Active Duty (${activeMaps.length} maps)`, en: `Active Duty Map Pool (${activeMaps.length} maps)`, es: `Map Pool Active Duty (${activeMaps.length} mapas)`, pt: `Map Pool Active Duty (${activeMaps.length} mapas)`, ru: `Мап-пул Active Duty (${activeMaps.length} карт)`, de: `Active Duty Map-Pool (${activeMaps.length} Maps)` })}
          </h3>
          <div className="muted">
            {pickLang(lang, {
              fr: "Entraîne les maps officielles de l'ère (-8 ⚡) pour monter leur maîtrise et impressionner les recruteurs",
              en: "Practice official era maps (-8 ⚡) to boost mastery and impress scouts",
              es: "Entrena los mapas oficiales de la era (-8 ⚡) para subir maestría",
              pt: "Treine os mapas oficiais da era (-8 ⚡) para subir maestria",
              ru: "Тренируйте актуальные карты эпохи (-8 ⚡), чтобы поднять мастерство",
              de: "Trainiere offizielle Ära-Maps (-8 ⚡) für bessere Beherrschung"
            })}
          </div>
        </div>
        <span className="tag">{activeMaps.length} maps</span>
      </div>
      <div className="grid-3">
        {activeMaps.map((m) => {
          const mastery = state.mapPool?.[m] ?? 42;
          const barColor = mastery >= 75 ? "var(--green)" : mastery >= 55 ? "var(--accent)" : "var(--ct)";
          return (
            <div key={m} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: barColor }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{m}</strong>
                <span className={`tag ${mastery >= 75 ? "tag-ok" : ""}`}>{mastery}%</span>
              </div>
              <div className="stat-bar" style={{ margin: "6px 0 8px" }}>
                <div className="stat-fill" style={{ width: `${mastery}%`, background: barColor }} />
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  className="btn btn-sm"
                  disabled={state.ap < 1 || state.stats.energy < 8 || mastery >= 100}
                  onClick={() => {
                    const nextMastery = clamp(mastery + 8);
                    onUpdate(
                      {
                        ...state,
                        ap: state.ap - 1,
                        mapPool: { ...(state.mapPool ?? {}), [m]: nextMastery },
                        stats: { ...state.stats, energy: clamp(state.stats.energy - 8), sense: clamp(state.stats.sense + 1) }
                      },
                      pickLang(lang, {
                        fr: `🗺️ Session théorie ${m} (${mastery}% → ${nextMastery}%, -1 AP)`,
                        en: `🗺️ Theory session ${m} (${mastery}% → ${nextMastery}%, -1 AP)`,
                        es: `🗺️ Sesión teórica ${m} (${mastery}% → ${nextMastery}%, -1 AP)`,
                        pt: `🗺️ Sessão teórica ${m} (${mastery}% → ${nextMastery}%, -1 AP)`,
                        ru: `🗺️ Теория ${m} (${mastery}% → ${nextMastery}%, -1 AP)`,
                        de: `🗺️ Theoriesession ${m} (${mastery}% → ${nextMastery}%, -1 AP)`
                      })
                    );
                    notify(`${m}: ${nextMastery}% (+1 Sense)!`);
                  }}
                >
                  {mastery >= 100
                    ? pickLang(lang, { fr: "✓ Maîtrisée", en: "✓ Mastered", es: "✓ Dominada", pt: "✓ Dominada", ru: "✓ Освоено", de: "✓ Gemeistert" })
                    : pickLang(lang, { fr: "Pratiquer (-1 AP, -8 ⚡)", en: "Practice (-1 AP, -8 ⚡)", es: "Practicar (-1 AP, -8 ⚡)", pt: "Treinar (-1 AP, -8 ⚡)", ru: "Практика (-1 AP, -8 ⚡)", de: "Üben (-1 AP, -8 ⚡)" })}
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={(!state.contract && !state.academy && !state.ownTeam) || state.ap < 1 || state.stats.energy < 10 || mastery >= 100}
                  title={!state.contract && !state.academy && !state.ownTeam ? pickLang(lang, { fr: "Équipe requise", en: "Team required", es: "Equipo requerido", pt: "Time necessário", ru: "Нужна команда", de: "Team nötig" }) : undefined}
                  onClick={() => {
                    const res = runTeamMapScrim(state, m, lang);
                    if (!res.ok) { notify(res.msg); return; }
                    onUpdate(res.next, res.msg);
                    notify(res.msg);
                  }}
                >
                  🎯 {pickLang(lang, { fr: "Scrim Map (+10%)", en: "Map Scrim (+10%)", es: "Scrim Mapa (+10%)", pt: "Scrim Mapa (+10%)", ru: "Скрим (+10%)", de: "Map-Scrim (+10%)" })}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
