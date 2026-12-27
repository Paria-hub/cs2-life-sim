import { useEffect } from "react";
import { buildAnnualSeasonSnapshot } from "../../engine/mercatoEngine";
import { buildSeasonSummary } from "../../engine/hardcoreAndPrEngine";
import { formatMoney } from "../../engine/utils";
import { pickLang } from "../../i18n/uiText";
import { CareerChartSvg } from "../CareerChartSvg";
import type { LangCode, MatchRecord, PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onClose: () => void;
}

export function getSeasonBestWorstMatches(recentMatches: MatchRecord[] | undefined): {
  best: MatchRecord | null;
  worst: MatchRecord | null;
} {
  const list = recentMatches ?? [];
  if (list.length === 0) return { best: null, worst: null };
  let best = list[0]!;
  let worst = list[0]!;
  for (const m of list) {
    if (m.rating > best.rating) best = m;
    if (m.rating < worst.rating) worst = m;
  }
  return { best, worst };
}

export function SeasonSummaryModal({ state, lang, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const summary = buildSeasonSummary(state);
  const snap = buildAnnualSeasonSnapshot(state);
  const { best, worst } = getSeasonBestWorstMatches(state.recentMatches);

  return (
    <div className="modal-bg" onClick={onClose} role="dialog" aria-modal="true" aria-label={pickLang(lang, { fr: `Bilan de Saison ${summary.year}`, en: `Season ${summary.year} Summary`, es: `Resumen Temporada ${summary.year}`, pt: `Resumo Temporada ${summary.year}`, ru: `Итоги сезона ${summary.year}`, de: `Saisonbilanz ${summary.year}` })}>
      <div className="card modal-box" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0 }}>
              📊 {pickLang(lang, { fr: `Bilan de Saison ${summary.year}`, en: `Season ${summary.year} Summary`, es: `Resumen Temporada ${summary.year}`, pt: `Resumo Temporada ${summary.year}`, ru: `Итоги сезона ${summary.year}`, de: `Saisonbilanz ${summary.year}` })}
            </h2>
            <div className="muted" style={{ fontSize: 12 }}>
              {state.name} • {state.contract?.teamName ?? state.ownTeam?.name ?? pickLang(lang, { fr: "Agent Libre", en: "Free Agent", es: "Agente Libre", pt: "Agente Livre", ru: "Свободный агент", de: "Free Agent" })}
            </div>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label={pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}>✕</button>
        </div>

        <div className="grid-3" style={{ gap: 8, marginBottom: 12 }}>
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 10.5 }}>ELO</div>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 17 }}>{summary.elo}</strong>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 10.5 }}>{pickLang(lang, { fr: "Rating", en: "Rating", es: "Rating", pt: "Rating", ru: "Рейтинг", de: "Rating" })}</div>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 17, color: "var(--accent)" }}>{summary.rating}</strong>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 10.5 }}>{pickLang(lang, { fr: "Winrate", en: "Winrate", es: "Victorias", pt: "Vitórias", ru: "Винрейт", de: "Siegquote" })}</div>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 17 }}>{snap.winratePct}%</strong>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 10.5 }}>{pickLang(lang, { fr: "Trophées", en: "Trophies", es: "Trofeos", pt: "Troféus", ru: "Трофеи", de: "Trophäen" })}</div>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 14 }}>{summary.majorsWon}M · {snap.sTierWins}S · {summary.mvps} MVP</strong>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 10.5 }}>{pickLang(lang, { fr: "Salaire / Cap", en: "Salary / Cap", es: "Sal. / Cap", pt: "Sal. / Cap", ru: "ЗП / Кэп", de: "Geh. / Cap" })}</div>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 14 }}>{snap.capPct}%</strong>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 10.5 }}>{pickLang(lang, { fr: "Gains", en: "Earned", es: "Ganancias", pt: "Ganhos", ru: "Доход", de: "Verdient" })}</div>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 14, color: "var(--green)" }}>{formatMoney(summary.totalEarned, lang)}</strong>
          </div>
        </div>

        {(state.eloHistory ?? []).length >= 2 ? (
          <CareerChartSvg
            points={state.eloHistory ?? []}
            lang={lang}
            label={pickLang(lang, { fr: "Évolution Elo & Rating", en: "Elo & Rating Progression", es: "Evolución Elo y Rating", pt: "Evolução Elo e Rating", ru: "Динамика Elo и Рейтинга", de: "Elo- & Rating-Verlauf" })}
          />
        ) : (
          <div className="schedule-box muted" style={{ marginBottom: 12, fontSize: 12 }}>
            {pickLang(lang, {
              fr: "Avance d'au moins 2 mois pour débloquer la courbe interactive Elo / Rating.",
              en: "Advance at least 2 months to unlock the interactive Elo / Rating curve.",
              es: "Avanza al menos 2 meses para ver la curva interactiva Elo / Rating.",
              pt: "Avança pelo menos 2 meses para desbloquear a curva interativa Elo / Rating.",
              ru: "Пройди минимум 2 месяца, чтобы открыть график Elo и Рейтинга.",
              de: "Spiele mindestens 2 Monate, um die interaktive Elo-/Rating-Kurve freizuschalten."
            })}
          </div>
        )}

        <div className="grid-2" style={{ gap: 8 }}>
          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--green)" }}>
            <div className="muted" style={{ fontSize: 10.5, marginBottom: 2 }}>
              🔥 {pickLang(lang, { fr: "Meilleur match récent", en: "Best recent match", es: "Mejor partido reciente", pt: "Melhor jogo recente", ru: "Лучший недавний матч", de: "Bestes letztes Match" })}
            </div>
            {best ? (
              <div style={{ fontSize: 12.5, fontFamily: "var(--mono)" }}>
                <strong>{best.map}</strong> ({best.score}) • <span style={{ color: "var(--green)" }}>{best.rating.toFixed(2)} R</span>
              </div>
            ) : <span className="muted" style={{ fontSize: 12 }}>—</span>}
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--red)" }}>
            <div className="muted" style={{ fontSize: 10.5, marginBottom: 2 }}>
              🥶 {pickLang(lang, { fr: "Pire match récent", en: "Worst recent match", es: "Peor partido reciente", pt: "Pior jogo recente", ru: "Худший недавний матч", de: "Schlechtestes letztes Match" })}
            </div>
            {worst ? (
              <div style={{ fontSize: 12.5, fontFamily: "var(--mono)" }}>
                <strong>{worst.map}</strong> ({worst.score}) • <span style={{ color: "var(--red)" }}>{worst.rating.toFixed(2)} R</span>
              </div>
            ) : <span className="muted" style={{ fontSize: 12 }}>—</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
