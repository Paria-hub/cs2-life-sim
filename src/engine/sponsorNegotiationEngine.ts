import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { clamp, computeEraSalaryMultiplier, formatMoney } from "./utils";

export type SponsorLeverId = "raise_pay" | "extend_term" | "reduce_streams";

export interface SponsorNegotiationResult {
  ok: boolean;
  outcome: "accept" | "counter" | "reject" | "blocked";
  next: PlayerState;
  msg: string;
}

export const MAX_SPONSOR_MONTHLY_CASH = 6000;
export const MAX_SPONSOR_MONTHS_LEFT = 12;

export function getSponsorEraCap(year: number): number {
  const mult = Number.isFinite(year) ? computeEraSalaryMultiplier(year) : 1;
  return Math.max(800, Math.min(MAX_SPONSOR_MONTHLY_CASH, Math.round(MAX_SPONSOR_MONTHLY_CASH * mult)));
}

export function getSponsorNegCooldownKey(year: number, month: number): string {
  const y = Number.isFinite(year) ? Math.max(1999, Math.min(2199, Math.round(year))) : 2024;
  const m = Number.isFinite(month) ? Math.max(0, Math.min(11, Math.round(month))) : 0;
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}

export function negotiateBrandSponsor(
  state: PlayerState,
  sponsorId: string,
  lever: SponsorLeverId,
  lang: LangCode = "fr"
): SponsorNegotiationResult {
  if (state.ended || Boolean(state.banType) || (state.hackusations ?? 0) > 0) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Négociation sponsor bloquée (ban, hackusation ou carrière terminée).",
        en: "Sponsor negotiation blocked (ban, hackusation, or ended career).",
        es: "Negociación de patrocinador bloqueada (ban, sospecha o carrera terminada).",
        pt: "Negociação de patrocinador bloqueada (ban, suspeita ou carreira encerrada).",
        ru: "Переговоры со спонсором заблокированы (бан, подозрения или конец карьеры).",
        de: "Sponsor-Verhandlung blockiert (Ban, Verdacht oder beendete Karriere)."
      })
    };
  }

  const key = getSponsorNegCooldownKey(state.year, state.month);
  if (state.lastSponsorNegKey === key) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Sponsor déjà négocié ce mois-ci (1×/mois).",
        en: "Already negotiated a sponsor this month (1×/mo).",
        es: "Ya negociaste un patrocinador este mes (1×/mes).",
        pt: "Já negociou um patrocinador neste mês (1×/mês).",
        ru: "В этом месяце переговоры со спонсором уже были (1×/мес).",
        de: "Diesen Monat bereits mit einem Sponsor verhandelt (1×/Mon.)."
      })
    };
  }

  const list = state.activeBrandSponsors ?? [];
  const idx = list.findIndex((s) => s.id === sponsorId);
  if (idx === -1) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Sponsor actif introuvable.",
        en: "Active sponsor not found.",
        es: "Patrocinador activo no encontrado.",
        pt: "Patrocinador ativo não encontrado.",
        ru: "Активный спонсор не найден.",
        de: "Aktiver Sponsor nicht gefunden."
      })
    };
  }

  const sp = list[idx]!;
  const safeCash = Math.min(MAX_SPONSOR_MONTHLY_CASH, Number.isFinite(sp.monthlyCash) && sp.monthlyCash > 0 ? Math.round(sp.monthlyCash) : 400);
  const safeMonths = Math.min(MAX_SPONSOR_MONTHS_LEFT, Number.isFinite(sp.monthsLeft) && sp.monthsLeft >= 1 ? Math.round(sp.monthsLeft) : 1);
  const safeStreams = Math.max(0, Number.isFinite(sp.minStreams) && sp.minStreams >= 0 ? Math.round(sp.minStreams) : 0);
  const cashCap = getSponsorEraCap(state.year);

  if (lever === "raise_pay" && safeCash >= cashCap) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Mensualité déjà au plafond de l'ère.",
        en: "Monthly payout already at era cap.",
        es: "Pago mensual ya al máximo de la era.",
        pt: "Pagamento mensal já no teto da era.",
        ru: "Выплата уже на максимуме эпохи.",
        de: "Monatliche Zahlung bereits am Ära-Limit."
      })
    };
  }
  if (lever === "extend_term" && safeMonths >= MAX_SPONSOR_MONTHS_LEFT) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Durée déjà au maximum (12 mois).",
        en: "Duration already at max (12 months).",
        es: "Duración ya al máximo (12 meses).",
        pt: "Duração já no máximo (12 meses).",
        ru: "Срок уже на максимуме (12 мес.).",
        de: "Laufzeit bereits am Maximum (12 Monate)."
      })
    };
  }
  if (lever === "reduce_streams" && safeStreams <= 0) {
    return {
      ok: false,
      outcome: "blocked",
      next: state,
      msg: pickLang(lang, {
        fr: "Aucun stream minimum requis déjà actif.",
        en: "Already at 0 minimum streams.",
        es: "Ya estás en 0 streams mínimos.",
        pt: "Já está em 0 streams mínimos.",
        ru: "Минимум стримов уже равен 0.",
        de: "Mindest-Streams bereits bei 0."
      })
    };
  }

  const safeFans = Number.isFinite(state.fans) ? state.fans : 0;
  const safeSubs = Number.isFinite(state.twitchSubs) ? state.twitchSubs : 0;
  const safeRep = Number.isFinite(state.stats.rep) ? clamp(state.stats.rep) : 0;
  const safeAgent = Number.isFinite(state.agentTier ?? 0) ? clamp(state.agentTier ?? 0, 0, 3) : 0;
  const fanPts = safeFans >= 50000 ? 30 : safeFans >= 15000 ? 20 : safeFans >= 5000 ? 12 : 4;
  const subPts = safeSubs >= 3000 ? 20 : safeSubs >= 1000 ? 12 : safeSubs >= 300 ? 6 : 0;
  const score = Math.round(fanPts + subPts + safeRep * 0.35 + safeAgent * 6);

  const outcome: "accept" | "counter" | "reject" =
    score >= 65 ? "accept" : score >= 45 ? "counter" : "reject";

  if (outcome === "reject") {
    // Never slash an already-signed monthlyCash below its current value (e.g. 2013-2016 contracts)
    const cleaned = list.map((it, i) =>
      i === idx ? { ...it, monthlyCash: safeCash, monthsLeft: safeMonths, minStreams: safeStreams } : it
    );
    return {
      ok: true,
      outcome: "reject",
      next: { ...state, lastSponsorNegKey: key, activeBrandSponsors: cleaned, stats: { ...state.stats, rep: clamp(safeRep - 1) } },
      msg: pickLang(lang, {
        fr: `❌ ${sp.name} refuse ta contre-offre (-1 Rép).`,
        en: `❌ ${sp.name} rejects your counter-offer (-1 Rep).`,
        es: `❌ ${sp.name} rechaza tu contraoferta (-1 Rep).`,
        pt: `❌ ${sp.name} recusa sua contraproposta (-1 Rep).`,
        ru: `❌ ${sp.name} отклоняет запрос (-1 Реп).`,
        de: `❌ ${sp.name} lehnt dein Gegenangebot ab (-1 Ruf).`
      })
    };
  }

  let nextCash = safeCash;
  let nextMonths = safeMonths;
  let nextStreams = safeStreams;

  if (lever === "raise_pay") {
    const rawInc = Math.round(safeCash * (outcome === "accept" ? 0.18 : 0.09));
    const inc = Math.max(outcome === "accept" ? 100 : 50, rawInc);
    nextCash = Math.max(safeCash, Math.min(Math.max(safeCash, cashCap), safeCash + inc));
  } else if (lever === "extend_term") {
    nextMonths = Math.min(MAX_SPONSOR_MONTHS_LEFT, safeMonths + (outcome === "accept" ? 2 : 1));
  } else {
    nextStreams = Math.max(0, safeStreams - 1);
  }

  const nextSponsors = list.map((it, i) =>
    i === idx ? { ...it, monthlyCash: nextCash, monthsLeft: nextMonths, minStreams: nextStreams } : it
  );

  const label = outcome === "accept" ? "✅" : "🤝";
  const detail =
    lever === "raise_pay"
      ? `${formatMoney(nextCash, lang)}/${pickLang(lang, { fr: "m", en: "mo", es: "mes", pt: "mês", ru: "мес", de: "Mon." })}`
      : lever === "extend_term"
        ? `${nextMonths} ${pickLang(lang, { fr: "mois", en: "mo", es: "meses", pt: "meses", ru: "мес.", de: "Mon." })}`
        : `${nextStreams} ${pickLang(lang, { fr: "streams min.", en: "min streams", es: "streams mín.", pt: "streams mín.", ru: "мин. стримов", de: "Min.-Streams" })}`;

  return {
    ok: true,
    outcome,
    next: { ...state, lastSponsorNegKey: key, activeBrandSponsors: nextSponsors },
    msg: `${label} ${sp.name} → ${detail}`
  };
}
