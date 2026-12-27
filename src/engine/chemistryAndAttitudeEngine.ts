import { pickLang } from "../i18n/uiText";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { calcTeamChemistry, clamp, formatMoney, getCareerRating } from "./utils";
import type { LangCode, PlayerState, RoleId, SocialPost } from "../types/game";

export interface TeamChemistryPairView {
  pairLabel: string;
  linkTitle: string;
  status: "sync" | "neutral" | "tension";
}

export interface TeamChemistryV2Report {
  score: number;
  statusLabel: "Machine Huilée" | "Honeymoon Period" | "Collectif Solide" | "Collectif Fragile" | "Vestiaire Fissuré";
  statusColor: string;
  matchBonusPct: number;
  tiltShieldPct: number;
  breakdown: {
    baseAffinity: number;
    roleSynergyBonus: number;
    tenureBonus: number;
    honeymoonBonus: number;
    barrierPenalty: number;
  };
  pairs: TeamChemistryPairView[];
}

function getPairLinkName(rA: RoleId, rB: RoleId): { title: string; bonus: number } | null {
  const pair = [rA, rB].sort().join("+");
  if (pair === "Entry+Support") return { title: "Flash Assist (Entry + Support)", bonus: 4 };
  if (pair === "AWPer+IGL") return { title: "Mid-Round Call (IGL + AWPer)", bonus: 4 };
  if (pair === "Entry+Lurker") return { title: "Split Map (Entry + Lurker)", bonus: 3 };
  if (pair === "IGL+Support") return { title: "Utility Setup (IGL + Support)", bonus: 3 };
  return null;
}

/**
 * LOT DC — Team Chemistry 2.0 combining affinity, role synergy, tenure, honeymoon & language barrier.
 */
export function computeTeamChemistryV2(state: PlayerState): TeamChemistryV2Report {
  const contract = state.contract;
  if (!contract) {
    return {
      score: 60,
      statusLabel: "Collectif Solide",
      statusColor: "var(--muted)",
      matchBonusPct: 0,
      tiltShieldPct: 0,
      breakdown: { baseAffinity: 60, roleSynergyBonus: 0, tenureBonus: 0, honeymoonBonus: 0, barrierPenalty: 0 },
      pairs: []
    };
  }
  const baseAffinity = calcTeamChemistry(contract.teammates);
  const mates = contract.teammates;
  const pairs: TeamChemistryPairView[] = [];
  let synergySum = 0;

  for (const mate of mates) {
    const link = getPairLinkName(state.role, mate.role);
    if (link) synergySum += link.bonus;
    const status: TeamChemistryPairView["status"] =
      mate.affinity >= 75 ? "sync" : mate.affinity < 45 ? "tension" : "neutral";
    pairs.push({
      pairLabel: `${state.name} (${state.role}) ↔ ${mate.name} (${mate.role})`,
      linkTitle: link ? link.title : `${state.role} / ${mate.role}`,
      status
    });
  }
  const roleSynergyBonus = clamp(synergySum, 0, 12);
  const tenureBonus = clamp(contract.monthsPlayed * 2, 0, 8);
  const honeymoonBonus = contract.monthsPlayed <= 1 ? 5 : 0;
  const barrierPenalty = -clamp((state.languageBarrierMonths ?? 0) * 3, 0, 10);
  const attitudeOffset = clamp(Math.round(((state.attitudeScore ?? 78) - 65) * 0.15), -8, 6);

  const score = clamp(
    baseAffinity + roleSynergyBonus + tenureBonus + honeymoonBonus + barrierPenalty + attitudeOffset,
    0,
    100
  );

  let statusLabel: TeamChemistryV2Report["statusLabel"] = "Collectif Solide";
  let statusColor = "var(--accent)";
  let matchBonusPct = 0;
  let tiltShieldPct = 0;

  if (score >= 85) {
    statusLabel = "Machine Huilée";
    statusColor = "var(--green)";
    matchBonusPct = 4;
    tiltShieldPct = 35;
  } else if (honeymoonBonus > 0 && score >= 68) {
    statusLabel = "Honeymoon Period";
    statusColor = "var(--ct)";
  } else if (score < 45) {
    statusLabel = "Vestiaire Fissuré";
    statusColor = "var(--red)";
    matchBonusPct = -4;
    tiltShieldPct = -25;
  } else if (score < 62) {
    statusLabel = "Collectif Fragile";
    statusColor = "var(--gold)";
  }

  return {
    score,
    statusLabel,
    statusColor,
    matchBonusPct,
    tiltShieldPct,
    breakdown: { baseAffinity, roleSynergyBonus, tenureBonus, honeymoonBonus, barrierPenalty },
    pairs
  };
}

