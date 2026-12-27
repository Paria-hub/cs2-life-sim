import { getActiveMapPoolForDate } from "../data/mapPoolsByEra";
import type { LangCode } from "../i18n";
import { pickLang } from "../i18n/uiText";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { clamp, formatMoney } from "./utils";
import type { PlayerState } from "../types/game";

// ── Lot M: Mode Coach Live BO3 ───────────────────────────────────────────────
export function startLiveCoachBo3(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  if (!state.isCoach && !state.ownTeam?.org) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Rôle Coach (HoF) ou Structure requise.",
        en: "Coach role (HoF) or Org required.",
        es: "Rol Coach (HoF) o Club requerido.",
        pt: "Cargo Coach (HoF) ou Org necessário.",
        ru: "Требуется роль тренера (HoF) или клуба.",
        de: "Coach-Rolle (HoF) oder Org nötig."
      })
    };
  }
  if (state.liveCoachMatch && !state.liveCoachMatch.finished) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Match Coach BO3 déjà en cours.",
        en: "Coach BO3 match already running.",
        es: "Partido Coach BO3 ya en curso.",
        pt: "Partida Coach BO3 já em andamento.",
        ru: "Матч тренера BO3 уже идёт.",
        de: "Coach-BO3 läuft bereits."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "1 AP requis.",
        en: "1 AP required.",
        es: "Se requiere 1 AP.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }

  const pool = getActiveMapPoolForDate(state.year, state.month);
  const maps = [pool[0] ?? "Mirage", pool[1] ?? "Inferno", pool[2] ?? "Nuke"];
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      liveCoachMatch: {
        mapNames: maps,
        mapIndex: 0,
        scoreUs: 0,
        scoreThem: 0,
        momentum: 50,
        timeoutsLeft: 2,
        finished: false,
        won: false
      }
    }
  };
}

export function stepLiveCoachBo3(
  state: PlayerState,
  useTimeout: boolean,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; mapWon?: boolean; reason?: string } {
  const m = state.liveCoachMatch;
  if (!m || m.finished) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Aucun match Coach actif.",
        en: "No active Coach match.",
        es: "Ningún partido Coach activo.",
        pt: "Nenhuma partida Coach ativa.",
        ru: "Нет активного матча тренера.",
        de: "Kein aktives Coach-Match."
      })
    };
  }
  if (useTimeout && m.timeoutsLeft <= 0) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Plus de timeouts.",
        en: "No timeouts left.",
        es: "Sin pausas restantes.",
        pt: "Sem pausas restantes.",
        ru: "Тайм-ауты закончились.",
        de: "Keine Auszeiten mehr."
      })
    };
  }

  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + m.mapIndex);
  const timeoutBoost = useTimeout ? 0.14 : 0;
  const stratBoost = (state.stratbook?.reduce((s, st) => s + st.level, 0) ?? 0) * 0.008;
  const winProb = clamp(0.48 + (state.stats.sense - 55) * 0.003 + timeoutBoost + stratBoost + (m.momentum - 50) * 0.002, 0.25, 0.85);
  const mapWon = rng() < winProb;

  const scoreUs = m.scoreUs + (mapWon ? 1 : 0);
  const scoreThem = m.scoreThem + (mapWon ? 0 : 1);
  const finished = scoreUs >= 2 || scoreThem >= 2;
  const won = scoreUs >= 2;
  const prize = finished && won ? randIntWithRng(rng, 1200, 3500) : 0;
  const awardCoach = finished && won && rng() < 0.25;

  return {
    ok: true,
    mapWon,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      money: Math.round((state.money + prize) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
      coachAwards: (state.coachAwards ?? 0) + (awardCoach ? 1 : 0),
      liveCoachMatch: {
        ...m,
        mapIndex: finished ? m.mapIndex : m.mapIndex + 1,
        scoreUs,
        scoreThem,
        momentum: clamp(m.momentum + (mapWon ? 15 : -12) + (useTimeout ? 12 : 0), 10, 95),
        timeoutsLeft: useTimeout ? m.timeoutsLeft - 1 : m.timeoutsLeft,
        finished,
        won
      }
    }
  };
}

