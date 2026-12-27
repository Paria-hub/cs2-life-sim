import { getLocalLansForPlayer } from "../data/tournamentsData";
import { pickLang } from "../i18n/uiText";
import { calcTeamChemistry, formatMoney, getCareerRating, rand } from "./utils";
import type { CoachProposal, LangCode, PlayerState } from "../types/game";

export function getEffectiveOrgTier(state: PlayerState): 0 | 3 | 2 | 1 {
  if (state.contract) return state.contract.tier;
  if (state.ownTeam) return state.ownTeam.tier;
  return 0;
}

export function getOrgTreasury(state: PlayerState): number {
  if (state.ownTeam?.org) return state.ownTeam.org.treasury;
  if (state.contract) {
    // Derived org reserve for players signed to an existing organization
    return (state.orgLedger ?? []).reduce((acc, e) => acc + e.amount, 0);
  }
  return (state.orgLedger ?? []).reduce((acc, e) => acc + e.amount, 0);
}

/**
 * Generates era-accurate Coach tournament proposals strictly gated by Tier:
 * - Solo / Amateur (0) & T3 (3): ZERO Major Open Qualifiers.
 * - T2 (2): Era-accurate Open/RMR/VRS Major Qualifier + A/B-Tier LANs.
 * - T1 (1): S-Tier LANs & Majors.
 */