export function runTeamCohesionAction(
  state: PlayerState,
  kind: "dinner" | "vod_5stack" | "ego_mediation",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.contract) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Contrat pro requis.",
        en: "Pro contract required.",
        es: "Contrato pro requerido.",
        pt: "Contrato pro necessário.",
        ru: "Требуется про-контракт.",
        de: "Profivertrag erforderlich."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "1 AP requis.",
        en: "1 AP required.",
        es: "1 AP requerido.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.lastChemistryActionMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Action Team Chemistry déjà effectuée ce mois-ci.",
        en: "Team Chemistry action already done this month.",
        es: "Acción de Química de equipo ya hecha este mes.",
        pt: "Ação de Química do time já feita este mês.",
        ru: "Действие командной химии уже выполнено в этом месяце.",
        de: "Team-Chemie-Aktion diesen Monat bereits genutzt."
      })
    };
  }
  const cost = kind === "dinner" ? (state.contract.tier === 1 ? 0 : 150) : 0;
  if (state.money < cost) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `${formatMoney(cost, lang)} requis.`,
        en: `${formatMoney(cost, lang)} required.`,
        es: `${formatMoney(cost, lang)} requeridos.`,
        pt: `${formatMoney(cost, lang)} necessários.`,
        ru: `Требуется ${formatMoney(cost, lang)}.`,
        de: `${formatMoney(cost, lang)} erforderlich.`
      })
    };
  }

  const affBoost = kind === "ego_mediation" ? 9 : kind === "vod_5stack" ? 7 : 6;
  const attitudeGain = kind === "ego_mediation" ? 6 : 3;
  const nextMates = state.contract.teammates.map((m) => ({
    ...m,
    affinity: clamp(m.affinity + (kind === "ego_mediation" && m.affinity < 55 ? affBoost + 5 : affBoost), 0, 100)
  }));
  const label =
    kind === "dinner"
      ? pickLang(lang, {
          fr: "Team Building / Dîner",
          en: "Team Building / Dinner",
          es: "Team Building / Cena",
          pt: "Team Building / Jantar",
          ru: "Тимбилдинг / Ужин",
          de: "Team-Building / Abendessen"
        })
      : kind === "vod_5stack"
        ? pickLang(lang, {
            fr: "VOD Review 5-Stack",
            en: "5-Stack VOD Review",
            es: "VOD Review 5-Stack",
            pt: "VOD Review 5-Stack",
            ru: "VOD-разбор (5-стак)",
            de: "5-Stack-VOD-Review"
          })
        : pickLang(lang, {
            fr: "Médiation d'Ego",
            en: "Ego Mediation",
            es: "Mediación de ego",
            pt: "Mediação de ego",
            ru: "Медиация эго",
            de: "Ego-Mediation"
          });

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money - cost) * 100) / 100,
      lastChemistryActionMonthKey: mk,
      attitudeScore: clamp((state.attitudeScore ?? 78) + attitudeGain, 0, 100),
      contract: {
        ...state.contract,
        trust: clamp(state.contract.trust + (kind === "vod_5stack" ? 4 : 3), 0, 100),
        teammates: nextMates
      }
    },
    msg: pickLang(lang, {
      fr: `🤝 ${label} validé (+${affBoost}% affinité, +${attitudeGain} Attitude) !`,
      en: `🤝 ${label} completed (+${affBoost}% affinity, +${attitudeGain} Attitude)!`,
      es: `🤝 ${label} completado (+${affBoost}% afinidad, +${attitudeGain} Actitud)!`,
      pt: `🤝 ${label} concluído (+${affBoost}% afinidade, +${attitudeGain} Atitude)!`,
      ru: `🤝 ${label} завершён (+${affBoost}% сыгр., +${attitudeGain} Настрой)!`,
      de: `🤝 ${label} abgeschlossen (+${affBoost}% Affinität, +${attitudeGain} Attitude)!`
    })
  };
}

export function startPreMajorBootcamp(
  state: PlayerState,
  targetEvent?: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const eventLabel = targetEvent ?? pickLang(lang, {
    fr: "Prochain Big Event / Major",
    en: "Next Big Event / Major",
    es: "Próximo Big Event / Major",
    pt: "Próximo Big Event / Major",
    ru: "След. Big Event / Major",
    de: "Nächstes Big Event / Major"
  });
  if (!state.contract) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Contrat pro requis.",
        en: "Pro contract required.",
        es: "Contrato pro requerido.",
        pt: "Contrato pro necessário.",
        ru: "Требуется про-контракт.",
        de: "Profivertrag erforderlich."
      })
    };
  }
  if (state.ap < 2) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "2 AP requis pour un Mini-Bootcamp 3 jours.",
        en: "2 AP required for a 3-day Mini-Bootcamp.",
        es: "2 AP requeridos para un Mini-Bootcamp de 3 días.",
        pt: "2 AP necessários para um Mini-Bootcamp de 3 dias.",
        ru: "Требуется 2 AP для 3-дневного мини-буткемпа.",
        de: "2 AP für ein 3-Tage-Mini-Bootcamp erforderlich."
      })
    };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.teamBootcampBuff?.expiresMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Mini-Bootcamp déjà actif ce mois-ci.",
        en: "Mini-Bootcamp already active this month.",
        es: "Mini-Bootcamp ya activo este mes.",
        pt: "Mini-Bootcamp já ativo este mês.",
        ru: "Мини-буткемп уже активен в этом месяце.",
        de: "Mini-Bootcamp diesen Monat bereits aktiv."
      })
    };
  }
  const cost = state.contract.tier === 1 ? 150 : 300;
  if (state.money < cost) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `${formatMoney(cost, lang)} requis (coût partagé).`,
        en: `${formatMoney(cost, lang)} required (shared cost).`,
        es: `${formatMoney(cost, lang)} requeridos (coste compartido).`,
        pt: `${formatMoney(cost, lang)} necessários (custo dividido).`,
        ru: `Требуется ${formatMoney(cost, lang)} (общие расходы).`,
        de: `${formatMoney(cost, lang)} erforderlich (geteilte Kosten).`
      })
    };
  }

  const boost = state.contract.tier === 1 ? 9 : 7;
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 2,
      money: Math.round((state.money - cost) * 100) / 100,
      teamBootcampBuff: { targetEvent: eventLabel, bonusPct: 4, expiresMonthKey: mk },
      contract: {
        ...state.contract,
        trust: clamp(state.contract.trust + 4, 0, 100),
        teammates: state.contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity + boost, 0, 100) }))
      },
      stats: { ...state.stats, sense: clamp(state.stats.sense + 1), energy: clamp(state.stats.energy - 10) }
    },
    msg: pickLang(lang, {
      fr: `🏕️ Mini-Bootcamp 3 jours (${eventLabel}) : +${boost}% Chimie & +4% tactique ce mois !`,
      en: `🏕️ 3-day Mini-Bootcamp (${eventLabel}): +${boost}% Chemistry & +4% tactics this month!`,
      es: `🏕️ Mini-Bootcamp 3 días (${eventLabel}): +${boost}% Química y +4% táctica este mes!`,
      pt: `🏕️ Mini-Bootcamp 3 dias (${eventLabel}): +${boost}% Química e +4% tática este mês!`,
      ru: `🏕️ 3-дневный мини-буткемп (${eventLabel}): +${boost}% Химия и +4% тактика в этом месяце!`,
      de: `🏕️ 3-Tage-Mini-Bootcamp (${eventLabel}): +${boost}% Chemie & +4% Taktik diesen Monat!`
    })
  };
}