// ── Lot N: Équipement & Config Pro ───────────────────────────────────────────
export interface ProGearDef {
  id: string;
  name: string;
  cost: number;
  aimBonus: number;
  hzUpgrade?: 240 | 360 | 540;
}

export const PRO_GEAR_ITEMS: readonly ProGearDef[] = [
  { id: "mouse_superlight", name: "Kit Patins Verre + Bungee Pro (8kHz)", cost: 160, aimBonus: 2 },
  { id: "pad_artisan", name: "Grip Tape Pro & Manchette Esport", cost: 90, aimBonus: 1 },
  { id: "mon_360hz", name: "Calibration Couleur & Low-Blur Lab", cost: 580, aimBonus: 3, hzUpgrade: 360 },
  { id: "mon_540hz", name: "Kit Overdrive & Dock LAN Pro (540Hz)", cost: 950, aimBonus: 4, hzUpgrade: 540 }
];

export function buyProGear(
  state: PlayerState,
  gearId: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  const def = PRO_GEAR_ITEMS.find((g) => g.id === gearId);
  if (!def) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Équipement inconnu.",
        en: "Unknown gear.",
        es: "Equipo desconocido.",
        pt: "Equipamento desconhecido.",
        ru: "Неизвестное снаряжение.",
        de: "Unbekannte Ausrüstung."
      })
    };
  }
  const cfg = state.proConfig ?? { dpi: 400, sens: 2.0, res: "4:3 Stretched" as const, hz: 60 as const, gearOwned: [] };
  if (cfg.gearOwned.includes(gearId)) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Déjà possédé.",
        en: "Already owned.",
        es: "Ya lo tienes.",
        pt: "Já possuído.",
        ru: "Уже куплено.",
        de: "Bereits im Besitz."
      })
    };
  }
  if (state.money < def.cost) {
    const costStr = formatMoney(def.cost, lang);
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `Requiert ${costStr}.`,
        en: `Requires ${costStr}.`,
        es: `Requiere ${costStr}.`,
        pt: `Requer ${costStr}.`,
        ru: `Требуется ${costStr}.`,
        de: `Erfordert ${costStr}.`
      })
    };
  }

  const nextHz = def.hzUpgrade && def.hzUpgrade > cfg.hz ? def.hzUpgrade : cfg.hz;
  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - def.cost) * 100) / 100,
      stats: { ...state.stats, aim: clamp(state.stats.aim + def.aimBonus, 10, 100) },
      proConfig: { ...cfg, hz: nextHz, gearOwned: [...cfg.gearOwned, gearId] }
    }
  };
}

export function updateProSettings(
  state: PlayerState,
  patch: Partial<{ dpi: number; sens: number; res: "4:3 Stretched" | "16:9 Native" | "16:10" }>
): PlayerState {
  const cfg = state.proConfig ?? { dpi: 400, sens: 2.0, res: "4:3 Stretched" as const, hz: 60 as const, gearOwned: [] };
  return {
    ...state,
    proConfig: {
      ...cfg,
      dpi: patch.dpi !== undefined ? clamp(Math.round(patch.dpi), 200, 3200) : cfg.dpi,
      sens: patch.sens !== undefined ? clamp(Number(patch.sens.toFixed(2)), 0.3, 6.0) : cfg.sens,
      res: patch.res ?? cfg.res
    }
  };
}

