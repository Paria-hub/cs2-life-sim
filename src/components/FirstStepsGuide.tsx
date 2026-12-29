import { useState } from "react";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";

const DISMISS_KEY = "cs2_life_sim_hide_guide_v1";

interface FirstStepsGuideProps {
  state: PlayerState;
  lang: LangCode;
  onPlayFaceit: () => void;
  onNextMonth: () => void;
  canNextMonth: boolean;
}

export function FirstStepsGuide({
  state,
  lang,
  onPlayFaceit,
  onNextMonth,
  canNextMonth
}: FirstStepsGuideProps) {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (dismissed || state.ended || state.matchesPlayed >= 3) return null;

  const needMorning = state.workedToday < 1 && !state.contract;
  const needMatch = state.matchesPlayed < 1 && state.ap > 0 && state.stats.energy >= 16;

  const stepNum = needMorning ? 1 : needMatch ? 2 : canNextMonth ? 3 : 2;
  const stepTitle = needMorning
    ? pickLang(lang, {
        fr: "1/3 — Commence ta journée",
        en: "1/3 — Start your day",
        es: "1/3 — Empieza tu día",
        pt: "1/3 — Comece seu dia",
        ru: "1/3 — Начни день",
        de: "1/3 — Starte deinen Tag"
      })
    : needMatch
      ? pickLang(lang, {
          fr: "2/3 — Joue ton premier match FACEIT",
          en: "2/3 — Play your first FACEIT match",
          es: "2/3 — Juega tu primer partido FACEIT",
          pt: "2/3 — Jogue sua primeira partida FACEIT",
          ru: "2/3 — Сыграй первый матч FACEIT",
          de: "2/3 — Spiele dein erstes FACEIT-Match"
        })
      : canNextMonth
        ? pickLang(lang, {
            fr: "3/3 — Passe au mois suivant",
            en: "3/3 — Advance to next month",
            es: "3/3 — Avanza al mes siguiente",
            pt: "3/3 — Avance para o próximo mês",
            ru: "3/3 — Перейди к следующему месяцу",
            de: "3/3 — Nächster Monat"
          })
        : pickLang(lang, {
            fr: "2/3 — Dépense tes AP restants",
            en: "2/3 — Spend your remaining AP",
            es: "2/3 — Gasta tus AP restantes",
            pt: "2/3 — Gaste seus AP restantes",
            ru: "2/3 — Потрать оставшиеся AP",
            de: "2/3 — Verbrauche deine AP"
          });

  const stepBody = needMorning
    ? pickLang(lang, {
        fr: "Choisis 1 petit boulot ou une sieste ci-dessous pour valider le matin et débloquer la fin du mois.",
        en: "Pick 1 morning job or nap below to complete your morning and unlock End of Month.",
        es: "Elige 1 trabajo o siesta abajo para completar la mañana y desbloquear fin de mes.",
        pt: "Escolha 1 trabalho ou cochilo abaixo para concluir a manhã e liberar o fim do mês.",
        ru: "Выбери 1 подработку или отдых ниже, чтобы завершить утро и открыть конец месяца.",
        de: "Wähle unten 1 Job oder Nickerchen, um den Morgen abzuschließen."
      })
    : needMatch
      ? pickLang(lang, {
          fr: "Lance un match pour gagner de l'Elo, tester le mini-jeu de timing et progresser vers le Top.",
          en: "Queue a match to earn Elo, try the timing minigame, and climb toward the top.",
          es: "Juega un partido para ganar Elo y probar el minijuego de timing.",
          pt: "Jogue uma partida para ganhar Elo e testar o minijogo de timing.",
          ru: "Запусти матч, чтобы заработать Elo и попробовать мини-игру тайминга.",
          de: "Starte ein Match für Elo und das Timing-Minispiel."
        })
      : canNextMonth
        ? pickLang(lang, {
            fr: "Tes AP sont terminés (ou énergie basse au jour 30). Passe au mois suivant pour toucher tes revenus et recharger tes AP.",
            en: "Your AP is done (or energy low on day 30). Advance to collect income and refill AP.",
            es: "Tus AP están listos. Avanza al siguiente mes para recargar AP.",
            pt: "Seus AP acabaram. Avance para o próximo mês e recarregue.",
            ru: "AP закончились. Переходи к следующему месяцу за доходом и новыми AP.",
            de: "Deine AP sind verbraucht. Geh zum nächsten Monat für Einnahmen und neue AP."
          })
        : pickLang(lang, {
            fr: `Il te reste ${state.ap}/${state.apMax} AP : entraîne-toi (Aim, KovaaK's, Démos) ou joue un match avant de finir le mois.`,
            en: `${state.ap}/${state.apMax} AP left: train (Aim, KovaaK's, Demos) or play a match before ending the month.`,
            es: `Te quedan ${state.ap}/${state.apMax} AP: entrena o juega antes de cerrar el mes.`,
            pt: `Restam ${state.ap}/${state.apMax} AP: treine ou jogue antes de fechar o mês.`,
            ru: `Осталось ${state.ap}/${state.apMax} AP: потренируйся или сыграй матч перед концом месяца.`,
            de: `Noch ${state.ap}/${state.apMax} AP: trainiere oder spiele vor Monatsende.`
          });

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch { /* ignore */ }
  };

  return (
    <section className="first-steps-card" aria-label={stepTitle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
            <span className="tag tag-gold" style={{ fontSize: 10, fontWeight: 800 }}>
              {pickLang(lang, { fr: "GUIDE RAPIDE", en: "QUICK GUIDE", es: "GUÍA RÁPIDA", pt: "GUIA RÁPIDO", ru: "ГИД", de: "KURZGUIDE" })} • {stepNum}/3
            </span>
            <strong style={{ fontSize: 13 }}>{stepTitle}</strong>
          </div>
          <div className="muted" style={{ fontSize: 12, lineHeight: 1.4 }}>{stepBody}</div>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          style={{ padding: "2px 7px", fontSize: 11, opacity: 0.75, flexShrink: 0 }}
          onClick={handleDismiss}
          title={pickLang(lang, { fr: "Masquer le guide", en: "Hide guide", es: "Ocultar guía", pt: "Ocultar guia", ru: "Скрыть гид", de: "Guide ausblenden" })}
        >
          ✕
        </button>
      </div>
      {(needMatch || canNextMonth) && (
        <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
          {needMatch && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onPlayFaceit}>
              🎮 {pickLang(lang, { fr: "Lancer 1 Faceit", en: "Play 1 Faceit", es: "Jugar 1 Faceit", pt: "Jogar 1 Faceit", ru: "Сыграть 1 Faceit", de: "1 Faceit spielen" })}
            </button>
          )}
          {canNextMonth && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onNextMonth}>
              ⏭ {pickLang(lang, { fr: "Passer le mois", en: "Next month", es: "Siguiente mes", pt: "Próximo mês", ru: "След. месяц", de: "Nächster Monat" })}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