// ── LOT DD — Critical Dialogues, Attitude & Toxic Star Bench / Kick ──────────
const DIALOGUE_BANK: ReadonlyArray<NonNullable<PlayerState["pendingCriticalDialogue"]>> = [
  {
    id: "igl_exec_clash",
    speaker: "IGL & Coach",
    title: "Tension tactique en débriefing",
    prompt: "L'IGL te reproche de prendre des duels solo hors-strat. Même avec 1.25 de rating, le vestiaire gronde.",
    kind: "post_match",
    choices: [
      { id: "adapt", label: "Accepter la critique et jouer pour le collectif", tone: "leader", attitudeDelta: 8, chemDelta: 8, trustDelta: 6, repDelta: 3, fanDelta: 200, summary: "Maturité saluée par le staff" },
      { id: "neutral", label: "Proposer un compromis sur les setups mid-round", tone: "neutral", attitudeDelta: 1, chemDelta: 2, trustDelta: 1, repDelta: 1, summary: "Compromis calme" },
      { id: "ego", label: "« Regardez le scoreboard, c'est moi qui vous carry »", tone: "toxic", attitudeDelta: -16, chemDelta: -14, trustDelta: -14, repDelta: -4, summary: "Clash d'ego majeur dans le vestiaire" }
    ]
  },
  {
    id: "rookie_shield",
    speaker: "Management",
    title: "Pression sur le rookie du roster",
    prompt: "Les fans attaquent votre jeune Support sur X après une sortie en playoffs. Tu prends la parole ?",
    kind: "locker_crisis",
    choices: [
      { id: "defend", label: "Prendre sa défense publiquement & partager la responsabilité", tone: "leader", attitudeDelta: 10, chemDelta: 10, trustDelta: 7, repDelta: 5, fanDelta: 600, summary: "Leadership unanimement respecté" },
      { id: "quiet", label: "Rester discret hors caméra", tone: "neutral", attitudeDelta: 0, chemDelta: -2, trustDelta: 0, repDelta: 0, summary: "Silence prudent" },
      { id: "blame", label: "Laisser entendre en interview qu'il n'a pas le niveau T1", tone: "toxic", attitudeDelta: -15, chemDelta: -16, trustDelta: -12, repDelta: -5, summary: "Ambiance toxique, le vestiaire se retourne contre toi" }
    ]
  },
  {
    id: "party_curfew",
    speaker: "Head Coach",
    title: "Sortie tardive la veille d'un match",
    prompt: "Le staff t'a vu rentrer à 3h du matin avant un quart de finale important.",
    kind: "discipline",
    choices: [
      { id: "apologize", label: "Présenter tes excuses devant le 5 et doubler la VOD review", tone: "leader", attitudeDelta: 6, chemDelta: 5, trustDelta: 4, repDelta: 2, summary: "Professionnalisme retrouvé" },
      { id: "shrug", label: "Minimiser l'incident sans t'excuser", tone: "toxic", attitudeDelta: -14, chemDelta: -9, trustDelta: -13, repDelta: -3, summary: "Avertissement disciplinaire" }
    ]
  }
];

