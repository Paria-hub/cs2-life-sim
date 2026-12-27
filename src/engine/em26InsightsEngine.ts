import { pickLang } from "../i18n/uiText";
import type { Contract, LangCode, PlayerState } from "../types/game";
import { getEraMaxSalary } from "./contractNegotiationEngine";
import { getMajorRosterLockStatus } from "./grandSlamAndCareerProEngine";
import { getActiveRosterCount } from "./mercatoRosterGuard";
import { clamp, formatMoney } from "./utils";

export interface RadarAxis {
  label: string;
  value: number; // 0..100
}

export interface ChecklistItem {
  id: string;
  severity: "ok" | "warn" | "alert";
  label: string;
  targetTab?: "contracts" | "comps" | "hltv" | "faceit";
}

export interface DynastyStatus {
  majorsWon: number;
  target: number;
  pct: number;
  tier: "building" | "contender" | "dynasty" | "legend";
  badge: string;
  hint: string;
}

const safeNum = (v: unknown, fallback = 0): number =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

export function computePlayerRadarAxes(
  stats: PlayerState["stats"],
  pracLevel: number,
  lang: LangCode = "fr"
): RadarAxis[] {
  const s = stats ?? ({} as PlayerState["stats"]);
  const prac = safeNum(pracLevel, 0);
  const aim = clamp(Math.round(safeNum(s.aim, 50)), 0, 100);
  const sense = safeNum(s.sense, 50);
  const tactics = clamp(Math.round(sense * 0.65 + prac * 0.35), 0, 100);
  const clutch = clamp(Math.round(safeNum(s.clutch, 50)), 0, 100);
  const mental = clamp(Math.round(safeNum(s.mental, 50) * 0.75 + safeNum(s.form, 50) * 0.25), 0, 100);
  const team = clamp(Math.round(sense * 0.35 + safeNum(s.rep, 50) * 0.35 + safeNum(s.energy, 50) * 0.3), 0, 100);
  return [
    { label: pickLang(lang, { fr: "Aim", en: "Aim", es: "Aim", pt: "Aim", ru: "Аим", de: "Aim" }), value: aim },
    { label: pickLang(lang, { fr: "Tactique", en: "Tactics", es: "Táctica", pt: "Tática", ru: "Тактика", de: "Taktik" }), value: tactics },
    { label: "Clutch", value: clutch },
    { label: pickLang(lang, { fr: "Mental", en: "Mental", es: "Mental", pt: "Mental", ru: "Ментал", de: "Mental" }), value: mental },
    { label: pickLang(lang, { fr: "Équipe", en: "Team", es: "Equipo", pt: "Equipe", ru: "Команда", de: "Team" }), value: team }
  ];
}

export function computeProRadarAxes(
  rating: number,
  role: string,
  lang: LangCode = "fr"
): RadarAxis[] {
  const safeRating = safeNum(rating, 1.0);
  const base = clamp(Math.round(52 + (safeRating - 0.85) * 85), 35, 96);
  const r = (typeof role === "string" ? role : "").toLowerCase();
  const aimMod = r.includes("awp") || r.includes("entry") ? 7 : r.includes("igl") ? -4 : 0;
  const tacMod = r.includes("igl") ? 12 : r.includes("support") ? 5 : -2;
  const clutchMod = r.includes("lurk") || r.includes("awp") ? 6 : 0;
  const mentalMod = r.includes("igl") || r.includes("support") ? 5 : 2;
  const teamMod = r.includes("support") || r.includes("igl") ? 9 : -1;
  return [
    { label: pickLang(lang, { fr: "Aim", en: "Aim", es: "Aim", pt: "Aim", ru: "Аим", de: "Aim" }), value: clamp(base + aimMod, 30, 99) },
    { label: pickLang(lang, { fr: "Tactique", en: "Tactics", es: "Táctica", pt: "Tática", ru: "Тактика", de: "Taktik" }), value: clamp(base + tacMod, 30, 99) },
    { label: "Clutch", value: clamp(base + clutchMod, 30, 99) },
    { label: pickLang(lang, { fr: "Mental", en: "Mental", es: "Mental", pt: "Mental", ru: "Ментал", de: "Mental" }), value: clamp(base + mentalMod, 30, 99) },
    { label: pickLang(lang, { fr: "Équipe", en: "Team", es: "Equipo", pt: "Equipe", ru: "Команда", de: "Team" }), value: clamp(base + teamMod, 30, 99) }
  ];
}

