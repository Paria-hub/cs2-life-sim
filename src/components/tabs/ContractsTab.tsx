import { useState } from "react";
import type { LangCode } from "../../i18n";
import { getIntlLocale, pickLang, tr } from "../../i18n/uiText";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS, TIER_CONTRACT_RULES } from "../../data/gameData";
import { getTeamRosterForYear } from "../../data/rostersByEra";
import { generateTeammates, pickRivalPro } from "../../engine/gameLogic";
import { buildBetrayalDM, syncBetrayedTeamsProgression } from "../../engine/betrayalEngine";
import { applyMercatoTransfer, ensureWorldState } from "../../engine/worldSim";
import {
  calcPlayerHype,
  clamp,
  formatMoney,
  formatStars,
  getCareerRating,
  getEraScaledSalaryRange,
  getMarketValueByStars,
  getPlayerStars,
  rand,
  splitStars
} from "../../engine/utils";
import {
  computeTeamChemistryV2,
  performPublicRedemption
} from "../../engine/chemistryAndAttitudeEngine";
import {
  launchSignatureDrop
} from "../../engine/signatureAndAwardsEngine";
import type { Contract, PlayerState, RivalDM, TeamDef } from "../../types/game";
import {
  AGENT_TIERS,
  computeBuyoutClause
} from "../../engine/proCareerEngine";
import { applyRosterLockOnTransfer, getMajorRosterLockStatus } from "../../engine/grandSlamAndCareerProEngine";
import { resolveStandInTournament, rollStandInOffer } from "../../engine/standInDerbyPinsEngine";
import {
  playTryoutMatch,
  startProTryout
} from "../../engine/captainAndTryoutEngine";
import {
  buildProMarketProfile,
  computeTeamValuationSummary,
  counterLoanBuyOption,
  ensureOrgBudget,
  fillPlayerRosterEmergency,
  getDeadlineDayStatus,
  getEraProspects,
  getLoanRecallFee,
  getTeamCapSnapshot,
  isPlayerRosterIncomplete,
  loanPlayerOut,
  recallLoanEarly,
  renegotiatePlayerContract,
  resolveBiddingWar,
  resolveLoanBuyOption,
  resolveMercatoDrama,
  resolvePendingMercatoProposal,
  scoutPlayerReport,
  signFreeAgent,
  type BuyoutDealType
} from "../../engine/mercatoEngine";
import { ContractsAgentCard } from "./contracts/ContractsAgentCard";
import { ContractsMapPoolCard } from "./contracts/ContractsMapPoolCard";
import { ContractsBottomCards } from "./contracts/ContractsBottomCards";
import { ContractsMercatoCard } from "./contracts/ContractsMercatoCard";
import { ContractsNegotiationCard } from "./contracts/ContractsNegotiationCard";
import { ContractsCaptainCard } from "./contracts/ContractsCaptainCard";
import { ContractsChemistryCard } from "./contracts/ContractsChemistryCard";
import { ContractsHeaderCard } from "./contracts/ContractsHeaderCard";
import { TeamLogo } from "../TeamLogo";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

function getCoachEval(trust: number, lang: LangCode): { label: string; tagClass: string; barColor: string } {
  if (trust >= 65) {
    return {
      label: pickLang(lang, {
        fr: "🟢 Satisfait",
        en: "🟢 Pleased",
        es: "🟢 Satisfecho",
        pt: "🟢 Satisfeito",
        ru: "🟢 Доволен",
        de: "🟢 Zufrieden"
      }),
      tagClass: "tag-ok",
      barColor: "#22c55e"
    };
  }
  if (trust >= 38) {
    return {
      label: pickLang(lang, {
        fr: "🟡 Sous pression",
        en: "🟡 Under pressure",
        es: "🟡 Bajo presión",
        pt: "🟡 Sob pressão",
        ru: "🟡 Под давлением",
        de: "🟡 Unter Druck"
      }),
      tagClass: "tag-gold",
      barColor: "#f59e0b"
    };
  }
  return {
    label: pickLang(lang, {
      fr: "🔴 Menacé de banc/kick",
      en: "🔴 Bench/kick risk",
      es: "🔴 Riesgo de banquillo",
      pt: "🔴 Risco de banco/kick",
      ru: "🔴 Риск запаса/кика",
      de: "🔴 Bank-/Kick-Risiko"
    }),
    tagClass: "tag-ko",
    barColor: "#ef4444"
  };
}

function formatDuration(months: number, lang: LangCode): string {
  const safe = Math.max(0, Math.round(months));
  const y = Math.floor(safe / 12);
  const m = safe % 12;
  const yr = pickLang(lang, {
    fr: y > 1 ? "ans" : "an",
    en: y > 1 ? "yrs" : "yr",
    es: y > 1 ? "años" : "año",
    pt: y > 1 ? "anos" : "ano",
    ru: "г.",
    de: "J."
  });
  const mo = pickLang(lang, {
    fr: "mois",
    en: "mo",
    es: m === 1 ? "mes" : "meses",
    pt: m === 1 ? "mês" : "meses",
    ru: "мес.",
    de: "Mon."
  });
  if (y > 0 && m > 0) return `${y} ${yr} ${m} ${mo}`;
  if (y > 0) return `${y} ${yr}`;
  return `${m} ${mo}`;
}