export function getLocalizedCriticalDialogue(
  dlg: NonNullable<PlayerState["pendingCriticalDialogue"]>,
  lang: LangCode = "fr",
  careerRating?: number
): NonNullable<PlayerState["pendingCriticalDialogue"]> {
  const rTxt = typeof careerRating === "number" ? careerRating.toFixed(2) : "1.20";
  if (dlg.id === "igl_exec_clash") {
    return {
      ...dlg,
      speaker: pickLang(lang, { fr: "IGL & Coach", en: "IGL & Coach", es: "IGL y Coach", pt: "IGL e Coach", ru: "IGL и тренер", de: "IGL & Coach" }),
      title: pickLang(lang, {
        fr: "Tension tactique en débriefing",
        en: "Tactical tension in debrief",
        es: "Tensión táctica en el análisis",
        pt: "Tensão tática no debrief",
        ru: "Тактический спор на разборе",
        de: "Taktische Spannung im Debrief"
      }),
      prompt: pickLang(lang, {
        fr: "L'IGL te reproche de prendre des duels solo hors-strat. Même avec 1.25 de rating, le vestiaire gronde.",
        en: "Your IGL blames you for taking off-strat solo duels. Even at 1.25 rating, the locker room is uneasy.",
        es: "El IGL te reprocha buscar duelos solo fuera de táctica. Incluso con 1.25 de rating, el vestuario murmura.",
        pt: "O IGL reclama de duelos solo fora da tática. Mesmo com 1.25 de rating, o vestiário está tenso.",
        ru: "IGL упрекает тебя за соло-дуэли вне плана. Даже с рейтингом 1.25 в раздевалке напряжённо.",
        de: "Der IGL wirft dir Solo-Duelle abseits der Taktik vor. Selbst mit 1.25 Rating brodelt es in der Kabine."
      }),
      choices: dlg.choices.map((ch) =>
        ch.id === "adapt"
          ? {
              ...ch,
              label: pickLang(lang, {
                fr: "Accepter la critique et jouer pour le collectif",
                en: "Accept the critique and play for the team",
                es: "Aceptar la crítica y jugar para el equipo",
                pt: "Aceitar a crítica e jogar pelo coletivo",
                ru: "Принять критику и играть на команду",
                de: "Kritik annehmen und fürs Team spielen"
              }),
              summary: pickLang(lang, {
                fr: "Maturité saluée par le staff",
                en: "Maturity praised by the staff",
                es: "Madurez elogiada por el staff",
                pt: "Maturidade elogiada pela staff",
                ru: "Зрелость одобрена тренерским штабом",
                de: "Reife vom Staff gelobt"
              })
            }
          : ch.id === "neutral"
            ? {
                ...ch,
                label: pickLang(lang, {
                  fr: "Proposer un compromis sur les setups mid-round",
                  en: "Propose a compromise on mid-round setups",
                  es: "Proponer un acuerdo en los setups mid-round",
                  pt: "Propor um acordo nos setups mid-round",
                  ru: "Предложить компромисс по мид-раундам",
                  de: "Kompromiss bei Mid-Round-Setups vorschlagen"
                }),
                summary: pickLang(lang, {
                  fr: "Compromis calme",
                  en: "Calm compromise",
                  es: "Acuerdo sereno",
                  pt: "Acordo calmo",
                  ru: "Спокойный компромисс",
                  de: "Ruhiger Kompromiss"
                })
              }
            : {
                ...ch,
                label: pickLang(lang, {
                  fr: "« Regardez le scoreboard, c'est moi qui vous carry »",
                  en: "“Check the scoreboard, I'm carrying you”",
                  es: "«Mirad el marcador, yo os estoy carreando»",
                  pt: "“Olhem o placar, eu estou carregando vocês”",
                  ru: "«Гляньте табло, я вас тащу»",
                  de: "„Schaut aufs Scoreboard, ich carry euch“"
                }),
                summary: pickLang(lang, {
                  fr: "Clash d'ego majeur dans le vestiaire",
                  en: "Major ego clash in the locker room",
                  es: "Choque de egos grave en el vestuario",
                  pt: "Choque grave de ego no vestiário",
                  ru: "Жёсткий конфликт эго в раздевалке",
                  de: "Schwerer Ego-Konflikt in der Kabine"
                })
              }
      )
    };
  }
  if (dlg.id === "rookie_shield") {
    return {
      ...dlg,
      speaker: pickLang(lang, { fr: "Management", en: "Management", es: "Dirección", pt: "Diretoria", ru: "Руководство", de: "Management" }),
      title: pickLang(lang, {
        fr: "Pression sur le rookie du roster",
        en: "Pressure on the roster rookie",
        es: "Presión sobre el rookie del roster",
        pt: "Pressão sobre o rookie do elenco",
        ru: "Давление на новичка состава",
        de: "Druck auf den Roster-Rookie"
      }),
      prompt: pickLang(lang, {
        fr: "Les fans attaquent votre jeune Support sur X après une sortie en playoffs. Tu prends la parole ?",
        en: "Fans are bashing your young Support on X after a playoff exit. Do you speak up?",
        es: "Los fans atacan a tu joven Support en X tras caer en playoffs. ¿Hablas?",
        pt: "Os fãs atacam seu jovem Support no X após a queda nos playoffs. Você fala?",
        ru: "Фанаты критикуют молодого саппорта в X после вылета из плей-офф. Вступишься?",
        de: "Fans greifen euren jungen Support nach dem Playoff-Aus auf X an. Meldest du dich zu Wort?"
      }),
      choices: dlg.choices.map((ch) =>
        ch.id === "defend"
          ? {
              ...ch,
              label: pickLang(lang, {
                fr: "Prendre sa défense publiquement & partager la responsabilité",
                en: "Defend him publicly & share the blame",
                es: "Defenderlo en público y compartir la culpa",
                pt: "Defendê-lo publicamente e dividir a culpa",
                ru: "Публично защитить и разделить ответственность",
                de: "Öffentlich verteidigen & Verantwortung teilen"
              }),
              summary: pickLang(lang, {
                fr: "Leadership unanimement respecté",
                en: "Leadership widely respected",
                es: "Liderazgo respetado por todos",
                pt: "Liderança respeitada por todos",
                ru: "Лидерство заслужило общее уважение",
                de: "Leadership allgemein respektiert"
              })
            }
          : ch.id === "quiet"
            ? {
                ...ch,
                label: pickLang(lang, {
                  fr: "Rester discret hors caméra",
                  en: "Stay quiet off-camera",
                  es: "Guardar silencio fuera de cámaras",
                  pt: "Ficar em silêncio fora das câmeras",
                  ru: "Промолчать вне камеры",
                  de: "Ruhig bleiben abseits der Kamera"
                }),
                summary: pickLang(lang, {
                  fr: "Silence prudent",
                  en: "Cautious silence",
                  es: "Silencio prudente",
                  pt: "Silêncio prudente",
                  ru: "Осторожное молчание",
                  de: "Vorsichtiges Schweigen"
                })
              }
            : {
                ...ch,
                label: pickLang(lang, {
                  fr: "Laisser entendre en interview qu'il n'a pas le niveau T1",
                  en: "Hint in an interview he's not T1-ready",
                  es: "Insinuar en entrevista que no da nivel T1",
                  pt: "Sugerir em entrevista que ele não tem nível T1",
                  ru: "Намекнуть в интервью, что он не тянет T1",
                  de: "Im Interview andeuten, er sei nicht T1-reif"
                }),
                summary: pickLang(lang, {
                  fr: "Ambiance toxique, le vestiaire se retourne contre toi",
                  en: "Toxic mood, the locker room turns on you",
                  es: "Ambiente tóxico, el vestuario se vuelve contra ti",
                  pt: "Clima tóxico, o vestiário se vira contra você",
                  ru: "Токсичная атмосфера, команда отворачивается",
                  de: "Toxische Stimmung, die Kabine wendet sich gegen dich"
                })
              }
      )
    };
  }
  if (dlg.id === "party_curfew") {
    return {
      ...dlg,
      speaker: pickLang(lang, { fr: "Head Coach", en: "Head Coach", es: "Head Coach", pt: "Head Coach", ru: "Главный тренер", de: "Head Coach" }),
      title: pickLang(lang, {
        fr: "Sortie tardive la veille d'un match",
        en: "Late night out before match day",
        es: "Salida nocturna antes del partido",
        pt: "Saída tardia antes da partida",
        ru: "Поздняя прогулка накануне матча",
        de: "Lange Nacht vor dem Matchday"
      }),
      prompt: pickLang(lang, {
        fr: "Le staff t'a vu rentrer à 3h du matin avant un quart de finale important.",
        en: "Staff saw you return at 3 AM before a crucial quarterfinal.",
        es: "El staff te vio volver a las 3 AM antes de unos cuartos decisivos.",
        pt: "A staff viu você voltar às 3h antes das quartas decisivas.",
        ru: "Штаб видел, как ты вернулся в 3 утра перед важным четвертьфиналом.",
        de: "Das Staff sah dich um 3 Uhr nachts vor einem wichtigen Viertelfinale."
      }),
      choices: dlg.choices.map((ch) =>
        ch.id === "apologize"
          ? {
              ...ch,
              label: pickLang(lang, {
                fr: "Présenter tes excuses devant le 5 et doubler la VOD review",
                en: "Apologize to the squad & double VOD review",
                es: "Disculparte ante el equipo y doblar el VOD review",
                pt: "Pedir desculpas ao time e dobrar o VOD review",
                ru: "Извиниться перед пятёркой и удвоить разбор демо",
                de: "Beim Team entschuldigen & VOD-Review verdoppeln"
              }),
              summary: pickLang(lang, {
                fr: "Professionnalisme retrouvé",
                en: "Professionalism restored",
                es: "Profesionalismo recuperado",
                pt: "Profissionalismo retomado",
                ru: "Профессионализм восстановлен",
                de: "Professionalität wiederhergestellt"
              })
            }
          : {
              ...ch,
              label: pickLang(lang, {
                fr: "Minimiser l'incident sans t'excuser",
                en: "Downplay the incident without apologizing",
                es: "Minimizar el incidente sin disculparte",
                pt: "Minimizar o incidente sem pedir desculpas",
                ru: "Замять инцидент без извинений",
                de: "Den Vorfall ohne Entschuldigung herunterspielen"
              }),
              summary: pickLang(lang, {
                fr: "Avertissement disciplinaire",
                en: "Disciplinary warning",
                es: "Amonestación disciplinaria",
                pt: "Advertência disciplinar",
                ru: "Дисциплинарное предупреждение",
                de: "Disziplinarische Verwarnung"
              })
            }
      )
    };
  }
  if (dlg.id.startsWith("ultimatum_")) {
    return {
      ...dlg,
      speaker: pickLang(lang, { fr: "GM & Head Coach", en: "GM & Head Coach", es: "GM y Head Coach", pt: "GM e Head Coach", ru: "GM и гл. тренер", de: "GM & Head Coach" }),
      title: pickLang(lang, {
        fr: "⚠️ Ultimatum Vestiaire (Star Toxique)",
        en: "⚠️ Locker-Room Ultimatum (Toxic Star)",
        es: "⚠️ Ultimátum del vestuario (Estrella tóxica)",
        pt: "⚠️ Ultimato do vestiário (Estrela tóxica)",
        ru: "⚠️ Ультиматум раздевалки (Токсичная звезда)",
        de: "⚠️ Kabinen-Ultimatum (Toxischer Star)"
      }),
      prompt: pickLang(lang, {
        fr: `Ton niveau individuel (${rTxt} R) ne te protège plus : le roster refuse de continuer si ton attitude reste hostile.`,
        en: `Your individual level (${rTxt} R) won't shield you anymore: the roster refuses to continue if your attitude stays hostile.`,
        es: `Tu nivel individual (${rTxt} R) ya no te protege: el equipo se niega a seguir si tu actitud sigue hostil.`,
        pt: `Seu nível individual (${rTxt} R) não te protege mais: o elenco recusa continuar se sua atitude seguir hostil.`,
        ru: `Личный уровень (${rTxt} R) больше не спасает: состав отказывается играть при твоей токсичности.`,
        de: `Deine Einzelleistung (${rTxt} R) schützt dich nicht mehr: Das Roster verweigert die Zusammenarbeit bei feindseligem Verhalten.`
      }),
      choices: dlg.choices.map((ch) =>
        ch.id === "humble"
          ? {
              ...ch,
              label: pickLang(lang, {
                fr: "Assumer et repartir sur des bases saines",
                en: "Own up and reset on healthy terms",
                es: "Asumirlo y empezar de cero",
                pt: "Assumir e recomeçar com bases saudáveis",
                ru: "Признать вину и начать с чистого листа",
                de: "Verantwortung übernehmen & neu starten"
              }),
              summary: pickLang(lang, {
                fr: "Désamorçage réussi",
                en: "Crisis defused",
                es: "Crisis desactivada",
                pt: "Crise desarmada",
                ru: "Конфликт погашен",
                de: "Krise entschärft"
              })
            }
          : {
              ...ch,
              label: pickLang(lang, {
                fr: "« Banc ou pas, je ne changerai rien »",
                en: "“Bench me or not, I won't change”",
                es: "«Banquillo o no, no cambiaré nada»",
                pt: "“Banco ou não, não vou mudar nada”",
                ru: "«Хоть на скамейку — меняться не буду»",
                de: "„Bank oder nicht, ich ändere nichts“"
              }),
              summary: pickLang(lang, {
                fr: "Rupture imminente",
                en: "Split imminent",
                es: "Ruptura inminente",
                pt: "Ruptura iminente",
                ru: "Разрыв неизбежен",
                de: "Trennung unmittelbar bevorstehend"
              })
            }
      )
    };
  }
  return dlg;
}

