import type { LangCode, PlayerState } from "../types/game";
import { pickLang } from "../i18n/uiText";

const ACHIEVEMENTS_KEY = "cs2_life_sim_achievements";

export interface AchievementDef {
  id: string;
  icon: string;
  title: { fr: string; en: string; es: string; pt: string; ru: string; de: string };
  desc: { fr: string; en: string; es: string; pt: string; ru: string; de: string };
  check: (s: PlayerState) => boolean;
}

export const ACHIEVEMENT_DEFS: readonly AchievementDef[] = [
  {
    id: "first_lan",
    icon: "🏟️",
    title: { fr: "Baptême LAN", en: "LAN Debut", es: "Debut LAN", pt: "Estreia LAN", ru: "Дебют на LAN", de: "LAN-Debüt" },
    desc: { fr: "Jouer au moins 1 tournoi LAN", en: "Play at least 1 LAN event", es: "Jugar al menos 1 LAN", pt: "Jogar pelo menos 1 LAN", ru: "Сыграть 1 LAN", de: "Mindestens 1 LAN spielen" },
    check: (s) => s.lansPlayed >= 1
  },
  {
    id: "fpl_invite",
    icon: "⚡",
    title: { fr: "Élite FPL / Rank S", en: "FPL / Rank S Elite", es: "Élite FPL / Rank S", pt: "Elite FPL / Rank S", ru: "Элита FPL / Rank S", de: "FPL / Rank S Elite" },
    desc: { fr: "Atteindre FACEIT Lvl 10 ou ESEA Rank A+", en: "Reach FACEIT Lvl 10 or ESEA Rank A+", es: "Llegar a FACEIT Lvl 10 o ESEA A+", pt: "Chegar a FACEIT Lvl 10 ou ESEA A+", ru: "Достичь FACEIT 10 или ESEA A+", de: "FACEIT Lvl 10 oder ESEA A+ erreichen" },
    check: (s) => s.elo >= 2001 || s.eseaRankIdx >= 11 || Boolean(s.fplRankSJoined)
  },
  {
    id: "major_champ",
    icon: "🏆",
    title: { fr: "Champion de Major", en: "Major Champion", es: "Campeón de Major", pt: "Campeão de Major", ru: "Чемпион Мейджора", de: "Major-Champion" },
    desc: { fr: "Remporter un Major CS:GO/CS2", en: "Win a CS:GO/CS2 Major", es: "Ganar un Major", pt: "Vencer um Major", ru: "Выиграть Мейджор", de: "Ein Major gewinnen" },
    check: (s) => s.majorsWon >= 1
  },
  {
    id: "major_mvp",
    icon: "⭐",
    title: { fr: "HLTV MVP", en: "HLTV MVP", es: "HLTV MVP", pt: "HLTV MVP", ru: "HLTV MVP", de: "HLTV MVP" },
    desc: { fr: "Décrocher au moins 1 médaille MVP", en: "Earn at least 1 MVP medal", es: "Ganar al menos 1 MVP", pt: "Conquistar 1 MVP", ru: "Получить 1 медаль MVP", de: "Mindestens 1 MVP-Medaille" },
    check: (s) => s.mvps >= 1
  },
  {
    id: "sticker_collector",
    icon: "🏷️",
    title: { fr: "Sticker dans le jeu", en: "In-Game Sticker", es: "Sticker en el juego", pt: "Sticker no jogo", ru: "Стикер в игре", de: "In-Game Sticker" },
    desc: { fr: "Obtenir son sticker joueur de Major", en: "Unlock your Major player sticker", es: "Desbloquear tu sticker de Major", pt: "Desbloquear teu sticker de Major", ru: "Получить стикер Мейджора", de: "Major-Spielersticker freischalten" },
    check: (s) => (s.majorStickers?.length ?? 0) >= 1
  },
  {
    id: "org_founder",
    icon: "🏢",
    title: { fr: "Fondateur d'Org", en: "Org Founder", es: "Fundador de Org", pt: "Fundador de Org", ru: "Основатель клуба", de: "Org-Gründer" },
    desc: { fr: "Fonder sa propre structure esport", en: "Found your own esports org", es: "Fundar tu propio club", pt: "Fundar tua própria org", ru: "Основать свой клуб", de: "Eigene Esports-Org gründen" },
    check: (s) => Boolean(s.ownTeam?.org)
  },
  {
    id: "millionaire",
    icon: "💰",
    title: { fr: "Millionnaire Esport", en: "Esports Millionaire", es: "Millonario Esports", pt: "Milionário Esports", ru: "Киберспорт-миллионер", de: "Esports-Millionär" },
    desc: { fr: "Cumuler 1 000 000 $ de gains", en: "Reach $1,000,000 total earned", es: "Acumular 1.000.000 $", pt: "Acumular 1.000.000 $", ru: "Заработать 1 000 000 $", de: "1.000.000 $ Gesamtverdienst" },
    check: (s) => s.totalEarned >= 1_000_000
  },
  {
    id: "legend_35",
    icon: "🕰️",
    title: { fr: "Vétéran 35+ ans", en: "35+ Veteran", es: "Veterano 35+", pt: "Veterano 35+", ru: "Ветеран 35+", de: "35+ Veteran" },
    desc: { fr: "Atteindre 35 ans sans être banni", en: "Reach age 35 without a ban", es: "Llegar a 35 años sin ban", pt: "Chegar aos 35 anos sem ban", ru: "Дожить до 35 лет без бана", de: "35 Jahre ohne Ban erreichen" },
    check: (s) => s.age >= 35 && !s.banType
  }
];

export function loadUnlockedAchievements(): string[] {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function syncAchievements(state: PlayerState): string[] {
  const prev = new Set(loadUnlockedAchievements());
  for (const def of ACHIEVEMENT_DEFS) {
    if (def.check(state)) prev.add(def.id);
  }
  const next = Array.from(prev);
  try {
    window.localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(next));
  } catch { /* ignore */ }
  return next;
}

export function getAchievementTitle(def: AchievementDef, lang: LangCode): string {
  return pickLang(lang, def.title);
}

export function getAchievementDesc(def: AchievementDef, lang: LangCode): string {
  return pickLang(lang, def.desc);
}
