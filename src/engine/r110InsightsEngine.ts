import { pickLang } from "../i18n/uiText";
import { computeVrsMomentum } from "./em26InsightsEngine";
import { clamp, formatMoney } from "./utils";
import type { LangCode, PlayerState } from "../types/game";

function safeNum(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

export interface SeasonObjectiveItem {
  id: string;
  label: string;
  current: number;
  target: number;
  unit: string;
  pct: number;
  done: boolean;
  claimed: boolean;
  rewardLabel: string;
  rewardFans: number;
  rewardRep: number;
}

export function computeSeasonObjectives(state: PlayerState, lang: LangCode = "fr"): SeasonObjectiveItem[] {
  const year = Math.round(safeNum(state.year, 2026));
  const claimedSet = new Set(Array.isArray(state.claimedSeasonObjectives) ? state.claimedSeasonObjectives : []);
  const played = Math.max(0, Math.round(safeNum(state.matchesPlayed, 0)));
  const wins = Math.min(played, Math.max(0, Math.round(safeNum(state.wins, 0))));
  const winrate = played > 0 ? Math.round((wins / played) * 100) : 0;
  const elo = Math.round(safeNum(state.elo, 1000));
  const eloTarget = 2000;
  const lans = Math.max(0, Math.round(safeNum(state.lansPlayed, 0)));
  const lanTarget = 3;

  return [
    {
      id: "winrate",
      label: pickLang(lang, {
        fr: "Winrate saison (≥ 60%)",
        en: "Season Winrate (≥ 60%)",
        es: "Winrate temporada (≥ 60%)",
        pt: "Winrate temporada (≥ 60%)",
        ru: "Винрейт сезона (≥ 60%)",
        de: "Saison-Winrate (≥ 60%)"
      }),
      current: winrate,
      target: 60,
      unit: "%",
      pct: clamp(Math.round((winrate / 60) * 100), 0, 100),
      done: played >= 3 && winrate >= 60,
      claimed: claimedSet.has(`${year}:winrate`),
      rewardLabel: "+1.5k fans",
      rewardFans: 1500,
      rewardRep: 0
    },
    {
      id: "elo",
      label: pickLang(lang, {
        fr: `Palier Elo (${eloTarget})`,
        en: `Elo Milestone (${eloTarget})`,
        es: `Meta Elo (${eloTarget})`,
        pt: `Meta Elo (${eloTarget})`,
        ru: `Цель Elo (${eloTarget})`,
        de: `Elo-Ziel (${eloTarget})`
      }),
      current: elo,
      target: eloTarget,
      unit: "",
      pct: clamp(Math.round((elo / eloTarget) * 100), 0, 100),
      done: elo >= eloTarget,
      claimed: claimedSet.has(`${year}:elo`),
      rewardLabel: "+3 Rep",
      rewardFans: 0,
      rewardRep: 3
    },
    {
      id: "lan",
      label: pickLang(lang, {
        fr: "Tournois LAN joués",
        en: "LAN Events Played",
        es: "Eventos LAN jugados",
        pt: "Eventos LAN jogados",
        ru: "Сыграно LAN-турниров",
        de: "Gespielte LAN-Events"
      }),
      current: lans,
      target: lanTarget,
      unit: "",
      pct: clamp(Math.round((lans / lanTarget) * 100), 0, 100),
      done: lans >= lanTarget,
      claimed: claimedSet.has(`${year}:lan`),
      rewardLabel: "+2.5k fans",
      rewardFans: 2500,
      rewardRep: 0
    }
  ];
}

export function claimSeasonObjectiveReward(
  state: PlayerState,
  objectiveId: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const year = Math.round(safeNum(state.year, 2026));
  const objectives = computeSeasonObjectives(state, lang);
  const obj = objectives.find((o) => o.id === objectiveId);
  if (!obj) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Objectif introuvable.", en: "Objective not found.", es: "Objetivo no encontrado.", pt: "Objetivo não encontrado.", ru: "Цель не найдена.", de: "Ziel nicht gefunden." })
    };
  }
  if (!obj.done) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Objectif non atteint.", en: "Objective not completed yet.", es: "Objetivo aún no completado.", pt: "Objetivo ainda não concluído.", ru: "Цель ещё не выполнена.", de: "Ziel noch nicht erreicht." })
    };
  }
  const key = `${year}:${obj.id}`;
  const prev = Array.isArray(state.claimedSeasonObjectives) ? state.claimedSeasonObjectives : [];
  if (prev.includes(key)) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Récompense déjà réclamée.", en: "Reward already claimed.", es: "Recompensa ya reclamada.", pt: "Recompensa já resgatada.", ru: "Награда уже получена.", de: "Belohnung bereits abgeholt." })
    };
  }
  const next: PlayerState = {
    ...state,
    fans: clamp(Math.round(safeNum(state.fans, 0) + obj.rewardFans), 0, 50_000_000),
    stats: {
      ...state.stats,
      rep: clamp(Math.round(safeNum(state.stats.rep, 0) + obj.rewardRep), 0, 100)
    },
    claimedSeasonObjectives: [...prev, key].slice(-200)
  };
  return {
    ok: true,
    next,
    msg: pickLang(lang, {
      fr: `🎯 Objectif validé : ${obj.label} (${obj.rewardLabel}) !`,
      en: `🎯 Goal claimed: ${obj.label} (${obj.rewardLabel})!`,
      es: `🎯 Objetivo cobrado: ${obj.label} (${obj.rewardLabel})!`,
      pt: `🎯 Meta resgatada: ${obj.label} (${obj.rewardLabel})!`,
      ru: `🎯 Цель получена: ${obj.label} (${obj.rewardLabel})!`,
      de: `🎯 Ziel abgeholt: ${obj.label} (${obj.rewardLabel})!`
    })
  };
}

