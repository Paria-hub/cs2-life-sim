import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { formatMoney, getCareerRating } from "./utils";

/**
 * LOT BD — Org Roster Management (Release / Sell player to treasury).
 */
export function releaseOrgRosterMember(
  state: PlayerState,
  memberId: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const own = state.ownTeam;
  if (!own || !own.org) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Structure requise.",
        en: "Org required.",
        es: "Club requerido.",
        pt: "Org necessária.",
        ru: "Нужен клуб.",
        de: "Org erforderlich."
      })
    };
  }
  const target = own.members.find((m) => m.id === memberId);
  if (!target) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Joueur introuvable dans le roster.",
        en: "Player not found on roster.",
        es: "Jugador no encontrado en la plantilla.",
        pt: "Jogador não encontrado no elenco.",
        ru: "Игрок не найден в составе.",
        de: "Spieler im Roster nicht gefunden."
      })
    };
  }
  if (own.members.length <= 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Impossible de libérer le dernier joueur.",
        en: "Cannot release the last player.",
        es: "No se puede liberar al último jugador.",
        pt: "Não é possível dispensar o último jogador.",
        ru: "Нельзя отпустить последнего игрока.",
        de: "Letzter Spieler kann nicht entlassen werden."
      })
    };
  }

  const transferFee = 250;
  return {
    ok: true,
    next: {
      ...state,
      ownTeam: {
        ...own,
        members: own.members.filter((m) => m.id !== memberId),
        org: {
          ...own.org,
          treasury: Math.round((own.org.treasury + transferFee) * 100) / 100
        }
      }
    },
    msg: pickLang(lang, {
      fr: `💼 ${target.name} transféré (+${formatMoney(transferFee, lang)} Trésorerie Structure)`,
      en: `💼 ${target.name} transferred (+${formatMoney(transferFee, lang)} Org Treasury)`,
      es: `💼 ${target.name} traspasado (+${formatMoney(transferFee, lang)} Caja Club)`,
      pt: `💼 ${target.name} transferido (+${formatMoney(transferFee, lang)} Caixa Org)`,
      ru: `💼 ${target.name} продан (+${formatMoney(transferFee, lang)} казна клуба)`,
      de: `💼 ${target.name} transferiert (+${formatMoney(transferFee, lang)} Org-Kasse)`
    })
  };
}

/**
 * LOT BE — Advanced Career Metrics.
 */
export function computeAdvancedCareerMetrics(state: PlayerState): {
  winratePct: number;
  avgEloDelta: number;
  bestStreak: number;
  rating: number;
} {
  const winratePct = state.matchesPlayed > 0 ? Math.round((state.wins / state.matchesPlayed) * 100) : 0;
  const recent = state.recentMatches ?? [];
  const avgEloDelta = recent.length > 0
    ? Math.round((recent.reduce((acc, m) => acc + m.eloDelta, 0) / recent.length) * 10) / 10
    : 0;
  const bestStreak = state.careerRecords?.bestWinStreak ?? 0;
  return {
    winratePct,
    avgEloDelta,
    bestStreak,
    rating: getCareerRating(state)
  };
}

/**
 * LOT BF — Early Pro Contract Extension (+12 months, +15% salary).
 */
export function triggerEarlyContractExtension(
  state: PlayerState,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const c = state.contract;
  if (!c) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Aucun contrat actif.",
        en: "No active contract.",
        es: "Sin contrato activo.",
        pt: "Sem contrato ativo.",
        ru: "Нет активного контракта.",
        de: "Kein aktiver Vertrag."
      })
    };
  }
  if (c.monthsLeft > 6) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Disponible à ≤ 6 mois de la fin du contrat.",
        en: "Available with ≤ 6 months left on contract.",
        es: "Disponible con ≤ 6 meses restantes.",
        pt: "Disponível com ≤ 6 meses restantes.",
        ru: "Доступно при ≤ 6 мес. до конца.",
        de: "Verfügbar ab ≤ 6 Monaten Restlaufzeit."
      })
    };
  }
  const rating = getCareerRating(state);
  if (state.stats.rep < 35 && rating < 1.05) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Réputation ≥ 35 ou Rating ≥ 1.05 requis pour prolonger.",
        en: "Rep ≥ 35 or Rating ≥ 1.05 required to extend.",
        es: "Rep ≥ 35 o Rating ≥ 1.05 requeridos.",
        pt: "Rep ≥ 35 ou Rating ≥ 1.05 necessários.",
        ru: "Нужна реп. ≥ 35 или Rating ≥ 1.05.",
        de: "Rep ≥ 35 oder Rating ≥ 1.05 erforderlich."
      })
    };
  }
  const newSalary = Math.round(c.salary * 1.15);
  return {
    ok: true,
    next: {
      ...state,
      contract: {
        ...c,
        salary: newSalary,
        monthsLeft: c.monthsLeft + 12,
        yearsTotal: c.yearsTotal + 1
      }
    },
    msg: pickLang(lang, {
      fr: `✍️ Contrat prolongé +12 mois (${c.teamName} • ${formatMoney(newSalary, lang)}/mois)`,
      en: `✍️ Contract extended +12 months (${c.teamName} • ${formatMoney(newSalary, lang)}/mo)`,
      es: `✍️ Contrato ampliado +12 meses (${c.teamName} • ${formatMoney(newSalary, lang)}/mes)`,
      pt: `✍️ Contrato estendido +12 meses (${c.teamName} • ${formatMoney(newSalary, lang)}/mês)`,
      ru: `✍️ Контракт продлён +12 мес. (${c.teamName} • ${formatMoney(newSalary, lang)}/мес)`,
      de: `✍️ Vertrag +12 Monate verlängert (${c.teamName} • ${formatMoney(newSalary, lang)}/Mon.)`
    })
  };
}
