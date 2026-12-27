import { getIntlLocale, pickLang } from "../i18n/uiText";
import { clamp } from "./utils";
import type { LangCode, PlayerState } from "../types/game";

export const PRESET_STRATS: ReadonlyArray<{ id: string; name: string; map: string }> = [
  { id: "mirage_a_split", name: "Mirage A-Split Crunch", map: "Mirage" },
  { id: "inferno_banana", name: "Inferno Banana Control", map: "Inferno" },
  { id: "nuke_yard", name: "Nuke Yard Smoke Wall", map: "Nuke" },
  { id: "ancient_mid", name: "Ancient Mid Take", map: "Ancient" }
];

export function canTrainStratbook(state: PlayerState): { ok: boolean; reason: string } {
  if (state.contract || state.academy || state.ownTeam || state.customTeam.members.length >= 4) return { ok: true, reason: "" };
  return { ok: false, reason: "Équipe 5/5, Academy ou contrat requis." };
}

export function trainStratbookEntry(
  state: PlayerState,
  stratId: string
): { ok: boolean; next: PlayerState; reason?: string } {
  const elig = canTrainStratbook(state);
  if (!elig.ok) return { ok: false, next: state, reason: elig.reason };
  const preset = PRESET_STRATS.find((p) => p.id === stratId);
  if (!preset) return { ok: false, next: state, reason: "Strat inconnue." };
  if (state.ap < 1) return { ok: false, next: state, reason: "1 AP requis." };
  if (state.stats.energy < 10) return { ok: false, next: state, reason: "10 ⚡ requis." };

  const current = state.stratbook ?? [];
  const existing = current.find((s) => s.id === stratId);
  if (existing && existing.level >= 5) {
    return { ok: false, next: state, reason: "Strat déjà au niveau max (5/5)." };
  }
  if (!existing && current.length >= 4) {
    return { ok: false, next: state, reason: "Stratbook plein (4/4)." };
  }

  const nextStrats = existing
    ? current.map((s) => (s.id === stratId ? { ...s, level: s.level + 1 } : s))
    : [...current, { id: preset.id, name: preset.name, map: preset.map, level: 1 }];

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      pracLevel: clamp(state.pracLevel + 4, 0, 100),
      stats: { ...state.stats, energy: clamp(state.stats.energy - 10, 0, 100), sense: clamp(state.stats.sense + 1, 0, 100) },
      stratbook: nextStrats
    }
  };
}

export function setSuperDuoPartner(
  state: PlayerState,
  partnerId: string
): { ok: boolean; next: PlayerState; reason?: string } {
  const friend = (state.friendPool ?? []).find((f) => f.id === partnerId && f.added);
  const mate = state.contract?.teammates.find((m) => m.id === partnerId);
  const affinity = friend?.affinity ?? mate?.affinity ?? 0;
  if (!friend && !mate) return { ok: false, next: state, reason: "Joueur introuvable." };
  if (affinity < 70) return { ok: false, next: state, reason: "Affinité 70+ requise pour former un Super-Duo." };

  return {
    ok: true,
    next: { ...state, duoPartnerId: partnerId }
  };
}

export function signExclusiveStreamDeal(
  state: PlayerState,
  platform: "Twitch" | "Kick",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  if (state.exclusiveStreamDeal) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Contrat de stream déjà actif.",
        en: "Exclusive stream deal already active.",
        es: "Contrato de stream ya activo.",
        pt: "Contrato de stream já ativo.",
        ru: "Стрим-контракт уже активен.",
        de: "Stream-Deal bereits aktiv."
      })
    };
  }
  const minSubs = platform === "Kick" ? 3000 : 1500;
  if (state.twitchSubs < minSubs && state.fans < minSubs * 4) {
    const loc = getIntlLocale(lang);
    const sTxt = minSubs.toLocaleString(loc);
    const fTxt = (minSubs * 4).toLocaleString(loc);
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `Requiert ${sTxt} subs Twitch ou ${fTxt} fans.`,
        en: `Requires ${sTxt} Twitch subs or ${fTxt} fans.`,
        es: `Requiere ${sTxt} subs de Twitch o ${fTxt} fans.`,
        pt: `Requer ${sTxt} subs na Twitch ou ${fTxt} fãs.`,
        ru: `Нужно ${sTxt} сабов Twitch или ${fTxt} фанатов.`,
        de: `Benötigt ${sTxt} Twitch-Subs oder ${fTxt} Fans.`
      })
    };
  }
  const monthlyCash = platform === "Kick" ? 2200 : 1400;
  return {
    ok: true,
    next: {
      ...state,
      exclusiveStreamDeal: { platform, monthlyCash, monthsLeft: 6 }
    }
  };
}

export function tickExclusiveStreamDeal(state: PlayerState): { next: PlayerState; earned: number; log: string | null } {
  const deal = state.exclusiveStreamDeal;
  if (!deal) return { next: state, earned: 0, log: null };
  const nextMonths = deal.monthsLeft - 1;
  return {
    next: {
      ...state,
      money: Math.round((state.money + deal.monthlyCash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + deal.monthlyCash) * 100) / 100,
      exclusiveStreamDeal: nextMonths > 0 ? { ...deal, monthsLeft: nextMonths } : null
    },
    earned: deal.monthlyCash,
    log: `📺 Contrat exclusif ${deal.platform} : +${deal.monthlyCash} $ (${nextMonths}m restants).`
  };
}