export function rollCriticalDialogue(
  state: PlayerState,
  trigger: "post_match" | "monthly",
  lang: LangCode = "fr"
): PlayerState {
  if (!state.contract || state.pendingCriticalDialogue || state.banType || state.ended) return state;
  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.matchesPlayed * 19 + state.month * 31 + 11);
  const prob = trigger === "post_match" ? 0.24 : 0.3;
  if (rng() > prob) return state;

  const att = state.attitudeScore ?? 78;
  const pool =
    att < 48 && !state.lockerWarnings
      ? [
          {
            id: `ultimatum_${state.year}_${state.month}`,
            speaker: "GM & Head Coach",
            title: "⚠️ Ultimatum Vestiaire (Star Toxique)",
            prompt: `Ton niveau individuel (${getCareerRating(state).toFixed(2)} R) ne te protège plus : le roster refuse de continuer si ton attitude reste hostile.`,
            kind: "ultimatum" as const,
            choices: [
              { id: "humble", label: "Assumer et repartir sur des bases saines", tone: "leader" as const, attitudeDelta: 16, chemDelta: 10, trustDelta: 10, repDelta: 2, summary: "Désamorçage réussi" },
              { id: "defy", label: "« Banc ou pas, je ne changerai rien »", tone: "toxic" as const, attitudeDelta: -18, chemDelta: -14, trustDelta: -18, repDelta: -6, summary: "Rupture imminente" }
            ]
          }
        ]
      : DIALOGUE_BANK;

  const picked = pool[randIntWithRng(rng, 0, pool.length - 1)]!;
  return { ...state, pendingCriticalDialogue: getLocalizedCriticalDialogue(picked, lang, getCareerRating(state)) };
}