// ── Lot O: Scénarios de Vestiaire (Internal Drama) ───────────────────────────
function getLockerDramas(lang: LangCode = "fr") {
  return [
    {
      id: "ego_clash",
      title: pickLang(lang, {
        fr: "Conflit d'ego dans le vestiaire",
        en: "Locker room ego clash",
        es: "Choque de egos en el vestuario",
        pt: "Choque de egos no vestiário",
        ru: "Конфликт эго в раздевалке",
        de: "Ego-Konflikt in der Kabine"
      }),
      desc: pickLang(lang, {
        fr: "Deux coéquipiers se disputent les spots stars sur Mirage et menacent de tilt.",
        en: "Two teammates argue over star spots on Mirage and threaten to tilt.",
        es: "Dos compañeros discuten por los puestos estrella en Mirage.",
        pt: "Dois colegas discutem pelas posições estrela na Mirage.",
        ru: "Два тиммейта спорят за ключевые позиции на Mirage.",
        de: "Zwei Mitspieler streiten um Star-Spots auf Mirage."
      }),
      choices: [
        {
          label: pickLang(lang, {
            fr: "Médiation ferme (IGL)",
            en: "Firm mediation (IGL)",
            es: "Mediación firme (IGL)",
            pt: "Mediação firme (IGL)",
            ru: "Жёсткое посредничество (IGL)",
            de: "Klare Vermittlung (IGL)"
          }),
          chemDelta: 8,
          trustDelta: 4,
          repDelta: 1
        },
        {
          label: pickLang(lang, {
            fr: "Laisser faire en prac",
            en: "Let them sort it in prac",
            es: "Dejar que lo arreglen en prac",
            pt: "Deixar resolverem no treino",
            ru: "Решить на праке",
            de: "Im Prac klären lassen"
          }),
          chemDelta: -6,
          trustDelta: -2,
          repDelta: 0
        }
      ]
    },
    {
      id: "role_swap",
      title: pickLang(lang, {
        fr: "Demande de changement de rôle",
        en: "Role swap request",
        es: "Petición de cambio de rol",
        pt: "Pedido de troca de função",
        ru: "Запрос на смену роли",
        de: "Wunsch nach Rollenwechsel"
      }),
      desc: pickLang(lang, {
        fr: "Ton entry fragger veut passer lurker pour booster ses stats HLTV.",
        en: "Your entry fragger wants to switch to lurker to boost HLTV stats.",
        es: "Tu entry fragger quiere pasar a lurker para subir sus stats.",
        pt: "Seu entry quer virar lurker para subir as stats HLTV.",
        ru: "Ваш энтри хочет стать люркером ради статы HLTV.",
        de: "Dein Entry will auf Lurker wechseln für bessere Stats."
      }),
      choices: [
        {
          label: pickLang(lang, {
            fr: "Tester le swap en scrim",
            en: "Test swap in scrim",
            es: "Probar cambio en scrim",
            pt: "Testar troca em scrim",
            ru: "Протестировать в скриме",
            de: "Wechsel im Scrim testen"
          }),
          chemDelta: 5,
          trustDelta: 3,
          repDelta: 1
        },
        {
          label: pickLang(lang, {
            fr: "Refuser pour l'équilibre",
            en: "Decline for team balance",
            es: "Rechazar por equilibrio",
            pt: "Recusar pelo equilíbrio",
            ru: "Отказать ради баланса",
            de: "Für Balance ablehnen"
          }),
          chemDelta: -3,
          trustDelta: 2,
          repDelta: 0
        }
      ]
    }
  ];
}

export function rollLockerDramaIfContract(state: PlayerState, lang: LangCode = "fr"): PlayerState {
  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.month * 13 + state.year + state.matchesPlayed);
  if (!state.contract || state.pendingLockerDrama || rng() > 0.22) return state;
  const dramas = getLockerDramas(lang);
  const picked = dramas[randIntWithRng(rng, 0, dramas.length - 1)]!;
  return { ...state, pendingLockerDrama: picked };
}

export function resolveLockerDrama(state: PlayerState, choiceIdx: number): PlayerState {
  const drama = state.pendingLockerDrama;
  if (!drama) return state;
  const ch = drama.choices[choiceIdx] ?? drama.choices[0]!;
  const nextContract = state.contract
    ? {
        ...state.contract,
        trust: clamp(state.contract.trust + ch.trustDelta, 0, 100),
        teammates: state.contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity + ch.chemDelta, 0, 100) }))
      }
    : null;
  return {
    ...state,
    pendingLockerDrama: null,
    contract: nextContract,
    stats: { ...state.stats, rep: clamp(state.stats.rep + ch.repDelta, 0, 100) }
  };
}

// ── Lot P: Seed de Run ───────────────────────────────────────────────────────
export function generateRunSeed(year: number, role: string): string {
  const randHex = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");
  return `CS2-${year}-${role.slice(0, 3).toUpperCase()}-${randHex}`;
}
