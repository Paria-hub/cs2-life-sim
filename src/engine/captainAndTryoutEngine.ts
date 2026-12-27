import { getFullYearEvents } from "../data/eventCalendar";
import { getEraTeams, TIER_CONTRACT_RULES } from "../data/gameData";
import { getTeamRosterForYear } from "../data/rostersByEra";
import { pickLang } from "../i18n/uiText";
import { computeTeamChemistryV2 } from "./chemistryAndAttitudeEngine";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, formatMoney, getCareerRating, getEraScaledSalaryRange } from "./utils";
import type { LangCode, PlayerState, RoleId, SocialPost, Teammate } from "../types/game";

// ── LOT DN — Captain Power: Kick/Trade Teammates & Coach + Backlash ──────────
export function getCaptainQuarterKey(year: number, month: number): string {
  return `${year}-Q${Math.floor(month / 3) + 1}`;
}

function buildReplacementCandidate(
  state: PlayerState,
  targetRole: RoleId,
  existingNames: Set<string>,
  rng: () => number
): { mate: Teammate; isInternational: boolean } {
  const eraTeams = getEraTeams(state.year).filter((t) => t.name !== state.contract?.teamName);
  const candidates: Array<{ name: string; flag: string; role: RoleId; rating: number; country: string }> = [];
  for (const t of eraTeams) {
    const roster = getTeamRosterForYear(t.name, state.year) ?? [];
    for (const m of roster) {
      if (!existingNames.has(m.name.toLowerCase())) {
        candidates.push({ name: m.name, flag: m.flag, role: m.role, rating: m.rating, country: t.country });
      }
    }
  }
  const roleMatches = candidates.filter((c) => c.role === targetRole);
  const pool = roleMatches.length > 0 ? roleMatches : candidates;
  const picked = pool[randIntWithRng(rng, 0, Math.max(0, pool.length - 1))];
  if (!picked) {
    return {
      mate: {
        id: `cap_rec_${state.year}_${state.month}`,
        name: "Rookie Prospect",
        flag: state.originFlag,
        role: targetRole,
        age: 19,
        affinity: 62,
        rating: 1.07
      },
      isInternational: false
    };
  }
  return {
    mate: {
      id: `cap_rec_${picked.name.toLowerCase().replace(/[^a-z0-9]/g, "")}_${state.year}`,
      name: picked.name,
      flag: picked.flag,
      role: picked.role,
      age: randIntWithRng(rng, 19, 27),
      affinity: 60,
      rating: clamp(Number(picked.rating.toFixed(2)), 0.94, 1.32)
    },
    isInternational: picked.flag !== state.originFlag && picked.country !== state.contract?.country
  };
}

function buildBoardCrisisDialogue(
  state: PlayerState,
  actionDesc: string,
  reason: string,
  lang: LangCode = "fr"
): NonNullable<PlayerState["pendingCriticalDialogue"]> {
  return {
    id: `cap_crisis_${state.year}_${state.month}_${state.captainMovesCount ?? 0}`,
    speaker: pickLang(lang, { fr: "Direction & GM", en: "Board & GM", es: "Directiva y GM", pt: "Diretoria e GM", ru: "Руководство и GM", de: "Vorstand & GM" }),
    title: pickLang(lang, { fr: "⚠️ Crise du Brassard de Capitaine", en: "⚠️ Captaincy Crisis", es: "⚠️ Crisis de la Capitanía", pt: "⚠️ Crise da Capitania", ru: "⚠️ Кризис капитанства", de: "⚠️ Kapitäns-Krise" }),
    prompt: pickLang(lang, {
      fr: `Ton move (${actionDesc}) est très critiqué : ${reason}. Le board menace de te retirer le capitanat — comment réagis-tu ?`,
      en: `Your move (${actionDesc}) drew heavy backlash: ${reason}. The board may strip your captaincy — how do you respond?`,
      es: `Tu move (${actionDesc}) recibe duras críticas: ${reason}. La directiva amenaza con quitarte la capitanía — ¿cómo reaccionas?`,
      pt: `Sua decisão (${actionDesc}) gerou críticas: ${reason}. A diretoria pode tirar sua capitania — como você reage?`,
      ru: `Твоё решение (${actionDesc}) критикуют: ${reason}. Клуб грозит снять капитанство — твой ответ?`,
      de: `Dein Move (${actionDesc}) sorgt für Kritik: ${reason}. Der Vorstand droht mit dem Entzug der Binde — wie reagierst du?`
    }),
    kind: "ultimatum",
    choices: [
      {
        id: "own_mistake",
        label: pickLang(lang, {
          fr: "Assumer mon erreur et m'excuser devant le 5",
          en: "Own my mistake and apologize to the roster",
          es: "Asumir mi error y disculparme con el equipo",
          pt: "Assumir o erro e pedir desculpas ao elenco",
          ru: "Признать ошибку и извиниться перед командой",
          de: "Fehler eingestehen und beim Team entschuldigen"
        }),
        tone: "leader",
        attitudeDelta: 8,
        chemDelta: 5,
        trustDelta: 4,
        repDelta: 0,
        summary: pickLang(lang, {
          fr: "Le brassard passe en sursis, mais ta place dans l'équipe est sauvée.",
          en: "Your captaincy is on probation, but your roster spot is safe.",
          es: "Tu capitanía queda en duda, pero conservas tu puesto.",
          pt: "A capitania fica sob avaliação, mas sua vaga está salva.",
          ru: "Капитанство под вопросом, но место в составе сохранено.",
          de: "Das Amt steht auf Bewährung, aber dein Platz ist sicher."
        })
      },
      {
        id: "blame_others",
        label: pickLang(lang, {
          fr: "« Ils n'avaient qu'à suivre mes calls »",
          en: "\"They just needed to follow my calls\"",
          es: "«Solo tenían que seguir mis calls»",
          pt: "«Eles só tinham que seguir minhas calls»",
          ru: "«Им нужно было просто слушать мои коллы»",
          de: "„Sie hätten nur meinen Calls folgen müssen“"
        }),
        tone: "toxic",
        attitudeDelta: -20,
        chemDelta: -12,
        trustDelta: -22,
        repDelta: -6,
        summary: pickLang(lang, {
          fr: "La direction explose : risque immédiat de Bench ou Kick (Mutiny) !",
          en: "The board erupts: immediate risk of benching or kick (mutiny)!",
          es: "¡La directiva estalla: riesgo inmediato de banquillo o expulsión!",
          pt: "A diretoria explode: risco imediato de banco ou demissão!",
          ru: "Руководство в ярости: риск немедленного кика или запаса!",
          de: "Der Vorstand explodiert: akute Bank-/Kick-Gefahr!"
        })
      }
    ]
  };
}