export function applyMonthlyVrsMomentumTick(
  state: PlayerState,
  lang: LangCode = "fr"
): { next: PlayerState; log: string | null; kind: "good" | "bad" | null } {
  const played = Math.max(0, Math.round(safeNum(state.matchesPlayed, 0)));
  if (played === 0) return { next: state, log: null, kind: null };
  const mom = computeVrsMomentum(state, lang);
  if (mom.comeback) {
    return {
      next: { ...state, fans: Math.min(50_000_000, Math.round(safeNum(state.fans, 0) + 100)) },
      kind: "good",
      log: pickLang(lang, {
        fr: "📈 Momentum VRS Comeback : +100 fans",
        en: "📈 VRS Comeback Momentum: +100 fans",
        es: "📈 Impulso VRS Remontada: +100 fans",
        pt: "📈 Embalo VRS Retomada: +100 fãs",
        ru: "📈 VRS Камбэк-импульс: +100 фанатов",
        de: "📈 VRS-Comeback-Momentum: +100 Fans"
      })
    };
  }
  if (mom.status === "decaying" || mom.status === "cooling") {
    return {
      next: { ...state, fans: Math.max(0, Math.round(safeNum(state.fans, 0) - 25)) },
      kind: "bad",
      log: pickLang(lang, {
        fr: "⚠️ Inactivité VRS : -25 fans",
        en: "⚠️ VRS Inactivity: -25 fans",
        es: "⚠️ Inactividad VRS: -25 fans",
        pt: "⚠️ Inatividade VRS: -25 fãs",
        ru: "⚠️ Неактивность VRS: -25 фанатов",
        de: "⚠️ VRS-Inaktivität: -25 Fans"
      })
    };
  }
  return { next: state, log: null, kind: null };
}

export interface NemesisSummary {
  opponent: string;
  wins: number;
  losses: number;
  total: number;
  lastScore: string;
  lastMap: string;
  hypeBonusPct: number;
  badge: string;
  hint: string;
}