export function computePreMonthChecklist(state: PlayerState, lang: LangCode = "fr"): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  if (state.contract) {
    const count = getActiveRosterCount(state);
    if (count < 5) {
      items.push({
        id: "roster",
        severity: "alert",
        targetTab: "contracts",
        label: pickLang(lang, {
          fr: `Effectif ${count}/5 (remplaçant requis)`,
          en: `Roster ${count}/5 (filler needed)`,
          es: `Plantilla ${count}/5 (falta jugador)`,
          pt: `Elenco ${count}/5 (falta jogador)`,
          ru: `Состав ${count}/5 (нужна замена)`,
          de: `Kader ${count}/5 (Ersatz nötig)`
        })
      });
    } else {
      items.push({
        id: "roster",
        severity: "ok",
        targetTab: "contracts",
        label: pickLang(lang, {
          fr: "Effectif 5/5 prêt",
          en: "Roster 5/5 ready",
          es: "Plantilla 5/5 lista",
          pt: "Elenco 5/5 pronto",
          ru: "Состав 5/5 готов",
          de: "Kader 5/5 bereit"
        })
      });
    }

    const lock = getMajorRosterLockStatus(state.year, state.month);
    if (lock.locked) {
      items.push({
        id: "lock",
        severity: "warn",
        targetTab: "contracts",
        label: pickLang(lang, {
          fr: `Roster Lock (${lock.upcomingMajorName ?? "Major"})`,
          en: `Roster Lock (${lock.upcomingMajorName ?? "Major"})`,
          es: `Roster Lock (${lock.upcomingMajorName ?? "Major"})`,
          pt: `Roster Lock (${lock.upcomingMajorName ?? "Major"})`,
          ru: `Roster Lock (${lock.upcomingMajorName ?? "Major"})`,
          de: `Roster Lock (${lock.upcomingMajorName ?? "Major"})`
        })
      });
    }
  }

  const pendingCount =
    (state.pendingMercatoProposal ? 1 : 0) +
    (state.pendingMercatoDrama ? 1 : 0) +
    (state.pendingBiddingWar ? 1 : 0) +
    (state.pendingTryout ? 1 : 0) +
    (state.pendingCriticalDialogue ? 1 : 0);

  if (pendingCount > 0) {
    items.push({
      id: "pending",
      severity: "alert",
      targetTab: "contracts",
      label: pickLang(lang, {
        fr: `${pendingCount} décision(s) en attente`,
        en: `${pendingCount} pending decision(s)`,
        es: `${pendingCount} decisión(es) pendiente(s)`,
        pt: `${pendingCount} decisão(ões) pendente(s)`,
        ru: `Ожидают решений: ${pendingCount}`,
        de: `${pendingCount} offene Entscheidung(en)`
      })
    });
  }

  if (state.ap > 0) {
    items.push({
      id: "ap",
      severity: "warn",
      targetTab: "faceit",
      label: pickLang(lang, {
        fr: `${state.ap} AP restant(s)`,
        en: `${state.ap} AP left`,
        es: `${state.ap} AP restante(s)`,
        pt: `${state.ap} AP restante(s)`,
        ru: `Осталось AP: ${state.ap}`,
        de: `${state.ap} AP übrig`
      })
    });
  } else {
    items.push({
      id: "ap",
      severity: "ok",
      label: pickLang(lang, {
        fr: "AP dépensés (0)",
        en: "All AP spent (0)",
        es: "AP gastados (0)",
        pt: "AP gastos (0)",
        ru: "Все AP потрачены (0)",
        de: "Alle AP genutzt (0)"
      })
    });
  }

  if ((state.attitudeScore ?? 78) < 50 || (state.contract && state.contract.trust < 40)) {
    items.push({
      id: "morale",
      severity: "warn",
      targetTab: "contracts",
      label: pickLang(lang, {
        fr: "Confiance / Attitude faible",
        en: "Low Trust / Attitude",
        es: "Confianza / Actitud baja",
        pt: "Confiança / Atitude baixa",
        ru: "Низкое доверие / настрой",
        de: "Niedriges Vertrauen / Einstellung"
      })
    });
  }

  return items;
}