export function executeCaptainRosterMove(
  state: PlayerState,
  mode: "kick" | "trade",
  teammateId: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; badMove?: boolean; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Le rôle de Capitaine est requis pour décider du roster.",
        en: "Captain role is required to make roster moves.",
        es: "Se requiere el rol de Capitán para decidir el roster.",
        pt: "O papel de Capitão é necessário para mexer no elenco.",
        ru: "Для решений по составу нужна роль капитана.",
        de: "Für Kader-Entscheidungen ist die Kapitänsrolle nötig."
      })
    };
  }
  if (contract.benched || state.banType || state.ended) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Indisponible tant que tu es sur le banc ou banni.",
        en: "Unavailable while benched, banned, or retired.",
        es: "No disponible en el banquillo o baneado.",
        pt: "Indisponível no banco ou banido.",
        ru: "Недоступно в запасе или при бане.",
        de: "Nicht verfügbar auf der Bank oder bei Sperre."
      })
    };
  }
  const qKey = getCaptainQuarterKey(state.year, state.month);
  if (state.lastCaptainMoveKey === qKey) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Cooldown : 1 décision de roster max par trimestre (${qKey}).`,
        en: `Cooldown: max 1 roster move per quarter (${qKey}).`,
        es: `Cooldown: máximo 1 decisión por trimestre (${qKey}).`,
        pt: `Cooldown: máximo 1 decisão por trimestre (${qKey}).`,
        ru: `Откат: не более 1 решения за квартал (${qKey}).`,
        de: `Cooldown: max. 1 Kader-Entscheidung pro Quartal (${qKey}).`
      })
    };
  }
  const target = contract.teammates.find((m) => m.id === teammateId);
  if (!target) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Coéquipier introuvable.",
        en: "Teammate not found.",
        es: "Compañero no encontrado.",
        pt: "Companheiro não encontrado.",
        ru: "Тиммейт не найден.",
        de: "Teamkollege nicht gefunden."
      })
    };
  }

  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.month * 23 + (state.captainMovesCount ?? 0) * 11);
  const existingNames = new Set([state.name.toLowerCase(), ...contract.teammates.map((m) => m.name.toLowerCase())]);
  const replacement = buildReplacementCandidate(state, target.role, existingNames, rng);
  const nextMates = contract.teammates.map((m) => (m.id === teammateId ? replacement.mate : m));

  const isBadMove = target.rating >= 1.12 || target.affinity >= 70;
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const moveLabel = mode === "kick" ? `Kick ${target.name}` : `Trade ${target.name} ↔ ${replacement.mate.name}`;

  const post: SocialPost = {
    id: `cap-move-${state.year}-${state.month}-${state.captainMovesCount ?? 0}-${state.fans}`,
    author: isBadMove ? "OverDrive" : "HLTV Confirmed",
    handle: isBadMove ? "@ABOverDrive" : "@HLTVorg",
    role: isBadMove ? "insider" : "journalist",
    verified: true,
    category: isBadMove ? "drama" : "mercato",
    text: isBadMove
      ? pickLang(lang, {
          fr: `🔥 DRAMA : Le capitaine ${state.name} force le ${moveLabel} malgré ${target.rating.toFixed(2)} R — le vestiaire de ${contract.teamName} est choqué !`,
          en: `🔥 DRAMA: Captain ${state.name} forces ${moveLabel} despite ${target.rating.toFixed(2)} R — ${contract.teamName} locker room shocked!`,
          es: `🔥 DRAMA: El capitán ${state.name} fuerza ${moveLabel} pese a ${target.rating.toFixed(2)} R — ¡el vestuario de ${contract.teamName} en shock!`,
          pt: `🔥 DRAMA: Capitão ${state.name} força ${moveLabel} apesar de ${target.rating.toFixed(2)} R — elenco de ${contract.teamName} em choque!`,
          ru: `🔥 ДРАМА: Капитан ${state.name} форсит ${moveLabel} при ${target.rating.toFixed(2)} R — раздевалка ${contract.teamName} в шоке!`,
          de: `🔥 DRAMA: Kapitän ${state.name} erzwingt ${moveLabel} trotz ${target.rating.toFixed(2)} R — Kabine von ${contract.teamName} geschockt!`
        })
      : pickLang(lang, {
          fr: `🔄 ROSTER : ${state.name} valide le ${moveLabel} chez ${contract.teamName} pour relancer la synergie du 5.`,
          en: `🔄 ROSTER: ${state.name} greenlights ${moveLabel} at ${contract.teamName} to spark fresh synergy.`,
          es: `🔄 ROSTER: ${state.name} aprueba ${moveLabel} en ${contract.teamName} para renovar la sinergia.`,
          pt: `🔄 ELENCO: ${state.name} aprova ${moveLabel} na ${contract.teamName} para renovar a sinergia.`,
          ru: `🔄 СОСТАВ: ${state.name} одобряет ${moveLabel} в ${contract.teamName} ради новой синергии.`,
          de: `🔄 KADER: ${state.name} gibt ${moveLabel} bei ${contract.teamName} für neue Synergie frei.`
        }),
    likes: isBadMove ? 2450 : 980,
    retweets: isBadMove ? 610 : 190,
    date: dateStr
  };

  const dm = {
    id: `nem_${target.name}_${state.year}_${state.month}`,
    name: target.name,
    teamName: pickLang(lang, { fr: "Agent Libre", en: "Free Agent", es: "Agente Libre", pt: "Agente Livre", ru: "Свободный агент", de: "Free Agent" }),
    stars: Math.min(5, Math.max(2, Math.round(target.rating * 3.5))),
    text: isBadMove
      ? pickLang(lang, {
          fr: `Tu m'as trahi malgré mes ${target.rating.toFixed(2)} R. On se recroisera sur le serveur.`,
          en: `You betrayed me despite my ${target.rating.toFixed(2)} R. See you on the server.`,
          es: `Me traicionaste pese a mi ${target.rating.toFixed(2)} R. Nos vemos en el servidor.`,
          pt: `Você me traiu apesar do meu ${target.rating.toFixed(2)} R. A gente se vê no servidor.`,
          ru: `Ты предал меня несмотря на ${target.rating.toFixed(2)} R. Увидимся на сервере.`,
          de: `Du hast mich trotz ${target.rating.toFixed(2)} R verraten. Wir sehen uns auf dem Server.`
        })
      : pickLang(lang, {
          fr: `Ok, bon vent avec ${replacement.mate.name}. Je retiens le move.`,
          en: `Alright, good luck with ${replacement.mate.name}. I won't forget this move.`,
          es: `Vale, suerte con ${replacement.mate.name}. Me quedo con este move.`,
          pt: `Beleza, boa sorte com ${replacement.mate.name}. Vou lembrar disso.`,
          ru: `Окей, удачи с ${replacement.mate.name}. Я запомню этот шаг.`,
          de: `Okay, viel Glück mit ${replacement.mate.name}. Ich merke mir diesen Move.`
        }),
    resolved: false
  };

  const nextNemesis = [target.name, ...(state.nemesisNames ?? []).filter((n) => n !== target.name)].slice(0, 12);
  const trustDelta = isBadMove ? -18 : 6;
  const attDelta = isBadMove ? -14 : 2;
  const repDelta = isBadMove ? -5 : 2;
  const stripCaptain = isBadMove && contract.trust + trustDelta < 52;
  const barrierAdd = replacement.isInternational ? 1 : 0;

  const adjustedMates = nextMates.map((m) =>
    m.id === replacement.mate.id
      ? m
      : { ...m, affinity: clamp(m.affinity + (isBadMove ? -10 : 5), 0, 100) }
  );

  const nextSellOnClauses = { ...(state.sellOnClauses ?? {}) };
  delete nextSellOnClauses[target.name.trim().toLowerCase().slice(0, 40)];
  const nextIncomingClauses = { ...(state.incomingSellOnClauses ?? {}) };
  delete nextIncomingClauses[replacement.mate.name.trim().toLowerCase().slice(0, 40)];
  const nextState: PlayerState = {
    ...state,
    rngStep: (state.rngStep ?? 0) + 1,
    lastCaptainMoveKey: qKey,
    captainMovesCount: (state.captainMovesCount ?? 0) + 1,
    sellOnClauses: nextSellOnClauses,
    incomingSellOnClauses: nextIncomingClauses,
    nemesisNames: nextNemesis,
    rivalDMs: [dm, ...state.rivalDMs].slice(0, 20),
    socialFeed: appendSocialPosts(state.socialFeed, [post]),
    languageBarrierMonths: (state.languageBarrierMonths ?? 0) + barrierAdd,
    attitudeScore: clamp((state.attitudeScore ?? 78) + attDelta, 0, 100),
    captainRank: stripCaptain ? false : state.captainRank,
    pendingCriticalDialogue: isBadMove
      ? buildBoardCrisisDialogue(
          state,
          moveLabel,
          pickLang(lang, {
            fr: `${target.name} avait ${target.rating.toFixed(2)} R et une forte entente avec le 5`,
            en: `${target.name} posted ${target.rating.toFixed(2)} R with strong team synergy`,
            es: `${target.name} tenía ${target.rating.toFixed(2)} R y gran química con el 5`,
            pt: `${target.name} tinha ${target.rating.toFixed(2)} R e ótima química com o time`,
            ru: `${target.name} показывал ${target.rating.toFixed(2)} R и отличную химию`,
            de: `${target.name} hatte ${target.rating.toFixed(2)} R und starke Team-Synergie`
          }),
          lang
        )
      : state.pendingCriticalDialogue,
    stats: { ...state.stats, rep: clamp(state.stats.rep + repDelta, 0, 100) },
    contract: {
      ...contract,
      trust: clamp(contract.trust + trustDelta, 0, 100),
      teammates: adjustedMates
    }
  };

  return {
    ok: true,
    badMove: isBadMove,
    next: nextState,
    msg: isBadMove
      ? pickLang(lang, {
          fr: `⚠️ ${moveLabel} contesté ! Malus Trust/Chimie/Attitude, ${target.name} devient Némésis${stripCaptain ? " et le brassard est retiré" : ""} !`,
          en: `⚠️ ${moveLabel} met backlash! Trust/Chem/Attitude penalty, ${target.name} becomes a Nemesis${stripCaptain ? " and captaincy stripped" : ""}!`,
          es: `⚠️ ¡${moveLabel} contestado! Penalización y ${target.name} es Némesis${stripCaptain ? " (sin capitanía)" : ""}!`,
          pt: `⚠️ ${moveLabel} contestado! Penalidade e ${target.name} vira Nêmesis${stripCaptain ? " (sem capitania)" : ""}!`,
          ru: `⚠️ ${moveLabel} вызвал конфликт! ${target.name} стал врагом${stripCaptain ? ", капитанство снято" : ""}!`,
          de: `⚠️ ${moveLabel} sorgt für Backlash! ${target.name} wird Rivale${stripCaptain ? ", Kapitänsamt entzogen" : ""}!`
        })
      : pickLang(lang, {
          fr: `✅ ${moveLabel} approuvé (+6 Trust, +5% synergie 5 majeur) !`,
          en: `✅ ${moveLabel} approved (+6 Trust, +5% core synergy)!`,
          es: `✅ ¡${moveLabel} aprobado (+6 Trust, +5% sinergia)!`,
          pt: `✅ ${moveLabel} aprovado (+6 Trust, +5% sinergia)!`,
          ru: `✅ ${moveLabel} одобрен (+6 Дов., +5% синергия)!`,
          de: `✅ ${moveLabel} genehmigt (+6 Vertr., +5% Synergie)!`
        })
  };
}

