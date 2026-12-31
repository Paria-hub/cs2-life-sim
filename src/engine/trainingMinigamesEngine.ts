import type { LangCode, PlayerState } from "../types/game";
import { getAgeStatCaps, getEloStatCap } from "./balanceEngine";
import { progressDailyMission } from "./realismMissionsExportEngine";
import { clamp } from "./utils";

export type TrainingMinigameKind = "aim" | "reaction" | "smoke" | "defuse" | "peek" | "spray";

export function applyTrainingMinigameResult(
  state: PlayerState,
  kind: TrainingMinigameKind,
  mapName: string,
  scorePct: number,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string; mapGain: number; statGain: number } {
  if (state.ap <= 0) {
    return {
      ok: false,
      next: state,
      msg: { fr: "Plus d'AP ce mois.", en: "No AP left this month.", es: "Sin AP este mes.", pt: "Sem AP neste mês.", ru: "Нет AP в этом месяце.", de: "Keine AP mehr." }[lang],
      mapGain: 0,
      statGain: 0
    };
  }
  if (state.stats.energy < 12) {
    return {
      ok: false,
      next: state,
      msg: { fr: "Énergie insuffisante (-12⚡ requis).", en: "Not enough energy (-12⚡ needed).", es: "Energía insuficiente (-12⚡).", pt: "Energia insuficiente (-12⚡).", ru: "Недостаточно энергии (-12⚡).", de: "Zu wenig Energie (-12⚡)." }[lang],
      mapGain: 0,
      statGain: 0
    };
  }

  const pct = clamp(Math.round(scorePct), 0, 100);
  const statGain = pct >= 85 ? 3 : pct >= 55 ? 2 : 1;
  const mapGain = pct >= 85 ? 6 : pct >= 55 ? 4 : 2;
  const prevMap = state.mapPool?.[mapName] ?? 42;
  const nextMap = clamp(prevMap + mapGain, 0, 100);

  const statKey =
    kind === "aim" || kind === "peek" || kind === "spray"
      ? "aim"
      : kind === "reaction" || kind === "defuse"
        ? "clutch"
        : "sense";
  const ageCaps = getAgeStatCaps(state.age);
  const eloCap = getEloStatCap(state.elo);
  const prevVal = state.stats[statKey];
  const hardCap = Math.min(ageCaps[statKey], eloCap);
  const effectiveCap = prevVal > hardCap ? prevVal : hardCap;
  const nextVal = clamp(prevVal + statGain, 0, effectiveCap);
  const appliedGain = nextVal - prevVal;
  const nextStats = {
    ...state.stats,
    energy: clamp(state.stats.energy - 12, 0, 100),
    [statKey]: nextVal,
    form: clamp(state.stats.form + (pct >= 70 ? 2 : 1), 0, 100)
  };

  let next: PlayerState = {
    ...state,
    ap: Math.max(0, state.ap - 1),
    stats: nextStats,
    mapPool: { ...(state.mapPool ?? {}), [mapName]: nextMap }
  };
  next = progressDailyMission(next, "train", 1);

  const icon =
    kind === "aim" ? "🎯"
      : kind === "reaction" ? "⚡"
        : kind === "smoke" ? "💨"
          : kind === "defuse" ? "🛡️"
            : kind === "peek" ? "👀"
              : "🔫";
  const statLabel = statKey === "aim" ? "Aim" : statKey === "clutch" ? "Clutch" : "Game Sense";
  const capSuffix = appliedGain < statGain && prevVal >= eloCap && eloCap < 100
    ? ` • 🔒 Cap Elo ${eloCap}`
    : "";
  const msg = `${icon} ${mapName} +${mapGain}% (${nextMap}%) • +${appliedGain} ${statLabel} (${pct}%)${capSuffix}`;
  return { ok: true, next, msg, mapGain, statGain: appliedGain };
}
