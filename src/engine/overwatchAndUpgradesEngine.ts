import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { clamp, formatMoney } from "./utils";

/**
 * LOT AZ — Overwatch Case Review & Integrity Badge.
 */
export function getIntegrityBadge(
  state: PlayerState,
  lang: LangCode = "en"
): { label: string; tone: "ok" | "gold" | "ko" } {
  if (state.banType || state.suspicion >= 70) {
    return {
      label: pickLang(lang, {
        fr: "Signalé",
        en: "Flagged",
        es: "Marcado",
        pt: "Sinalizado",
        ru: "Отмечен",
        de: "Markiert"
      }),
      tone: "ko"
    };
  }
  if (state.suspicion >= 30 || (state.hackusations ?? 0) >= 25) {
    return {
      label: pickLang(lang, {
        fr: "Sous surveillance",
        en: "Watchlist",
        es: "En vigilancia",
        pt: "Em vigilância",
        ru: "Под наблюдением",
        de: "Beobachtet"
      }),
      tone: "gold"
    };
  }
  return {
    label: pickLang(lang, {
      fr: "Fiable",
      en: "Trusted",
      es: "Confiable",
      pt: "Confiável",
      ru: "Надёжный",
      de: "Vertrauenswürdig"
    }),
    tone: "ok"
  };
}

export function reviewOverwatchCase(
  state: PlayerState,
  _verdict: "guilty" | "clean",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.overwatchMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Cas Overwatch déjà jugé ce mois-ci.",
        en: "Overwatch case already reviewed this month.",
        es: "Caso Overwatch ya revisado este mes.",
        pt: "Caso Overwatch já revisado neste mês.",
        ru: "Кейс Overwatch уже разобран в этом месяце.",
        de: "Overwatch-Fall diesen Monat bereits geprüft."
      })
    };
  }
  const cash = 150;
  return {
    ok: true,
    next: {
      ...state,
      overwatchMonthKey: mk,
      money: Math.round((state.money + cash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + cash) * 100) / 100,
      suspicion: clamp(state.suspicion - 3, 0, 100),
      stats: {
        ...state.stats,
        rep: clamp(state.stats.rep + 3),
        sense: clamp(state.stats.sense + 1)
      }
    },
    msg: pickLang(lang, {
      fr: `👁️ Overwatch validé (+${formatMoney(cash, lang)}, +3 Rép, +1 Sense)`,
      en: `👁️ Overwatch reviewed (+${formatMoney(cash, lang)}, +3 Rep, +1 Sense)`,
      es: `👁️ Overwatch completado (+${formatMoney(cash, lang)}, +3 Rep, +1 Sense)`,
      pt: `👁️ Overwatch concluído (+${formatMoney(cash, lang)}, +3 Rep, +1 Sense)`,
      ru: `👁️ Overwatch проверен (+${formatMoney(cash, lang)}, +3 Реп., +1 Sense)`,
      de: `👁️ Overwatch geprüft (+${formatMoney(cash, lang)}, +3 Rep, +1 Sense)`
    })
  };
}

/**
 * LOT BA — Gaming House Upgrades & Monthly Passive Bonuses.
 */
export interface GamingHouseUpgradeDef {
  id: "subtick_srv" | "gym_kine" | "data_analyst";
  name: string;
  cost: number;
  desc: string;
  pracBonus: number;
  formBonus: number;
  healthBonus: number;
}

export const GAMING_HOUSE_UPGRADES: readonly GamingHouseUpgradeDef[] = [
  { id: "subtick_srv", name: "Serveur Privé Subtick", cost: 900, desc: "+3% PRAC/mois", pracBonus: 3, formBonus: 0, healthBonus: 0 },
  { id: "gym_kine", name: "Salle Sport & Kiné", cost: 1400, desc: "+3 Forme & +3 Santé/mois", pracBonus: 0, formBonus: 3, healthBonus: 3 },
  { id: "data_analyst", name: "Analyste Data & Anti-Strat", cost: 2200, desc: "+4% PRAC & +2 Forme/mois", pracBonus: 4, formBonus: 2, healthBonus: 0 }
];

export function getGamingHouseUpgradeText(
  upgradeId: GamingHouseUpgradeDef["id"],
  lang: LangCode = "fr"
): { name: string; desc: string } {
  switch (upgradeId) {
    case "subtick_srv":
      return {
        name: pickLang(lang, {
          fr: "Serveur Privé Subtick",
          en: "Private Subtick Server",
          es: "Servidor Privado Subtick",
          pt: "Servidor Privado Subtick",
          ru: "Приватный Subtick-сервер",
          de: "Privater Subtick-Server"
        }),
        desc: pickLang(lang, {
          fr: "+3% PRAC/mois",
          en: "+3% PRAC/mo",
          es: "+3% PRAC/mes",
          pt: "+3% PRAC/mês",
          ru: "+3% PRAC/мес.",
          de: "+3% PRAC/Mon."
        })
      };
    case "gym_kine":
      return {
        name: pickLang(lang, {
          fr: "Salle Sport & Kiné",
          en: "Gym & Physio Room",
          es: "Gimnasio y Fisio",
          pt: "Academia e Fisio",
          ru: "Спортзал и физио",
          de: "Gym & Physio-Raum"
        }),
        desc: pickLang(lang, {
          fr: "+3 Forme & +3 Santé/mois",
          en: "+3 Form & +3 Health/mo",
          es: "+3 Forma y +3 Salud/mes",
          pt: "+3 Forma e +3 Saúde/mês",
          ru: "+3 Форма и +3 Здоровье/мес.",
          de: "+3 Form & +3 Gesundheit/Mon."
        })
      };
    case "data_analyst":
      return {
        name: pickLang(lang, {
          fr: "Analyste Data & Anti-Strat",
          en: "Data & Anti-Strat Analyst",
          es: "Analista de Datos y Anti-Strat",
          pt: "Analista de Dados e Anti-Strat",
          ru: "Дата- и антистрат-аналитик",
          de: "Daten- & Anti-Strat-Analyst"
        }),
        desc: pickLang(lang, {
          fr: "+4% PRAC & +2 Forme/mois",
          en: "+4% PRAC & +2 Form/mo",
          es: "+4% PRAC y +2 Forma/mes",
          pt: "+4% PRAC e +2 Forma/mês",
          ru: "+4% PRAC и +2 Форма/мес.",
          de: "+4% PRAC & +2 Form/Mon."
        })
      };
  }
}