export function requestCaptainCoachChange(state: PlayerState, lang: LangCode = "fr"): { ok: boolean; next: PlayerState; badMove?: boolean; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Le rôle de Capitaine est requis pour demander un changement de Coach.",
        en: "Captain role is required to request a coach change.",
        es: "Se requiere el rol de Capitán para cambiar de Coach.",
        pt: "O papel de Capitão é necessário para trocar o Coach.",
        ru: "Для смены тренера нужна роль капитана.",
        de: "Für einen Coach-Wechsel ist die Kapitänsrolle nötig."
      })
    };
  }
  if (contract.benched || state.banType || state.ended) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Action impossible sur le banc.",
        en: "Action unavailable while benched, banned, or retired.",
        es: "Acción no disponible en el banquillo.",
        pt: "Ação indisponível no banco.",
        ru: "Действие недоступно в запасе.",
        de: "Auf der Bank nicht möglich."
      })
    };
  }
  const qKey = getCaptainQuarterKey(state.year, state.month);
  if (state.lastCaptainMoveKey === qKey) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Cooldown : 1 décision de roster max par trimestre (${qKey}).`,
        en: `Cooldown: max 1 roster move per quarter (${qKey}).`,
        es: `Cooldown: máximo 1 decisión por trimestre (${qKey}).`,
        pt: `Cooldown: máximo 1 decisão por trimestre (${qKey}).`,
        ru: `Откат: не более 1 решения за квартал (${qKey}).`,
        de: `Cooldown: max. 1 Kader-Entscheidung pro Quartal (${qKey}).`
      })
    };
  }

  const chem = computeTeamChemistryV2(state).score;
  const isBadMove = contract.trust >= 60 && chem >= 62;
  const coachPool = ["XTQZZZ", "B1ad3", "karrigan (Coach)", "zonic", "sAw", "ash", "SYCRONE", "hally"];
  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year + state.month);
  const newCoach = coachPool.filter((c) => c !== state.teamCoachName)[randIntWithRng(rng, 0, coachPool.length - 2)] ?? "New Head Coach";
  const stripCaptain = isBadMove && contract.trust < 72;

  const post: SocialPost = {
    id: `cap-coach-${state.year}-${state.month}-${state.fans}`,
    author: "HLTV Confirmed",
    handle: "@HLTVorg",
    role: "journalist",
    verified: true,
    category: isBadMove ? "drama" : "mercato",
    text: isBadMove
      ? pickLang(lang, {
          fr: `🚨 SHOCK : ${state.name} réclame le départ du Coach de ${contract.teamName} malgré des résultats solides !`,
          en: `🚨 SHOCK: ${state.name} demands a coach change at ${contract.teamName} despite solid results!`,
          es: `🚨 SHOCK: ¡${state.name} pide cambiar al Coach de ${contract.teamName} pese a buenos resultados!`,
          pt: `🚨 SHOCK: ${state.name} pede a saída do Coach da ${contract.teamName} apesar dos bons resultados!`,
          ru: `🚨 ШОК: ${state.name} требует сменить тренера ${contract.teamName} при хороших результатах!`,
          de: `🚨 SCHOCK: ${state.name} fordert trotz starker Ergebnisse den Rauswurf des Coaches von ${contract.teamName}!`
        })
      : pickLang(lang, {
          fr: `🧠 STAFF : ${contract.teamName} écoute son capitaine ${state.name} et recrute ${newCoach}.`,
          en: `🧠 STAFF: ${contract.teamName} backs captain ${state.name} and signs ${newCoach}.`,
          es: `🧠 STAFF: ${contract.teamName} apoya a su capitán ${state.name} y ficha a ${newCoach}.`,
          pt: `🧠 STAFF: ${contract.teamName} apoia o capitão ${state.name} e contrata ${newCoach}.`,
          ru: `🧠 ШТАБ: ${contract.teamName} поддерживает капитана ${state.name} и подписывает ${newCoach}.`,
          de: `🧠 STAFF: ${contract.teamName} folgt Kapitän ${state.name} und holt ${newCoach}.`
        }),
    likes: isBadMove ? 1850 : 790,
    retweets: isBadMove ? 410 : 120,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  return {
    ok: true,
    badMove: isBadMove,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      teamCoachName: newCoach,
      lastCaptainMoveKey: qKey,
      captainMovesCount: (state.captainMovesCount ?? 0) + 1,
      captainRank: stripCaptain ? false : state.captainRank,
      attitudeScore: clamp((state.attitudeScore ?? 78) + (isBadMove ? -12 : 4), 0, 100),
      socialFeed: appendSocialPosts(state.socialFeed, [post]),
      pendingCriticalDialogue: isBadMove
        ? buildBoardCrisisDialogue(
            state,
            `Kick Coach → ${newCoach}`,
            pickLang(lang, {
              fr: "le Coach affichait de bons résultats avec le groupe",
              en: "the coach delivered solid results with the roster",
              es: "el Coach tenía buenos resultados con el grupo",
              pt: "o Coach tinha bons resultados com o elenco",
              ru: "тренер показывал хорошие результаты с командой",
              de: "der Coach lieferte starke Ergebnisse mit dem Team"
            }),
            lang
          )
        : state.pendingCriticalDialogue,
      contract: {
        ...contract,
        trust: clamp(contract.trust + (isBadMove ? -16 : 5), 0, 100),
        teammates: contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity + (isBadMove ? -7 : 5), 0, 100) }))
      }
    },
    msg: isBadMove
      ? pickLang(lang, {
          fr: `⚠️ Changement de Coach contesté (${newCoach}) : malus direction & vestiaire${stripCaptain ? ", brassard retiré" : ""} !`,
          en: `⚠️ Coach change questioned (${newCoach}): board & locker penalty${stripCaptain ? ", captaincy stripped" : ""}!`,
          es: `⚠️ Cambio de Coach criticado (${newCoach}): penalización${stripCaptain ? ", sin capitanía" : ""}!`,
          pt: `⚠️ Troca de Coach criticada (${newCoach}): penalidade${stripCaptain ? ", sem capitania" : ""}!`,
          ru: `⚠️ Смена тренера вызвала недовольство (${newCoach})${stripCaptain ? ", капитанство снято" : ""}!`,
          de: `⚠️ Coach-Wechsel umstritten (${newCoach}): Malus${stripCaptain ? ", Kapitänsamt entzogen" : ""}!`
        })
      : pickLang(lang, {
          fr: `🧠 Nouveau Coach recruté (${newCoach}) : le vestiaire salue ton call !`,
          en: `🧠 New Coach signed (${newCoach}): locker room backs your call!`,
          es: `🧠 Nuevo Coach fichado (${newCoach}): ¡el vestuario te apoya!`,
          pt: `🧠 Novo Coach contratado (${newCoach}): o elenco apoia sua escolha!`,
          ru: `🧠 Новый тренер (${newCoach}): команда поддерживает решение!`,
          de: `🧠 Neuer Coach verpflichtet (${newCoach}): das Team steht hinter dir!`
        })
  };
}

// ── LOT DJ — Pro Tryout (3 Matches) & Annual Loyalty Bonus ───────────────────
export function startProTryout(
  state: PlayerState,
  teamName: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Carrière terminée.",
        en: "Career ended.",
        es: "Carrera terminada.",
        pt: "Carreira encerrada.",
        ru: "Карьера завершена.",
        de: "Karriere beendet."
      })
    };
  }
  if (state.pendingTryout) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Un Tryout est déjà en cours !",
        en: "A Tryout is already in progress!",
        es: "¡Ya hay un Tryout en curso!",
        pt: "Já existe um Tryout em andamento!",
        ru: "Трайаут уже идёт!",
        de: "Ein Tryout läuft bereits!"
      })
    };
  }
  const currentMonthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.lastTryoutMonthKey === currentMonthKey) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Cooldown : déjà un Tryout tenté ce mois-ci. Réessaie le mois prochain.",
        en: "Cooldown: Tryout already attempted this month. Try next month.",
        es: "Espera: ya intentaste un Tryout este mes. Reintenta el próximo.",
        pt: "Recarga: já tentou um Tryout neste mês. Tente no próximo.",
        ru: "Кулдаун: трайаут уже был в этом месяце. Попробуй в следующем.",
        de: "Cooldown: diesen Monat bereits ein Tryout versucht. Nächsten Monat erneut."
      })
    };
  }
  if (state.contract && state.contract.tier === 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Déjà sous contrat Tier 1 !",
        en: "Already under a Tier 1 contract!",
        es: "¡Ya tienes contrato Tier 1!",
        pt: "Já está sob contrato Tier 1!",
        ru: "Уже на контракте Tier 1!",
        de: "Bereits unter Tier-1-Vertrag!"
      })
    };
  }
  const team = getEraTeams(state.year).find((t) => t.name === teamName && t.tier <= 2);
  if (!team) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Équipe T1/T2 introuvable pour cette ère.",
        en: "T1/T2 team not found for this era.",
        es: "Equipo T1/T2 no encontrado en esta era.",
        pt: "Time T1/T2 não encontrado nesta era.",
        ru: "Команда T1/T2 для этой эпохи не найдена.",
        de: "T1/T2-Team für diese Ära nicht gefunden."
      })
    };
  }
  const minElo = team.tier === 1 ? 3100 : 2800;
  if (state.elo < minElo) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `${minElo}+ Elo FACEIT requis pour un Tryout ${team.name} (T${team.tier}).`,
        en: `${minElo}+ FACEIT Elo required for a ${team.name} (T${team.tier}) Tryout.`,
        es: `${minElo}+ Elo FACEIT requeridos para Tryout en ${team.name} (T${team.tier}).`,
        pt: `${minElo}+ Elo FACEIT necessários para Tryout na ${team.name} (T${team.tier}).`,
        ru: `Нужно ${minElo}+ Elo FACEIT для трайаута в ${team.name} (T${team.tier}).`,
        de: `${minElo}+ FACEIT-Elo für ein ${team.name}-Tryout (T${team.tier}) nötig.`
      })
    };
  }

  const rule = TIER_CONTRACT_RULES[team.tier];
  const eraRange = getEraScaledSalaryRange(rule.salaryRange, state.year);
  const baseSalary = Math.round((eraRange[0] + eraRange[1]) * 0.5);
  return {
    ok: true,
    next: {
      ...state,
      pendingTryout: {
        teamName: team.name,
        tier: team.tier as 1 | 2,
        country: team.country,
        baseSalary,
        matchesPlayed: 0,
        wins: 0,
        ratingSum: 0,
        monthKey: `${state.year}-${String(state.month + 1).padStart(2, "0")}`
      }
    },
    msg: pickLang(lang, {
      fr: `🎯 Tryout 3 matchs lancé avec ${team.name} !`,
      en: `🎯 3-match Tryout started with ${team.name}!`,
      es: `🎯 ¡Tryout de 3 partidos iniciado con ${team.name}!`,
      pt: `🎯 Tryout de 3 jogos iniciado com ${team.name}!`,
      ru: `🎯 Начат трайаут (3 матча) с ${team.name}!`,
      de: `🎯 3-Match-Tryout bei ${team.name} gestartet!`
    })
  };
}

export function playTryoutMatch(
  state: PlayerState,
  customRng?: () => number,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; finished: boolean; signed: boolean; msg: string } {
  const tr = state.pendingTryout;
  if (!tr) {
    return {
      ok: false,
      next: state,
      finished: false,
      signed: false,
      msg: pickLang(lang, {
        fr: "Aucun Tryout actif.",
        en: "No active Tryout.",
        es: "Sin Tryout activo.",
        pt: "Nenhum Tryout ativo.",
        ru: "Нет активного трайаута.",
        de: "Kein aktives Tryout."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      finished: false,
      signed: false,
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

  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + tr.matchesPlayed * 13 + state.month);
  const winProb = clamp(0.45 + (getCareerRating(state) - 1.0) * 0.35 + (state.stats.aim - 60) * 0.003, 0.25, 0.85);
  const won = rng() < winProb;
  const rating = Number((won ? 1.08 + rng() * 0.32 : 0.82 + rng() * 0.24).toFixed(2));
  const played = tr.matchesPlayed + 1;
  const wins = tr.wins + (won ? 1 : 0);
  const ratingSum = Number((tr.ratingSum + rating).toFixed(2));

  if (played < 3) {
    const resTxt = won
      ? pickLang(lang, { fr: "✅ Victoire", en: "✅ Win", es: "✅ Victoria", pt: "✅ Vitória", ru: "✅ Победа", de: "✅ Sieg" })
      : pickLang(lang, { fr: "❌ Défaite", en: "❌ Loss", es: "❌ Derrota", pt: "❌ Derrota", ru: "❌ Поражение", de: "❌ Niederlage" });
    return {
      ok: true,
      finished: false,
      signed: false,
      next: {
        ...state,
        ap: state.ap - 1,
        rngStep: (state.rngStep ?? 0) + 1,
        pendingTryout: { ...tr, matchesPlayed: played, wins, ratingSum }
      },
      msg: `Tryout ${tr.teamName} (${played}/3): ${resTxt} • ${rating.toFixed(2)} R`
    };
  }

  const avgR = ratingSum / 3;
  const signed = avgR >= 1.08 && wins >= 2 && (state.attitudeScore ?? 78) >= 55;
  if (!signed) {
    return {
      ok: true,
      finished: true,
      signed: false,
      next: {
        ...state,
        ap: state.ap - 1,
        rngStep: (state.rngStep ?? 0) + 1,
        pendingTryout: null,
        lastTryoutMonthKey: `${state.year}-${String(state.month + 1).padStart(2, "0")}`
      },
      msg: pickLang(lang, {
        fr: `Tryout ${tr.teamName} non concluant (${wins}W/3, ${avgR.toFixed(2)} R moy.) — continue le grind !`,
        en: `Tryout ${tr.teamName} unsuccessful (${wins}W/3, ${avgR.toFixed(2)} avg R) — keep grinding!`,
        es: `Tryout ${tr.teamName} no superado (${wins}W/3, ${avgR.toFixed(2)} R) — ¡sigue entrenando!`,
        pt: `Tryout ${tr.teamName} não aprovado (${wins}W/3, ${avgR.toFixed(2)} R) — continue no grind!`,
        ru: `Трайаут в ${tr.teamName} не пройден (${wins}W/3, ${avgR.toFixed(2)} R) — продолжай гринд!`,
        de: `Tryout bei ${tr.teamName} nicht bestanden (${wins}W/3, ${avgR.toFixed(2)} Ø R) — bleib dran!`
      })
    };
  }

  const roster = getTeamRosterForYear(tr.teamName, state.year) ?? [];
  const salary = Math.round(tr.baseSalary * 1.15);
  const mates: Teammate[] =
    roster.length >= 4
      ? roster.slice(0, 4).map((p, idx) => ({
          id: `try_${tr.teamName.slice(0, 3)}_${idx}`,
          name: p.name,
          flag: p.flag,
          role: p.role,
          age: randIntWithRng(rng, 19, 27),
          affinity: 68,
          rating: p.rating
        }))
      : [
          { id: "tm1", name: "Kairo", flag: "🇫🇷", role: "IGL", age: 24, affinity: 68, rating: 1.02 },
          { id: "tm2", name: "Soren", flag: "🇩🇰", role: "Entry", age: 22, affinity: 68, rating: 1.12 },
          { id: "tm3", name: "Trixy", flag: "🇸🇪", role: "Support", age: 23, affinity: 68, rating: 1.05 },
          { id: "tm4", name: "Valk", flag: "🇵🇱", role: "Lurker", age: 25, affinity: 68, rating: 1.09 }
        ];

  return {
    ok: true,
    finished: true,
    signed: true,
    next: {
      ...state,
      ap: state.ap - 1,
      rngStep: (state.rngStep ?? 0) + 1,
      pendingTryout: null,
      benchReason: null,
      contract: {
        teamName: tr.teamName,
        tier: tr.tier,
        country: tr.country,
        salary,
        yearsTotal: 1,
        monthsLeft: 12,
        monthsPlayed: 0,
        matchesInTeam: 3,
        trust: 74,
        benched: false,
        isTop5: false,
        minRating: tr.tier === 1 ? 1.1 : 1.04,
        minMatches: 5,
        minPrac: tr.tier === 1 ? 55 : 40,
        minChemistry: 65,
        majorsAtSign: state.majorsWon,
        teammates: mates
      }
    },
    msg: pickLang(lang, {
      fr: `🎉 TRYOUT RÉUSSI ! Signé chez ${tr.teamName} à ${formatMoney(salary, lang)}/mois (+15% bonus essai, ${avgR.toFixed(2)} R) !`,
      en: `🎉 TRYOUT PASSED! Signed with ${tr.teamName} at ${formatMoney(salary, lang)}/mo (+15% trial bonus, ${avgR.toFixed(2)} R)!`,
      es: `🎉 ¡TRYOUT SUPERADO! Fichado por ${tr.teamName} a ${formatMoney(salary, lang)}/mes (+15% bono, ${avgR.toFixed(2)} R)!`,
      pt: `🎉 TRYOUT APROVADO! Contratado pela ${tr.teamName} a ${formatMoney(salary, lang)}/mês (+15% bônus, ${avgR.toFixed(2)} R)!`,
      ru: `🎉 ТРАЙАУТ ПРОЙДЕН! Контракт с ${tr.teamName} на ${formatMoney(salary, lang)}/мес. (+15%, ${avgR.toFixed(2)} R)!`,
      de: `🎉 TRYOUT BESTANDEN! Vertrag bei ${tr.teamName} für ${formatMoney(salary, lang)}/Mon. (+15%, ${avgR.toFixed(2)} R)!`
    })
  };
}

export function claimAnnualLoyaltyBonus(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const c = state.contract;
  if (!c) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Contrat pro actif requis.",
        en: "Active pro contract required.",
        es: "Contrato pro activo requerido.",
        pt: "Contrato pro ativo necessário.",
        ru: "Нужен активный про-контракт.",
        de: "Aktiver Profivertrag erforderlich."
      })
    };
  }
  if (c.benched) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Indisponible sur le banc.",
        en: "Unavailable while benched.",
        es: "No disponible en el banquillo.",
        pt: "Indisponível no banco.",
        ru: "Недоступно на скамейке.",
        de: "Auf der Bank nicht verfügbar."
      })
    };
  }
  if (c.monthsPlayed < 12) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "12+ mois requis dans le même club.",
        en: "12+ months with the same club required.",
        es: "12+ meses en el mismo club requeridos.",
        pt: "12+ meses no mesmo clube necessários.",
        ru: "Нужно 12+ мес. в одном клубе.",
        de: "12+ Monate beim selben Club nötig."
      })
    };
  }
  if (state.loyaltyBonusYear === state.year) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Bonus de fidélité déjà perçu cette année.",
        en: "Loyalty bonus already claimed this year.",
        es: "Bono de fidelidad ya cobrado este año.",
        pt: "Bônus de fidelidade já recebido este ano.",
        ru: "Бонус лояльности уже получен в этом году.",
        de: "Treuebonus dieses Jahr bereits erhalten."
      })
    };
  }

  const bonus = Math.round(c.salary * 0.8);
  const newSalary = Math.round(c.salary * 1.04);
  return {
    ok: true,
    next: {
      ...state,
      loyaltyBonusYear: state.year,
      money: Math.round((state.money + bonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + bonus) * 100) / 100,
      contract: { ...c, salary: newSalary, trust: clamp(c.trust + 6, 0, 100) }
    },
    msg: pickLang(lang, {
      fr: `🏅 Bonus Fidélité (${c.teamName}) : +${formatMoney(bonus, lang)} & salaire porté à ${formatMoney(newSalary, lang)}/mois !`,
      en: `🏅 Loyalty Bonus (${c.teamName}): +${formatMoney(bonus, lang)} & salary raised to ${formatMoney(newSalary, lang)}/mo!`,
      es: `🏅 Bono Fidelidad (${c.teamName}): +${formatMoney(bonus, lang)} y salario a ${formatMoney(newSalary, lang)}/mes!`,
      pt: `🏅 Bônus Fidelidade (${c.teamName}): +${formatMoney(bonus, lang)} e salário para ${formatMoney(newSalary, lang)}/mês!`,
      ru: `🏅 Бонус верности (${c.teamName}): +${formatMoney(bonus, lang)} и ЗП ${formatMoney(newSalary, lang)}/мес.!`,
      de: `🏅 Treuebonus (${c.teamName}): +${formatMoney(bonus, lang)} & Gehalt auf ${formatMoney(newSalary, lang)}/Mon.!`
    })
  };
}

export function canHostWatchParty(state: PlayerState, lang: LangCode = "fr"): { ok: boolean; reason: string } {
  if (state.contract || state.twitchSubs >= 200 || state.fans >= 1500) return { ok: true, reason: "" };
  return {
    ok: false,
    reason: pickLang(lang, {
      fr: "Pro OU ≥ 200 subs Twitch OU ≥ 1 500 fans requis.",
      en: "Pro OR ≥ 200 Twitch subs OR ≥ 1,500 fans required.",
      es: "Pro O ≥ 200 subs Twitch O ≥ 1.500 fans requeridos.",
      pt: "Pro OU ≥ 200 subs Twitch OU ≥ 1.500 fãs necessários.",
      ru: "Нужен про-контракт, ≥ 200 сабов Twitch или ≥ 1 500 фанатов.",
      de: "Profi ODER ≥ 200 Twitch-Subs ODER ≥ 1.500 Fans nötig."
    })
  };
}

// ── LOT DK — Watch Parties & Pro Video Collabs ───────────────────────────────
export function hostMajorWatchParty(
  state: PlayerState,
  customRng?: () => number,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const elig = canHostWatchParty(state, lang);
  if (!elig.ok) return { ok: false, next: state, msg: elig.reason };
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.watchPartyMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Watch Party déjà organisée ce mois-ci.",
        en: "Watch Party already hosted this month.",
        es: "Watch Party ya realizada este mes.",
        pt: "Watch Party já realizada neste mês.",
        ru: "Watch Party уже была в этом месяце.",
        de: "Watch Party diesen Monat bereits veranstaltet."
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
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.month * 17);
  const activeEvents = getFullYearEvents(state.year).filter(
    (e) => e.month === state.month && (e.category === "major" || e.category === "stier")
  );
  const eventLabel = activeEvents[0]?.name ?? pickLang(lang, {
    fr: "Match de la Semaine",
    en: "Match of the Week",
    es: "Partido de la Semana",
    pt: "Partida da Semana",
    ru: "Матч недели",
    de: "Match der Woche"
  });
  const isMajorOrSTier = activeEvents.length > 0;
  const subsGain = isMajorOrSTier ? randIntWithRng(rng, 140, 280) : randIntWithRng(rng, 90, 180);
  const fansGain = isMajorOrSTier ? randIntWithRng(rng, 700, 1600) : randIntWithRng(rng, 350, 850);
  const adCash = isMajorOrSTier ? randIntWithRng(rng, 100, 260) : randIntWithRng(rng, 60, 160);

  const post: SocialPost = {
    id: `wp-${state.year}-${state.month}-${state.fans}`,
    author: "Twitch Clips",
    handle: "@TwitchCS",
    role: "fan",
    verified: false,
    category: "results",
    text: pickLang(lang, {
      fr: `📺 ${state.name} casse les chiffres en Watch Party ${eventLabel} (${subsGain}+ subs, ${fansGain}+ viewers) !`,
      en: `📺 ${state.name} breaks viewership on Watch Party ${eventLabel} (${subsGain}+ subs, ${fansGain}+ viewers)!`,
      es: `📺 ¡${state.name} rompe cifras en Watch Party ${eventLabel} (${subsGain}+ subs, ${fansGain}+ viewers)!`,
      pt: `📺 ${state.name} bate recorde na Watch Party ${eventLabel} (${subsGain}+ subs, ${fansGain}+ viewers)!`,
      ru: `📺 ${state.name} бьёт рекорды на Watch Party ${eventLabel} (${subsGain}+ сабов, ${fansGain}+ зрителей)!`,
      de: `📺 ${state.name} sprengt die Zahlen in der Watch Party ${eventLabel} (${subsGain}+ Subs, ${fansGain}+ Zuschauer)!`
    }),
    likes: isMajorOrSTier ? 680 : 390,
    retweets: isMajorOrSTier ? 110 : 54,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      rngStep: (state.rngStep ?? 0) + 1,
      watchPartyMonthKey: mk,
      ytSubs: state.ytSubs + subsGain,
      twitchSubs: state.twitchSubs + Math.round(subsGain * 0.6),
      fans: state.fans + fansGain,
      money: Math.round((state.money + adCash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + adCash) * 100) / 100,
      socialFeed: appendSocialPosts(state.socialFeed, [post]),
      stats: { ...state.stats, energy: clamp(state.stats.energy - 8, 0, 100) }
    },
    msg: pickLang(lang, {
      fr: `📺 Watch Party (${eventLabel}) réussie : +${subsGain} subs, +${fansGain} fans, +${formatMoney(adCash, lang)} !`,
      en: `📺 Watch Party (${eventLabel}) success: +${subsGain} subs, +${fansGain} fans, +${formatMoney(adCash, lang)}!`,
      es: `📺 Watch Party (${eventLabel}): +${subsGain} subs, +${fansGain} fans, +${formatMoney(adCash, lang)}!`,
      pt: `📺 Watch Party (${eventLabel}): +${subsGain} subs, +${fansGain} fãs, +${formatMoney(adCash, lang)}!`,
      ru: `📺 Watch Party (${eventLabel}): +${subsGain} сабов, +${fansGain} фанатов, +${formatMoney(adCash, lang)}!`,
      de: `📺 Watch Party (${eventLabel}): +${subsGain} Subs, +${fansGain} Fans, +${formatMoney(adCash, lang)}!`
    })
  };
}

export function runProVideoCollab(
  state: PlayerState,
  proId: string,
  proName: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const met = state.metPros?.[proId];
  if (!met) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Rencontre d'abord ${proName} en match/LAN.`,
        en: `Meet ${proName} in a match/LAN first.`,
        es: `Conoce primero a ${proName} en partido/LAN.`,
        pt: `Encontre ${proName} primeiro em partida/LAN.`,
        ru: `Сначала встреть ${proName} в матче/на LAN.`,
        de: `Triff ${proName} zuerst im Match/auf LAN.`
      })
    };
  }
  if (met.lastActionMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Déjà interagi avec ${proName} ce mois-ci.`,
        en: `Already interacted with ${proName} this month.`,
        es: `Ya interactuaste con ${proName} este mes.`,
        pt: `Já interagiu com ${proName} neste mês.`,
        ru: `Вы уже общались с ${proName} в этом месяце.`,
        de: `Diesen Monat bereits mit ${proName} interagiert.`
      })
    };
  }
  const aff = state.affinities?.[proId] ?? 0;
  if (aff < 25) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `25+ affinité requise avec ${proName} (actuel : ${aff}).`,
        en: `25+ affinity required with ${proName} (current: ${aff}).`,
        es: `25+ afinidad requerida con ${proName} (actual: ${aff}).`,
        pt: `25+ afinidade necessária com ${proName} (atual: ${aff}).`,
        ru: `Нужно 25+ отношений с ${proName} (сейчас: ${aff}).`,
        de: `25+ Affinität mit ${proName} nötig (aktuell: ${aff}).`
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
      ytSubs: state.ytSubs + 180,
      fans: state.fans + 800,
      affinities: { ...(state.affinities ?? {}), [proId]: clamp(aff + 10, -100, 100) },
      metPros: { ...(state.metPros ?? {}), [proId]: { ...met, lastActionMonthKey: mk } },
      stats: { ...state.stats, rep: clamp(state.stats.rep + 2, 0, 100), energy: clamp(state.stats.energy - 10, 0, 100) }
    },
    msg: pickLang(lang, {
      fr: `🎬 Collab Vidéo avec ${proName} publiée (+180 subs, +800 fans, +10 affinité) !`,
      en: `🎬 Video collab with ${proName} published (+180 subs, +800 fans, +10 affinity)!`,
      es: `🎬 ¡Collab con ${proName} publicada (+180 subs, +800 fans, +10 afinidad)!`,
      pt: `🎬 Collab com ${proName} publicada (+180 subs, +800 fãs, +10 afinidade)!`,
      ru: `🎬 Коллаб-видео с ${proName} вышло (+180 сабов, +800 фанатов, +10 отн.)!`,
      de: `🎬 Video-Collab mit ${proName} veröffentlicht (+180 Subs, +800 Fans, +10 Affinität)!`
    })
  };
}

// ── LOT DL — Shareable Career Summary (X / Discord) ──────────────────────────
export function buildShareableCareerSummary(state: PlayerState): string {
  const team = state.contract?.teamName ?? state.ownTeam?.name ?? "Agent Libre";
  const topHl = state.careerHighlights?.[0]?.label ?? "Aucun highlight";
  return [
    `${state.originFlag} ${state.name} — CS2 Life Sim (${state.year})`,
    `Équipe: ${team}${state.captainRank ? " 🎖️ [CAPITAINE]" : ""} • Rôle: ${state.role}`,
    `Rating: ${getCareerRating(state).toFixed(2)} • Elo: ${state.elo} • Majors: ${state.majorsWon} • MVPs: ${state.mvps}`,
    `Attitude: ${state.attitudeScore ?? 78}% • Pins: ${state.genuinePins?.length ?? 0} • Autographes: ${state.playerAutographs?.length ?? 0}`,
    `Highlight #1: ${topHl}`
  ].join("\n");
}

