import {
  computeMetaPrestigeSummary,
  computeNemesisSummary,
  computeSeasonObjectives,
  MENTAL_CAMP_COST
} from "../engine/r110InsightsEngine";
import { playBeep } from "../engine/sound";
import { formatMoney } from "../engine/utils";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onClaim?: (objectiveId: string) => void;
  onMentalCamp?: () => void;
  onOvergrind?: () => void;
}

export function SeasonObjectivesCard({ state, lang, onClaim, onMentalCamp, onOvergrind }: Props) {
  const objectives = computeSeasonObjectives(state, lang);
  const nemesis = computeNemesisSummary(state, lang);
  const prestige = computeMetaPrestigeSummary(state, lang);
  const doneCount = objectives.filter((o) => o.done).length;
  const allDone = doneCount === objectives.length;
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const campDone = state.mentalCampMonthKey === mk;
  const overgrindDone = state.overgrindMonthKey === mk;
  const blockedCareer = Boolean(state.ended || state.banType);

  return (
    <div className="schedule-box" style={{ marginTop: 0, marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
        <strong style={{ fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          🎯 {pickLang(lang, {
            fr: `Objectifs Saison ${state.year}`,
            en: `Season ${state.year} Goals`,
            es: `Objetivos ${state.year}`,
            pt: `Metas ${state.year}`,
            ru: `Цели сезона ${state.year}`,
            de: `Saisonziele ${state.year}`
          })}
        </strong>
        <span className={`tag ${allDone ? "tag-gold r112-shine" : ""}`} style={{ fontSize: 10 }}>
          {doneCount}/{objectives.length}
        </span>
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        {objectives.map((o) => (
          <div key={o.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, gap: 6, flexWrap: "wrap" }}>
              <span>{o.claimed ? "🏆 " : o.done ? "✅ " : ""}{o.label}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span className="muted" style={{ fontFamily: "var(--mono)" }}>
                  {o.current}{o.unit}/{o.target}{o.unit} • {o.rewardLabel}
                </span>
                {o.done && !o.claimed && onClaim && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: "2px 8px", fontSize: 10 }}
                    onClick={() => {
                      playBeep(660, 0.08, 0.05);
                      onClaim(o.id);
                    }}
                  >
                    {pickLang(lang, { fr: "Réclamer", en: "Claim", es: "Cobrar", pt: "Resgatar", ru: "Забрать", de: "Abholen" })}
                  </button>
                )}
                {o.claimed && (
                  <span className="tag tag-ok cs2-round-badge-pop" style={{ fontSize: 9.5 }}>
                    ✓
                  </span>
                )}
              </span>
            </div>
            <div className="stat-bar" style={{ height: 5, marginTop: 3 }}>
              <div className="stat-fill" style={{ width: `${o.pct}%`, background: o.done ? "var(--green)" : "var(--gold)" }} />
            </div>
          </div>
        ))}
      </div>
      {nemesis && (
        <div style={{ marginTop: 8, paddingTop: 6, borderTop: "1px solid var(--border)", fontSize: 11, display: "flex", justifyContent: "space-between", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <strong style={{ color: "var(--red, #f87171)" }}>⚔️ {nemesis.badge}</strong>
          <span className="muted">{nemesis.hint}</span>
        </div>
      )}
      <div style={{ marginTop: 8, paddingTop: 6, borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}>
          🏅 {prestige.label}
        </span>
        {(onMentalCamp || onOvergrind) && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {onOvergrind && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ padding: "3px 8px", fontSize: 10.5 }}
                disabled={blockedCareer || overgrindDone || state.stats.energy < 25}
                title={pickLang(lang, {
                  fr: "+2 Aim, +1 Sense • -25 Énergie, +6 Tilt (1×/mois)",
                  en: "+2 Aim, +1 Sense • -25 Energy, +6 Tilt (1×/mo)",
                  es: "+2 Aim, +1 Sense • -25 Energía, +6 Tilt (1×/mes)",
                  pt: "+2 Aim, +1 Sense • -25 Energia, +6 Tilt (1×/mês)",
                  ru: "+2 Aim, +1 Sense • -25 Энергия, +6 Тильт (1×/мес)",
                  de: "+2 Aim, +1 Sense • -25 Energie, +6 Tilt (1×/Mon.)"
                })}
                onClick={() => {
                  playBeep(520, 0.06, 0.04);
                  onOvergrind();
                }}
              >
                🔥 {overgrindDone ? "✓ " : ""}{pickLang(lang, { fr: "Overgrind (+2/+1 • -25🔋)", en: "Overgrind (+2/+1 • -25🔋)", es: "Overgrind (+2/+1 • -25🔋)", pt: "Overgrind (+2/+1 • -25🔋)", ru: "Оверграйнд (+2/+1 • -25🔋)", de: "Overgrind (+2/+1 • -25🔋)" })}
              </button>
            )}
            {onMentalCamp && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ padding: "3px 8px", fontSize: 10.5 }}
                disabled={blockedCareer || campDone || state.money < MENTAL_CAMP_COST}
                onClick={() => {
                  playBeep(440, 0.09, 0.05);
                  onMentalCamp();
                }}
              >
                🧘 {campDone ? "✓ " : ""}{pickLang(lang, {
                  fr: `Camp mental (${formatMoney(MENTAL_CAMP_COST, lang)})`,
                  en: `Mental Camp (${formatMoney(MENTAL_CAMP_COST, lang)})`,
                  es: `Camp mental (${formatMoney(MENTAL_CAMP_COST, lang)})`,
                  pt: `Camp mental (${formatMoney(MENTAL_CAMP_COST, lang)})`,
                  ru: `Мент. лагерь (${formatMoney(MENTAL_CAMP_COST, lang)})`,
                  de: `Mental-Camp (${formatMoney(MENTAL_CAMP_COST, lang)})`
                })}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
