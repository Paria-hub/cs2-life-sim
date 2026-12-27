import {
  executeCaptainRosterMove,
  getCaptainQuarterKey,
  requestCaptainCoachChange
} from "../../../engine/captainAndTryoutEngine";
import {
  activateCaptainRosterGoal,
  claimCaptainRosterGoal,
  getCaptainRosterGoalProgress
} from "../../../engine/mercatoEngine";
import { formatMoney } from "../../../engine/utils";
import { pickLang } from "../../../i18n/uiText";
import type { Contract, LangCode, PlayerState } from "../../../types/game";

interface Props {
  state: PlayerState;
  contract: Contract;
  lang: LangCode;
  applyEngineAction: (res: { ok: boolean; next: PlayerState; msg: string }) => void;
}

export function ContractsCaptainCard({ state, contract, lang, applyEngineAction }: Props) {
  if (!state.captainRank) return null;
  const qKey = getCaptainQuarterKey(state.year, state.month);
  const onCooldown = state.lastCaptainMoveKey === qKey;
  const moveBlocked = onCooldown || contract.benched || Boolean(state.banType || state.ended);
  const currentCoach = state.teamCoachName ?? pickLang(lang, {
    fr: "Coach Titulaire",
    en: "Head Coach",
    es: "Coach Principal",
    pt: "Coach Titular",
    ru: "Главный тренер",
    de: "Chefcoach"
  });
  const nemesisList = state.nemesisNames ?? [];
  const rGoal = getCaptainRosterGoalProgress(state);
  const goalDisabled = contract.benched || Boolean(state.banType || state.ended);

  const goalKindLabel = (k: "chem" | "rating" | "matches") =>
    k === "chem"
      ? pickLang(lang, { fr: "Chimie ≥ 75%", en: "Chem ≥ 75%", es: "Química ≥ 75%", pt: "Química ≥ 75%", ru: "Химия ≥ 75%", de: "Chemie ≥ 75%" })
      : k === "rating"
        ? pickLang(lang, { fr: "Rating ≥ 1.12", en: "Rating ≥ 1.12", es: "Rating ≥ 1.12", pt: "Rating ≥ 1.12", ru: "Рейтинг ≥ 1.12", de: "Rating ≥ 1.12" })
        : pickLang(lang, { fr: "3 matchs joués", en: "3 matches played", es: "3 partidos jugados", pt: "3 jogos feitos", ru: "3 матча сыграно", de: "3 Spiele absolviert" });

  return (
    <div className="card" style={{ borderLeft: "3px solid var(--gold, #f59e0b)", minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ margin: 0 }}>
            🎖️ {pickLang(lang, {
              fr: "Bureau du Capitaine",
              en: "Captain's Desk",
              es: "Oficina del Capitán",
              pt: "Escritório do Capitão",
              ru: "Кабинет капитана",
              de: "Kapitäns-Büro"
            })}
          </h3>
          <div className="muted" style={{ fontSize: 12, overflowWrap: "anywhere" }}>
            {pickLang(lang, {
              fr: "Coach actuel",
              en: "Current coach",
              es: "Coach actual",
              pt: "Coach atual",
              ru: "Текущий тренер",
              de: "Aktueller Coach"
            })}: <strong>{currentCoach}</strong> •{" "}
            {pickLang(lang, {
              fr: "Cooldown trimestriel",
              en: "Quarterly cooldown",
              es: "Cooldown trimestral",
              pt: "Cooldown trimestral",
              ru: "Квартальный откат",
              de: "Quartals-Cooldown"
            })}: <strong>{qKey}</strong>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <span className={`tag ${onCooldown ? "tag-ko" : "tag-ok"}`}>
            {onCooldown
              ? `⏳ ${pickLang(lang, { fr: "Cooldown", en: "Cooldown", es: "Espera", pt: "Espera", ru: "Откат", de: "Cooldown" })} ${qKey}`
              : `✅ ${pickLang(lang, { fr: "Action dispo", en: "Action ready", es: "Acción lista", pt: "Ação pronta", ru: "Доступно", de: "Aktion bereit" })} (${qKey})`}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            disabled={moveBlocked}
            onClick={() => applyEngineAction(requestCaptainCoachChange(state, lang))}
          >
            🧠 {pickLang(lang, {
              fr: "Changer le Coach",
              en: "Change Coach",
              es: "Cambiar Coach",
              pt: "Trocar Coach",
              ru: "Сменить тренера",
              de: "Coach wechseln"
            })}
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 8 }}>
        {contract.teammates.map((mate) => {
          const backlashRisk = mate.rating >= 1.12 || mate.affinity >= 70;
          return (
            <div key={mate.id} className="schedule-box" style={{ marginBottom: 0, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                <div style={{ minWidth: 0 }}>
                  <strong style={{ overflowWrap: "anywhere" }}>{mate.flag} {mate.name}</strong>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    {mate.role} • {mate.rating.toFixed(2)} R •{" "}
                    {pickLang(lang, {
                      fr: "Affinité",
                      en: "Affinity",
                      es: "Afinidad",
                      pt: "Afinidade",
                      ru: "Химия",
                      de: "Affinität"
                    })} {mate.affinity}%
                  </div>
                </div>
                {backlashRisk && (
                  <span className="tag tag-ko" style={{ whiteSpace: "normal", maxWidth: "100%" }}>
                    ⚠️ {pickLang(lang, {
                      fr: "Risque Backlash",
                      en: "Backlash Risk",
                      es: "Riesgo Backlash",
                      pt: "Risco Backlash",
                      ru: "Риск конфликта",
                      de: "Backlash-Risiko"
                    })}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%" }}
                  disabled={moveBlocked}
                  onClick={() => applyEngineAction(executeCaptainRosterMove(state, "kick", mate.id, lang))}
                >
                  {pickLang(lang, { fr: "Kick", en: "Kick", es: "Kick", pt: "Kick", ru: "Кик", de: "Kick" })}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%" }}
                  disabled={moveBlocked}
                  onClick={() => applyEngineAction(executeCaptainRosterMove(state, "trade", mate.id, lang))}
                >
                  {pickLang(lang, { fr: "Trade", en: "Trade", es: "Trade", pt: "Troca", ru: "Трейд", de: "Trade" })}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {nemesisList.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div className="muted" style={{ fontSize: 11.5, marginBottom: 4 }}>
            {pickLang(lang, {
              fr: "Nemesis déclarés",
              en: "Declared nemeses",
              es: "Némesis declarados",
              pt: "Nêmesis declarados",
              ru: "Объявленные соперники",
              de: "Erklärte Rivalen"
            })}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {nemesisList.map((name) => (
              <span key={name} className="tag tag-ko" style={{ maxWidth: "100%", overflowWrap: "anywhere" }}>
                ⚔️ {name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="schedule-box" style={{ marginTop: 10, marginBottom: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12 }}>
          <strong>
            🎯 {pickLang(lang, {
              fr: "Objectif mensuel du roster",
              en: "Monthly roster objective",
              es: "Objetivo mensual del roster",
              pt: "Objetivo mensal do elenco",
              ru: "Цель состава на месяц",
              de: "Monatsziel des Kaders"
            })} ({rGoal.monthKey})
          </strong>
          <span className="muted" style={{ fontSize: 11, display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
            {rGoal.isExemplaryLeader ? (
              <span className="tag tag-gold" style={{ fontSize: 10 }}>
                🎖️ {pickLang(lang, { fr: "Leader Exemplaire (+10%)", en: "Exemplary Leader (+10%)", es: "Líder Ejemplar (+10%)", pt: "Líder Exemplar (+10%)", ru: "Лидер (+10%)", de: "Vorbild-Leader (+10%)" })}
              </span>
            ) : (
              <span className="tag" style={{ fontSize: 10 }}>
                {rGoal.goalsCompleted}/3 {pickLang(lang, { fr: "validés", en: "done", es: "hechos", pt: "feitos", ru: "готово", de: "erledigt" })}
              </span>
            )}
            <span>
              +{rGoal.trustBonus} {pickLang(lang, { fr: "Trust", en: "Trust", es: "Trust", pt: "Trust", ru: "Доверие", de: "Vertrauen" })} • +{formatMoney(rGoal.bonusBudget, lang)} {pickLang(lang, { fr: "org", en: "org", es: "club", pt: "org", ru: "орг", de: "Org" })}
            </span>
          </span>
        </div>
        {!rGoal.active || !rGoal.goal ? (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(["chem", "rating", "matches"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className="btn btn-sm"
                disabled={goalDisabled}
                onClick={() => applyEngineAction(activateCaptainRosterGoal(state, k, lang))}
              >
                {goalKindLabel(k)}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12 }}>
            <span>
              <strong>{goalKindLabel(rGoal.goal.kind)}</strong>{" "}
              <span className="muted">
                ({rGoal.current} / {rGoal.target}
                {rGoal.goal.kind !== "matches" && !rGoal.matchesOk
                  ? ` • ${pickLang(lang, { fr: "+1 match req.", en: "+1 match req.", es: "+1 partido req.", pt: "+1 jogo req.", ru: "+1 матч", de: "+1 Spiel nötig" })}`
                  : ""})
              </span>
            </span>
            {rGoal.claimed ? (
              <span className="tag tag-ok">✓ {pickLang(lang, { fr: "Validé", en: "Claimed", es: "Cobrado", pt: "Resgatado", ru: "Получено", de: "Eingelöst" })}</span>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!rGoal.met || goalDisabled}
                onClick={() => applyEngineAction(claimCaptainRosterGoal(state, lang))}
              >
                🎁 {pickLang(lang, { fr: "Valider", en: "Claim", es: "Cobrar", pt: "Resgatar", ru: "Забрать", de: "Einlösen" })}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