export function ContractsTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const careerRating = getCareerRating(state);
  const playerStars = Math.max(
    getPlayerStars(careerRating, false),
    getPlayerStars(state.elo, true)
  );
  const marketValue = getMarketValueByStars(playerStars);
  const hype = calcPlayerHype(state);
  const contract = state.contract;
  const persNeg = state.negotiationResults ?? {};
  const negTried: Record<string, boolean> = Object.fromEntries(Object.keys(persNeg).map((k) => [k, true]));
  const negBonus: Record<string, number> = Object.fromEntries(Object.entries(persNeg).map(([k, v]) => [k, v === "won" ? 1.15 : 1]));

  const handleNegotiate = (team: TeamDef) => {
    if (persNeg[team.name]) return;
    const agentNegBonus = AGENT_TIERS.find((a) => a.tier === (state.agentTier ?? 0))?.negBonusPct ?? 0;
    const chance = clamp(Math.round(35 + hype * 0.4 + state.stats.rep * 0.25 + (careerRating - 1.0) * 35 + agentNegBonus), 25, 92);
    const ok = Math.random() * 100 < chance;
    const nextNeg: Record<string, "won" | "lost"> = { ...persNeg, [team.name]: ok ? "won" : "lost" };
    if (ok) {
      notify(pickLang(lang, {
        fr: `💼 Négociation réussie avec ${team.name} ! (+15% salaire)`,
        en: `💼 Negotiation won with ${team.name}! (+15% salary)`,
        es: `💼 ¡Negociación exitosa con ${team.name}! (+15% salario)`,
        pt: `💼 Negociação bem-sucedida com ${team.name}! (+15% salário)`,
        ru: `💼 Переговоры с ${team.name} успешны! (+15% ЗП)`,
        de: `💼 Verhandlung mit ${team.name} gewonnen! (+15% Gehalt)`
      }));
      onUpdate({ ...state, negotiationResults: nextNeg });
    } else {
      notify(pickLang(lang, {
        fr: `❌ ${team.name} refuse d'augmenter l'offre (-2 Rép).`,
        en: `❌ ${team.name} refused to raise the offer (-2 Rep).`,
        es: `❌ ${team.name} rechaza mejorar la oferta (-2 Rep).`,
        pt: `❌ ${team.name} recusou melhorar a oferta (-2 Rep).`,
        ru: `❌ ${team.name} отклонил повышение (-2 реп.).`,
        de: `❌ ${team.name} lehnt ein höheres Angebot ab (-2 Rep).`
      }));
      onUpdate({ ...state, negotiationResults: nextNeg, stats: { ...state.stats, rep: clamp(state.stats.rep - 2) } });
    }
  };

  const applyEngineAction = (res: { ok: boolean; next: PlayerState; msg: string }) => {
    if (!res.ok) {
      notify(res.msg);
      return;
    }
    onUpdate(res.next, res.msg);
    notify(res.msg);
  };

  const handleTeamBuilding = () => {
    if (!contract) return;
    if (state.ap < 1) {
      notify(pickLang(lang, {
        fr: "AP insuffisant (-1 AP requis) !",
        en: "Not enough AP (-1 AP required)!",
        es: "¡AP insuficiente (-1 AP requerido)!",
        pt: "AP insuficiente (-1 AP necessário)!",
        ru: "Недостаточно AP (нужен 1 AP)!",
        de: "Zu wenig AP (1 AP benötigt)!"
      }));
      return;
    }
    const updatedMates = contract.teammates.map((m) => ({
      ...m,
      affinity: clamp(m.affinity + rand(5, 9), 0, 100)
    }));
    const nextState: PlayerState = {
      ...state,
      ap: state.ap - 1,
      tiltLevel: clamp(state.tiltLevel - 12, 0, 100),
      stats: {
        ...state.stats,
        mental: clamp(state.stats.mental + 2, 0, 100)
      },
      contract: {
        ...contract,
        trust: clamp(contract.trust + 3, 0, 100),
        teammates: updatedMates
      }
    };
    const newChem = computeTeamChemistryV2(nextState).score;
    onUpdate(
      nextState,
      pickLang(lang, {
        fr: `🤝 Team building avec ${contract.teamName} : Chimie ${newChem}%, Tilt -12, Confiance +3%.`,
        en: `🤝 Team building with ${contract.teamName}: Chemistry ${newChem}%, Tilt -12, Trust +3%.`,
        es: `🤝 Team building con ${contract.teamName}: Química ${newChem}%, Tilt -12, Confianza +3%.`,
        pt: `🤝 Team building com ${contract.teamName}: Química ${newChem}%, Tilt -12, Confiança +3%.`,
        ru: `🤝 Тимбилдинг с ${contract.teamName}: химия ${newChem}%, тильт -12, доверие +3%.`,
        de: `🤝 Teambuilding mit ${contract.teamName}: Chemie ${newChem}%, Tilt -12, Vertrauen +3%.`
      })
    );
    notify(pickLang(lang, {
      fr: `Team building réussi ! Chimie d'équipe : ${newChem}%`,
      en: `Team building done! Team chemistry: ${newChem}%`,
      es: `¡Team building completado! Química: ${newChem}%`,
      pt: `Team building concluído! Química: ${newChem}%`,
      ru: `Тимбилдинг прошёл! Химия: ${newChem}%`,
      de: `Teambuilding erfolgreich! Teamchemie: ${newChem}%`
    }));
  };

  const handleTradeRequest = () => {
    if (!contract) return;
    if (contract.monthsPlayed < 12) {
      notify(pickLang(lang, {
        fr: "Transfert verrouillé pendant l'An 1 (12 mois minimum).",
        en: "Transfer locked during Year 1 (12 months minimum).",
        es: "Traspaso bloqueado durante el Año 1 (mínimo 12 meses).",
        pt: "Troca bloqueada no Ano 1 (mínimo 12 meses).",
        ru: "Трансфер закрыт в 1-й год (минимум 12 мес.).",
        de: "Transfer in Jahr 1 gesperrt (mind. 12 Monate)."
      }));
      return;
    }
    const leftTeam = contract.teamName;
    onUpdate(
      {
        ...state,
        contract: null,
        stats: {
          ...state.stats,
          rep: clamp(state.stats.rep - 3, 0, 100)
        }
      },
      pickLang(lang, {
        fr: `🔄 Demande de transfert acceptée : tu quittes ${leftTeam} pour l'Agence Libre (-3 Rep).`,
        en: `🔄 Trade request accepted: you leave ${leftTeam} for Free Agency (-3 Rep).`,
        es: `🔄 Traspaso aceptado: dejas ${leftTeam} por Agencia Libre (-3 Rep).`,
        pt: `🔄 Troca aceita: você sai de ${leftTeam} para Agência Livre (-3 Rep).`,
        ru: `🔄 Трейд одобрен: ты покидаешь ${leftTeam} (-3 реп.).`,
        de: `🔄 Trade angenommen: Du verlässt ${leftTeam} als Free Agent (-3 Rep).`
      })
    );
    notify(pickLang(lang, {
      fr: "Tu es désormais Agent Libre (-3 Rep).",
      en: "You are now a Free Agent (-3 Rep).",
      es: "Ahora eres Agente Libre (-3 Rep).",
      pt: "Agora você é Agente Livre (-3 Rep).",
      ru: "Теперь ты свободный агент (-3 реп.).",
      de: "Du bist jetzt Free Agent (-3 Rep)."
    }));
  };

  const handleSign = (team: TeamDef) => {
    const rules = TIER_CONTRACT_RULES[team.tier];
    const [minSal, maxSal] = getEraScaledSalaryRange(rules.salaryRange, state.year);
    const starFactor = (playerStars - 1) / 4;
    const baseSalary = Math.round(minSal + (maxSal - minSal) * starFactor * 0.75 + rand(0, Math.round((maxSal - minSal) * 0.25)));
    const salary = Math.min(maxSal, Math.max(minSal, baseSalary));
    const yearsTotal = rand(rules.minYears, rules.maxYears);
    const isTop5 = team.rank <= 5;

    const eraProsInTeam = PRO_PLAYERS.filter(
      (p) => isRealHltvPro(p) && p.team === team.name && state.year >= p.eraStart && state.year <= p.eraEnd
    );
    const replacedTeamPro =
      eraProsInTeam.find((p) => p.role === state.role) ??
      eraProsInTeam.sort((a, b) => b.baseRating - a.baseRating)[0];

    const fallbackRival = pickRivalPro(state.year);
    const rival = replacedTeamPro ?? fallbackRival;
    const rivalName = rival?.name ?? "Rival";
    const rivalStars = getPlayerStars(rival?.baseRating ?? 1.05, false);
    const isReplacing5Star = rivalStars >= 5;

    const newContract: Contract = {
      teamName: team.name,
      tier: team.tier,
      country: team.country,
      salary: Math.round(salary * (negBonus[team.name] ?? 1)),
      yearsTotal,
      monthsLeft: yearsTotal * 12,
      monthsPlayed: 0,
      matchesInTeam: 0,
      trust: 68,
      benched: false,
      isTop5,
      minRating: isTop5 ? 1.16 : rules.minRating,
      minMatches: rules.minMatches,
      minPrac: rules.minPrac,
      minChemistry: isTop5 ? 70 : rules.minChemistry,
      majorsAtSign: state.majorsWon,
      buyoutClause: computeBuyoutClause(salary, yearsTotal * 12, team.tier),
      negotiated: persNeg[team.name] === "won",
      agentCutPct: AGENT_TIERS.find((a) => a.tier === (state.agentTier ?? 0))?.cutPct,
      replaced5Star: isReplacing5Star
        ? {
            name: rivalName,
            stars: rivalStars,
            majorsAtSign: state.majorsWon,
            mvpsAtSign: state.mvps
          }
        : undefined,
      teammates: (() => {
        const real = getTeamRosterForYear(team.name, state.year);
        if (!real || real.length < 4) return generateTeammates(false);
        return real
          .filter((p) => p.name !== rivalName)
          .slice(0, 4)
          .map((p, i) => ({
            id: `real_${team.short}_${i}_${p.name.toLowerCase()}`,
            name: p.name,
            flag: p.flag,
            role: p.role,
            age: rand(19, 28),
            affinity: rand(56, 78),
            rating: p.rating
          }));
      })()
    };

    const dmText = isReplacing5Star
      ? pickLang(lang, {
          fr: `T'as vraiment cru pouvoir prendre ma place chez ${team.name} ? Les fans vont vite réclamer mon retour. On se revoit sur le serveur.`,
          en: `Really thought you could take my spot on ${team.name}? Fans will want me back fast. See you on the server.`,
          es: `¿De verdad creíste que ibas a quitarme el sitio en ${team.name}? Nos vemos en el servidor.`,
          pt: `Achou mesmo que ia tomar meu lugar na ${team.name}? Nos vemos no servidor.`,
          ru: `Реально думал занять моё место в ${team.name}? Увидимся на сервере.`,
          de: `Glaubst du ernsthaft, du kannst meinen Platz bei ${team.name} nehmen? Wir sehen uns auf dem Server.`
        })
      : pickLang(lang, {
          fr: `Bien joué pour la signature chez ${team.name}... Profite bien tant que ça dure, je compte bien te fumer au prochain tournoi.`,
          en: `Congrats on signing with ${team.name}... Enjoy it while it lasts, I'm coming for you next tournament.`,
          es: `Bien hecho por firmar con ${team.name}... Disfrútalo mientras dure, te veo en el próximo torneo.`,
          pt: `Parabéns por assinar com ${team.name}... Aproveite enquanto dura, nos vemos no próximo torneio.`,
          ru: `Поздравляю с контрактом в ${team.name}... Наслаждайся, на следующем турнире посмотрим.`,
          de: `Glückwunsch zum Vertrag bei ${team.name}... Genieß es, beim nächsten Turnier bist du dran.`
        });

    const nextMetPros = { ...(state.metPros ?? {}) };
    const realTeamForMet = getTeamRosterForYear(team.name, state.year) ?? [];
    for (const rp of realTeamForMet) {
      const def = PRO_PLAYERS.find((p) => p.name.toLowerCase() === rp.name.toLowerCase());
      if (def && !nextMetPros[def.id]) {
        nextMetPros[def.id] = { metAt: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`, source: "prac" };
      }
    }
    const newDM: RivalDM = {
      id: `dm_${Date.now()}_${rand(100, 999)}`,
      name: rivalName,
      teamName: team.name,
      stars: rivalStars,
      text: dmText,
      resolved: false
    };

    const otherTeams = getEraTeams(state.year).filter((t) => t.name !== team.name);
    const relocatedTo = replacedTeamPro
      ? (otherTeams[rand(0, Math.min(11, otherTeams.length - 1))]?.name ?? "Free Agent")
      : null;
    const nextDisplacedPros: Record<string, string> = { ...(state.displacedPros ?? {}) };
    let nextWorld = ensureWorldState(state.worldState, state.year, state.month);
    if (replacedTeamPro && relocatedTo) {
      const swapped = applyMercatoTransfer(nextWorld, replacedTeamPro.name, team.name, relocatedTo);
      nextWorld = swapped.world;
      if (swapped.swappedOut !== null) {
        nextDisplacedPros[replacedTeamPro.name] = relocatedTo;
      }
    }

    const isBetrayal = Boolean(state.ownTeam && state.ownTeam.name !== team.name);
    if (isBetrayal && !window.confirm(pickLang(lang, {
      fr: `Trahir ton équipe [${state.ownTeam!.tag}] ${state.ownTeam!.name} pour signer chez ${team.name} ? (-20 Loyauté, rivalité Nemesis)`,
      en: `Betray your team [${state.ownTeam!.tag}] ${state.ownTeam!.name} to sign with ${team.name}? (-20 Loyalty, Nemesis rivalry)`,
      es: `¿Traicionar a [${state.ownTeam!.tag}] ${state.ownTeam!.name} por ${team.name}? (-20 Lealtad, rivalidad Némesis)`,
      pt: `Trair seu time [${state.ownTeam!.tag}] ${state.ownTeam!.name} pela ${team.name}? (-20 Lealdade, rivalidade Nêmesis)`,
      ru: `Предать команду [${state.ownTeam!.tag}] ${state.ownTeam!.name} ради ${team.name}? (-20 лояльность, вражда)`,
      de: `Dein Team [${state.ownTeam!.tag}] ${state.ownTeam!.name} für ${team.name} verraten? (-20 Loyalität, Nemesis)`
    }))) {
      return;
    }
    const nextBetrayedTeams = syncBetrayedTeamsProgression(
      isBetrayal
        ? [
            ...(state.betrayedTeams ?? []),
            {
              name: state.ownTeam!.name,
              tag: state.ownTeam!.tag,
              tier: (state.ownTeam!.tier > 0 ? state.ownTeam!.tier : 3) as 3 | 2 | 1,
              rage: 55,
              betrayedAt: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`,
              members: state.ownTeam!.members.map((m) => m.name)
            }
          ]
        : (state.betrayedTeams ?? []),
      team.tier,
      state.majorsWon
    );
    const betrayalDm = isBetrayal ? buildBetrayalDM(state.ownTeam!, team.name) : null;
    const baseSigned: PlayerState = {
      ...state,
      academy: null,
      ownTeam: isBetrayal ? null : state.ownTeam,
      franchiseTeam: state.franchiseTeam === team.name ? state.franchiseTeam : undefined,
      contract: newContract,
      metPros: nextMetPros,
      worldState: nextWorld,
      displacedPros: nextDisplacedPros,
      betrayedTeams: nextBetrayedTeams,
      loyaltyScore: isBetrayal ? clamp((state.loyaltyScore ?? 100) - 20, 0, 100) : (state.loyaltyScore ?? 100),
      rivalDMs: betrayalDm ? [betrayalDm, newDM, ...state.rivalDMs] : [newDM, ...state.rivalDMs]
    };
    const lockRes = applyRosterLockOnTransfer(baseSigned, lang);

    onUpdate(
      lockRes.next,
      `${pickLang(lang, {
        fr: `✍️ Signature chez ${team.name} (Tier ${team.tier}) : ${formatMoney(salary, lang)}/mois (${yearsTotal} an${yearsTotal > 1 ? "s" : ""})`,
        en: `✍️ Signed with ${team.name} (Tier ${team.tier}): ${formatMoney(salary, lang)}/mo (${yearsTotal} yr${yearsTotal > 1 ? "s" : ""})`,
        es: `✍️ Fichaje por ${team.name} (Tier ${team.tier}): ${formatMoney(salary, lang)}/mes (${yearsTotal} ${yearsTotal > 1 ? "años" : "año"})`,
        pt: `✍️ Contrato com ${team.name} (Tier ${team.tier}): ${formatMoney(salary, lang)}/mês (${yearsTotal} ${yearsTotal > 1 ? "anos" : "ano"})`,
        ru: `✍️ Контракт с ${team.name} (Tier ${team.tier}): ${formatMoney(salary, lang)}/мес (${yearsTotal} г.)`,
        de: `✍️ Vertrag bei ${team.name} (Tier ${team.tier}): ${formatMoney(salary, lang)}/Mon. (${yearsTotal} J.)`
      })}${
        isBetrayal ? ` — ${pickLang(lang, { fr: `TRAHISON de ${state.ownTeam!.name} (-20 Loyauté)`, en: `BETRAYAL of ${state.ownTeam!.name} (-20 Loyalty)`, es: `TRAICIÓN a ${state.ownTeam!.name} (-20 Lealtad)`, pt: `TRAIÇÃO a ${state.ownTeam!.name} (-20 Lealdade)`, ru: `ПРЕДАТЕЛЬСТВО ${state.ownTeam!.name} (-20 лоял.)`, de: `VERRAT an ${state.ownTeam!.name} (-20 Loyalität)` })}` : ""
      }${
        replacedTeamPro && relocatedTo
          ? ` — ${replacedTeamPro.name} → ${relocatedTo}`
          : isReplacing5Star
            ? ` — ${rivalName} (${formatStars(rivalStars)})`
            : ""
      }${lockRes.log ? ` • ${lockRes.log}` : ""}`
    );
    notify(
      isReplacing5Star
        ? pickLang(lang, {
            fr: `Signé chez ${team.name} ! DM furieux de ${rivalName} (${formatStars(rivalStars)}) reçu.`,
            en: `Signed with ${team.name}! Angry DM from ${rivalName} (${formatStars(rivalStars)}) received.`,
            es: `¡Fichado por ${team.name}! DM furioso de ${rivalName} (${formatStars(rivalStars)}).`,
            pt: `Assinado com ${team.name}! DM furiosa de ${rivalName} (${formatStars(rivalStars)}).`,
            ru: `Контракт с ${team.name}! Злой DM от ${rivalName} (${formatStars(rivalStars)}).`,
            de: `Bei ${team.name} unterschrieben! Wütende DM von ${rivalName} (${formatStars(rivalStars)}).`
          })
        : pickLang(lang, {
            fr: `Signé chez ${team.name} ! DM de rivalité de ${rivalName} reçu.`,
            en: `Signed with ${team.name}! Rivalry DM from ${rivalName} received.`,
            es: `¡Fichado por ${team.name}! DM de rivalidad de ${rivalName}.`,
            pt: `Assinado com ${team.name}! DM de rivalidade de ${rivalName}.`,
            ru: `Контракт с ${team.name}! DM от соперника ${rivalName}.`,
            de: `Bei ${team.name} unterschrieben! Rivalen-DM von ${rivalName}.`
          })
    );
  };

  const currentMonthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const attitudeScore = state.attitudeScore ?? 78;
  const lockerWarnings = state.lockerWarnings ?? 0;
  const cohesionUsedThisMonth = state.lastChemistryActionMonthKey === currentMonthKey;
  const bootcampActiveThisMonth = state.teamBootcampBuff?.expiresMonthKey === currentMonthKey;
  const chemV2 = contract ? computeTeamChemistryV2(state) : null;
  const chemistry = chemV2 ? chemV2.score : 0;
  const evalInfo = contract ? getCoachEval(contract.trust, lang) : null;

  const [mercatoTarget, setMercatoTarget] = useState<string>("");
  const [mercatoSellIds, setMercatoSellIds] = useState<string[]>([]);
  const [mercatoCashOffer, setMercatoCashOffer] = useState<number>(0);
  const [mercatoDealType, setMercatoDealType] = useState<BuyoutDealType>("full");
  const [mercatoSellOnPct, setMercatoSellOnPct] = useState<10 | 15 | 25>(15);
  const [freeAgentReplaceId, setFreeAgentReplaceId] = useState<string>("");
  const [loanMateName, setLoanMateName] = useState<string>("");
  const [loanDestTeam, setLoanDestTeam] = useState<string>("");
  const [loanWithBuyOpt, setLoanWithBuyOpt] = useState<boolean>(false);
  const [loanSaleSellOnPct, setLoanSaleSellOnPct] = useState<10 | 15 | 25>(10);
  const [mercatoThirdTeam, setMercatoThirdTeam] = useState<string>("");
  const [showThirdTeam, setShowThirdTeam] = useState<boolean>(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
      {/* Valeur Marchande & Étoiles */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{ marginBottom: 4 }}>{tr(lang, "Contrats & Marché des Transferts")}</h2>
            <div className="muted">
              {pickLang(lang, { fr: "Rating carrière :", en: "Career rating:", es: "Rating de carrera:", pt: "Rating de carreira:", ru: "Рейтинг карьеры:", de: "Karriere-Rating:" })} <strong>{careerRating.toFixed(2)}</strong> • ELO : <strong>{state.elo}</strong> • Hype : <strong>{hype}%</strong>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="tag tag-gold" style={{ fontSize: 13 }}>
              {(() => {
                const sp = splitStars(playerStars);
                return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
              })()} ({playerStars}★)
            </span>
            <span className="tag tag-ok" style={{ fontSize: 13 }}>
              {pickLang(lang, { fr: "Valeur :", en: "Value:", es: "Valor:", pt: "Valor:", ru: "Цена:", de: "Wert:" })} {formatMoney(marketValue, lang)}
            </span>
            <span
              className={`tag ${attitudeScore >= 70 ? "tag-ok" : attitudeScore < 48 ? "tag-ko" : "tag-gold"}`}
              style={{ fontSize: 12 }}
            >
              {pickLang(lang, { fr: "Attitude", en: "Attitude", es: "Actitud", pt: "Atitude", ru: "Настрой", de: "Einstellung" })} {attitudeScore}%
            </span>
            {state.captainRank && (
              <span className="tag tag-gold">
                🎖️ {pickLang(lang, { fr: "Capitaine", en: "Captain", es: "Capitán", pt: "Capitão", ru: "Капитан", de: "Kapitän" })}
              </span>
            )}
            {state.benchReason === "behavior" && (
              <span className="tag tag-ko">
                ⚠️ {pickLang(lang, { fr: "Bench comportemental", en: "Behavioral bench", es: "Banquillo disciplinario", pt: "Banco disciplinar", ru: "Запас (поведение)", de: "Verhaltens-Bank" })}
              </span>
            )}
            {lockerWarnings > 0 && (
              <span className="tag tag-ko">
                🚨 {pickLang(lang, {
                  fr: `${lockerWarnings} avertissement${lockerWarnings > 1 ? "s" : ""} vestiaire`,
                  en: `${lockerWarnings} locker warning${lockerWarnings > 1 ? "s" : ""}`,
                  es: `${lockerWarnings} aviso${lockerWarnings > 1 ? "s" : ""} de vestuario`,
                  pt: `${lockerWarnings} aviso${lockerWarnings > 1 ? "s" : ""} de vestiário`,
                  ru: `Пред. в раздевалке: ${lockerWarnings}`,
                  de: `${lockerWarnings} Kabinen-Warnung${lockerWarnings > 1 ? "en" : ""}`
                })}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* LOT GR — Bandeau Deadline Day + cibles Cap Crunch */}
      {(() => {
        const dd = getDeadlineDayStatus(state);
        if (!dd.active) return null;
        const market = buildProMarketProfile(state);
        const crunchClubs = getEraTeams(state.year)
          .filter((t) => t.name !== state.contract?.teamName)
          .map((t) => ({ name: t.name, snap: getTeamCapSnapshot(state, t.name, market) }))
          .filter((x) => x.snap.capStatus === "crunch")
          .slice(0, 3);
        return (
          <div className="card" style={{ borderLeft: "3px solid #ef4444", background: "rgba(239,68,68,0.08)", minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
              <strong style={{ fontSize: 13 }}>
                {pickLang(lang, {
                  fr: `⏰ DEADLINE DAY — J-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  en: `⏰ DEADLINE DAY — D-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  es: `⏰ DEADLINE DAY — D-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  pt: `⏰ DEADLINE DAY — D-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  ru: `⏰ ДЕДЛАЙН — Д-${dd.daysLeft} (${dd.majorName ?? "Major"})`,
                  de: `⏰ DEADLINE DAY — T-${dd.daysLeft} (${dd.majorName ?? "Major"})`
                })}
              </strong>
              <span className="tag tag-ko">LIVE</span>
            </div>
            {crunchClubs.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6, fontSize: 11.5 }}>
                <span className="muted">💸 {pickLang(lang, { fr: "Cap Crunch :", en: "Cap Crunch:", es: "Cap Crunch:", pt: "Cap Crunch:", ru: "Кризис кэпа:", de: "Cap Crunch:" })}</span>
                {crunchClubs.map((c) => (
                  <span key={c.name} className="tag tag-gold">{c.name} ({c.snap.capUsagePct}%)</span>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* LOT GU — Enchère concurrente IA en Deadline Day */}
      {state.pendingBiddingWar && (
        <div className="card" style={{ borderLeft: "3px solid var(--gold, #f59e0b)", background: "rgba(245,158,11,0.09)", minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, overflowWrap: "anywhere" }}>
            {pickLang(lang, {
              fr: `⚔️ ENCHÈRE : ${state.pendingBiddingWar.rivalTeam} surenchérit (+${state.pendingBiddingWar.boostPct}%) sur ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash, lang)})`,
              en: `⚔️ BIDDING WAR: ${state.pendingBiddingWar.rivalTeam} bids (+${state.pendingBiddingWar.boostPct}%) for ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash, lang)})`,
              es: `⚔️ PUJA: ${state.pendingBiddingWar.rivalTeam} sube (+${state.pendingBiddingWar.boostPct}%) por ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash, lang)})`,
              pt: `⚔️ LEILÃO: ${state.pendingBiddingWar.rivalTeam} sobe (+${state.pendingBiddingWar.boostPct}%) por ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash, lang)})`,
              ru: `⚔️ ТОРГИ: ${state.pendingBiddingWar.rivalTeam} перебивает (+${state.pendingBiddingWar.boostPct}%) за ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash, lang)})`,
              de: `⚔️ BIETERGEFECHT: ${state.pendingBiddingWar.rivalTeam} bietet (+${state.pendingBiddingWar.boostPct}%) für ${state.pendingBiddingWar.targetName} (${formatMoney(state.pendingBiddingWar.matchCash, lang)})`
            })}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => applyEngineAction(resolveBiddingWar(state, "match", lang))}>
              {pickLang(lang, { fr: "🤝 Matcher", en: "🤝 Match", es: "🤝 Igualar", pt: "🤝 Igualar", ru: "🤝 Повторить", de: "🤝 Gleichziehen" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveBiddingWar(state, "overpay", lang))}>
              {pickLang(lang, { fr: "🔥 Surenchérir (+12%)", en: "🔥 Overpay (+12%)", es: "🔥 Sobrepuja (+12%)", pt: "🔥 Cobrir (+12%)", ru: "🔥 Перебить (+12%)", de: "🔥 Überbieten (+12%)" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveBiddingWar(state, "walk_away", lang))}>
              {pickLang(lang, { fr: "🚪 Laisser filer", en: "🚪 Walk away", es: "🚪 Dejar ir", pt: "🚪 Desistir", ru: "🚪 Отпустить", de: "🚪 Aussteigen" })}
            </button>
          </div>
        </div>
      )}

      {/* LOT DD — Voie de Rédemption (après kick comportemental) */}
      {state.redemptionRequired && (
        <div className="card" style={{ borderLeft: "3px solid var(--gold, #f59e0b)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 style={{ margin: "0 0 4px" }}>🕊️ {pickLang(lang, { fr: "Voie de Rédemption", en: "Path to Redemption", es: "Camino de Redención", pt: "Caminho da Redenção", ru: "Путь искупления", de: "Weg zur Wiedergutmachung" })}</h3>
              <div className="muted" style={{ overflowWrap: "anywhere" }}>
                {pickLang(lang, {
                  fr: "Un kick comportemental bloque ta réputation auprès des rosters pros. Publie des excuses publiques sincères pour rouvrir ton retour (-1 AP).",
                  en: "A behavioral kick blocks your reputation with pro rosters. Post a sincere public apology to reopen doors (-1 AP).",
                  es: "Una expulsión disciplinaria bloquea tu reputación. Publica disculpas públicas para volver (-1 AP).",
                  pt: "Um kick disciplinar bloqueia sua reputação. Publique desculpas públicas para reabrir portas (-1 AP).",
                  ru: "Кик за поведение мешает карьере. Опубликуй извинения, чтобы вернуть доверие команд (-1 AP).",
                  de: "Ein Verhaltens-Kick schadet deinem Ruf. Entschuldige dich öffentlich, um zurückzukehren (-1 AP)."
                })}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%" }}
              disabled={state.ap < 1}
              onClick={() => applyEngineAction(performPublicRedemption(state, lang))}
            >
              🕊️ {pickLang(lang, { fr: "Excuses publiques (-1 AP)", en: "Public Apology (-1 AP)", es: "Disculpas públicas (-1 AP)", pt: "Desculpas públicas (-1 AP)", ru: "Публ. извинения (-1 AP)", de: "Öffentl. Entschuldigung (-1 AP)" })}
            </button>
          </div>
        </div>
      )}

      {/* LOT DU — Proposition IA entrante (visible même sans brassard) */}
      {state.pendingMercatoProposal && (() => {
        const prop = state.pendingMercatoProposal;
        return (
          <div className="card" style={{ borderLeft: "3px solid var(--gold, #f59e0b)", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                <strong style={{ fontSize: 13.5, overflowWrap: "anywhere" }}>📨 {pickLang(lang, { fr: "Proposition Mercato IA", en: "AI Mercato Proposal", es: "Propuesta Mercato IA", pt: "Proposta Mercato IA", ru: "Предложение ИИ", de: "KI-Mercato-Vorschlag" })}</strong>
                <span className="tag tag-gold">{prop.mode === "3team" ? pickLang(lang, { fr: "3 Équipes", en: "3-Team", es: "3 Equipos", pt: "3 Times", ru: "3 команды", de: "3-Team" }) : pickLang(lang, { fr: "2 Équipes", en: "2-Team", es: "2 Equipos", pt: "2 Times", ru: "2 команды", de: "2-Team" })}</span>
              </div>
              <div style={{ fontSize: 12.5, overflowWrap: "anywhere" }}>{prop.summary}</div>
              <div className="muted" style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>{prop.reason}</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", maxWidth: "100%", boxSizing: "border-box" }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                  onClick={() => applyEngineAction(resolvePendingMercatoProposal(state, "accept", lang))}
                >
                  ✅ {pickLang(lang, { fr: "Accepter", en: "Accept", es: "Aceptar", pt: "Aceitar", ru: "Принять", de: "Annehmen" })}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                  onClick={() => applyEngineAction(resolvePendingMercatoProposal(state, "counter", lang))}
                >
                  💰 {pickLang(lang, { fr: "Contre-offrir (+80k)", en: "Counter (+80k)", es: "Contraoferta (+80k)", pt: "Contraproposta (+80k)", ru: "Контроффер (+80k)", de: "Gegenangebot (+80k)" })}
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                  onClick={() => applyEngineAction(resolvePendingMercatoProposal(state, "decline", lang))}
                >
                  ❌ {pickLang(lang, { fr: "Refuser", en: "Decline", es: "Rechazar", pt: "Recusar", ru: "Отклонить", de: "Ablehnen" })}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Contrat Actuel (6 langues) */}
      <ContractsHeaderCard
        state={state}
        contract={contract}
        lang={lang}
        careerRating={careerRating}
        chemistry={chemistry}
        attitudeScore={attitudeScore}
        lockerWarnings={lockerWarnings}
        evalInfo={evalInfo}
        formatDuration={(months) => formatDuration(months, lang)}
        handleTeamBuilding={handleTeamBuilding}
        handleTradeRequest={handleTradeRequest}
        applyEngineAction={applyEngineAction}
      >
        {chemV2 && (
          <ContractsChemistryCard
            state={state}
            contract={contract!}
            chemV2={chemV2}
            lang={lang}
            bootcampActiveThisMonth={bootcampActiveThisMonth}
            cohesionUsedThisMonth={cohesionUsedThisMonth}
            applyEngineAction={applyEngineAction}
          />
        )}
      </ContractsHeaderCard>

      {/* LOT DN — Bureau du Capitaine (6 langues) */}
      {contract && state.captainRank && (
        <ContractsCaptainCard
          state={state}
          contract={contract}
          lang={lang}
          applyEngineAction={applyEngineAction}
        />
      )}

      {/* LOT EB — DEADLINE DAY pré-Major */}
      {(() => {
        const deadline = getDeadlineDayStatus(state);
        if (!deadline.active) return null;
        return (
          <div
            className="card"
            style={{
              padding: "8px 12px",
              borderLeft: "3px solid #f97316",
              background: "rgba(239, 68, 68, 0.12)",
              color: "#fdba74",
              fontSize: 12.5,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 6,
              minWidth: 0,
              maxWidth: "100%",
              boxSizing: "border-box",
              overflowWrap: "anywhere"
            }}
          >
            🚨 {pickLang(lang, {
              fr: `DEADLINE DAY pré-Major (${deadline.majorName ?? "Major"}) — Activité IA doublée avant le Roster Lock !`,
              en: `Pre-Major DEADLINE DAY (${deadline.majorName ?? "Major"}) — AI activity doubled before Roster Lock!`,
              es: `DEADLINE DAY pre-Major (${deadline.majorName ?? "Major"}) — ¡Actividad IA duplicada antes del Roster Lock!`,
              pt: `DEADLINE DAY pré-Major (${deadline.majorName ?? "Major"}) — Atividade IA dobrada antes do Roster Lock!`,
              ru: `ДЕДЛАЙН перед Мейджором (${deadline.majorName ?? "Major"}) — Активность ИИ удвоена до Roster Lock!`,
              de: `Pre-Major DEADLINE DAY (${deadline.majorName ?? "Major"}) — KI-Aktivität vor Roster Lock verdoppelt!`
            })}
          </div>
        );
      })()}

      {contract && !contract.benched && (
        <ContractsNegotiationCard
          state={state}
          contract={contract}
          lang={lang}
          onUpdate={onUpdate}
          notify={notify}
        />
      )}

      {/* LOT DU — Bureau Mercato FM / NBA 2K (Buyout, 2 & 3 Équipes) */}
      {contract && state.captainRank && (
        <ContractsMercatoCard
          state={state}
          contract={contract}
          lang={lang}
          mercatoTarget={mercatoTarget}
          setMercatoTarget={setMercatoTarget}
          mercatoSellIds={mercatoSellIds}
          setMercatoSellIds={setMercatoSellIds}
          mercatoCashOffer={mercatoCashOffer}
          setMercatoCashOffer={setMercatoCashOffer}
          mercatoDealType={mercatoDealType}
          setMercatoDealType={setMercatoDealType}
          mercatoSellOnPct={mercatoSellOnPct}
          setMercatoSellOnPct={setMercatoSellOnPct}
          mercatoThirdTeam={mercatoThirdTeam}
          setMercatoThirdTeam={setMercatoThirdTeam}
          showThirdTeam={showThirdTeam}
          setShowThirdTeam={setShowThirdTeam}
          applyEngineAction={applyEngineAction}
          notify={notify}
        />
      )}

      {/* LOT ID — Alerte Effectif incomplet (4/5) + 3 actions d'urgence */}
      {isPlayerRosterIncomplete(state) && state.contract && (
        <div className="card" style={{ borderLeft: "3px solid #ef4444", background: "rgba(239,68,68,0.08)" }} role="alert">
          <strong style={{ color: "#fca5a5" }}>
            ⚠️ {pickLang(lang, {
              fr: `Effectif incomplet (${1 + state.contract.teammates.length}/5) — 5 joueurs requis pour jouer`,
              en: `Incomplete roster (${1 + state.contract.teammates.length}/5) — 5 players required to play`,
              es: `Plantilla incompleta (${1 + state.contract.teammates.length}/5) — se requieren 5 jugadores`,
              pt: `Elenco incompleto (${1 + state.contract.teammates.length}/5) — 5 jogadores obrigatórios`,
              ru: `Неполный состав (${1 + state.contract.teammates.length}/5) — нужно 5 игроков`,
              de: `Unvollständiges Roster (${1 + state.contract.teammates.length}/5) — 5 Spieler nötig`
            })}
          </strong>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => applyEngineAction(fillPlayerRosterEmergency(state, "academy"))}>
              🎓 {pickLang(lang, { fr: "Promouvoir Academy", en: "Promote Academy", es: "Subir Academia", pt: "Promover Academy", ru: "Из академии", de: "Academy hochziehen" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(fillPlayerRosterEmergency(state, "free_agent"))}>
              ✍️ {pickLang(lang, { fr: "Agent Libre ($0)", en: "Free Agent ($0)", es: "Agente Libre ($0)", pt: "Agente Livre ($0)", ru: "Свободный ($0)", de: "Free Agent ($0)" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(fillPlayerRosterEmergency(state, "standin"))}>
              🚨 {pickLang(lang, { fr: "Stand-in urgence (-5 conf.)", en: "Emergency stand-in (-5 trust)", es: "Stand-in urgente (-5 conf.)", pt: "Stand-in urgente (-5 conf.)", ru: "Стенд-ин (-5 дов.)", de: "Notfall-Stand-in (-5 Vertr.)" })}
            </button>
          </div>
        </div>
      )}

      {/* LOT EC — Scout Historique & Prospects (15-19 ans, non-T1) */}
      {(() => {
        const prospects = getEraProspects(state.year, state.worldState?.rosters, state.worldState?.teams).slice(0, 6);
        if (prospects.length === 0) return null;
        const scoutedNames = state.scoutedPlayerNames ?? [];
        return (
          <div
            className="card"
            style={{
              borderLeft: "3px solid var(--accent, #38bdf8)",
              minWidth: 0,
              maxWidth: "100%",
              boxSizing: "border-box"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5, overflowWrap: "anywhere" }}>
                🔎 {pickLang(lang, {
                  fr: `Scout Jeunes Prodiges (${state.year} · 15–19 ans)`,
                  en: `Scout Youth Prodigies (${state.year} · 15–19 y/o)`,
                  es: `Ojear Jóvenes Prodigios (${state.year} · 15–19 a)`,
                  pt: `Observar Jovens Prodígios (${state.year} · 15–19 a)`,
                  ru: `Скаутинг талантов (${state.year} · 15–19 лет)`,
                  de: `Nachwuchs-Scout (${state.year} · 15–19 J.)`
                })}
              </h3>
              <span className="tag" style={{ maxWidth: "100%", boxSizing: "border-box" }}>
                {prospects.length} {pickLang(lang, { fr: prospects.length > 1 ? "prospects" : "prospect", en: prospects.length > 1 ? "prospects" : "prospect", es: prospects.length > 1 ? "promesas" : "promesa", pt: prospects.length > 1 ? "promessas" : "promessa", ru: "талантов", de: prospects.length > 1 ? "Talente" : "Talent" })}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
              {prospects.map((p) => {
                const isScouted = scoutedNames.some((n) => n.toLowerCase() === p.name.toLowerCase());
                return (
                  <div
                    key={`${p.name}-${p.birthYear}`}
                    className="schedule-box"
                    style={{
                      marginBottom: 0,
                      padding: "7px 10px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      minWidth: 0,
                      maxWidth: "100%",
                      boxSizing: "border-box"
                    }}
                  >
                    <div style={{ flex: "1 1 160px", minWidth: 0, overflowWrap: "anywhere", fontSize: 12 }}>
                      <strong>{p.flag} {p.name}</strong>{" "}
                      {p.isNewgen && <span className="tag tag-gold" style={{ fontSize: 9.5, marginRight: 4 }}>NEWGEN</span>}
                      <span className="muted">{p.ageNow}a • {p.role} • {p.team}</span>
                      {isScouted && (
                        <div style={{ marginTop: 2, fontSize: 11.5, color: "#4ade80", overflowWrap: "anywhere" }}>
                          ✅ Pot {p.potential.toFixed(2)} • {formatMoney(p.estimatedBuyout, lang)}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${isScouted ? "" : "btn-primary"}`}
                      style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                      disabled={state.ap < 1 || isScouted || (!state.contract && !state.isCoach && !state.ownTeam)}
                      title={!state.contract && !state.isCoach && !state.ownTeam ? pickLang(lang, { fr: "Pro, Coach ou Structure requis", en: "Pro, Coach or Org required", es: "Pro, Coach u Org requerido", pt: "Pro, Coach ou Org necessário", ru: "Нужен про-клуб, тренер или орг", de: "Pro, Coach oder Org nötig" }) : undefined}
                      onClick={() => applyEngineAction(scoutPlayerReport(state, p.name, lang))}
                    >
                      {isScouted ? pickLang(lang, { fr: "✓ Scouté", en: "✓ Scouted", es: "✓ Ojeado", pt: "✓ Observado", ru: "✓ Разведан", de: "✓ Gescoutet" }) : (!state.contract && !state.isCoach && !state.ownTeam) ? "🔒 Pro / Org" : `Scout (${formatMoney(500, lang)} · 1 AP)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* LOT EK — Agents Libres ($0 Buyout) */}
      {state.contract && state.captainRank && (() => {
        const freeAgents = Object.values(state.proMarket ?? {})
          .filter((p) => p.teamName === "Agent Libre" && p.buyout === 0)
          .slice(0, 6);
        if (freeAgents.length === 0) return null;
        return (
          <div className="card" style={{ borderLeft: "3px solid #22c55e", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5 }}>
                🆓 {pickLang(lang, {
                  fr: "Agents Libres ($0 Buyout)",
                  en: "Free Agents ($0 Buyout)",
                  es: "Agentes Libres ($0 Buyout)",
                  pt: "Agentes Livres ($0 Buyout)",
                  ru: "Свободные агенты ($0 Buyout)",
                  de: "Free Agents ($0 Buyout)"
                })}
              </h3>
              <span className="tag tag-ok">
                {freeAgents.length} {pickLang(lang, { fr: "dispo", en: "avail.", es: "disp.", pt: "disp.", ru: "дост.", de: "verf." })}
              </span>
            </div>
            {state.contract.teammates.length >= 4 && (
              <div style={{ marginBottom: 8 }}>
                <label className="muted" style={{ fontSize: 11.5, display: "block", marginBottom: 4 }}>
                  {pickLang(lang, { fr: "Coéquipier à libérer (effectif 5/5 plein) :", en: "Teammate to release (5/5 roster full):", es: "Compañero a liberar (plantilla 5/5):", pt: "Colega a dispensar (elenco 5/5):", ru: "Кого отпустить (состав 5/5):", de: "Zu entlassender Spieler (5/5 voll):" })}
                </label>
                <select
                  className="select"
                  aria-label={pickLang(lang, { fr: "Coéquipier à libérer", en: "Teammate to release", es: "Compañero a liberar", pt: "Colega a dispensar", ru: "Игрок на выход", de: "Spieler entlassen" })}
                  value={freeAgentReplaceId}
                  onChange={(e) => setFreeAgentReplaceId(e.target.value)}
                  style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", fontSize: 12 }}
                >
                  <option value="">-- {pickLang(lang, { fr: "Choisir", en: "Choose", es: "Elegir", pt: "Escolher", ru: "Выбрать", de: "Wählen" })} --</option>
                  {state.contract.teammates.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.role} · {m.rating.toFixed(2)} R)</option>
                  ))}
                </select>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {freeAgents.map((fa) => (
                <div key={fa.name} className="schedule-box" style={{ marginBottom: 0, padding: "7px 10px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
                  <div style={{ fontSize: 12, minWidth: 0, overflowWrap: "anywhere" }}>
                    <strong>{fa.name}</strong> <span className="muted">{fa.role} · {fa.stars}★ · {fa.age}a</span>
                    <div className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Prime", en: "Signing bonus", es: "Prima", pt: "Bônus", ru: "Бонус", de: "Handgeld" })}: {formatMoney(Math.round(fa.salary * 1.5), lang)} · $0 buyout</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const res = signFreeAgent(state, fa.name, freeAgentReplaceId || undefined, lang);
                      applyEngineAction(res);
                      if (res.ok) setFreeAgentReplaceId("");
                    }}
                  >
                    {pickLang(lang, { fr: "Signer ($0)", en: "Sign ($0)", es: "Fichar ($0)", pt: "Assinar ($0)", ru: "Подписать ($0)", de: "Verpflichten ($0)" })}
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* LOT EP — Prêts 6 mois (Développement) */}
      {state.contract && state.captainRank && (() => {
        const destTeams = getEraTeams(state.year).filter((t) => t.tier >= 2 && t.name !== state.contract?.teamName);
        const loanableMates = state.contract.teammates.filter(
          (m) => !m.name.startsWith("Academy ") && !m.id.startsWith("loanfill_") && !m.id.startsWith("acad_")
        );
        const selMate = loanableMates.some((m) => m.name === loanMateName)
          ? loanMateName
          : (loanableMates[0]?.name || "");
        const selDest = loanDestTeam || destTeams[0]?.name || "";
        const loans = state.activeLoans ?? [];
        return (
          <div className="card" style={{ borderLeft: "3px solid #a855f7", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5 }}>
                📤 {pickLang(lang, {
                  fr: "Prêts 6 mois (Développement)",
                  en: "6-month Loans (Development)",
                  es: "Cesiones 6 meses (Desarrollo)",
                  pt: "Empréstimos 6 meses (Evolução)",
                  ru: "Аренда 6 мес. (Развитие)",
                  de: "6-Monats-Leihen (Entwicklung)"
                })}
              </h3>
              {loans.length > 0 && (
                <span className="tag">
                  {loans.length} {pickLang(lang, { fr: "actif(s)", en: "active", es: "activo(s)", pt: "ativo(s)", ru: "акт.", de: "aktiv" })}
                </span>
              )}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <select
                className="select"
                aria-label={pickLang(lang, { fr: "Coéquipier à prêter", en: "Teammate to loan", es: "Compañero a ceder", pt: "Colega a emprestar", ru: "Игрок в аренду", de: "Spieler verleihen" })}
                value={selMate}
                onChange={(e) => setLoanMateName(e.target.value)}
                style={{ flex: "1 1 130px", maxWidth: "100%", boxSizing: "border-box", fontSize: 12 }}
              >
                {loanableMates.map((m) => (
                  <option key={m.id} value={m.name}>{m.name} ({m.role} · {m.rating.toFixed(2)} R)</option>
                ))}
              </select>
              <select
                className="select"
                aria-label={pickLang(lang, { fr: "Club de prêt", en: "Loan destination club", es: "Club de cesión", pt: "Clube de empréstimo", ru: "Клуб аренды", de: "Leih-Zielclub" })}
                value={selDest}
                onChange={(e) => setLoanDestTeam(e.target.value)}
                style={{ flex: "1 1 130px", maxWidth: "100%", boxSizing: "border-box", fontSize: 12 }}
              >
                {destTeams.slice(0, 12).map((t) => (
                  <option key={t.name} value={t.name}>{t.name} (T{t.tier})</option>
                ))}
              </select>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={loanWithBuyOpt}
                  onChange={(e) => setLoanWithBuyOpt(e.target.checked)}
                />
                {pickLang(lang, {
                  fr: "Option achat (85%)",
                  en: "Buy option (85%)",
                  es: "Opción compra (85%)",
                  pt: "Opção compra (85%)",
                  ru: "Опция выкупа (85%)",
                  de: "Kaufoption (85%)"
                })}
              </label>
              <button
                type="button"
                className="btn btn-sm"
                disabled={!selMate || !selDest}
                onClick={() => {
                  const res = loanPlayerOut(state, selMate, selDest, 6, loanWithBuyOpt, lang);
                  applyEngineAction(res);
                  if (res.ok) {
                    setLoanMateName("");
                    setLoanWithBuyOpt(false);
                  }
                }}
              >
                📤 {pickLang(lang, { fr: "Prêter (6m)", en: "Loan out (6m)", es: "Ceder (6m)", pt: "Emprestar (6m)", ru: "В аренду (6м)", de: "Ausleihen (6M)" })}
              </button>
            </div>
            {state.pendingLoanBuyOption && (() => {
              const effSellPrice = Math.round(state.pendingLoanBuyOption.price * (loanSaleSellOnPct === 25 ? 0.88 : loanSaleSellOnPct === 15 ? 0.95 : 1));
              return (
              <div className="schedule-box" style={{ marginTop: 8, marginBottom: 0, borderLeft: "3px solid var(--gold, #f59e0b)" }}>
                <div style={{ fontSize: 12, fontWeight: 700, overflowWrap: "anywhere" }}>
                  {pickLang(lang, {
                    fr: `💰 ${state.pendingLoanBuyOption.toTeam} lève l'option (${formatMoney(state.pendingLoanBuyOption.price, lang)}) pour ${state.pendingLoanBuyOption.playerName}`,
                    en: `💰 ${state.pendingLoanBuyOption.toTeam} triggers the ${formatMoney(state.pendingLoanBuyOption.price, lang)} buy option for ${state.pendingLoanBuyOption.playerName}`,
                    es: `💰 ${state.pendingLoanBuyOption.toTeam} activa la opción (${formatMoney(state.pendingLoanBuyOption.price, lang)}) por ${state.pendingLoanBuyOption.playerName}`,
                    pt: `💰 ${state.pendingLoanBuyOption.toTeam} ativa a opção (${formatMoney(state.pendingLoanBuyOption.price, lang)}) por ${state.pendingLoanBuyOption.playerName}`,
                    ru: `💰 ${state.pendingLoanBuyOption.toTeam} активирует опцию (${formatMoney(state.pendingLoanBuyOption.price, lang)}) за ${state.pendingLoanBuyOption.playerName}`,
                    de: `💰 ${state.pendingLoanBuyOption.toTeam} zieht die Option (${formatMoney(state.pendingLoanBuyOption.price, lang)}) für ${state.pendingLoanBuyOption.playerName}`
                  })}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}>
                  <select
                    className="select"
                    aria-label={pickLang(lang, { fr: "Clause revente vente", en: "Sale sell-on %", es: "Cláusula venta %", pt: "Cláusula venda %", ru: "Клаузула продажи %", de: "Verkaufs-Sell-on %" })}
                    value={loanSaleSellOnPct}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setLoanSaleSellOnPct(v === 15 || v === 25 ? v : 10);
                    }}
                    style={{ fontSize: 11.5, padding: "4px 6px", maxWidth: "100%" }}
                  >
                    <option value={10}>10% (100%)</option>
                    <option value={15}>15% (-5%)</option>
                    <option value={25}>25% (-12%)</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const res = resolveLoanBuyOption(state, true, loanSaleSellOnPct, lang);
                      applyEngineAction(res);
                      if (res.ok) setLoanSaleSellOnPct(10);
                    }}
                  >
                    {pickLang(lang, {
                      fr: `✅ Vendre (+${formatMoney(effSellPrice, lang)})`,
                      en: `✅ Sell (+${formatMoney(effSellPrice, lang)})`,
                      es: `✅ Vender (+${formatMoney(effSellPrice, lang)})`,
                      pt: `✅ Vender (+${formatMoney(effSellPrice, lang)})`,
                      ru: `✅ Продать (+${formatMoney(effSellPrice, lang)})`,
                      de: `✅ Verkaufen (+${formatMoney(effSellPrice, lang)})`
                    })}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const res = counterLoanBuyOption(state, undefined, lang);
                      applyEngineAction(res);
                      if (res.ok) setLoanSaleSellOnPct(10);
                    }}
                  >
                    {pickLang(lang, {
                      fr: "📈 Contre-offre (+10%)",
                      en: "📈 Counter (+10%)",
                      es: "📈 Contraoferta (+10%)",
                      pt: "📈 Contraproposta (+10%)",
                      ru: "📈 Контрпредложение (+10%)",
                      de: "📈 Gegenangebot (+10%)"
                    })}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const res = resolveLoanBuyOption(state, false, undefined, lang);
                      applyEngineAction(res);
                      if (res.ok) setLoanSaleSellOnPct(10);
                    }}
                  >
                    {pickLang(lang, {
                      fr: "🔙 Refuser & rapatrier",
                      en: "🔙 Decline & recall",
                      es: "🔙 Rechazar y repatriar",
                      pt: "🔙 Recusar e repatriar",
                      ru: "🔙 Отклонить и вернуть",
                      de: "🔙 Ablehnen & zurückholen"
                    })}
                  </button>
                </div>
              </div>
              );
            })()}
            {loans.length > 0 && (
              <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                {loans.map((l) => (
                  <div key={l.playerName} className="muted" style={{ fontSize: 11.5, overflowWrap: "anywhere", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                      <span>
                        🔄 <strong>{l.playerName}</strong> → {l.toTeam} ({l.monthsLeft} {pickLang(lang, { fr: "mois restants", en: "months left", es: "meses rest.", pt: "meses rest.", ru: "мес. ост.", de: "Monate übrig" })})
                      </span>
                      {(l.buyOptionPrice ?? 0) > 0 && (
                        <span className="tag tag-gold" style={{ fontSize: 10 }}>
                          {pickLang(lang, { fr: "Option", en: "Option", es: "Opción", pt: "Opção", ru: "Опция", de: "Option" })} {formatMoney(l.buyOptionPrice!, lang)}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ padding: "2px 7px", fontSize: 10.5 }}
                      disabled={getMajorRosterLockStatus(state.year, state.month).locked || ensureOrgBudget(state) < getLoanRecallFee(state.year)}
                      onClick={() => applyEngineAction(recallLoanEarly(state, l.playerName, lang))}
                    >
                      {pickLang(lang, {
                        fr: `🔙 Rappeler (${formatMoney(getLoanRecallFee(state.year), lang)})`,
                        en: `🔙 Recall (${formatMoney(getLoanRecallFee(state.year), lang)})`,
                        es: `🔙 Recuperar (${formatMoney(getLoanRecallFee(state.year), lang)})`,
                        pt: `🔙 Chamar (${formatMoney(getLoanRecallFee(state.year), lang)})`,
                        ru: `🔙 Отозвать (${formatMoney(getLoanRecallFee(state.year), lang)})`,
                        de: `🔙 Rückhol. (${formatMoney(getLoanRecallFee(state.year), lang)})`
                      })}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* LOT FL / FN — Statut Salary Cap / Trade Block & Scénario de Vestiaire Mercato */}
      {state.contract && (() => {
        const capVal = computeTeamValuationSummary(state);
        const drama = state.pendingMercatoDrama;
        return (
          <div className="card" style={{ borderLeft: state.onTradeBlock || drama ? "3px solid #ef4444" : "3px solid var(--border)", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, overflowWrap: "anywhere" }}>
                📊 {pickLang(lang, { fr: "Valeur / Salaire", en: "Value / Salary", es: "Valor / Salario", pt: "Valor / Salário", ru: "Ценность / Зарплата", de: "Wert / Gehalt" })}: <strong>{capVal.valuePerSalaryScore.toFixed(2)}</strong> ({capVal.playerSalarySharePct}% {pickLang(lang, { fr: "du Cap", en: "of Cap", es: "del Cap", pt: "do Cap", ru: "кэпа", de: "vom Cap" })})
              </span>
              <span className={`tag ${state.onTradeBlock ? "tag-ko" : capVal.capStatus === "crunch" ? "tag-ko" : capVal.capStatus === "luxury" ? "tag-gold" : "tag-ok"}`}>
                {state.onTradeBlock
                  ? pickLang(lang, { fr: "⚠️ Trade Block", en: "⚠️ Trade Block", es: "⚠️ Trade Block", pt: "⚠️ Trade Block", ru: "⚠️ На обмене", de: "⚠️ Trade Block" })
                  : `${capVal.capUsagePct}% Cap`}
              </span>
            </div>
            {!state.onTradeBlock && !state.contract.benched && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(renegotiatePlayerContract(state, "raise", lang))}>
                  {pickLang(lang, { fr: "💰 +15% Salaire", en: "💰 +15% Raise", es: "💰 +15% Salario", pt: "💰 +15% Salário", ru: "💰 +15% ЗП", de: "💰 +15% Gehalt" })}
                </button>
                <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(renegotiatePlayerContract(state, "extend", lang))}>
                  {pickLang(lang, { fr: "✍️ +24m & Prime", en: "✍️ +24m & Bonus", es: "✍️ +24m y Prima", pt: "✍️ +24m e Bônus", ru: "✍️ +24м и Бонус", de: "✍️ +24M & Bonus" })}
                </button>
              </div>
            )}
            {drama && (
              <div className="schedule-box" style={{ marginTop: 8, marginBottom: 0, borderLeft: "3px solid #ef4444" }}>
                <div style={{ fontSize: 12.5, fontWeight: 800, overflowWrap: "anywhere" }}>{drama.title}</div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 2, overflowWrap: "anywhere" }}>{drama.detail}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {drama.kind === "trade_block" ? (
                    <>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "paycut", lang))}>
                        {pickLang(lang, { fr: "🤝 Baisse salaire (-20%)", en: "🤝 Take -20% paycut", es: "🤝 Bajar salario (-20%)", pt: "🤝 Reduzir salário (-20%)", ru: "🤝 Снизить зп (-20%)", de: "🤝 Gehalt -20%" })}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "force_trade", lang))}>
                        {pickLang(lang, { fr: "🚨 Trade forcé", en: "🚨 Force trade", es: "🚨 Traspaso forzado", pt: "🚨 Troca forçada", ru: "🚨 Принуд. трейд", de: "🚨 Zwangs-Trade" })}
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "reassure", lang))}>
                        {pickLang(lang, { fr: "🤝 Rassurer vestiaire", en: "🤝 Reassure team", es: "🤝 Calmar vestuario", pt: "🤝 Acalmar elenco", ru: "🤝 Успокоить состав", de: "🤝 Team beruhigen" })}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "trophies", lang))}>
                        {pickLang(lang, { fr: "🏆 Prioriser titres", en: "🏆 Focus trophies", es: "🏆 Priorizar títulos", pt: "🏆 Focar títulos", ru: "🏆 Фокус на трофеи", de: "🏆 Titel-Fokus" })}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => applyEngineAction(resolveMercatoDrama(state, "defend", lang))}>
                        {pickLang(lang, { fr: "🎙️ Défendre interview", en: "🎙️ Defend publicly", es: "🎙️ Defender en prensa", pt: "🎙️ Defender na mídia", ru: "🎙️ Защитить в СМИ", de: "🎙️ Im Interview verteidigen" })}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* LOT EX — Alerte Post-Roster Lock si Bench ou Kick (6 langues) */}
      {(() => {
        const lockInfo = getMajorRosterLockStatus(state.year, state.month);
        if (!lockInfo.locked || (state.contract && !state.contract.benched)) return null;
        return (
          <div className="card" style={{ borderLeft: "3px solid #f59e0b", background: "rgba(245,158,11,0.08)", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>
              🔒 {pickLang(lang, {
                fr: `ROSTER LOCK actif (${lockInfo.upcomingMajorName ?? "Major"})`,
                en: `ROSTER LOCK active (${lockInfo.upcomingMajorName ?? "Major"})`,
                es: `ROSTER LOCK activo (${lockInfo.upcomingMajorName ?? "Major"})`,
                pt: `ROSTER LOCK ativo (${lockInfo.upcomingMajorName ?? "Major"})`,
                ru: `Активен ROSTER LOCK (${lockInfo.upcomingMajorName ?? "Major"})`,
                de: `ROSTER LOCK aktiv (${lockInfo.upcomingMajorName ?? "Major"})`
              })}
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 2, overflowWrap: "anywhere" }}>
              {state.contract?.benched
                ? pickLang(lang, {
                    fr: "Sur le banc pendant le lock : tu conserves 45% de ton salaire. Regagne confiance/forme ou attends l'après-Major pour un transfert.",
                    en: "Benched during lock: you keep 45% of your salary. Regain trust/form or wait until after the Major for a transfer.",
                    es: "En el banquillo durante el lock: conservas el 45% de tu salario. Recupera confianza o espera tras el Major.",
                    pt: "No banco durante o lock: mantém 45% do salário. Recupere confiança ou espere após o Major.",
                    ru: "На скамейке во время лока: вы получаете 45% ЗП. Верните доверие или ждите конца мейджора.",
                    de: "Auf der Bank während des Locks: 45% Gehalt bleiben. Form zurückgewinnen oder nach dem Major wechseln."
                  })
                : pickLang(lang, {
                    fr: "Agent libre pendant le lock : tout Tryout ou transfert maintenant te rendra inéligible pour ce Major. Vise un Stand-in d'urgence (2800+ T2 / 3100+ T1) ou un pré-contrat pour l'après-Major.",
                    en: "Free agent during lock: any Tryout or transfer now makes you ineligible for this Major. Aim for an emergency Stand-in (2800+ T2 / 3100+ T1) or a post-Major pre-contract.",
                    es: "Agente libre durante el lock: cualquier Tryout ahora te deja fuera de este Major. Busca un Stand-in (2800+ T2 / 3100+ T1).",
                    pt: "Agente livre durante o lock: qualquer Tryout agora impede jogar este Major. Busque um Stand-in (2800+ T2 / 3100+ T1).",
                    ru: "Свободный агент во время лока: любой трай-аут закроет доступ к этому мейджору. Ищите стенд-ин (2800+ T2 / 3100+ T1).",
                    de: "Free Agent im Lock: Jeder Tryout sperrt dich für dieses Major. Suche einen Stand-in (2800+ T2 / 3100+ T1)."
                  })}
            </div>
          </div>
        );
      })()}

      {/* LOT DJ — Tryouts Pro (3 Matchs) */}
      {(!state.contract || state.contract.tier >= 2) && (() => {
        const tryoutTeams = getEraTeams(state.year).filter((t) => t.tier <= 2);
        const pending = state.pendingTryout;
        return (
          <div className="card" style={{ minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0 }}>🎯 {pickLang(lang, { fr: "Tryouts Pro (3 Matchs)", en: "Pro Tryouts (3 Matches)", es: "Pruebas Pro (3 Partidos)", pt: "Testes Pro (3 Partidas)", ru: "Про-просмотр (3 матча)", de: "Pro-Tryouts (3 Matches)" })}</h3>
                <div className="muted" style={{ fontSize: 12, overflowWrap: "anywhere" }}>
                  {pickLang(lang, { fr: "Tente un essai T1 (3100+ Elo) ou T2 (2800+ Elo) : 2W/3 & 1.08+ R moy. pour signer (+15% bonus).", en: "Try out for T1 (3100+ Elo) or T2 (2800+ Elo): win 2/3 with 1.08+ avg Rating to sign (+15% bonus).", es: "Prueba T1 (3100+ Elo) o T2 (2800+ Elo): 2W/3 y 1.08+ R para firmar (+15%).", pt: "Teste T1 (3100+ Elo) ou T2 (2800+ Elo): 2W/3 e 1.08+ R para assinar (+15%).", ru: "Трай-аут в T1 (3100+ Elo) или T2 (2800+ Elo): 2/3 побед и 1.08+ R (+15% бонус).", de: "Tryout für T1 (3100+ Elo) oder T2 (2800+ Elo): 2/3 Siege & 1.08+ R (+15% Bonus)." })}
                </div>
              </div>
              {pending && (
                <span className="tag tag-gold">
                  {pickLang(lang, { fr: "En cours", en: "Active", es: "En curso", pt: "Ativo", ru: "В процессе", de: "Aktiv" })}: {pending.teamName} ({pending.matchesPlayed}/3)
                </span>
              )}
            </div>

            {pending ? (
              <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--gold, #f59e0b)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <TeamLogo teamName={pending.teamName} size={26} year={state.year} />
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ overflowWrap: "anywhere" }}>{pending.country} {pending.teamName} (Tier {pending.tier})</strong>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {pending.wins}W / {pending.matchesPlayed} • {pickLang(lang, { fr: "Moy.", en: "Avg", es: "Prom.", pt: "Méd.", ru: "Сред.", de: "Ø" })}:{" "}
                        {pending.matchesPlayed > 0 ? (pending.ratingSum / pending.matchesPlayed).toFixed(2) : "—"} R
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ whiteSpace: "normal", maxWidth: "100%" }}
                    disabled={state.ap < 1 || Boolean(state.banType || state.ended)}
                    onClick={() => applyEngineAction(playTryoutMatch(state, undefined, lang))}
                  >
                    ▶ {pickLang(lang, { fr: "Jouer Match Tryout", en: "Play Tryout Match", es: "Jugar Tryout", pt: "Jogar Tryout", ru: "Играть трай-аут", de: "Tryout spielen" })} ({pending.matchesPlayed}/3)
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {tryoutTeams.slice(0, 12).map((team) => {
                  const minElo = team.tier === 1 ? 3100 : 2800;
                  const locked = state.elo < minElo || Boolean(state.banType || state.ended);
                  return (
                    <button
                      key={team.name}
                      type="button"
                      className={`btn btn-sm ${locked ? "" : "btn-primary"}`}
                      style={{ whiteSpace: "normal", maxWidth: "100%" }}
                      disabled={locked}
                      onClick={() => applyEngineAction(startProTryout(state, team.name, lang))}
                    >
                      {team.country} {team.name} (T{team.tier}{locked ? ` • ${minElo} Elo` : ""})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* LOT CZ — Drop Merch Signature */}
      {(() => {
        const eligible = Boolean(contract && contract.tier <= 2 && state.fans >= 15000);
        const setupCost = contract?.tier === 1 ? 250 : 800;
        const drop = state.signatureDrop;
        const launchedThisSeason = drop?.launchYear === state.year;
        const items: ReadonlyArray<{ kind: "mousepad" | "jersey" | "mouse"; label: string }> = [
          { kind: "mousepad", label: pickLang(lang, { fr: "🖱️ Tapis Signature", en: "🖱️ Signature Mousepad", es: "🖱️ Alfombrilla Signature", pt: "🖱️ Mousepad Signature", ru: "🖱️ Именной коврик", de: "🖱️ Signature-Mauspad" }) },
          { kind: "jersey", label: pickLang(lang, { fr: "👕 Maillot Signature", en: "👕 Signature Jersey", es: "👕 Camiseta Signature", pt: "👕 Camisa Signature", ru: "👕 Именное джерси", de: "👕 Signature-Trikot" }) },
          { kind: "mouse", label: pickLang(lang, { fr: "⚡ Souris Signature", en: "⚡ Signature Mouse", es: "⚡ Ratón Signature", pt: "⚡ Mouse Signature", ru: "⚡ Именная мышь", de: "⚡ Signature-Maus" }) }
        ];
        return (
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0 }}>🛍️ {pickLang(lang, { fr: "Drop Merch Signature", en: "Signature Merch Drop", es: "Drop Merch Signature", pt: "Drop Merch Signature", ru: "Именной мерч-дроп", de: "Signature-Merch-Drop" })}</h3>
                <div className="muted" style={{ fontSize: 12, overflowWrap: "anywhere" }}>
                  {pickLang(lang, {
                    fr: `Disponible dès Tier 1 / Tier 2 avec ≥ 15 000 fans (${state.fans.toLocaleString(getIntlLocale(lang))} fans • 1×/an • 1 AP`,
                    en: `Available at Tier 1 / Tier 2 with ≥ 15,000 fans (${state.fans.toLocaleString(getIntlLocale(lang))} fans • 1×/yr • 1 AP`,
                    es: `Disponible desde Tier 1/2 con ≥ 15,000 fans (${state.fans.toLocaleString(getIntlLocale(lang))} fans • 1×/año • 1 AP`,
                    pt: `Disponível em Tier 1/2 com ≥ 15,000 fãs (${state.fans.toLocaleString(getIntlLocale(lang))} fãs • 1×/ano • 1 AP`,
                    ru: `Доступно в Tier 1/2 с ≥ 15,000 фан. (${state.fans.toLocaleString(getIntlLocale(lang))} • 1×/год • 1 AP`,
                    de: `Ab Tier 1/2 mit ≥ 15,000 Fans (${state.fans.toLocaleString(getIntlLocale(lang))} Fans • 1×/J • 1 AP`
                  })}{contract && contract.tier <= 2 ? ` • ${formatMoney(setupCost, lang)}` : ""})
                </div>
              </div>
              <span className={`tag ${drop ? "tag-gold" : eligible ? "tag-ok" : ""}`}>
                {drop ? pickLang(lang, { fr: `Royalties : +${formatMoney(drop.baseMonthlyPay, lang)}/mois`, en: `Royalties: +${formatMoney(drop.baseMonthlyPay, lang)}/mo`, es: `Regalías: +${formatMoney(drop.baseMonthlyPay, lang)}/mes`, pt: `Royalties: +${formatMoney(drop.baseMonthlyPay, lang)}/mês`, ru: `Роялти: +${formatMoney(drop.baseMonthlyPay, lang)}/мес`, de: `Tantiemen: +${formatMoney(drop.baseMonthlyPay, lang)}/Mon.` }) : eligible ? pickLang(lang, { fr: "✅ Éligible", en: "✅ Eligible", es: "✅ Elegible", pt: "✅ Elegível", ru: "✅ Доступно", de: "✅ Berechtigt" }) : "🔒 T1/T2 & 15k+ fans"}
              </span>
            </div>

            {drop && (
              <div className="schedule-box" style={{ marginBottom: 10, borderLeft: "3px solid var(--gold, #f59e0b)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                  <strong style={{ overflowWrap: "anywhere" }}>{drop.itemName}</strong>
                  <span className="tag tag-gold">+{formatMoney(drop.baseMonthlyPay, lang)}{pickLang(lang, { fr: "/mois", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." })}</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                  {pickLang(lang, { fr: "Lancé en", en: "Launched", es: "Lanzado", pt: "Lançado", ru: "Запуск", de: "Start" })} {String(drop.launchMonth + 1).padStart(2, "0")}/{drop.launchYear}
                  {drop.lastSpikeEvent ? ` • 🔥 ${drop.lastSpikeEvent}` : ""}
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {items.map((it) => {
                const isCurrent = drop?.kind === it.kind;
                return (
                  <button
                    key={it.kind}
                    type="button"
                    className={`btn btn-sm ${isCurrent ? "" : eligible && !launchedThisSeason ? "btn-primary" : ""}`}
                    style={{ whiteSpace: "normal", maxWidth: "100%" }}
                    disabled={!eligible || isCurrent || launchedThisSeason || state.ap < 1 || state.money < setupCost}
                    onClick={() => applyEngineAction(launchSignatureDrop(state, it.kind, lang))}
                  >
                    {isCurrent ? `✓ ${it.label} (${pickLang(lang, { fr: "Actif", en: "Active", es: "Activo", pt: "Ativo", ru: "Активно", de: "Aktiv" })})` : it.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Appel Stand-In d'Urgence T1 */}
      {(!state.contract || state.contract.tier >= 2) && (() => {
        const alreadyRolledThisMonth =
          state.pendingStandIn?.monthKey === currentMonthKey || state.lastStandInMonthKey === currentMonthKey;
        return (
          <div className="card" style={{ padding: "12px 16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <strong>🚨 {pickLang(lang, { fr: "Appel Stand-In d'Urgence (2800+ T2/T3 • 3100+ T1)", en: "Emergency Stand-In Call (2800+ T2/T3 • 3100+ T1)", es: "Llamada Stand-In Urgente (2800+ T2/T3 • 3100+ T1)", pt: "Chamada Stand-In Urgente (2800+ T2/T3 • 3100+ T1)", ru: "Срочный вызов стенд-ина (2800+ T2/T3 • 3100+ T1)", de: "Notfall-Stand-In-Anruf (2800+ T2/T3 • 3100+ T1)" })}</strong>
                {(state.standInChampionCount ?? 0) > 0 && (
                  <span className="tag tag-gold">🦸 {state.standInChampionCount}× Stand-in Champion</span>
                )}
              </div>
              <button
                type="button"
                className={`btn btn-sm ${state.elo >= 2800 && !alreadyRolledThisMonth && !state.banType && !state.ended ? "btn-primary" : ""}`}
                disabled={state.elo < 2800 || alreadyRolledThisMonth || Boolean(state.banType || state.ended)}
                onClick={() => {
                  const res = rollStandInOffer(state, lang);
                  if (!res.ok) {
                    notify(res.msg);
                    return;
                  }
                  onUpdate(res.next, res.msg);
                  notify(res.msg);
                }}
              >
                {state.elo < 2800 ? "🔒 " : "🔍 "}{pickLang(lang, { fr: "Chercher un appel Stand-in", en: "Look for Stand-in call", es: "Buscar llamada Stand-in", pt: "Buscar chamada Stand-in", ru: "Искать вызов стенд-ина", de: "Stand-in-Anruf suchen" })}
              </button>
            </div>
            {state.pendingStandIn && (
              <div className="schedule-box" style={{ marginTop: 10, marginBottom: 0, borderLeftColor: "var(--gold, #f59e0b)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <TeamLogo teamName={state.pendingStandIn.teamName} size={24} year={state.year} />
                    <div>
                      <strong>{state.pendingStandIn.teamName}</strong> — <span>{state.pendingStandIn.eventName}</span>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        Stand-in ({state.pendingStandIn.monthKey}) • -1 AP &amp; -14 ⚡
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={state.ap < 1}
                      onClick={() => {
                        const res = resolveStandInTournament(state, "disciplined", lang);
                        if (!res.ok) {
                          notify(res.msg);
                          return;
                        }
                        onUpdate(res.next, res.msg);
                        notify(res.msg);
                      }}
                    >
                      🛡️ {pickLang(lang, { fr: "Jouer Discipliné (-1 AP)", en: "Play Disciplined (-1 AP)", es: "Jugar Disciplinado (-1 AP)", pt: "Jogar Disciplinado (-1 AP)", ru: "Играть надёжно (-1 AP)", de: "Diszipliniert spielen (-1 AP)" })}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={state.ap < 1}
                      onClick={() => {
                        const res = resolveStandInTournament(state, "carry", lang);
                        if (!res.ok) {
                          notify(res.msg);
                          return;
                        }
                        onUpdate(res.next, res.msg);
                        notify(res.msg);
                      }}
                    >
                      🔥 Carry Solo (-1 AP)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Grille des Offres */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
          <h3 style={{ margin: 0 }}>{pickLang(lang, { fr: `Offres des Équipes (${state.year})`, en: `Team Offers (${state.year})`, es: `Ofertas de Equipos (${state.year})`, pt: `Ofertas de Times (${state.year})`, ru: `Предложения команд (${state.year})`, de: `Team-Angebote (${state.year})` })}</h3>
          <span className="muted">{pickLang(lang, { fr: "15 T1 • 11 T2 • 6 T3 — Salaires réalistes par Tier", en: "15 T1 • 11 T2 • 6 T3 — Era-scaled tier salaries", es: "15 T1 • 11 T2 • 6 T3 — Salarios por Tier", pt: "15 T1 • 11 T2 • 6 T3 — Salários por Tier", ru: "15 T1 • 11 T2 • 6 T3 — Зарплаты по эрам", de: "15 T1 • 11 T2 • 6 T3 — Gehälter nach Tier" })}</span>
        </div>
        <div className="grid-auto">
          {getEraTeams(state.year).map((team) => {
            const rules = TIER_CONTRACT_RULES[team.tier];
            const eraSalRange = getEraScaledSalaryRange(rules.salaryRange, state.year);
            const isCurrent = contract?.teamName === team.name;
            const isTop5 = team.rank <= 5;
            const reqElo = team.tier === 1 ? 2850 : team.tier === 2 ? 2250 : 1650;
            const reqRating = team.tier === 1 ? 1.12 : team.tier === 2 ? 1.04 : 0;
            const canSign = state.elo >= reqElo && careerRating >= reqRating;
            return (
              <div key={team.name} className="schedule-box" style={{ marginBottom: 0, opacity: isCurrent || canSign ? 1 : 0.72 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <TeamLogo teamName={team.name} size={26} year={state.year} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <strong>{team.country} {team.name}</strong>
                      <span className="tag">T{team.tier}</span>
                      {isTop5 && <span className="tag tag-gold">#{team.rank}</span>}
                    </div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {formatMoney(eraSalRange[0], lang)} – {formatMoney(eraSalRange[1], lang)}{pickLang(lang, { fr: "/mois", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." })} • {rules.minYears}–{rules.maxYears} {pickLang(lang, { fr: "ans", en: "yrs", es: "años", pt: "anos", ru: "г.", de: "J." })}
                    </div>
                  </div>
                </div>
                <div className="muted" style={{ fontSize: 11, marginBottom: 8 }}>
                  {pickLang(lang, { fr: "Objectif", en: "Goal", es: "Meta", pt: "Meta", ru: "Цель", de: "Ziel" })}: Rating ≥ {isTop5 ? "1.16" : rules.minRating.toFixed(2)} • {pickLang(lang, { fr: "Chimie", en: "Chem", es: "Química", pt: "Química", ru: "Химия", de: "Chemie" })} ≥ {isTop5 ? 70 : rules.minChemistry}%
                  {!canSign && !isCurrent && <><br />{pickLang(lang, { fr: "Requis", en: "Required", es: "Requerido", pt: "Necessário", ru: "Нужно", de: "Benötigt" })}: {reqElo} Elo{reqRating > 0 ? ` & ${reqRating.toFixed(2)} R` : ""}</>}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    className={`btn btn-sm ${isCurrent ? "" : canSign ? "btn-primary" : ""}`}
                    disabled={isCurrent || !canSign}
                    onClick={() => handleSign(team)}
                  >
                    {isCurrent
                      ? pickLang(lang, { fr: "✅ Équipe actuelle", en: "✅ Current team", es: "✅ Equipo actual", pt: "✅ Time atual", ru: "✅ Текущая команда", de: "✅ Aktuelles Team" })
                      : canSign
                        ? state.ownTeam
                          ? pickLang(lang, { fr: "Trahir & Signer", en: "Betray & Sign", es: "Traicionar y Firmar", pt: "Trair e Assinar", ru: "Предать и подписать", de: "Verraten & Unterschreiben" })
                          : `${pickLang(lang, { fr: "Signer", en: "Sign", es: "Fichar", pt: "Assinar", ru: "Подписать", de: "Unterschreiben" })}${negBonus[team.name] ? " (+15%)" : ""}`
                        : state.elo < reqElo
                          ? `🔒 ${reqElo} Elo`
                          : `🔒 ${reqRating.toFixed(2)} R`}
                  </button>
                  {canSign && !isCurrent && !negTried[team.name] && (
                    <button
                      className="btn btn-sm"
                      onClick={() => handleNegotiate(team)}
                    >
                      💼 {pickLang(lang, { fr: "Négocier (+15%)", en: "Negotiate (+15%)", es: "Negociar (+15%)", pt: "Negociar (+15%)", ru: "Торг (+15%)", de: "Verhandeln (+15%)" })}
                    </button>
                  )}
                  {canSign && !isCurrent && state.ownTeam && (
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        onUpdate(
                          { ...state, loyaltyScore: clamp((state.loyaltyScore ?? 100) + 4, 0, 100) },
                          pickLang(lang, {
                            fr: `🤝 Offre de ${team.name} refusée par fidélité envers ${state.ownTeam!.name} (+4 Loyauté).`,
                            en: `🤝 Offer from ${team.name} declined out of loyalty to ${state.ownTeam!.name} (+4 Loyalty).`,
                            es: `🤝 Oferta de ${team.name} rechazada por lealtad a ${state.ownTeam!.name} (+4 Lealtad).`,
                            pt: `🤝 Oferta da ${team.name} recusada por lealdade a ${state.ownTeam!.name} (+4 Lealdade).`,
                            ru: `🤝 Оффер ${team.name} отклонён ради ${state.ownTeam!.name} (+4 лояльность).`,
                            de: `🤝 Angebot von ${team.name} aus Treue zu ${state.ownTeam!.name} abgelehnt (+4 Loyalität).`
                          })
                        );
                        notify(pickLang(lang, { fr: "Offre refusée (+4 Loyauté) !", en: "Offer declined (+4 Loyalty)!", es: "¡Oferta rechazada (+4 Lealtad)!", pt: "Oferta recusada (+4 Lealdade)!", ru: "Оффер отклонён (+4 лояльность)!", de: "Angebot abgelehnt (+4 Loyalität)!" }));
                      }}
                    >
                      {pickLang(lang, { fr: "Refuser", en: "Decline", es: "Rechazar", pt: "Recusar", ru: "Отклонить", de: "Ablehnen" })}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ContractsMapPoolCard state={state} lang={lang} onUpdate={onUpdate} notify={notify} />

      <ContractsAgentCard state={state} lang={lang} onUpdate={onUpdate} applyEngineAction={applyEngineAction} notify={notify} />

      <ContractsBottomCards state={state} lang={lang} onUpdate={onUpdate} notify={notify} />
    </div>
  );
}