export function computeNemesisSummary(state: PlayerState, lang: LangCode = "fr"): NemesisSummary | null {
  const list = Array.isArray(state.recentMatches) ? state.recentMatches : [];
  if (list.length === 0) return null;

  const map = new Map<string, { wins: number; losses: number; lastScore: string; lastMap: string }>();
  for (const m of list) {
    if (!m || typeof m.enemy !== "string" || !m.enemy.trim()) continue;
    const key = m.enemy.trim();
    const cur = map.get(key) ?? { wins: 0, losses: 0, lastScore: String(m.score ?? "—"), lastMap: String(m.map ?? "Mirage") };
    if (m.won) cur.wins += 1;
    else cur.losses += 1;
    map.set(key, cur);
  }
  let bestName: string | null = null;
  let best = { wins: 0, losses: 0, lastScore: "—", lastMap: "Mirage" };
  for (const [name, data] of map.entries()) {
    const score = data.losses * 10 + data.wins;
    const bestScore = best.losses * 10 + best.wins;
    if (!bestName || score > bestScore) {
      bestName = name;
      best = data;
    }
  }
  if (!bestName) return null;
  const total = best.wins + best.losses;
  const hypeBonusPct = 2;
  return {
    opponent: bestName,
    wins: best.wins,
    losses: best.losses,
    total,
    lastScore: best.lastScore,
    lastMap: best.lastMap,
    hypeBonusPct,
    badge: pickLang(lang, {
      fr: `Nemesis : ${bestName}`,
      en: `Nemesis: ${bestName}`,
      es: `Némesis: ${bestName}`,
      pt: `Nêmesis: ${bestName}`,
      ru: `Немезис: ${bestName}`,
      de: `Nemesis: ${bestName}`
    }),
    hint: pickLang(lang, {
      fr: `H2H ${best.wins}V–${best.losses}D • Dernier : ${best.lastMap} (${best.lastScore}) • +${hypeBonusPct}% match`,
      en: `H2H ${best.wins}W–${best.losses}L • Last: ${best.lastMap} (${best.lastScore}) • +${hypeBonusPct}% match`,
      es: `H2H ${best.wins}V–${best.losses}D • Últ.: ${best.lastMap} (${best.lastScore}) • +${hypeBonusPct}% partido`,
      pt: `H2H ${best.wins}V–${best.losses}D • Últ.: ${best.lastMap} (${best.lastScore}) • +${hypeBonusPct}% jogo`,
      ru: `H2H ${best.wins}В–${best.losses}П • Посл.: ${best.lastMap} (${best.lastScore}) • +${hypeBonusPct}% матч`,
      de: `H2H ${best.wins}S–${best.losses}N • Letzt.: ${best.lastMap} (${best.lastScore}) • +${hypeBonusPct}% Match`
    })
  };
}

export const MENTAL_CAMP_COST = 2500;

export function runMentalCampSink(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.ended || state.banType) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Carrière terminée.", en: "Career ended.", es: "Carrera terminada.", pt: "Carreira encerrada.", ru: "Карьера завершена.", de: "Karriere beendet." })
    };
  }
  const mk = `${Math.round(safeNum(state.year, 2026))}-${String(Math.round(safeNum(state.month, 0)) + 1).padStart(2, "0")}`;
  if (state.mentalCampMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Camp mental déjà effectué ce mois-ci.", en: "Mental camp already completed this month.", es: "Campamento mental ya hecho este mes.", pt: "Camp mental já feito neste mês.", ru: "Ментальный лагерь уже пройден в этом месяце.", de: "Mental-Camp diesen Monat bereits absolviert." })
    };
  }
  if (safeNum(state.money, 0) < MENTAL_CAMP_COST) {
    const costStr = formatMoney(MENTAL_CAMP_COST, lang);
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: `${costStr} requis pour le camp mental.`, en: `${costStr} required for mental camp.`, es: `Se requiere ${costStr}.`, pt: `Requer ${costStr}.`, ru: `Требуется ${costStr}.`, de: `${costStr} erforderlich.` })
    };
  }
  return {
    ok: true,
    next: {
      ...state,
      money: Math.max(0, Math.round((safeNum(state.money, 0) - MENTAL_CAMP_COST) * 100) / 100),
      tiltLevel: clamp(Math.round(safeNum(state.tiltLevel, 0) - 20), 0, 100),
      mentalCampMonthKey: mk,
      stats: {
        ...state.stats,
        mental: clamp(Math.round(safeNum(state.stats.mental, 50) + 15), 0, 100),
        energy: clamp(Math.round(safeNum(state.stats.energy, 50) + 15), 0, 100),
        rep: clamp(Math.round(safeNum(state.stats.rep, 0) + 2), 0, 100)
      }
    },
    msg: pickLang(lang, {
      fr: `🧘 Camp mental terminé (-${formatMoney(MENTAL_CAMP_COST, lang)} : -20 Tilt, +15 Mental/Énergie, +2 Rep)`,
      en: `🧘 Mental camp done (-${formatMoney(MENTAL_CAMP_COST, lang)}: -20 Tilt, +15 Mental/Energy, +2 Rep)`,
      es: `🧘 Camp mental listo (-${formatMoney(MENTAL_CAMP_COST, lang)}: -20 Tilt, +15 Mental/Energía, +2 Rep)`,
      pt: `🧘 Camp mental feito (-${formatMoney(MENTAL_CAMP_COST, lang)}: -20 Tilt, +15 Mental/Energia, +2 Rep)`,
      ru: `🧘 Ментальный лагерь (-${formatMoney(MENTAL_CAMP_COST, lang)}: -20 Тильт, +15 Ментал/Энерг., +2 Реп)`,
      de: `🧘 Mental-Camp fertig (-${formatMoney(MENTAL_CAMP_COST, lang)}: -20 Tilt, +15 Mental/Energie, +2 Rep)`
    })
  };
}

