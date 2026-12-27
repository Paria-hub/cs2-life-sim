import {
  runTeamCohesionAction,
  startPreMajorBootcamp,
  type computeTeamChemistryV2
} from "../../../engine/chemistryAndAttitudeEngine";
import { formatMoney } from "../../../engine/utils";
import { translateChemistryStatus } from "../../../i18n/matchScenariosText";
import { pickLang } from "../../../i18n/uiText";
import type { Contract, LangCode, PlayerState } from "../../../types/game";

type ChemV2 = ReturnType<typeof computeTeamChemistryV2>;

interface Props {
  state: PlayerState;
  contract: Contract;
  chemV2: ChemV2;
  lang: LangCode;
  bootcampActiveThisMonth: boolean;
  cohesionUsedThisMonth: boolean;
  applyEngineAction: (res: { ok: boolean; next: PlayerState; msg: string }) => void;
}

export function ContractsChemistryCard({
  state,
  contract,
  chemV2,
  lang,
  bootcampActiveThisMonth,
  cohesionUsedThisMonth,
  applyEngineAction
}: Props) {
  const dinnerCost = contract.tier === 1 ? 0 : 150;
  const bootcampCost = contract.tier === 1 ? 150 : 300;
  const apUnit = pickLang(lang, { fr: "AP", en: "AP", es: "AP", pt: "AP", ru: "AP", de: "AP" });
  const scorePct = Math.max(0, Math.min(100, Math.round(chemV2.score)));

  return (
    <div className="schedule-box" style={{ marginBottom: 12, borderLeft: `3px solid ${chemV2.statusColor}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <strong>🧪 {pickLang(lang, { fr: "Chimie d'équipe 2.0", en: "Team Chemistry 2.0", es: "Química de equipo 2.0", pt: "Química do time 2.0", ru: "Химия команды 2.0", de: "Teamchemie 2.0" })}</strong>
          <span className="tag" style={{ borderColor: chemV2.statusColor, color: chemV2.statusColor }}>
            {translateChemistryStatus(chemV2.statusLabel, lang)}
          </span>
          {bootcampActiveThisMonth && (
            <span className="tag tag-ok">🏕️ Mini-Bootcamp (+{state.teamBootcampBuff?.bonusPct ?? 4}%)</span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <strong style={{ fontSize: 15, color: chemV2.statusColor }}>{scorePct}%</strong>
          {(chemV2.matchBonusPct !== 0 || chemV2.tiltShieldPct !== 0) && (
            <span className={`tag ${chemV2.matchBonusPct >= 0 ? "tag-ok" : "tag-ko"}`}>
              {pickLang(lang, { fr: "Match", en: "Match", es: "Partido", pt: "Partida", ru: "Матч", de: "Match" })} {chemV2.matchBonusPct >= 0 ? `+${chemV2.matchBonusPct}` : chemV2.matchBonusPct}% • {pickLang(lang, { fr: "Anti-Tilt", en: "Anti-Tilt", es: "Anti-Tilt", pt: "Anti-Tilt", ru: "Анти-тильт", de: "Anti-Tilt" })} {chemV2.tiltShieldPct >= 0 ? `+${chemV2.tiltShieldPct}` : chemV2.tiltShieldPct}%
            </span>
          )}
        </div>
      </div>

      <div
        className="stat-bar"
        role="progressbar"
        aria-label={pickLang(lang, { fr: "Score de chimie", en: "Chemistry score", es: "Puntuación de química", pt: "Pontuação de química", ru: "Уровень химии", de: "Chemie-Wert" })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={scorePct}
        style={{ marginBottom: 10 }}
      >
        <div className="stat-fill" style={{ width: `${scorePct}%`, background: chemV2.statusColor }} />
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        <span className="tag">
          {pickLang(lang, { fr: "Affinité base", en: "Base affinity", es: "Afinidad base", pt: "Afinidade base", ru: "Базовая химия", de: "Basis-Affinität" })} {chemV2.breakdown.baseAffinity}%
        </span>
        <span className="tag tag-ok">
          +{chemV2.breakdown.roleSynergyBonus}% {pickLang(lang, { fr: "Synergie rôles", en: "Role synergy", es: "Sinergia roles", pt: "Sinergia funções", ru: "Синергия ролей", de: "Rollen-Synergie" })}
        </span>
        <span className="tag tag-ok">
          +{chemV2.breakdown.tenureBonus}% {pickLang(lang, { fr: "Ancienneté", en: "Tenure", es: "Antigüedad", pt: "Tempo juntos", ru: "Сыгранность", de: "Eingespieltheit" })}
        </span>
        {chemV2.breakdown.honeymoonBonus > 0 && (
          <span className="tag tag-gold">
            +{chemV2.breakdown.honeymoonBonus}% {pickLang(lang, { fr: "Lune de miel", en: "Honeymoon", es: "Luna de miel", pt: "Lua de mel", ru: "Медовый месяц", de: "Honeymoon" })}
          </span>
        )}
        <span className={`tag ${chemV2.breakdown.barrierPenalty < 0 ? "tag-ko" : ""}`}>
          {chemV2.breakdown.barrierPenalty}% {pickLang(lang, { fr: "Barrière langue", en: "Language barrier", es: "Barrera idioma", pt: "Barreira idioma", ru: "Языковой барьер", de: "Sprachbarriere" })}
        </span>
      </div>

      {chemV2.pairs.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div className="muted" style={{ fontSize: 11.5, marginBottom: 6 }}>
            {pickLang(lang, { fr: "Matrice des binômes", en: "Duo Matrix", es: "Matriz de dúos", pt: "Matriz de duplas", ru: "Матрица связок", de: "Duo-Matrix" })}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))", gap: 6 }}>
            {chemV2.pairs.map((pair, idx) => {
              const statusTag =
                pair.status === "sync"
                  ? { label: pickLang(lang, { fr: "Synchro", en: "Synced", es: "Sincro", pt: "Sincro", ru: "Синхрон", de: "Synchron" }), cls: "tag-ok" }
                  : pair.status === "tension"
                    ? { label: pickLang(lang, { fr: "Tension", en: "Tension", es: "Tensión", pt: "Tensão", ru: "Конфликт", de: "Spannung" }), cls: "tag-ko" }
                    : { label: pickLang(lang, { fr: "Neutre", en: "Neutral", es: "Neutro", pt: "Neutro", ru: "Нейтр.", de: "Neutral" }), cls: "" };
              return (
                <div key={`${pair.pairLabel}-${idx}`} className="row" style={{ padding: "6px 9px" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, overflowWrap: "anywhere" }}>{pair.pairLabel}</div>
                    <div className="muted" style={{ fontSize: 11 }}>{pair.linkTitle}</div>
                  </div>
                  <span className={`tag ${statusTag.cls}`}>{statusTag.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div className="muted" style={{ fontSize: 11.5 }}>
          {pickLang(lang, {
            fr: "Actions cohésion (1×/mois)",
            en: "Cohesion actions (1×/mo)",
            es: "Acciones de cohesión (1×/mes)",
            pt: "Ações de coesão (1×/mês)",
            ru: "Действия сплочённости (1×/мес)",
            de: "Team-Aktionen (1×/Mon.)"
          })}
          {cohesionUsedThisMonth
            ? ` — ✓ ${pickLang(lang, { fr: "Effectuée ce mois", en: "Done this month", es: "Hecha este mes", pt: "Feita neste mês", ru: "Выполнено", de: "Erledigt" })}`
            : ""}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-sm"
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            disabled={cohesionUsedThisMonth || state.ap < 1}
            onClick={() => applyEngineAction(runTeamCohesionAction(state, "dinner", lang))}
          >
            🍽️ {pickLang(lang, { fr: "Dîner Équipe", en: "Team Dinner", es: "Cena de Equipo", pt: "Jantar do Time", ru: "Ужин команды", de: "Team-Dinner" })} (-1 {apUnit}{dinnerCost > 0 ? ` • ${formatMoney(dinnerCost, lang)}` : ""})
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            disabled={cohesionUsedThisMonth || state.ap < 1}
            onClick={() => applyEngineAction(runTeamCohesionAction(state, "vod_5stack", lang))}
          >
            🎥 {pickLang(lang, { fr: "VOD Review 5-Stack", en: "5-Stack VOD Review", es: "VOD Review 5-Stack", pt: "VOD Review 5-Stack", ru: "Разбор демо 5-Stack", de: "5-Stack-VOD-Review" })} (-1 {apUnit})
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            disabled={cohesionUsedThisMonth || state.ap < 1}
            onClick={() => applyEngineAction(runTeamCohesionAction(state, "ego_mediation", lang))}
          >
            ⚖️ {pickLang(lang, { fr: "Médiation d'Ego", en: "Ego Mediation", es: "Mediación de Ego", pt: "Mediação de Ego", ru: "Разговор по душам", de: "Ego-Mediation" })} (-1 {apUnit})
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            disabled={bootcampActiveThisMonth || state.ap < 2}
            onClick={() => applyEngineAction(startPreMajorBootcamp(state, undefined, lang))}
          >
            {bootcampActiveThisMonth
              ? `✓ ${pickLang(lang, { fr: "Mini-Bootcamp Actif", en: "Mini-Bootcamp Active", es: "Mini-Bootcamp Activo", pt: "Mini-Bootcamp Ativo", ru: "Мини-буткемп активен", de: "Mini-Bootcamp aktiv" })}`
              : `🏕️ ${pickLang(lang, { fr: "Mini-Bootcamp 3 Jours", en: "3-Day Mini-Bootcamp", es: "Mini-Bootcamp 3 Días", pt: "Mini-Bootcamp 3 Dias", ru: "Мини-буткемп 3 дня", de: "3-Tage-Mini-Bootcamp" })} (-2 ${apUnit} • ${formatMoney(bootcampCost, lang)})`}
          </button>
        </div>
      </div>
    </div>
  );
}
