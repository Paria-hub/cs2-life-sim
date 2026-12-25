import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { calcTeamChemistry, clamp, getCareerRating } from "./utils";
import type { PlayerState, RoleId, SocialPost } from "../types/game";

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
  kind: "dinner" | "vod_5stack" | "ego_mediation"
): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.contract) return { ok: false, next: state, msg: "Contrat pro requis." };
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis." };
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.lastChemistryActionMonthKey === mk) {
    return { ok: false, next: state, msg: "Action Team Chemistry déjà effectuée ce mois-ci." };
  }
  const cost = kind === "dinner" ? (state.contract.tier === 1 ? 0 : 150) : 0;
  if (state.money < cost) return { ok: false, next: state, msg: `$${cost} requis.` };

  const affBoost = kind === "ego_mediation" ? 9 : kind === "vod_5stack" ? 7 : 6;
  const attitudeGain = kind === "ego_mediation" ? 6 : 3;
  const nextMates = state.contract.teammates.map((m) => ({
    ...m,
    affinity: clamp(m.affinity + (kind === "ego_mediation" && m.affinity < 55 ? affBoost + 5 : affBoost), 0, 100)
  }));
  const label =
    kind === "dinner" ? "Team Building / Dîner" : kind === "vod_5stack" ? "VOD Review 5-Stack" : "Médiation d'Ego";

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
    msg: `🤝 ${label} validé (+${affBoost}% affinité, +${attitudeGain} Attitude) !`
  };
}

export function startPreMajorBootcamp(
  state: PlayerState,
  targetEvent = "Prochain Big Event / Major"
): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.contract) return { ok: false, next: state, msg: "Contrat pro requis." };
  if (state.ap < 2) return { ok: false, next: state, msg: "2 AP requis pour un Mini-Bootcamp 3 jours." };
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.teamBootcampBuff?.expiresMonthKey === mk) {
    return { ok: false, next: state, msg: "Mini-Bootcamp déjà actif ce mois-ci." };
  }
  const cost = state.contract.tier === 1 ? 150 : 300;
  if (state.money < cost) return { ok: false, next: state, msg: `$${cost} requis (coût partagé).` };

  const boost = state.contract.tier === 1 ? 9 : 7;
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 2,
      money: Math.round((state.money - cost) * 100) / 100,
      teamBootcampBuff: { targetEvent, bonusPct: 4, expiresMonthKey: mk },
      contract: {
        ...state.contract,
        trust: clamp(state.contract.trust + 4, 0, 100),
        teammates: state.contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity + boost, 0, 100) }))
      },
      stats: { ...state.stats, sense: clamp(state.stats.sense + 1), energy: clamp(state.stats.energy - 10) }
    },
    msg: `🏕️ Mini-Bootcamp 3 jours (${targetEvent}) : +${boost}% Chimie & +4% tactique ce mois !`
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

export function rollCriticalDialogue(
  state: PlayerState,
  trigger: "post_match" | "monthly"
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
  return { ...state, pendingCriticalDialogue: picked };
}

export function resolveCriticalDialogue(state: PlayerState, choiceId: string): { next: PlayerState; log: string } {
  const dlg = state.pendingCriticalDialogue;
  if (!dlg) return { next: state, log: "" };
  const choice = dlg.choices.find((c) => c.id === choiceId) ?? dlg.choices[0]!;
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

  const consequences = evaluateBehaviorConsequences(afterChoice);
  return {
    next: consequences.next,
    log: [`💬 ${dlg.title} : ${choice.summary}`, ...consequences.logs].join(" • ")
  };
}

/**
 * Even the #1 Rating star can get warned, benched for behavior, or kicked from the team (mutiny),
 * OR promoted Captain with a salary bump for exemplary leadership.
 */
export function evaluateBehaviorConsequences(state: PlayerState): { next: PlayerState; logs: string[] } {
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
    logs.push(`🎖️ Promu Capitaine de ${next.contract!.teamName} (+6% salaire) !`);
    socialAdditions.push({
      id: `captain-${state.year}-${state.month}-${state.fans}`,
      author: "HLTV Confirmed",
      handle: "@HLTVorg",
      role: "journalist",
      verified: true,
      category: "results",
      text: `🎖️ LEADERSHIP : ${next.contract!.teamName} nomme ${state.name} capitaine après une cohésion exemplaire.`,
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
      logs.push(`💥 KICKÉ de ${lostOrg} : rupture de contrat pour comportement toxique malgré tes stats !`);
      socialAdditions.push({
        id: `kick-${state.year}-${state.month}-${state.matchesPlayed}-${state.fans}`,
        author: "OverDrive",
        handle: "@ABOverDrive",
        role: "insider",
        verified: true,
        category: "drama",
        text: `🚨 MUTINY : ${lostOrg} écarte et vire ${state.name} (${getCareerRating(state).toFixed(2)} R) pour graves différends internes !`,
        likes: 2800,
        retweets: 740,
        date: dateStr
      });
    } else if (!next.contract!.benched && (warnings >= 2 || att < 30)) {
      next = {
        ...next,
        benchReason: "behavior",
        captainRank: false,
        contract: { ...next.contract!, benched: true, trust: Math.min(next.contract!.trust, 30) }
      };
      logs.push(`🪑 BENCH COMPORTEMENTAL par ${next.contract!.teamName} malgré ton Rating (${getCareerRating(state).toFixed(2)} R) !`);
      socialAdditions.push({
        id: `bench-beh-${state.year}-${state.month}-${state.fans}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "drama",
        text: `🪑 OFFICIEL : ${next.contract!.teamName} place ${state.name} sur le banc pour raisons comportementales malgré son niveau individuel.`,
        likes: 1940,
        retweets: 430,
        date: dateStr
      });
    } else if (warnings === 1) {
      logs.push(`⚠️ Avertissement vestiaire chez ${next.contract!.teamName} (Attitude ${att}%) : calme le jeu ou c'est le banc.`);
    }
  } else if (next.contract!.benched && next.benchReason === "behavior" && att >= 62 && chem >= 60) {
    next = {
      ...next,
      benchReason: null,
      lockerWarnings: Math.max(0, (next.lockerWarnings ?? 1) - 1),
      contract: { ...next.contract!, benched: false, trust: clamp(next.contract!.trust + 12, 0, 100) }
    };
    logs.push(`✅ Réintégré dans le 5 de ${next.contract!.teamName} grâce à ton attitude retrouvée !`);
  }

  if (socialAdditions.length > 0) {
    next.socialFeed = appendSocialPosts(next.socialFeed, socialAdditions);
  }
  return { next, logs };
}

export function performPublicRedemption(state: PlayerState): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.redemptionRequired) return { ok: false, next: state, msg: "Aucune rédemption requise." };
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis." };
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
    msg: "🕊️ Excuses publiques sincères acceptées : réputation stabilisée et voie de retour ouverte !"
  };
}
