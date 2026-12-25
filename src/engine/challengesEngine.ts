import type { LangCode, PlayerState } from "../types/game";
import { pickLang } from "../i18n/uiText";
import { getCareerRating } from "./utils";

export type ChallengeId = NonNullable<PlayerState["challengeId"]>;

export interface ChallengeDef {
  id: ChallengeId;
  icon: string;
  startYear: number;
  locked?: boolean;
  title: { fr: string; en: string; es: string; pt: string; ru: string; de: string };
  goal: { fr: string; en: string; es: string; pt: string; ru: string; de: string };
  checkWin: (s: PlayerState) => boolean;
  checkFail: (s: PlayerState) => boolean;
}

export const HISTORICAL_CHALLENGES: readonly ChallengeDef[] = [
  {
    id: "save_titan",
    icon: "🔒",
    startYear: 2015,
    locked: true,
    title: { fr: "Sauver Titan (2015)", en: "Save Titan (2015)", es: "Salvar Titan (2015)", pt: "Salvar Titan (2015)", ru: "Спасти Titan (2015)", de: "Titan retten (2015)" },
    goal: { fr: "Gagner 1 Major avant fin 2016", en: "Win 1 Major before end of 2016", es: "Ganar 1 Major antes de 2017", pt: "Vencer 1 Major antes de 2017", ru: "Выиграть Мейджор до 2017", de: "1 Major vor Ende 2016 gewinnen" },
    checkWin: (s) => s.majorsWon >= 1 && s.year <= 2016,
    checkFail: (s) => s.year >= 2017 && s.majorsWon === 0
  },
  {
    id: "prodigy_19",
    icon: "🔒",
    startYear: 2024,
    locked: true,
    title: { fr: "Prodige Précoce (< 19 ans)", en: "Teen Prodigy (< 19)", es: "Prodigio (< 19)", pt: "Prodígio (< 19)", ru: "Юный талант (< 19)", de: "Wunderkind (< 19)" },
    goal: { fr: "Atteindre 2400 Elo & T1 avant 19 ans", en: "Reach 2400 Elo & Tier 1 before age 19", es: "2400 Elo y Tier 1 antes de los 19", pt: "2400 Elo e Tier 1 antes dos 19", ru: "2400 Elo и Tier 1 до 19 лет", de: "2400 Elo & Tier 1 vor 19 J." },
    checkWin: (s) => s.age < 19 && s.elo >= 2400 && s.contract?.tier === 1,
    checkFail: (s) => s.age >= 19
  },
  {
    id: "academy_t1",
    icon: "🔒",
    startYear: 2022,
    locked: true,
    title: { fr: "Academy to Tier 1", en: "Academy to Tier 1", es: "Academia a Tier 1", pt: "Academia ao Tier 1", ru: "Из Академии в Tier 1", de: "Academy zu Tier 1" },
    goal: { fr: "Signer en Tier 1 avant fin 2024", en: "Sign Tier 1 before end of 2024", es: "Firmar Tier 1 antes de 2025", pt: "Assinar Tier 1 antes de 2025", ru: "Попасть в Tier 1 до 2025", de: "Tier 1 vor Ende 2024" },
    checkWin: (s) => s.contract?.tier === 1 && s.year <= 2024,
    checkFail: (s) => s.year >= 2025 && s.contract?.tier !== 1
  },
  {
    id: "last_dance",
    icon: "🔒",
    startYear: 2026,
    locked: true,
    title: { fr: "The Last Dance (32+ ans)", en: "The Last Dance (32+)", es: "The Last Dance (32+)", pt: "The Last Dance (32+)", ru: "Последний танец (32+)", de: "The Last Dance (32+)" },
    goal: { fr: "Gagner 1 Major à 32 ans ou plus", en: "Win 1 Major at age 32+", es: "Ganar 1 Major con 32+ años", pt: "Vencer 1 Major com 32+ anos", ru: "Выиграть Мейджор в 32+", de: "1 Major mit 32+ gewinnen" },
    checkWin: (s) => s.age >= 32 && s.majorsWon >= 1,
    checkFail: (s) => Boolean(s.banType) || s.ended
  },
  {
    id: "zero_owner",
    icon: "🔒",
    startYear: 2026,
    locked: true,
    title: { fr: "Zero-to-Owner (Verrouillé)", en: "Zero-to-Owner (Locked)", es: "Zero-to-Owner (Bloqueado)", pt: "Zero-to-Owner (Bloqueado)", ru: "С нуля до владельца (Закрыто)", de: "Zero-to-Owner (Gesperrt)" },
    goal: { fr: "Fonder sa Structure et gagner 1 Major", en: "Found your Org and win 1 Major", es: "Fundar tu Org y ganar 1 Major", pt: "Fundar tua Org e vencer 1 Major", ru: "Основать клуб и выиграть Мейджор", de: "Org gründen & 1 Major gewinnen" },
    checkWin: (s) => Boolean(s.ownTeam?.org) && s.majorsWon >= 1,
    checkFail: (s) => Boolean(s.banType) || s.ended
  }
];

export function evaluateChallengeStatus(state: PlayerState): PlayerState {
  if (!state.challengeId || state.challengeStatus === "won" || state.challengeStatus === "failed") return state;
  const def = HISTORICAL_CHALLENGES.find((c) => c.id === state.challengeId);
  if (!def) return state;
  if (def.checkWin(state)) return { ...state, challengeStatus: "won" };
  if (def.checkFail(state)) return { ...state, challengeStatus: "failed" };
  return state;
}

export function appendTimelineEvent(
  state: PlayerState,
  title: string,
  kind: "transfer" | "major" | "award" | "ban" | "org"
): PlayerState {
  const prev = state.careerTimeline ?? [];
  return {
    ...state,
    careerTimeline: [{ year: state.year, month: state.month, title, kind }, ...prev].slice(0, 40)
  };
}

/**
 * Anti-cheat coherence validation before submitting a career score to global Supabase HoF.
 */
export function validateHofSubmission(state: PlayerState): { ok: boolean; reason?: string } {
  if (state.banType) return { ok: false, reason: "Les carrières bannies ne peuvent pas entrer dans le Top 100." };
  if (state.suspicion >= 80) return { ok: false, reason: "Suspicion Anti-Cheat trop élevée pour le Hall of Fame." };
  if (state.matchesPlayed < 1) return { ok: false, reason: "Joue au moins 1 match avant d'entrer au Hall of Fame." };
  const rating = getCareerRating(state);
  if (!Number.isFinite(rating) || rating < 0.4 || rating > 1.75) {
    return { ok: false, reason: "Rating de carrière incohérent." };
  }
  if (
    state.majorsWon < 0 || state.majorsWon > 20 ||
    state.mvps < 0 || state.mvps > 40 ||
    state.sTierWins < 0 || state.sTierWins > 100 ||
    state.elo < 100 || state.elo > 5000 ||
    state.totalEarned < 0 || state.totalEarned > 50_000_000
  ) {
    return { ok: false, reason: "Statistiques hors bornes autorisées." };
  }
  return { ok: true };
}

export function getChallengeTitle(def: ChallengeDef, lang: LangCode): string {
  return pickLang(lang, def.title);
}

export function getChallengeGoal(def: ChallengeDef, lang: LangCode): string {
  return pickLang(lang, def.goal);
}