export function computeDynastyTracker(state: PlayerState, lang: LangCode = "fr"): DynastyStatus {
  const majors = Math.max(0, Math.round(safeNum(state.majorsWon, 0)));
  const target = 3; // Historical 3-Major era benchmark
  const pct = clamp(Math.round((majors / target) * 100), 0, 100);
  const tier: DynastyStatus["tier"] =
    majors >= 4 ? "legend" : majors >= 3 ? "dynasty" : majors >= 1 ? "contender" : "building";

  const badge =
    tier === "legend"
      ? pickLang(lang, { fr: "Ère Légendaire", en: "Legendary Era", es: "Era Legendaria", pt: "Era Lendária", ru: "Легендарная эра", de: "Legenden-Ära" })
      : tier === "dynasty"
        ? pickLang(lang, { fr: "Dynastie Confirmée", en: "Confirmed Dynasty", es: "Dinastía Confirmada", pt: "Dinastia Confirmada", ru: "Династия", de: "Dynastie bestätigt" })
        : tier === "contender"
          ? pickLang(lang, { fr: "Prétendant", en: "Contender", es: "Aspirante", pt: "Candidato", ru: "Претендент", de: "Anwärter" })
          : pickLang(lang, { fr: "En construction", en: "Building", es: "En construcción", pt: "Em construção", ru: "Становление", de: "Im Aufbau" });

  const remaining = Math.max(0, target - majors);
  const hint =
    remaining === 0
      ? pickLang(lang, {
          fr: `Objectif ère dépassé (${majors}/${target} Majors).`,
          en: `Era benchmark reached (${majors}/${target} Majors).`,
          es: `Meta de era lograda (${majors}/${target} Majors).`,
          pt: `Meta da era atingida (${majors}/${target} Majors).`,
          ru: `Цель эры достигнута (${majors}/${target} Major).`,
          de: `Ära-Ziel erreicht (${majors}/${target} Majors).`
        })
      : pickLang(lang, {
          fr: `${remaining} Major(s) restant(s) pour égaler une ère (${majors}/${target}).`,
          en: `${remaining} Major(s) left to match an era (${majors}/${target}).`,
          es: `Faltan ${remaining} Major(s) para igualar una era (${majors}/${target}).`,
          pt: `Faltam ${remaining} Major(s) para igualar uma era (${majors}/${target}).`,
          ru: `До династии: ${remaining} Major (${majors}/${target}).`,
          de: `Noch ${remaining} Major(s) bis zur Ära (${majors}/${target}).`
        });

  return { majorsWon: majors, target, pct, tier, badge, hint };
}

export interface VrsMomentumStatus {
  status: "active" | "cooling" | "decaying";
  comeback: boolean;
  badge: string;
  hint: string;
}