export function resolveCriticalDialogue(
  state: PlayerState,
  choiceId: string,
  lang: LangCode = "fr"
): { next: PlayerState; log: string } {
  const dlg = state.pendingCriticalDialogue;
  if (!dlg) return { next: state, log: "" };
  const locDlg = getLocalizedCriticalDialogue(dlg, lang, getCareerRating(state));
  const choice = locDlg.choices.find((c) => c.id === choiceId) ?? locDlg.choices[0]!;
  const nextAtt = clamp((state.attitudeScore ?? 78) + choice.attitudeDelta, 0, 100);
  const nextContract = state.contract
    ? {
        ...state.contract,
        trust: clamp(state.contract.trust + choice.trustDelta, 0, 100),
        teammates: state.contract.teammates.map((m) => ({
          ...m,
          affinity: clamp(m.affinity + choice.chemDelta, 0, 100)
        }))
      }
    : null;

  const afterChoice: PlayerState = {
    ...state,
    pendingCriticalDialogue: null,
    attitudeScore: nextAtt,
    contract: nextContract,
    fans: state.fans + (choice.fanDelta ?? 0),
    stats: { ...state.stats, rep: clamp(state.stats.rep + choice.repDelta, 0, 100) }
  };

  const consequences = evaluateBehaviorConsequences(afterChoice, lang);
  return {
    next: consequences.next,
    log: [`💬 ${locDlg.title} : ${choice.summary}`, ...consequences.logs].join(" • ")
  };
}

/**
 * Even the #1 Rating star can get warned, benched for behavior, or kicked from the team (mutiny),
 * OR promoted Captain with a salary bump for exemplary leadership.
 */