// ── LOT DP — Active Nemesis Rivalries (Head-to-Head + Drama) ─────────────────
export interface ActiveNemesisRivalry {
  rivalName: string;
  teamName: string;
  reason: "nemesis" | "ex_teammate";
}

export function findActiveNemesisRivalry(
  state: PlayerState,
  opponentTeamName?: string
): ActiveNemesisRivalry | null {
  const nemeses = state.nemesisNames ?? [];
  if (nemeses.length === 0) return null;

  if (opponentTeamName) {
    const roster = getTeamRosterForYear(opponentTeamName, state.year) ?? [];
    for (const nem of nemeses) {
      if (roster.some((m) => m.name.toLowerCase() === nem.toLowerCase())) {
        return { rivalName: nem, teamName: opponentTeamName, reason: "nemesis" };
      }
    }
    return null;
  }

  return { rivalName: nemeses[0]!, teamName: "Rival Mix", reason: "nemesis" };
}

export function applyNemesisRivalryOutcome(
  state: PlayerState,
  rivalName: string,
  won: boolean,
  lang: LangCode = "fr"
): { next: PlayerState; taunt: string } {
  const repDelta = won ? 2 : -1;
  const fansDelta = won ? 400 : -100;
  const taunt = won
    ? pickLang(lang, {
        fr: `⚔️ ${state.name} a dominé son Némésis ${rivalName} : « La vérité est sur le serveur. »`,
        en: `⚔️ ${state.name} dominated Nemesis ${rivalName}: "The truth is on the server."`,
        es: `⚔️ ${state.name} dominó a su Némesis ${rivalName}: «La verdad está en el servidor.»`,
        pt: `⚔️ ${state.name} dominou o Nêmesis ${rivalName}: “A verdade está no servidor.”`,
        ru: `⚔️ ${state.name} разгромил заклятого врага ${rivalName}: «Правда на сервере.»`,
        de: `⚔️ ${state.name} dominierte Nemesis ${rivalName}: „Die Wahrheit liegt auf dem Server.“`
      })
    : pickLang(lang, {
        fr: `⚔️ ${rivalName} prend sa revanche contre ${state.name} : « Merci pour le kick, bon retour au prac. »`,
        en: `⚔️ ${rivalName} gets revenge on ${state.name}: "Thanks for the kick, enjoy prac."`,
        es: `⚔️ ${rivalName} se venga de ${state.name}: «Gracias por el kick, a practicar.»`,
        pt: `⚔️ ${rivalName} se vinga de ${state.name}: “Obrigado pelo kick, bom treino.”`,
        ru: `⚔️ ${rivalName} мстит ${state.name}: «Спасибо за кик, удачи на тренировках.»`,
        de: `⚔️ ${rivalName} rächt sich an ${state.name}: „Danke für den Kick, viel Spaß im Prac.“`
      });

  const post: SocialPost = {
    id: `nem-match-${state.year}-${state.month}-${state.matchesPlayed}-${state.fans}`,
    author: "HLTV Live",
    handle: "@HLTVorg",
    role: "journalist",
    verified: true,
    category: "drama",
    text: taunt,
    likes: won ? 1620 : 1940,
    retweets: won ? 310 : 420,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  return {
    next: {
      ...state,
      fans: Math.max(0, state.fans + fansDelta),
      socialFeed: appendSocialPosts(state.socialFeed, [post]),
      stats: { ...state.stats, rep: clamp(state.stats.rep + repDelta, 0, 100) }
    },
    taunt
  };
}

// ── LOT DR — Year-by-Year Career Timeline (Awards & Milestones) ──────────────
export interface CareerTimelineRow {
  year: number;
  team: string;
  role: string;
  rating: number;
  titles: string[];
  milestones: string[];
  hasTransfer?: boolean;
}

export function buildCareerTimelineEntries(state: PlayerState): CareerTimelineRow[] {
  const startYear = state.startYear ?? state.year;
  const endYear = Math.max(startYear, state.year);
  const currentTeam = state.contract?.teamName ?? state.ownTeam?.name ?? "Agent Libre";
  const avgR = Number(getCareerRating(state).toFixed(2));
  const rows: CareerTimelineRow[] = [];

  for (let y = endYear; y >= startYear; y--) {
    const titles: string[] = [];
    const milestones: string[] = [];

    const yMvps = (state.namedMvpMedals ?? []).filter((m) => m.year === y);
    for (const m of yMvps) titles.push(`MVP ${m.eventName}`);

    const yStickers = (state.majorStickers ?? []).filter((s) => s.year === y && s.rarity === "Gold");
    for (const s of yStickers) titles.push(`Major ${s.majorName}`);

    const yAutos = (state.playerAutographs ?? []).filter((a) => a.year === y);
    if (yAutos.length > 0) milestones.push(`Autographe ${yAutos[0]!.rarity}`);

    const yHighlights = (state.careerHighlights ?? []).filter((h) => h.year === y);
    if (yHighlights.length > 0) milestones.push(yHighlights[0]!.label);

    const hasTimelineTransfer = (state.careerTimeline ?? []).some(
      (ev) =>
        ev.year === y &&
        ev.kind === "transfer" &&
        !/^(début de carrière|career start|inicio de carrera|início de carreira|старт карьеры|karrierestart)(?=$|[\s(])/i.test(ev.title.trim())
    );
    const hasMercatoTransfer = (state.mercatoHistory ?? []).some(
      (mv) => mv.year === y && (mv.mode === "buyout" || mv.mode === "sell" || mv.mode === "2team" || mv.mode === "3team")
    );
    const hasTransferEvent = hasTimelineTransfer || hasMercatoTransfer;

    if (y === endYear) {
      if (state.captainRank) milestones.push("🎖️ Capitaine");
      if (state.contract?.benched) milestones.push("🪑 Sur le banc");
      if (state.redemptionRequired) milestones.push("🚨 Crise / Kick");
      if ((state.nemesisNames?.length ?? 0) > 0) milestones.push(`⚔️ ${state.nemesisNames!.length} Némésis`);
    }

    rows.push({
      year: y,
      team: y === endYear ? currentTeam : (state.contract?.teamName ?? currentTeam),
      role: state.role,
      rating: avgR,
      titles,
      milestones,
      hasTransfer: hasTransferEvent
    });
  }

  return rows;
}