export function generateCoachProposals(state: PlayerState, lang: LangCode = "fr"): CoachProposal[] {
  const tier = getEffectiveOrgTier(state);
  const year = state.year;
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${year}`;
  const out: CoachProposal[] = [];

  if (tier === 0 || tier === 3) {
    const lans = getLocalLansForPlayer(state.origin);
    const localPick = lans.find((l) => l.isLocal && l.level === "AMATEUR") ?? lans[0]!;
    out.push({
      id: `prop-${year}-${state.month}-loc`,
      eventName: localPick.name,
      location: localPick.city,
      country: localPick.flag,
      format: "LAN",
      tier: "AMATEUR",
      minReqLabel: localPick.isLocal
        ? pickLang(lang, { fr: "LAN locale (0 $ voyage)", en: "Local LAN ($0 travel)", es: "LAN local (0 $ viaje)", pt: "LAN local (0 $ viagem)", ru: "Локальный LAN ($0)", de: "Lokale LAN ($0 Reise)" })
        : pickLang(lang, { fr: `Voyage ${formatMoney(localPick.travelCost, lang)}`, en: `Travel ${formatMoney(localPick.travelCost, lang)}`, es: `Viaje ${formatMoney(localPick.travelCost, lang)}`, pt: `Viagem ${formatMoney(localPick.travelCost, lang)}`, ru: `Перелёт ${formatMoney(localPick.travelCost, lang)}`, de: `Reise ${formatMoney(localPick.travelCost, lang)}` }),
      entryFee: localPick.entryFee,
      travelCost: localPick.travelCost,
      prize: localPick.prize,
      fans: localPick.fans,
      winBonus: 5,
      status: "pending",
      createdAt: dateStr
    });
    out.push({
      id: `prop-${year}-${state.month}-esea`,
      eventName: tier === 3 ? "ESEA Main / Adv Qualifier" : "ESEA Open Cup",
      location: "Online EU",
      country: "🇪🇺",
      format: "ONLINE",
      tier: tier === 3 ? "T3" : "AMATEUR",
      minReqLabel: tier === 3 ? pickLang(lang, { fr: "Structure T3", en: "T3 Org", es: "Club T3", pt: "Org T3", ru: "Клуб T3", de: "T3-Org" }) : "Solo / Mix",
      entryFee: tier === 3 ? 40 : 20,
      travelCost: 0,
      prize: tier === 3 ? 2800 : 1100,
      fans: tier === 3 ? 1600 : 750,
      winBonus: 4,
      status: "pending",
      createdAt: dateStr
    });
  } else if (tier === 2) {
    const qualName =
      year <= 2017
        ? `Minor Championship Qualifier ${year}`
        : year <= 2024
          ? `RMR Closed Qualifier ${year}`
          : `Major VRS Qualifier ${year}`;
    out.push({
      id: `prop-${year}-${state.month}-qual`,
      eventName: qualName,
      location: year <= 2017 ? pickLang(lang, { fr: "Bucarest", en: "Bucharest", es: "Bucarest", pt: "Bucareste", ru: "Бухарест", de: "Bukarest" }) : year <= 2024 ? pickLang(lang, { fr: "Copenhague", en: "Copenhagen", es: "Copenhague", pt: "Copenhague", ru: "Копенгаген", de: "Kopenhagen" }) : "Online VRS",
      country: "🇪🇺",
      format: year >= 2025 ? "ONLINE" : "LAN",
      tier: "MAJOR_QUAL",
      minReqLabel: pickLang(lang, { fr: `Tier 2 • Ère ${year}`, en: `Tier 2 • Era ${year}`, es: `Tier 2 • Era ${year}`, pt: `Tier 2 • Era ${year}`, ru: `Tier 2 • Эпоха ${year}`, de: `Tier 2 • Ära ${year}` }),
      entryFee: 0,
      travelCost: year >= 2025 ? 0 : 260,
      prize: 6500,
      fans: 4800,
      winBonus: 2,
      status: "pending",
      createdAt: dateStr
    });
    out.push({
      id: `prop-${year}-${state.month}-t2lan`,
      eventName: year <= 2016 ? "DreamHack Open" : "IEM Challenger LAN",
      location: "Jönköping",
      country: "🇸🇪",
      format: "LAN",
      tier: "T2",
      minReqLabel: "Tier 2 • LAN Offline",
      entryFee: 0,
      travelCost: 220,
      prize: 9000,
      fans: 5500,
      winBonus: 3,
      status: "pending",
      createdAt: dateStr
    });
  } else {
    // Tier 1: S-Tier & Majors
    const stierName = state.month < 6 ? `IEM Katowice ${year}` : `IEM Cologne ${year}`;
    out.push({
      id: `prop-${year}-${state.month}-stier`,
      eventName: stierName,
      location: state.month < 6 ? "Katowice" : "Cologne",
      country: state.month < 6 ? "🇵🇱" : "🇩🇪",
      format: "LAN",
      tier: "T1",
      minReqLabel: "Tier 1 • S-Tier Invitation",
      entryFee: 0,
      travelCost: 0,
      prize: 45000,
      fans: 18000,
      winBonus: 0,
      status: "pending",
      createdAt: dateStr
    });
    const majorName =
      year <= 2014
        ? `DreamHack Winter Major ${year}`
        : year <= 2018
          ? `ESL One Major ${year}`
          : year <= 2024
            ? `PGL Major ${year}`
            : `CS2 Major Championship ${year}`;
    out.push({
      id: `prop-${year}-${state.month}-maj`,
      eventName: majorName,
      location: pickLang(lang, { fr: "Arène Mondiale", en: "Global Arena", es: "Arena Mundial", pt: "Arena Mundial", ru: "Мировая арена", de: "Weltarena" }),
      country: "🌍",
      format: "LAN",
      tier: "MAJOR",
      minReqLabel: "Tier 1 • Major HLTV",
      entryFee: 0,
      travelCost: 0,
      prize: 120000,
      fans: 45000,
      winBonus: -3,
      status: "pending",
      createdAt: dateStr
    });
  }

  // Tiny deterministic-free variance tag check
  void rand;
  return out;
}

export interface TierObjective {
  id: string;
  label: string;
  current: string;
  target: string;
  done: boolean;
}

export function getTierObjectives(state: PlayerState, lang: LangCode = "fr"): {
  currentTier: 0 | 3 | 2 | 1;
  nextTierLabel: string;
  objectives: TierObjective[];
  allDone: boolean;
  isSignedOrg: boolean;
} {
  const tier = getEffectiveOrgTier(state);
  const isSignedOrg = Boolean(state.contract);
  const rating = getCareerRating(state);
  const treasury = getOrgTreasury(state);
  const members = state.contract?.teammates ?? [];
  const chemistry = members.length > 0 ? calcTeamChemistry(members) : 60;
  const hasCoach = Boolean(state.activeCoachId || state.ownTeam?.coach);
  const localLans = Math.max(state.ownTeam?.localLanWins ?? 0, state.lansPlayed);
  const eseaWins = state.ownTeam?.eseaWins ?? Math.floor(state.wins / 4);
  const yes = pickLang(lang, { fr: "Oui", en: "Yes", es: "Sí", pt: "Sim", ru: "Да", de: "Ja" });
  const no = pickLang(lang, { fr: "Non", en: "No", es: "No", pt: "Não", ru: "Нет", de: "Nein" });

  if (tier === 0) {
    const objectives: TierObjective[] = [
      { id: "lans", label: pickLang(lang, { fr: "LANs locales disputées", en: "Local LANs played", es: "LAN locales jugadas", pt: "LANs locais jogadas", ru: "Локальные LAN", de: "Lokale LANs" }), current: `${localLans}`, target: "2", done: localLans >= 2 },
      { id: "coach", label: pickLang(lang, { fr: "Coach recruté", en: "Coach hired", es: "Coach fichado", pt: "Coach contratado", ru: "Тренер нанят", de: "Coach engagiert" }), current: hasCoach ? yes : no, target: yes, done: hasCoach },
      { id: "esea", label: pickLang(lang, { fr: "Victoires ESEA", en: "ESEA wins", es: "Victorias ESEA", pt: "Vitórias ESEA", ru: "Победы ESEA", de: "ESEA-Siege" }), current: `${eseaWins}`, target: "2", done: eseaWins >= 2 },
      { id: "chem", label: pickLang(lang, { fr: "Chimie d'équipe", en: "Team chemistry", es: "Química de equipo", pt: "Química do time", ru: "Химия команды", de: "Teamchemie" }), current: `${chemistry}%`, target: "65%", done: chemistry >= 65 }
    ];
    return { currentTier: 0, nextTierLabel: pickLang(lang, { fr: "Montée Amateur → Tier 3", en: "Amateur → Tier 3 Promotion", es: "Ascenso Amateur → Tier 3", pt: "Promoção Amador → Tier 3", ru: "Повышение Аматор → Tier 3", de: "Aufstieg Amateur → Tier 3" }), objectives, allDone: objectives.every((o) => o.done), isSignedOrg };
  }

  if (tier === 3) {
    const divOk = state.ownTeam ? ["Main", "Advanced", "Premier"].includes(state.ownTeam.eseaDiv) : state.eseaRankIdx >= 8;
    const t3Title = state.sTierWins >= 1 || localLans >= 3;
    const objectives: TierObjective[] = [
      { id: "div", label: isSignedOrg ? pickLang(lang, { fr: "Rang ESEA / Contrat", en: "ESEA Rank / Contract", es: "Rango ESEA / Contrato", pt: "Rank ESEA / Contrato", ru: "Ранг ESEA / Контракт", de: "ESEA-Rang / Vertrag" }) : pickLang(lang, { fr: "Division ESEA Main+", en: "ESEA Main+ Division", es: "División ESEA Main+", pt: "Divisão ESEA Main+", ru: "Дивизион ESEA Main+", de: "ESEA Main+ Division" }), current: state.ownTeam?.eseaDiv ?? `#${state.eseaRankIdx + 1}`, target: "Main+", done: divOk },
      { id: "title", label: pickLang(lang, { fr: "Titre T3 / Parcours LAN", en: "T3 Title / LAN run", es: "Título T3 / LAN", pt: "Título T3 / LAN", ru: "Титул T3 / LAN", de: "T3-Titel / LAN-Run" }), current: `${state.sTierWins} / ${localLans}`, target: "1 / 3 LAN", done: t3Title },
      { id: "cash", label: pickLang(lang, { fr: "Trésorerie structure", en: "Org treasury", es: "Tesorería club", pt: "Caixa da org", ru: "Казна клуба", de: "Org-Kasse" }), current: formatMoney(Math.round(treasury), lang), target: formatMoney(2000, lang), done: treasury >= 2000 },
      { id: "rating", label: pickLang(lang, { fr: "Rating carrière", en: "Career rating", es: "Rating carrera", pt: "Rating carreira", ru: "Рейтинг карьеры", de: "Karriere-Rating" }), current: rating.toFixed(2), target: "1.05", done: rating >= 1.05 }
    ];
    return { currentTier: 3, nextTierLabel: pickLang(lang, { fr: "Montée Tier 3 → Tier 2", en: "Tier 3 → Tier 2 Promotion", es: "Ascenso Tier 3 → Tier 2", pt: "Promoção Tier 3 → Tier 2", ru: "Повышение Tier 3 → Tier 2", de: "Aufstieg Tier 3 → Tier 2" }), objectives, allDone: objectives.every((o) => o.done), isSignedOrg };
  }

  if (tier === 2) {
    const top15 = state.contract?.isTop5 || (state.worldState?.teams[state.contract?.teamName ?? ""]?.rank ?? 99) <= 15;
    const trophies = state.sTierWins + state.majorsWon >= 2;
    const objectives: TierObjective[] = [
      { id: "top15", label: pickLang(lang, { fr: "Top 15 Mondial HLTV", en: "HLTV World Top 15", es: "Top 15 Mundial HLTV", pt: "Top 15 Mundial HLTV", ru: "Топ-15 мира HLTV", de: "HLTV Welt-Top-15" }), current: top15 ? "Top 15 ✓" : pickLang(lang, { fr: "Hors Top 15", en: "Outside Top 15", es: "Fuera Top 15", pt: "Fora Top 15", ru: "Вне Топ-15", de: "Außerhalb Top 15" }), target: "≤ #15", done: top15 },
      { id: "trophies", label: pickLang(lang, { fr: "Trophées T2 / Qualif Major", en: "T2 Trophies / Major Qual.", es: "Trofeos T2 / Clasif. Major", pt: "Troféus T2 / Qualif. Major", ru: "Трофеи T2 / Квала Major", de: "T2-Titel / Major-Quali" }), current: `${state.sTierWins + state.majorsWon}`, target: "2", done: trophies },
      { id: "cash", label: pickLang(lang, { fr: "Trésorerie structure", en: "Org treasury", es: "Tesorería club", pt: "Caixa da org", ru: "Казна клуба", de: "Org-Kasse" }), current: formatMoney(Math.round(treasury), lang), target: formatMoney(10000, lang), done: treasury >= 10000 },
      { id: "rating", label: pickLang(lang, { fr: "Rating carrière", en: "Career rating", es: "Rating carrera", pt: "Rating carreira", ru: "Рейтинг карьеры", de: "Karriere-Rating" }), current: rating.toFixed(2), target: "1.12", done: rating >= 1.12 }
    ];
    return { currentTier: 2, nextTierLabel: pickLang(lang, { fr: "Montée Tier 2 → Tier 1", en: "Tier 2 → Tier 1 Promotion", es: "Ascenso Tier 2 → Tier 1", pt: "Promoção Tier 2 → Tier 1", ru: "Повышение Tier 2 → Tier 1", de: "Aufstieg Tier 2 → Tier 1" }), objectives, allDone: objectives.every((o) => o.done), isSignedOrg };
  }

  const objectives: TierObjective[] = [
    { id: "major", label: pickLang(lang, { fr: "Majors remportés", en: "Majors won", es: "Majors ganados", pt: "Majors vencidos", ru: "Выиграно Majors", de: "Majors gewonnen" }), current: `${state.majorsWon}`, target: "1+", done: state.majorsWon >= 1 },
    { id: "stier", label: pickLang(lang, { fr: "Trophées S-Tier", en: "S-Tier trophies", es: "Trofeos S-Tier", pt: "Troféus S-Tier", ru: "Трофеи S-Tier", de: "S-Tier-Trophäen" }), current: `${state.sTierWins}`, target: "3+", done: state.sTierWins >= 3 },
    { id: "mvps", label: pickLang(lang, { fr: "Médailles MVP HLTV", en: "HLTV MVP medals", es: "Medallas MVP HLTV", pt: "Medalhas MVP HLTV", ru: "Медали MVP HLTV", de: "HLTV-MVP-Medaillen" }), current: `${state.mvps}`, target: "2+", done: state.mvps >= 2 },
    { id: "rating", label: pickLang(lang, { fr: "Rating carrière", en: "Career rating", es: "Rating carrera", pt: "Rating carreira", ru: "Рейтинг карьеры", de: "Karriere-Rating" }), current: rating.toFixed(2), target: "1.18", done: rating >= 1.18 }
  ];
  return { currentTier: 1, nextTierLabel: pickLang(lang, { fr: "Statut Élite Tier 1 (Dynastie)", en: "Tier 1 Elite Status (Dynasty)", es: "Estatus Élite Tier 1 (Dinastía)", pt: "Status Elite Tier 1 (Dinastia)", ru: "Элитный статус Tier 1 (Династия)", de: "Tier-1-Elite-Status (Dynastie)" }), objectives, allDone: objectives.every((o) => o.done), isSignedOrg };
}
