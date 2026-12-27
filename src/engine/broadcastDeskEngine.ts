import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { computeTeamChemistryV2 } from "./chemistryAndAttitudeEngine";
import { clamp } from "./utils";

export interface BroadcastAxisBar {
  id: "physical" | "morale" | "cohesion";
  label: string;
  us: number; // 0..100
  enemy: number; // 0..100
}

export interface BroadcastDeskReport {
  tag: "major" | "derby" | "rivalry" | "match";
  tagLabel: string;
  winChanceMatch: number; // 8..92
  winChanceMap: number; // 8..92
  oddsUs: number; // decimal >= 1.05
  oddsEnemy: number; // decimal >= 1.05
  bars: BroadcastAxisBar[];
  casterName: string;
  casterQuote: string;
}

export interface BroadcastDeskInput {
  state: PlayerState;
  enemyName?: string;
  mapName?: string;
  mapWinRatePct?: number;
  isMajor?: boolean;
  isDerby?: boolean;
  isRivalry?: boolean;
  lang?: LangCode;
}

const CASTER_NAMES = ["SPUNJ", "Machine", "Scrawny", "launders", "Anders", "Moses"];

function safeNum(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function buildBroadcastDesk(input: BroadcastDeskInput): BroadcastDeskReport {
  const { state, isMajor = false, isDerby = false, isRivalry = false } = input;
  const lang: LangCode = input.lang ?? "fr";
  const enemy = (input.enemyName ?? "Opponent").trim() || "Opponent";
  const mapName = (input.mapName ?? "").trim();

  const stats = state.stats ?? ({} as PlayerState["stats"]);
  const usPhysical = clamp(Math.round(safeNum(stats.energy, 75) * 0.55 + safeNum(stats.health, 80) * 0.45), 10, 100);
  const usMorale = clamp(
    Math.round(
      safeNum(stats.mental, 70) * 0.45 +
        safeNum(stats.form, 70) * 0.3 +
        safeNum(state.attitudeScore, 78) * 0.25 -
        safeNum(state.tiltLevel, 0) * 0.35
    ),
    10,
    100
  );
  const chemRaw = state.contract ? safeNum(computeTeamChemistryV2(state).score, 70) : 62;
  const usCohesion = clamp(Math.round(chemRaw), 10, 100);

  const seedStr = `${state.runSeed ?? "s"}-${state.year}-${state.month}-${state.matchesPlayed}-${enemy}-${mapName}`;
  const h = hashSeed(seedStr);

  // Realistic opponent baseline (slightly tighter in Majors/derbies)
  const tierBump = isMajor ? 10 : isDerby || isRivalry ? 6 : 0;
  const enemyPhysical = clamp(62 + (h % 22) + Math.round(tierBump * 0.6), 40, 96);
  const enemyMorale = clamp(58 + ((h >> 4) % 24) + Math.round(tierBump * 0.8), 38, 96);
  const enemyCohesion = clamp(60 + ((h >> 8) % 24) + tierBump, 42, 96);

  const elo = safeNum(state.elo, 1500);
  const aimEdge = (safeNum(stats.aim, 70) - 70) * 0.35;
  const barEdge =
    (usPhysical - enemyPhysical) * 0.18 +
    (usMorale - enemyMorale) * 0.22 +
    (usCohesion - enemyCohesion) * 0.25;
  const eloEdge = clamp((elo - (1700 + tierBump * 85)) / 95, -18, 18);

  const winChanceMatch = clamp(Math.round(50 + eloEdge + aimEdge + barEdge), 8, 92);
  const mapDelta = Number.isFinite(input.mapWinRatePct)
    ? clamp(Math.round(((input.mapWinRatePct ?? 50) - 50) * 0.35), -14, 14)
    : ((h % 9) - 4);
  const winChanceMap = clamp(winChanceMatch + mapDelta, 8, 92);

  // Sportsbook decimal odds with ~4% margin
  const pUs = winChanceMatch / 100;
  const pEnemy = 1 - pUs;
  const margin = 1.04;
  const oddsUs = Number(clamp(1 / (pUs * margin), 1.05, 9.99).toFixed(2));
  const oddsEnemy = Number(clamp(1 / (pEnemy * margin), 1.05, 9.99).toFixed(2));

  const tag: BroadcastDeskReport["tag"] = isMajor ? "major" : isDerby ? "derby" : isRivalry ? "rivalry" : "match";
  const tagLabel =
    tag === "major"
      ? pickLang(lang, { fr: "MAJOR", en: "MAJOR", es: "MAJOR", pt: "MAJOR", ru: "MAJOR", de: "MAJOR" })
      : tag === "derby"
        ? pickLang(lang, { fr: "DERBY", en: "DERBY", es: "DERBI", pt: "CLÁSSICO", ru: "ДЕРБИ", de: "DERBY" })
        : tag === "rivalry"
          ? pickLang(lang, { fr: "RIVALITÉ", en: "RIVALRY", es: "RIVALIDAD", pt: "RIVALIDADE", ru: "СОПЕРНИЧ.", de: "RIVALITÄT" })
          : pickLang(lang, { fr: "MATCH", en: "MATCH", es: "PARTIDO", pt: "PARTIDA", ru: "МАТЧ", de: "MATCH" });

  const bars: BroadcastAxisBar[] = [
    {
      id: "physical",
      label: pickLang(lang, { fr: "Physique", en: "Physical", es: "Físico", pt: "Físico", ru: "Физика", de: "Physis" }),
      us: usPhysical,
      enemy: enemyPhysical
    },
    {
      id: "morale",
      label: pickLang(lang, { fr: "Moral", en: "Morale", es: "Moral", pt: "Moral", ru: "Мораль", de: "Moral" }),
      us: usMorale,
      enemy: enemyMorale
    },
    {
      id: "cohesion",
      label: pickLang(lang, { fr: "Cohésion", en: "Cohesion", es: "Cohesión", pt: "Coesão", ru: "Сыгранность", de: "Abstimmung" }),
      us: usCohesion,
      enemy: enemyCohesion
    }
  ];

  const casterName = CASTER_NAMES[h % CASTER_NAMES.length]!;
  let casterQuote: string;
  if (tag === "major") {
    casterQuote = pickLang(lang, {
      fr: `L'arène vibre ! Contre ${enemy}, chaque round d'éco peut décider du Major.`,
      en: `The arena is shaking! Against ${enemy}, every eco round can swing the Major.`,
      es: `¡El estadio ruge! Contra ${enemy}, cada ronda eco puede decidir el Major.`,
      pt: `A arena está fervendo! Contra ${enemy}, cada eco pode decidir o Major.`,
      ru: `Арена гудит! Против ${enemy} каждый эко-раунд может решить судьбу Major.`,
      de: `Die Arena bebt! Gegen ${enemy} kann jede Eco-Runde das Major entscheiden.`
    });
  } else if (tag === "derby" || tag === "rivalry") {
    casterQuote = pickLang(lang, {
      fr: `Duel électrique face à ${enemy} — zéro pitié sur les duels d'ouverture.`,
      en: `Electric grudge match vs ${enemy} — expect fireworks on opening duels.`,
      es: `Duelo eléctrico ante ${enemy}: máxima tensión desde la ronda de pistolas.`,
      pt: `Duelo elétrico contra ${enemy}: zero piedade nos duelos de abertura.`,
      ru: `Принципиальная встреча с ${enemy} — искры с первых дуэлей.`,
      de: `Aufgeladenes Duell gegen ${enemy} — volle Intensität ab dem ersten Duel.`
    });
  } else if (winChanceMatch >= 62) {
    casterQuote = pickLang(lang, {
      fr: `Favoris nets (${winChanceMatch}%) : attention à ne pas sous-estimer ${enemy}.`,
      en: `Clear favorites (${winChanceMatch}%) — just don't get sloppy against ${enemy}.`,
      es: `Favoritos claros (${winChanceMatch}%): ojo con confiarse ante ${enemy}.`,
      pt: `Favoritos claros (${winChanceMatch}%): cuidado para não subestimar ${enemy}.`,
      ru: `Явные фавориты (${winChanceMatch}%) — главное не расслабляться против ${enemy}.`,
      de: `Klarer Favorit (${winChanceMatch}%) — bloß nicht nachlässig gegen ${enemy} werden.`
    });
  } else if (winChanceMatch <= 40) {
    casterQuote = pickLang(lang, {
      fr: `Cote d'outsider (${oddsUs.toFixed(2)}) face à ${enemy} : l'upset ferait exploser HLTV !`,
      en: `Underdog odds (${oddsUs.toFixed(2)}) vs ${enemy} — an upset would break HLTV!`,
      es: `Cuota de tapado (${oddsUs.toFixed(2)}) ante ${enemy}: ¡dar la sorpresa rompería HLTV!`,
      pt: `Azarão (${oddsUs.toFixed(2)}) contra ${enemy}: a zebra pararia a HLTV!`,
      ru: `Аутсайдер (${oddsUs.toFixed(2)}) против ${enemy}: апсет взорвал бы HLTV!`,
      de: `Außenseiter-Quote (${oddsUs.toFixed(2)}) vs ${enemy} — ein Upset würde HLTV sprengen!`
    });
  } else {
    casterQuote = pickLang(lang, {
      fr: `Affiche ultra serrée (${oddsUs.toFixed(2)} vs ${oddsEnemy.toFixed(2)}) — les mid-rounds feront la différence.`,
      en: `Razor-close matchup (${oddsUs.toFixed(2)} vs ${oddsEnemy.toFixed(2)}) — mid-round calls decide it.`,
      es: `Partido igualadísimo (${oddsUs.toFixed(2)} vs ${oddsEnemy.toFixed(2)}): los mid-rounds deciden.`,
      pt: `Confronto equilibrado (${oddsUs.toFixed(2)} vs ${oddsEnemy.toFixed(2)}): calls no mid-round decidem.`,
      ru: `Очень равный матч (${oddsUs.toFixed(2)} vs ${oddsEnemy.toFixed(2)}) — решат мид-раунды.`,
      de: `Messerscharfes Matchup (${oddsUs.toFixed(2)} vs ${oddsEnemy.toFixed(2)}) — Mid-Rounds entscheiden.`
    });
  }

  return {
    tag,
    tagLabel,
    winChanceMatch,
    winChanceMap,
    oddsUs,
    oddsEnemy,
    bars,
    casterName,
    casterQuote
  };
}
