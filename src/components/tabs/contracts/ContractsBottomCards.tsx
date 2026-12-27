import type { LangCode } from "../../../i18n";
import { pickLang } from "../../../i18n/uiText";
import { resolveLockerDrama } from "../../../engine/coachLiveAndGearEngine";
import { canTrainStratbook, PRESET_STRATS, trainStratbookEntry } from "../../../engine/tacticsAndMediaEngine";
import { splitStars } from "../../../engine/utils";
import type { PlayerState } from "../../../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function ContractsBottomCards({ state, lang, onUpdate, notify }: Props) {
  return (
    <>
      {state.pendingLockerDrama && (
        <div className="card" style={{ borderLeft: "3px solid var(--red)" }}>
          <h3 style={{ margin: "0 0 4px" }}>🎭 {pickLang(lang, { fr: "Vestiaire", en: "Locker Room", es: "Vestuario", pt: "Vestiário", ru: "Раздевалка", de: "Kabine" })} — {state.pendingLockerDrama.title}</h3>
          <div className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>{state.pendingLockerDrama.desc}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {state.pendingLockerDrama.choices.map((ch, idx) => (
              <button
                key={idx}
                className="btn btn-sm btn-primary"
                onClick={() => {
                  onUpdate(resolveLockerDrama(state, idx), `🎭 ${ch.label}`);
                  notify(pickLang(lang, { fr: "Décision de vestiaire appliquée !", en: "Locker decision applied!", es: "¡Decisión aplicada!", pt: "Decisão aplicada!", ru: "Решение принято!", de: "Entscheidung angewandt!" }));
                }}
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stratbook Tactique */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>📘 {pickLang(lang, { fr: `Stratbook Tactique (${(state.stratbook ?? []).length}/4)`, en: `Tactical Stratbook (${(state.stratbook ?? []).length}/4)`, es: `Stratbook Táctico (${(state.stratbook ?? []).length}/4)`, pt: `Stratbook Tático (${(state.stratbook ?? []).length}/4)`, ru: `Тактический стратбук (${(state.stratbook ?? []).length}/4)`, de: `Taktik-Stratbook (${(state.stratbook ?? []).length}/4)` })}</h3>
          <span className="muted" style={{ fontSize: 12 }}>{pickLang(lang, { fr: "Bonus en Major & Structure", en: "Major & Org Bonus", es: "Bono Major y Club", pt: "Bônus Major e Org", ru: "Бонус для Major и клуба", de: "Major- & Org-Bonus" })}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 8 }}>
          {PRESET_STRATS.map((st) => {
            const cur = (state.stratbook ?? []).find((x) => x.id === st.id);
            const lvl = cur?.level ?? 0;
            return (
              <div key={st.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                  <strong>{st.name}</strong>
                  <span className="tag tag-gold">Lvl {lvl}/5</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>{st.map}</div>
                <button
                  className="btn btn-sm"
                  disabled={!canTrainStratbook(state).ok || state.ap < 1 || state.stats.energy < 10 || lvl >= 5}
                  title={!canTrainStratbook(state).ok ? canTrainStratbook(state).reason : undefined}
                  onClick={() => {
                    const res = trainStratbookEntry(state, st.id);
                    if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                    onUpdate(res.next, `📘 Strat ${st.name} (Lvl ${lvl + 1}/5)`);
                  }}
                >
                  {lvl >= 5 ? "✓ Max" : pickLang(lang, { fr: "Travailler (-1 AP)", en: "Study (-1 AP)", es: "Estudiar (-1 AP)", pt: "Estudar (-1 AP)", ru: "Изучить (-1 AP)", de: "Üben (-1 AP)" })}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Aperçu DMs de Rivalité */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>🔥 {pickLang(lang, { fr: "DMs de Rivalité", en: "Rivalry DMs", es: "DMs de Rivalidad", pt: "DMs de Rivalidade", ru: "Личные сообщения (Райвалы)", de: "Rivalitäts-DMs" })}</h3>
          <span className="tag">{state.rivalDMs.length}</span>
        </div>
        {state.rivalDMs.length === 0 ? (
          <div className="muted">{pickLang(lang, { fr: "Aucun DM de rivalité pour le moment. Signe dans une équipe pour déclencher des réactions !", en: "No rivalry DMs yet. Sign with a team to trigger reactions!", es: "Sin DMs de rivalidad aún.", pt: "Sem DMs de rivalidade ainda.", ru: "Сообщений от соперников пока нет.", de: "Noch keine Rivalitäts-DMs." })}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {state.rivalDMs.slice(0, 5).map((dm) => (
              <div
                key={dm.id}
                className="schedule-box"
                style={{
                  marginBottom: 0,
                  borderLeftColor: dm.resolved ? "var(--muted, #64748b)" : "var(--red, #ef4444)",
                  opacity: dm.resolved ? 0.72 : 1
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                  <strong>
                    {dm.name} <span className="muted">({dm.teamName})</span>
                  </strong>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span className="tag tag-gold">
                      {(() => {
                        const sp = splitStars(dm.stars);
                        return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                      })()}
                    </span>
                    <span className={`tag ${dm.resolved ? "tag-ok" : "tag-ko"}`}>
                      {dm.resolved
                        ? pickLang(lang, { fr: "Traité", en: "Resolved", es: "Resuelto", pt: "Resolvido", ru: "Решено", de: "Erledigt" })
                        : pickLang(lang, { fr: "Nouveau", en: "New", es: "Nuevo", pt: "Novo", ru: "Новое", de: "Neu" })}
                    </span>
                  </div>
                </div>
                <div className="muted" style={{ marginTop: 4 }}>« {dm.text} »</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