export function evaluateBehaviorConsequences(
  state: PlayerState,
  lang: LangCode = "fr"
): { next: PlayerState; logs: string[] } {
  if (!state.contract || state.banType || state.ended) return { next: state, logs: [] };
  const att = state.attitudeScore ?? 78;
  const chem = computeTeamChemistryV2(state).score;
  const logs: string[] = [];
  let next = { ...state };
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const socialAdditions: SocialPost[] = [];

  // Positive path: Captain promotion + surprise 6% raise
  if (att >= 86 && chem >= 80 && !next.contract!.benched && next.contract!.monthsPlayed >= 2 && !next.captainRank) {
    next = {
      ...next,
      captainRank: true,
      contract: {
        ...next.contract!,
        salary: Math.round(next.contract!.salary * 1.06),
        trust: clamp(next.contract!.trust + 8, 0, 100)
      }
    };
    const team = next.contract!.teamName;
    logs.push(pickLang(lang, {
      fr: `🎖️ Promu Capitaine de ${team} (+6% salaire) !`,
      en: `🎖️ Promoted to Captain of ${team} (+6% salary)!`,
      es: `🎖️ ¡Ascendido a Capitán de ${team} (+6% salario)!`,
      pt: `🎖️ Promovido a Capitão da ${team} (+6% salário)!`,
      ru: `🎖️ Назначен капитаном ${team} (+6% зарплата)!`,
      de: `🎖️ Zum Kapitän von ${team} ernannt (+6% Gehalt)!`
    }));
    socialAdditions.push({
      id: `captain-${state.year}-${state.month}-${state.fans}`,
      author: "HLTV Confirmed",
      handle: "@HLTVorg",
      role: "journalist",
      verified: true,
      category: "results",
      text: pickLang(lang, {
        fr: `🎖️ LEADERSHIP : ${team} nomme ${state.name} capitaine après une cohésion exemplaire.`,
        en: `🎖️ LEADERSHIP: ${team} names ${state.name} captain after exemplary cohesion.`,
        es: `🎖️ LIDERAZGO: ${team} nombra capitán a ${state.name} tras una cohesión ejemplar.`,
        pt: `🎖️ LIDERANÇA: ${team} nomeia ${state.name} capitão após coesão exemplar.`,
        ru: `🎖️ ЛИДЕРСТВО: ${team} назначает ${state.name} капитаном за образцовую сплочённость.`,
        de: `🎖️ LEADERSHIP: ${team} ernennt ${state.name} nach starkem Teamgeist zum Kapitän.`
      }),
      likes: 980,
      retweets: 170,
      date: dateStr
    });
  }

  // Toxic Star path: even >= 1.25 Rating star gets warned -> benched -> kicked
  const badAttitude = att < 42 || (att < 52 && chem < 42);
  if (badAttitude) {
    const warnings = (next.lockerWarnings ?? 0) + 1;
    next.lockerWarnings = warnings;

    if (next.contract!.benched && (next.benchReason === "behavior" || warnings >= 3) && att < 32) {
      const lostOrg = next.contract!.teamName;
      next = {
        ...next,
        contract: null,
        captainRank: false,
        benchReason: "behavior",
        redemptionRequired: true,
        stats: { ...next.stats, rep: clamp(next.stats.rep - 10, 0, 100) }
      };
      const curR = getCareerRating(state).toFixed(2);
      logs.push(pickLang(lang, {
        fr: `💥 KICKÉ de ${lostOrg} : rupture de contrat pour comportement toxique malgré tes stats !`,
        en: `💥 KICKED from ${lostOrg}: contract terminated for toxic behavior despite your stats!`,
        es: `💥 EXPULSADO de ${lostOrg}: contrato rescindido por conducta tóxica pese a tus stats!`,
        pt: `💥 EXPULSO da ${lostOrg}: contrato rescindido por comportamento tóxico apesar das stats!`,
        ru: `💥 КИК из ${lostOrg}: контракт расторгнут за токсичность, несмотря на статистику!`,
        de: `💥 GEKICKT von ${lostOrg}: Vertrag trotz starker Stats wegen toxischem Verhalten aufgelöst!`
      }));
      socialAdditions.push({
        id: `kick-${state.year}-${state.month}-${state.matchesPlayed}-${state.fans}`,
        author: "OverDrive",
        handle: "@ABOverDrive",
        role: "insider",
        verified: true,
        category: "drama",
        text: pickLang(lang, {
          fr: `🚨 MUTINY : ${lostOrg} écarte et vire ${state.name} (${curR} R) pour graves différends internes !`,
          en: `🚨 MUTINY: ${lostOrg} removes and fires ${state.name} (${curR} R) over severe internal rifts!`,
          es: `🚨 MOTÍN: ${lostOrg} aparta y despide a ${state.name} (${curR} R) por graves conflictos internos!`,
          pt: `🚨 MOTIM: ${lostOrg} afasta e demite ${state.name} (${curR} R) por graves conflitos internos!`,
          ru: `🚨 БУНТ: ${lostOrg} выгоняет ${state.name} (${curR} R) из-за серьёзного конфликта внутри!`,
          de: `🚨 MEUTEREI: ${lostOrg} wirft ${state.name} (${curR} R) wegen schwerer interner Konflikte raus!`
        }),
        likes: 2800,
        retweets: 740,
        date: dateStr
      });
    } else if (!next.contract!.benched && (warnings >= 2 || att < 30)) {
      const team = next.contract!.teamName;
      const curR = getCareerRating(state).toFixed(2);
      next = {
        ...next,
        benchReason: "behavior",
        captainRank: false,
        contract: { ...next.contract!, benched: true, trust: Math.min(next.contract!.trust, 30) }
      };
      logs.push(pickLang(lang, {
        fr: `🪑 BENCH COMPORTEMENTAL par ${team} malgré ton Rating (${curR} R) !`,
        en: `🪑 BEHAVIOR BENCH by ${team} despite your Rating (${curR} R)!`,
        es: `🪑 BANQUILLO DISCIPLINARIO en ${team} pese a tu Rating (${curR} R)!`,
        pt: `🪑 BANCO DISCIPLINAR na ${team} apesar do seu Rating (${curR} R)!`,
        ru: `🪑 БЕНЧ ЗА ПОВЕДЕНИЕ в ${team}, несмотря на рейтинг (${curR} R)!`,
        de: `🪑 DISZIPLINAR-BANK bei ${team} trotz deines Ratings (${curR} R)!`
      }));
      socialAdditions.push({
        id: `bench-beh-${state.year}-${state.month}-${state.fans}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "drama",
        text: pickLang(lang, {
          fr: `🪑 OFFICIEL : ${team} place ${state.name} sur le banc pour raisons comportementales malgré son niveau individuel.`,
          en: `🪑 OFFICIAL: ${team} benches ${state.name} for behavioral reasons despite individual level.`,
          es: `🪑 OFICIAL: ${team} envía al banquillo a ${state.name} por conducta pese a su nivel individual.`,
          pt: `🪑 OFICIAL: ${team} coloca ${state.name} no banco por comportamento apesar do nível individual.`,
          ru: `🪑 ОФИЦИАЛЬНО: ${team} сажает ${state.name} на скамейку за поведение, несмотря на уровень игры.`,
          de: `🪑 OFFIZIELL: ${team} setzt ${state.name} trotz starker Einzelleistung aus disziplinarischen Gründen auf die Bank.`
        }),
        likes: 1940,
        retweets: 430,
        date: dateStr
      });
    } else if (warnings === 1) {
      const team = next.contract!.teamName;
      logs.push(pickLang(lang, {
        fr: `⚠️ Avertissement vestiaire chez ${team} (Attitude ${att}%) : calme le jeu ou c'est le banc.`,
        en: `⚠️ Locker-room warning at ${team} (Attitude ${att}%): cool down or hit the bench.`,
        es: `⚠️ Aviso en el vestuario de ${team} (Actitud ${att}%): cálmate o al banquillo.`,
        pt: `⚠️ Aviso no vestiário da ${team} (Atitude ${att}%): acalme-se ou vai pro banco.`,
        ru: `⚠️ Предупреждение в раздевалке ${team} (Настрой ${att}%): остынь, иначе скамейка.`,
        de: `⚠️ Kabinen-Verwarnung bei ${team} (Attitude ${att}%): beruhig dich oder ab auf die Bank.`
      }));
    }
  } else if (next.contract!.benched && next.benchReason === "behavior" && att >= 62 && chem >= 60) {
    const team = next.contract!.teamName;
    next = {
      ...next,
      benchReason: null,
      lockerWarnings: Math.max(0, (next.lockerWarnings ?? 1) - 1),
      contract: { ...next.contract!, benched: false, trust: clamp(next.contract!.trust + 12, 0, 100) }
    };
    logs.push(pickLang(lang, {
      fr: `✅ Réintégré dans le 5 de ${team} grâce à ton attitude retrouvée !`,
      en: `✅ Reinstated to ${team}'s starting 5 thanks to your improved attitude!`,
      es: `✅ Reintegrado al quinteto titular de ${team} gracias a tu mejor actitud!`,
      pt: `✅ Reintegrado ao quinteto da ${team} graças à sua nova atitude!`,
      ru: `✅ Возвращён в основу ${team} благодаря исправленному поведению!`,
      de: `✅ Dank besserer Einstellung zurück in die Starting 5 von ${team}!`
    }));
  }

  if (socialAdditions.length > 0) {
    next.socialFeed = appendSocialPosts(next.socialFeed, socialAdditions);
  }
  return { next, logs };
}