export function runOvergrindRiskReward(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.ended || state.banType) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "Carrière terminée.", en: "Career ended.", es: "Carrera terminada.", pt: "Carreira encerrada.", ru: "Карьера завершена.", de: "Karriere beendet." })
    };
  }
  const mk = `${Math.round(safeNum(state.year, 2026))}-${String(Math.round(safeNum(state.month, 0)) + 1).padStart(2, "0")}`;
  if (state.overgrindMonthKey === mk) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Overgrind déjà effectué ce mois-ci (1×/mois).",
        en: "Overgrind already used this month (1×/mo).",
        es: "Overgrind ya usado este mes (1×/mes).",
        pt: "Overgrind já usado neste mês (1×/mês).",
        ru: "Оверграйнд уже использован в этом месяце (1×/мес).",
        de: "Overgrind diesen Monat bereits genutzt (1×/Mon.)."
      })
    };
  }
  const energy = safeNum(state.stats.energy, 0);
  if (energy < 25) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, { fr: "25 Énergie requise pour Overgrind.", en: "25 Energy required to Overgrind.", es: "25 Energía requerida.", pt: "25 Energia necessária.", ru: "Нужно 25 Энергии.", de: "25 Energie für Overgrind nötig." })
    };
  }
  return {
    ok: true,
    next: {
      ...state,
      overgrindMonthKey: mk,
      tiltLevel: clamp(Math.round(safeNum(state.tiltLevel, 0) + 6), 0, 100),
      stats: {
        ...state.stats,
        energy: clamp(Math.round(energy - 25), 0, 100),
        aim: clamp(Math.round(safeNum(state.stats.aim, 50) + 2), 0, 100),
        sense: clamp(Math.round(safeNum(state.stats.sense, 50) + 1), 0, 100)
      }
    },
    msg: pickLang(lang, {
      fr: "🔥 Overgrind ! (+2 Aim, +1 Sense • -25 Énergie, +6 Tilt)",
      en: "🔥 Overgrind! (+2 Aim, +1 Sense • -25 Energy, +6 Tilt)",
      es: "🔥 ¡Overgrind! (+2 Aim, +1 Sense • -25 Energía, +6 Tilt)",
      pt: "🔥 Overgrind! (+2 Aim, +1 Sense • -25 Energia, +6 Tilt)",
      ru: "🔥 Оверграйнд! (+2 Aim, +1 Sense • -25 Энергия, +6 Тильт)",
      de: "🔥 Overgrind! (+2 Aim, +1 Sense • -25 Energie, +6 Tilt)"
    })
  };
}

export function computeMetaPrestigeSummary(
  state: PlayerState,
  lang: LangCode = "fr"
): { totalClaimed: number; peakElo: number; label: string } {
  const totalClaimed = Array.isArray(state.claimedSeasonObjectives) ? state.claimedSeasonObjectives.length : 0;
  const histPeak = (Array.isArray(state.eloHistory) ? state.eloHistory : []).reduce(
    (mx, h) => Math.max(mx, safeNum(h?.elo, 0)),
    0
  );
  const peakElo = Math.round(clamp(Math.max(histPeak, safeNum(state.elo, 1000)), 100, 5000));
  return {
    totalClaimed,
    peakElo,
    label: pickLang(lang, {
      fr: `Prestige : ${totalClaimed} obj. • Record ${peakElo} Elo`,
      en: `Prestige: ${totalClaimed} goals • Peak ${peakElo} Elo`,
      es: `Prestigio: ${totalClaimed} obj. • Récord ${peakElo} Elo`,
      pt: `Prestígio: ${totalClaimed} metas • Recorde ${peakElo} Elo`,
      ru: `Престиж: ${totalClaimed} целей • Рекорд ${peakElo} Elo`,
      de: `Prestige: ${totalClaimed} Ziele • Rekord ${peakElo} Elo`
    })
  };
}

export interface VrsHistoryPoint {
  label: string;
  elo: number;
  estRank: number;
}