export function computeVrsMomentum(state: PlayerState, lang: LangCode = "fr"): VrsMomentumStatus {
  const recent = Array.isArray(state.recentMatches) ? state.recentMatches : [];
  const totalPlayed = Math.max(0, Math.round(safeNum(state.matchesPlayed, 0)));
  const recentCount = recent.length;
  const recentWins = recent.slice(0, 5).filter((m) => m && m.won).length;
  const status: VrsMomentumStatus["status"] =
    recentCount >= 3 || (totalPlayed > 0 && state.contract && !state.contract.benched)
      ? "active"
      : totalPlayed > 0
        ? "cooling"
        : "decaying";
  const comeback = status === "active" && recentCount >= 4 && recentWins >= 3 && safeNum(state.badStreak, 0) === 0;
  const badge = comeback
    ? pickLang(lang, { fr: "VRS • Comeback", en: "VRS • Comeback", es: "VRS • Remontada", pt: "VRS • Retomada", ru: "VRS • Камбэк", de: "VRS • Comeback" })
    : status === "active"
      ? pickLang(lang, { fr: "VRS • Actif", en: "VRS • Active", es: "VRS • Activo", pt: "VRS • Ativo", ru: "VRS • Активен", de: "VRS • Aktiv" })
      : status === "cooling"
        ? pickLang(lang, { fr: "VRS • Refroidi", en: "VRS • Cooling", es: "VRS • Enfriándose", pt: "VRS • Esfriando", ru: "VRS • Спад", de: "VRS • Abkühlend" })
        : pickLang(lang, { fr: "VRS • Inactif", en: "VRS • Inactive", es: "VRS • Inactivo", pt: "VRS • Inativo", ru: "VRS • Неактивен", de: "VRS • Inaktiv" });
  const hint = comeback
    ? pickLang(lang, { fr: "Série positive : momentum VRS relancé.", en: "Winning streak: VRS momentum restored.", es: "Racha positiva: impulso VRS recuperado.", pt: "Sequência positiva: embalo VRS retomado.", ru: "Серия побед: VRS-импульс восстановлен.", de: "Siegesserie: VRS-Momentum zurück." })
    : status === "active"
      ? pickLang(lang, { fr: "Activité régulière : classement VRS stable.", en: "Regular matches: VRS ranking protected.", es: "Actividad regular: ranking VRS protegido.", pt: "Atividade regular: ranking VRS protegido.", ru: "Регулярные матчи: VRS защищён.", de: "Regelmäßige Matches: VRS geschützt." })
      : status === "cooling"
        ? pickLang(lang, { fr: "Activité en baisse : rejoue bientôt pour garder ton rang VRS.", en: "Activity dipping: play soon to keep your VRS rank.", es: "Actividad en baja: juega pronto para mantener tu VRS.", pt: "Atividade em queda: jogue logo para manter seu VRS.", ru: "Активность падает: сыграй скоро, чтобы удержать VRS.", de: "Aktivität sinkt: spiele bald, um deinen VRS-Rang zu halten." })
        : pickLang(lang, { fr: "Aucun match récent : lance un match officiel pour activer ton VRS.", en: "No recent matches: play an official match to activate VRS.", es: "Sin partidos recientes: juega un oficial para activar VRS.", pt: "Sem jogos recentes: jogue uma oficial para ativar o VRS.", ru: "Нет недавних матчей: сыграй официальный матч для активации VRS.", de: "Keine aktuellen Matches: spiele ein offizielles Match für VRS." });
  return { status, comeback, badge, hint };
}

export function computeBudgetPreview(
  balance: number,
  cost: number,
  lang: LangCode = "fr"
): { after: number; affordable: boolean; text: string } {
  const after = Math.round((safeNum(balance, 0) - safeNum(cost, 0)) * 100) / 100;
  const affordable = after >= 0;
  return {
    after,
    affordable,
    text: `→ ${formatMoney(after, lang)}`
  };
}

export function computeNegotiationScoutHint(
  state: PlayerState,
  contract: Contract,
  lang: LangCode = "fr"
): { estMaxSalary: number; etaDays: number; text: string } {
  const eraMax = getEraMaxSalary(contract.tier, state.year);
  const agentBoost = (state.agentTier ?? 0) >= 2 ? 0 : 1;
  const etaDays = contract.tier === 1 ? 3 + agentBoost : 2 + agentBoost;
  const perMonth = pickLang(lang, { fr: "/m", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." });
  const text = pickLang(lang, {
    fr: `Scout : plafond marché ${formatMoney(eraMax, lang)}${perMonth} • Réponse agent : ~${etaDays}j`,
    en: `Scout: market cap ${formatMoney(eraMax, lang)}${perMonth} • Agent reply: ~${etaDays}d`,
    es: `Scout: tope mercado ${formatMoney(eraMax, lang)}${perMonth} • Respuesta: ~${etaDays}d`,
    pt: `Scout: teto mercado ${formatMoney(eraMax, lang)}${perMonth} • Resposta: ~${etaDays}d`,
    ru: `Скаут: потолок рынка ${formatMoney(eraMax, lang)}${perMonth} • Ответ: ~${etaDays} дн.`,
    de: `Scout: Marktlimit ${formatMoney(eraMax, lang)}${perMonth} • Antwort: ~${etaDays}T`
  });
  return { estMaxSalary: eraMax, etaDays, text };
}