export function buyGamingHouseUpgrade(
  state: PlayerState,
  upgradeId: GamingHouseUpgradeDef["id"],
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const def = GAMING_HOUSE_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Amélioration introuvable.", en: "Upgrade not found.", es: "Mejora no encontrada.", pt: "Melhoria não encontrada.", ru: "Улучшение не найдено.", de: "Upgrade nicht gefunden." })
    };
  }
  const owned = state.gamingHouseUpgrades ?? [];
  if (owned.includes(def.id)) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Déjà installée.", en: "Already installed.", es: "Ya instalada.", pt: "Já instalada.", ru: "Уже установлено.", de: "Bereits installiert." })
    };
  }
  if (state.money < def.cost) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Budget insuffisant (${formatMoney(def.cost, lang)} requis).`,
        en: `Insufficient funds (${formatMoney(def.cost, lang)} required).`,
        es: `Saldo insuficiente (${formatMoney(def.cost, lang)} requeridos).`,
        pt: `Saldo insuficiente (${formatMoney(def.cost, lang)} necessários).`,
        ru: `Недостаточно средств (нужно ${formatMoney(def.cost, lang)}).`,
        de: `Nicht genug Geld (${formatMoney(def.cost, lang)} erforderlich).`
      })
    };
  }

  const loc = getGamingHouseUpgradeText(def.id, lang);
  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - def.cost) * 100) / 100,
      gamingHouseUpgrades: [...owned, def.id]
    },
    msg: pickLang(lang, {
      fr: `🏢 Gaming House : ${loc.name} installée (-${formatMoney(def.cost, lang)})`,
      en: `🏢 Gaming House: ${loc.name} installed (-${formatMoney(def.cost, lang)})`,
      es: `🏢 Gaming House: ${loc.name} instalada (-${formatMoney(def.cost, lang)})`,
      pt: `🏢 Gaming House: ${loc.name} instalada (-${formatMoney(def.cost, lang)})`,
      ru: `🏢 Gaming House: ${loc.name} установлено (-${formatMoney(def.cost, lang)})`,
      de: `🏢 Gaming House: ${loc.name} installiert (-${formatMoney(def.cost, lang)})`
    })
  };
}

export function tickGamingHouseUpgradesMonthly(
  state: PlayerState,
  lang: LangCode = "fr"
): { next: PlayerState; log: string | null } {
  const owned = state.gamingHouseUpgrades ?? [];
  if (owned.length === 0) return { next: state, log: null };
  let prac = 0;
  let form = 0;
  let health = 0;
  for (const id of owned) {
    const def = GAMING_HOUSE_UPGRADES.find((u) => u.id === id);
    if (!def) continue;
    prac += def.pracBonus;
    form += def.formBonus;
    health += def.healthBonus;
  }
  return {
    next: {
      ...state,
      pracLevel: clamp(state.pracLevel + prac),
      stats: {
        ...state.stats,
        form: clamp(state.stats.form + form),
        health: clamp(state.stats.health + health)
      }
    },
    log: pickLang(lang, {
      fr: `🏢 Gaming House (+${prac}% PRAC, +${form} Forme, +${health} Santé)`,
      en: `🏢 Gaming House (+${prac}% PRAC, +${form} Form, +${health} Health)`,
      es: `🏢 Gaming House (+${prac}% PRAC, +${form} Forma, +${health} Salud)`,
      pt: `🏢 Gaming House (+${prac}% PRAC, +${form} Forma, +${health} Saúde)`,
      ru: `🏢 Gaming House (+${prac}% PRAC, +${form} Форма, +${health} Здоровье)`,
      de: `🏢 Gaming House (+${prac}% PRAC, +${form} Form, +${health} Gesundheit)`
    })
  };
}

/**
 * LOT BB — Trophy Cabinet Summary.
 */
export function buildTrophyCabinetSummary(state: PlayerState): {
  majors: number;
  sTier: number;
  mvps: number;
  coachAwards: number;
  pickemCoins: number;
  grandSlamWins: number;
  namedMvpCount: number;
} {
  return {
    majors: state.majorsWon,
    sTier: state.sTierWins,
    mvps: state.mvps,
    coachAwards: state.coachAwards ?? 0,
    pickemCoins: (state.pickemMedals ?? []).length,
    grandSlamWins: state.grandSlamWins ?? 0,
    namedMvpCount: (state.namedMvpMedals ?? []).length
  };
}