export function computeVrsEloSeries(state: PlayerState): VrsHistoryPoint[] {
  const curElo = clamp(Math.round(safeNum(state.elo, 1200)), 100, 5000);
  const hist = Array.isArray(state.eloHistory) ? state.eloHistory : [];
  if (hist.length >= 2) {
    return hist.slice(-12).map((h) => {
      const elo = clamp(Math.round(safeNum(h?.elo, curElo)), 100, 5000);
      const mIdx = ((Math.round(safeNum(h?.month, 0))) % 12 + 12) % 12;
      const estRank = clamp(Math.round(120 - (elo - 1200) / 18), 1, 150);
      return { label: `M${mIdx + 1}`, elo, estRank };
    });
  }
  const recent = Array.isArray(state.recentMatches) ? state.recentMatches.slice(0, 12).reverse() : [];
  const points: VrsHistoryPoint[] = [];
  let running = curElo;

  // Walk backwards deterministically using win/loss outcomes for realistic trajectory
  const elos: number[] = new Array(12).fill(curElo);
  for (let i = 11; i >= 0; i--) {
    elos[i] = running;
    const match = recent[i - (12 - recent.length)];
    if (match) {
      running = clamp(running + (match.won ? -24 : 22), 100, 5000);
    } else {
      const wave = ((i * 17 + Math.round(safeNum(state.month, 0) * 13)) % 31) - 14;
      running = clamp(running - wave, 100, 5000);
    }
  }
  const curMonth = Math.round(safeNum(state.month, 0));
  for (let i = 0; i < 12; i++) {
    const mIdx = ((curMonth - (11 - i)) % 12 + 12) % 12;
    const elo = elos[i]!;
    const estRank = clamp(Math.round(120 - (elo - 1200) / 18), 1, 150);
    points.push({ label: `M${mIdx + 1}`, elo, estRank });
  }
  return points;
}

export interface AnnualFinanceRow {
  id: string;
  label: string;
  amount: number;
}

export function computeAnnualFinanceRecap(
  state: PlayerState,
  lang: LangCode = "fr"
): { rows: AnnualFinanceRow[]; totalIn: number; totalOut: number; net: number; csv: string } {
  const salaryEst = Math.round(safeNum(state.contract?.salary, 0) * Math.max(1, safeNum(state.month, 0) + 1));
  const totalEarned = Math.max(0, safeNum(state.totalEarned, 0));
  const prizeEst = Math.max(0, Math.round(totalEarned - salaryEst * 0.6));
  const sponsorsEst = Math.round(safeNum(state.activeBrandSponsors?.length ?? 0, 0) * 450 * Math.max(1, safeNum(state.month, 0) + 1));
  const ledger = Array.isArray(state.orgLedger) ? state.orgLedger : [];
  let travelOut = 0;
  for (const l of ledger) {
    if (l && safeNum(l.amount, 0) < 0) travelOut += Math.abs(safeNum(l.amount, 0));
  }
  const drinksOut = Math.round(safeNum(state.drinks, 0) * 4);
  const rows: AnnualFinanceRow[] = [
    { id: "salary", label: pickLang(lang, { fr: "Salaires (est.)", en: "Salaries (est.)", es: "Salarios (est.)", pt: "Salários (est.)", ru: "Зарплата (оцен.)", de: "Gehälter (est.)" }), amount: salaryEst },
    { id: "prize", label: pickLang(lang, { fr: "Cashprizes & Revenus", en: "Prize Money & Earnings", es: "Premios e Ingresos", pt: "Premiações e Ganhos", ru: "Призовые и доход", de: "Preisgelder & Einnahmen" }), amount: prizeEst },
    { id: "sponsors", label: pickLang(lang, { fr: "Sponsors", en: "Sponsors", es: "Patrocinadores", pt: "Patrocinadores", ru: "Спонсоры", de: "Sponsoren" }), amount: sponsorsEst },
    { id: "travel", label: pickLang(lang, { fr: "Déplacements / Frais LAN", en: "Travel & LAN Fees", es: "Viajes / Tasas LAN", pt: "Viagens / Taxas LAN", ru: "Поездки / Взносы LAN", de: "Reisen / LAN-Gebühren" }), amount: -Math.round(travelOut) },
    { id: "drinks", label: pickLang(lang, { fr: "Boissons stockées", en: "Stocked Drinks", es: "Bebidas en stock", pt: "Bebidas em stock", ru: "Напитки в запасе", de: "Drinks auf Lager" }), amount: -drinksOut }
  ];
  const totalIn = rows.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0);
  const totalOut = rows.filter((r) => r.amount < 0).reduce((s, r) => s + Math.abs(r.amount), 0);
  const net = totalIn - totalOut;
  const csv = [
    "Category,Amount,Formatted",
    ...rows.map((r) => `"${r.label.replace(/"/g, '""')}",${r.amount},"${formatMoney(r.amount, lang)}"`),
    `"NET",${net},"${formatMoney(net, lang)}"`
  ].join("\n");
  return { rows, totalIn, totalOut, net, csv };
}