export function performPublicRedemption(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.redemptionRequired) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Aucune rédemption requise.",
        en: "No redemption required.",
        es: "No se requiere redención.",
        pt: "Nenhuma redenção necessária.",
        ru: "Извинения не требуются.",
        de: "Keine Wiedergutmachung nötig."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "1 AP requis.",
        en: "1 AP required.",
        es: "1 AP requerido.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      redemptionRequired: false,
      benchReason: null,
      lockerWarnings: 0,
      attitudeScore: clamp(Math.max(62, (state.attitudeScore ?? 40) + 22), 0, 100),
      stats: { ...state.stats, rep: clamp(state.stats.rep + 4, 0, 100), mental: clamp(state.stats.mental + 4, 0, 100) }
    },
    msg: pickLang(lang, {
      fr: "🕊️ Excuses publiques sincères acceptées : réputation stabilisée et voie de retour ouverte !",
      en: "🕊️ Sincere public apology accepted: reputation stabilized and path back opened!",
      es: "🕊️ Disculpas públicas aceptadas: ¡reputación estabilizada y vuelta abierta!",
      pt: "🕊️ Desculpas públicas aceitas: reputação estabilizada e retorno aberto!",
      ru: "🕊️ Искренние извинения приняты: репутация стабильна, путь назад открыт!",
      de: "🕊️ Öffentliche Entschuldigung angenommen: Ruf stabilisiert, Rückkehr offen!"
    })
  };
}
