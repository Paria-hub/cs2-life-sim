import { getEraTeams, isRealHltvPro, PRO_PLAYERS } from "../data/gameData";
import { getTeamRosterForYear } from "../data/rostersByEra";
import { getPlayerSnapshotForYear, resolvePlayerEraState } from "../data/teamHistory";
import { pickLang } from "../i18n/uiText";
import { stepSeededRng, randIntWithRng } from "./seedRngEngine";
import { clamp, formatMoney, getCareerRating } from "./utils";
import type { LangCode, PlayerState } from "../types/game";

// ── LOT CZ — Signature Merch Drop & Contract Extra Clauses ───────────────────
function getSignatureLabel(kind: "mousepad" | "jersey" | "mouse", lang: LangCode = "fr"): string {
  switch (kind) {
    case "mousepad":
      return pickLang(lang, {
        fr: "Tapis Signature XL",
        en: "Signature XL Mousepad",
        es: "Alfombrilla Signature XL",
        pt: "Mousepad Signature XL",
        ru: "Коврик Signature XL",
        de: "Signature-XL-Mauspad"
      });
    case "jersey":
      return pickLang(lang, {
        fr: "Maillot Édition Collector",
        en: "Collector Edition Jersey",
        es: "Camiseta Edición Coleccionista",
        pt: "Camisa Edição Colecionador",
        ru: "Коллекционное джерси",
        de: "Collector-Edition-Trikot"
      });
    case "mouse":
      return pickLang(lang, {
        fr: "Souris Wireless Édition Pro",
        en: "Pro Edition Wireless Mouse",
        es: "Ratón Wireless Edición Pro",
        pt: "Mouse Wireless Edição Pro",
        ru: "Беспроводная мышь Pro",
        de: "Pro-Edition-Wireless-Maus"
      });
  }
}

export function launchSignatureDrop(
  state: PlayerState,
  kind: "mousepad" | "jersey" | "mouse",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.contract || state.contract.tier > 2) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Contrat Pro Tier 1 ou Tier 2 requis.",
        en: "Tier 1 or Tier 2 pro contract required.",
        es: "Contrato pro Tier 1 o Tier 2 requerido.",
        pt: "Contrato pro Tier 1 ou Tier 2 necessário.",
        ru: "Требуется про-контракт Tier 1 или Tier 2.",
        de: "Tier-1- oder Tier-2-Profivertrag nötig."
      })
    };
  }
  if (state.fans < 15000) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "15 000+ fans requis pour lancer un drop Signature.",
        en: "15,000+ fans required to launch a Signature drop.",
        es: "15.000+ fans requeridos para lanzar un drop Signature.",
        pt: "15.000+ fãs necessários para lançar um drop Signature.",
        ru: "Нужно 15 000+ фанатов для Signature-дропа.",
        de: "15.000+ Fans für einen Signature-Drop nötig."
      })
    };
  }
  if (state.signatureDrop?.kind === kind) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Tu commercialises déjà ce drop Signature.",
        en: "You already sell this Signature drop.",
        es: "Ya vendes este drop Signature.",
        pt: "Você já vende este drop Signature.",
        ru: "Этот Signature-дроп уже в продаже.",
        de: "Du verkaufst diesen Signature-Drop bereits."
      })
    };
  }
  if (state.signatureDrop && state.signatureDrop.launchYear === state.year) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Un seul lancement / changement Signature par saison.",
        en: "Only one Signature launch or change per season.",
        es: "Solo un lanzamiento o cambio Signature por temporada.",
        pt: "Apenas um lançamento ou troca Signature por temporada.",
        ru: "Только один запуск / смена Signature за сезон.",
        de: "Nur ein Signature-Start/-Wechsel pro Saison."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "1 AP requis pour lancer un drop Signature.",
        en: "1 AP required to launch a Signature drop.",
        es: "1 AP requerido para lanzar un drop Signature.",
        pt: "1 AP necessário para lançar um drop Signature.",
        ru: "Требуется 1 AP для Signature-дропа.",
        de: "1 AP für einen Signature-Drop nötig."
      })
    };
  }
  const setupCost = state.contract.tier === 1 ? 250 : 800;
  if (state.money < setupCost) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `${formatMoney(setupCost, lang)} requis pour lancer la série.`,
        en: `${formatMoney(setupCost, lang)} required to launch the line.`,
        es: `${formatMoney(setupCost, lang)} requeridos para lanzar la serie.`,
        pt: `${formatMoney(setupCost, lang)} necessários para lançar a linha.`,
        ru: `Требуется ${formatMoney(setupCost, lang)} для запуска серии.`,
        de: `${formatMoney(setupCost, lang)} für den Serienstart nötig.`
      })
    };
  }
  const isFirstEver = !state.signatureDrop;
  const baseMonthlyPay = clamp(Math.round(state.fans / 85), 180, 2400);
  const itemName = `${state.name} × ${getSignatureLabel(kind, lang)}`;

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money - setupCost) * 100) / 100,
      fans: state.fans + (isFirstEver ? 1200 : 0),
      signatureDrop: {
        itemName,
        kind,
        launchYear: state.year,
        launchMonth: state.month,
        baseMonthlyPay
      },
      stats: { ...state.stats, rep: clamp(state.stats.rep + (isFirstEver ? 3 : 0), 0, 100) }
    },
    msg: pickLang(lang, {
      fr: `🛍️ Drop Signature lancé : ${itemName} (+${formatMoney(baseMonthlyPay, lang)}/mois de royalties) !`,
      en: `🛍️ Signature drop launched: ${itemName} (+${formatMoney(baseMonthlyPay, lang)}/mo royalties)!`,
      es: `🛍️ Drop Signature lanzado: ${itemName} (+${formatMoney(baseMonthlyPay, lang)}/mes regalías)!`,
      pt: `🛍️ Drop Signature lançado: ${itemName} (+${formatMoney(baseMonthlyPay, lang)}/mês royalties)!`,
      ru: `🛍️ Signature-дроп запущен: ${itemName} (+${formatMoney(baseMonthlyPay, lang)}/мес.)!`,
      de: `🛍️ Signature-Drop gestartet: ${itemName} (+${formatMoney(baseMonthlyPay, lang)}/Mon. Tantiemen)!`
    })
  };
}

export function tickSignatureDropMonthly(
  state: PlayerState,
  lang: LangCode = "fr"
): { next: PlayerState; earned: number; log?: string } {
  if (!state.signatureDrop) return { next: state, earned: 0 };
  const dynamicRoyalty = clamp(
    Math.round((state.fans / 85) * (state.contract?.tier === 1 ? 1.15 : 1.0)),
    state.signatureDrop.baseMonthlyPay,
    3200
  );
  return {
    next: {
      ...state,
      money: Math.round((state.money + dynamicRoyalty) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + dynamicRoyalty) * 100) / 100,
      signatureDrop: { ...state.signatureDrop, baseMonthlyPay: dynamicRoyalty }
    },
    earned: dynamicRoyalty,
    log: pickLang(lang, {
      fr: `🛍️ Royalties ${state.signatureDrop.itemName} : +${formatMoney(dynamicRoyalty, lang)}`,
      en: `🛍️ Royalties ${state.signatureDrop.itemName}: +${formatMoney(dynamicRoyalty, lang)}`,
      es: `🛍️ Regalías ${state.signatureDrop.itemName}: +${formatMoney(dynamicRoyalty, lang)}`,
      pt: `🛍️ Royalties ${state.signatureDrop.itemName}: +${formatMoney(dynamicRoyalty, lang)}`,
      ru: `🛍️ Роялти ${state.signatureDrop.itemName}: +${formatMoney(dynamicRoyalty, lang)}`,
      de: `🛍️ Tantiemen ${state.signatureDrop.itemName}: +${formatMoney(dynamicRoyalty, lang)}`
    })
  };
}

export function triggerSignatureTitleSpike(state: PlayerState, eventName: string): { next: PlayerState; bonus: number } {
  if (!state.signatureDrop) return { next: state, bonus: 0 };
  const bonus = Math.round(state.signatureDrop.baseMonthlyPay * 0.65);
  return {
    next: {
      ...state,
      money: Math.round((state.money + bonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + bonus) * 100) / 100,
      signatureDrop: { ...state.signatureDrop, lastSpikeEvent: eventName }
    },
    bonus
  };
}

export function negotiateContractExtraClause(
  state: PlayerState,
  clause: "mvp_bonus" | "anti_poach",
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
        ru: "Требуется активный про-контракт.",
        de: "Aktiver Profivertrag erforderlich."
      })
    };
  }
  if (c.benched) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Impossible de renégocier depuis le banc.",
        en: "Cannot renegotiate while benched.",
        es: "No puedes renegociar desde el banquillo.",
        pt: "Não é possível renegociar no banco.",
        ru: "Нельзя переговаривать со скамейки.",
        de: "Neuverhandlung auf der Bank nicht möglich."
      })
    };
  }
  if (clause === "mvp_bonus" && c.mvpBonus) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Clause Prime MVP déjà signée.",
        en: "MVP Bonus clause already signed.",
        es: "Cláusula Bono MVP ya firmada.",
        pt: "Cláusula Bônus MVP já assinada.",
        ru: "Бонус за MVP уже подписан.",
        de: "MVP-Bonusklausel bereits unterschrieben."
      })
    };
  }
  if (clause === "anti_poach" && c.antiPoach) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Clause Anti-Poach déjà signée.",
        en: "Anti-Poach clause already signed.",
        es: "Cláusula Anti-Poach ya firmada.",
        pt: "Cláusula Anti-Poach já assinada.",
        ru: "Пункт Anti-Poach уже подписан.",
        de: "Anti-Poach-Klausel bereits unterschrieben."
      })
    };
  }
  if (state.stats.rep < 35 && getCareerRating(state) < 1.06) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "35+ Rép ou 1.06+ Rating requis pour cette clause.",
        en: "35+ Rep or 1.06+ Rating required for this clause.",
        es: "35+ Rep o 1.06+ Rating requeridos para esta cláusula.",
        pt: "35+ Rep ou 1.06+ Rating necessários para esta cláusula.",
        ru: "Нужно 35+ реп. или 1.06+ Rating для этого пункта.",
        de: "35+ Ruf oder 1.06+ Rating für diese Klausel nötig."
      })
    };
  }

  if (clause === "mvp_bonus") {
    const mvpBonus = c.tier === 1 ? 1200 : c.tier === 2 ? 700 : 400;
    return {
      ok: true,
      next: { ...state, contract: { ...c, mvpBonus, trust: clamp(c.trust + 2, 0, 100) } },
      msg: pickLang(lang, {
        fr: `⭐ Clause Prime MVP signée : +${formatMoney(mvpBonus, lang)} par médaille MVP !`,
        en: `⭐ MVP Bonus clause signed: +${formatMoney(mvpBonus, lang)} per MVP medal!`,
        es: `⭐ ¡Cláusula Bono MVP firmada: +${formatMoney(mvpBonus, lang)} por medalla MVP!`,
        pt: `⭐ Cláusula Bônus MVP assinada: +${formatMoney(mvpBonus, lang)} por medalha MVP!`,
        ru: `⭐ Бонус за MVP подписан: +${formatMoney(mvpBonus, lang)} за медаль MVP!`,
        de: `⭐ MVP-Bonus unterschrieben: +${formatMoney(mvpBonus, lang)} pro MVP-Medaille!`
      })
    };
  }
  const bumpedSalary = Math.round(c.salary * 1.08);
  return {
    ok: true,
    next: {
      ...state,
      contract: {
        ...c,
        antiPoach: true,
        salary: bumpedSalary,
        buyoutClause: Math.round((c.buyoutClause ?? c.salary * 6) * 1.35)
      }
    },
    msg: pickLang(lang, {
      fr: `🛡️ Clause Anti-Poach signée : salaire porté à ${formatMoney(bumpedSalary, lang)}/mois !`,
      en: `🛡️ Anti-Poach clause signed: salary raised to ${formatMoney(bumpedSalary, lang)}/mo!`,
      es: `🛡️ ¡Cláusula Anti-Poach firmada: salario a ${formatMoney(bumpedSalary, lang)}/mes!`,
      pt: `🛡️ Cláusula Anti-Poach assinada: salário para ${formatMoney(bumpedSalary, lang)}/mês!`,
      ru: `🛡️ Anti-Poach подписан: зарплата повышена до ${formatMoney(bumpedSalary, lang)}/мес.!`,
      de: `🛡️ Anti-Poach unterschrieben: Gehalt auf ${formatMoney(bumpedSalary, lang)}/Mon. erhöht!`
    })
  };
}

// ── LOT DB — Detailed Era-Bounded HLTV Top 20 Players of the Year ────────────
export interface HltvTop20Entry {
  rank: number;
  name: string;
  team: string;
  flag: string;
  rating: number;
  mvps: number;
  evps: number;
  bigEvents: number;
  isPlayer: boolean;
}

export function buildHltvYearTop20(
  state: PlayerState,
  targetYear = state.year,
  lang: LangCode = "fr"
): { year: number; entries: HltvTop20Entry[]; playerRank: number | null; deltaToTop1: number } {
  const alt = (state.startYear ?? state.year) < 2027;
  const eraTeams = getEraTeams(targetYear);
  const eraTeamNames = new Set(eraTeams.map((t) => t.name));
  const seenNames = new Set<string>([state.name.toLowerCase()]);
  const rows: Omit<HltvTop20Entry, "rank">[] = [];

  const rosterTeamByPlayer = new Map<string, string>();
  const rosterRatingByPlayer = new Map<string, number>();
  const rosterFill: Array<{ name: string; flag: string; team: string; rating: number }> = [];
  for (const t of eraTeams) {
    const roster = getTeamRosterForYear(t.name, targetYear);
    if (!roster) continue;
    for (const member of roster) {
      const k = member.name.toLowerCase();
      if (!rosterTeamByPlayer.has(k)) {
        rosterTeamByPlayer.set(k, t.name);
        rosterRatingByPlayer.set(k, member.rating);
      }
      rosterFill.push({ name: member.name, flag: member.flag, team: t.name, rating: member.rating });
    }
  }

  const proSceneLabel = pickLang(lang, {
    fr: "Scène Pro",
    en: "Pro Scene",
    es: "Escena Pro",
    pt: "Cena Pro",
    ru: "Про-сцена",
    de: "Pro-Szene"
  });

  for (const pro of PRO_PLAYERS) {
    if (!isRealHltvPro(pro)) continue;
    if (targetYear < pro.eraStart || targetYear > pro.eraEnd) continue;
    const resolved = resolvePlayerEraState(pro.name, pro.team, targetYear, alt);
    if (resolved.retired) continue;
    const snap = getPlayerSnapshotForYear(pro.name, targetYear, alt);
    const t20 = snap.top20.find((t) => t.year === targetYear);
    const rosterR = rosterRatingByPlayer.get(pro.name.toLowerCase());
    const baseEraR = rosterR !== undefined ? rosterR : pro.baseRating;
    const eraRating = Number(
      clamp(baseEraR + (t20 ? (21 - t20.rank) * 0.004 : -0.02), 0.94, 1.42).toFixed(2)
    );
    const mvpsYear =
      snap.majors.filter((m) => m.year === targetYear && m.mvp).length +
      snap.bigEvents.filter((e) => e.year === targetYear && e.mvp).length;
    const safeTeam = eraTeamNames.has(resolved.displayTeam)
      ? resolved.displayTeam
      : (rosterTeamByPlayer.get(pro.name.toLowerCase()) ?? proSceneLabel);
    seenNames.add(pro.name.toLowerCase());
    rows.push({
      name: pro.name,
      team: safeTeam,
      flag: pro.flag,
      rating: eraRating,
      mvps: mvpsYear,
      evps: mvpsYear > 0 ? mvpsYear + 2 : Math.max(0, Math.round((eraRating - 1.05) * 14)),
      bigEvents: clamp(Math.round(8 + (eraRating - 1.0) * 15), 5, 16),
      isPlayer: false
    });
  }

  for (const member of rosterFill.sort((a, b) => b.rating - a.rating)) {
    if (rows.length >= 24) break;
    const key = member.name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    const eraR = Number(clamp(member.rating, 0.95, 1.3).toFixed(2));
    rows.push({
      name: member.name,
      team: member.team,
      flag: member.flag,
      rating: eraR,
      mvps: eraR >= 1.2 ? 1 : 0,
      evps: Math.max(0, Math.round((eraR - 1.02) * 12)),
      bigEvents: clamp(Math.round(8 + (eraR - 1.0) * 14), 5, 15),
      isPlayer: false
    });
  }

  for (const ng of state.newgenPool ?? []) {
    if (targetYear >= 2027 && !seenNames.has(ng.name.toLowerCase())) {
      seenNames.add(ng.name.toLowerCase());
      const ngR = Number(clamp(1.0 + (ng.potential - 75) * 0.009, 0.96, 1.24).toFixed(2));
      rows.push({
        name: ng.name,
        team: `Academy (${ng.region})`,
        flag: ng.flag,
        rating: ngR,
        mvps: ngR >= 1.18 ? 1 : 0,
        evps: Math.max(1, Math.round((ngR - 1.0) * 10)),
        bigEvents: 8,
        isPlayer: false
      });
    }
  }

  const playerR = Number(getCareerRating(state).toFixed(2));
  const playerTeam = state.contract?.teamName ?? state.ownTeam?.name ?? state.academy?.parentTeam ?? "Free Agent";
  const hasProStatus =
    Boolean(state.contract && !state.contract.benched) ||
    state.lansPlayed >= 3 ||
    state.sTierWins > 0 ||
    state.majorsWon > 0;
  const isTop20Eligible = hasProStatus && state.matchesPlayed >= 5 && targetYear === state.year;

  if (isTop20Eligible) {
    rows.push({
      name: state.name,
      team: playerTeam,
      flag: state.originFlag,
      rating: playerR,
      mvps: state.mvps,
      evps: Math.max(state.mvps, Math.round(state.sTierWins * 1.5)),
      bigEvents: state.lansPlayed + state.sTierWins + state.majorsWon,
      isPlayer: true
    });
  }

  const sorted = rows
    .sort(
      (a, b) =>
        b.rating - a.rating ||
        b.mvps - a.mvps ||
        b.bigEvents - a.bigEvents ||
        b.evps - a.evps
    )
    .slice(0, 20)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  const playerEntry = sorted.find((e) => e.isPlayer);
  const top1Rating = sorted[0]?.rating ?? playerR;
  return {
    year: targetYear,
    entries: sorted,
    playerRank: playerEntry ? playerEntry.rank : null,
    deltaToTop1: Number((playerR - top1Rating).toFixed(2))
  };
}

// ── LOT DE — Player Autograph Stickers, Playoffs Souvenir Packages & Coin ─────
const PLAYOFF_SOUVENIRS: Record<string, string> = {
  Mirage: "Souvenir AWP | Desert Hydra",
  Dust2: "Souvenir AK-47 | Gold Arabesque",
  Inferno: "Souvenir SG 553 | Integrale",
  Overpass: "Souvenir M4A1-S | Master Piece",
  Nuke: "Souvenir M4A1-S | Control Panel",
  Ancient: "Souvenir AK-47 | Panthera Onca",
  Anubis: "Souvenir M4A4 | Eye of Horus",
  Cache: "Souvenir Galil AR | Cerberus",
  Vertigo: "Souvenir M4A1-S | Imminent Danger",
  Train: "Souvenir M4A4 | Coalition",
  Cobblestone: "Souvenir AWP | Dragon Lore"
};

export function mintPlayerAutograph(
  state: PlayerState,
  majorName: string,
  customRng?: () => number,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 17 + (state.playerAutographs?.length ?? 0));
  const existing = state.playerAutographs ?? [];
  if (existing.some((a) => a.year === state.year && a.majorName === majorName)) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Autographe déjà gravé pour ${majorName}.`,
        en: `Autograph already minted for ${majorName}.`,
        es: `Autógrafo ya grabado para ${majorName}.`,
        pt: `Autógrafo já gravado para ${majorName}.`,
        ru: `Автограф для ${majorName} уже выпущен.`,
        de: `Autogramm für ${majorName} bereits geprägt.`
      })
    };
  }
  const roll = rng();
  const rarity: "Paper" | "Holo" | "Gold" = roll < 0.14 ? "Gold" : roll < 0.45 ? "Holo" : "Paper";
  const value = rarity === "Gold" ? 185 : rarity === "Holo" ? 48 : 8;
  const entry = { id: `auto-${state.year}-${existing.length}`, majorName, year: state.year, rarity, value };

  return {
    ok: true,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      souvenirTokens: (state.souvenirTokens ?? 0) + 1,
      playerAutographs: [entry, ...existing].slice(0, 24),
      fans: state.fans + (rarity === "Gold" ? 1400 : 500)
    },
    msg: pickLang(lang, {
      fr: `✍️ Sticker Autographe "${state.originFlag} ${state.name}" (${rarity} • ${formatMoney(value, lang)}) + 1 Jeton Souvenir débloqué !`,
      en: `✍️ Autograph Sticker "${state.originFlag} ${state.name}" (${rarity} • ${formatMoney(value, lang)}) + 1 Souvenir Token unlocked!`,
      es: `✍️ Sticker Autógrafo "${state.originFlag} ${state.name}" (${rarity} • ${formatMoney(value, lang)}) + 1 Ficha Souvenir!`,
      pt: `✍️ Adesivo Autógrafo "${state.originFlag} ${state.name}" (${rarity} • ${formatMoney(value, lang)}) + 1 Token Souvenir!`,
      ru: `✍️ Автограф "${state.originFlag} ${state.name}" (${rarity} • ${formatMoney(value, lang)}) + 1 жетон Souvenir!`,
      de: `✍️ Autogramm-Sticker "${state.originFlag} ${state.name}" (${rarity} • ${formatMoney(value, lang)}) + 1 Souvenir-Token!`
    })
  };
}

export function openPlayoffSouvenirDrop(
  state: PlayerState,
  mapName: string,
  customRng?: () => number,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const tokens = state.souvenirTokens ?? 0;
  const useToken = tokens >= 1;
  const price = 45;
  if (!useToken && state.money < price) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `1 Jeton Souvenir ou ${formatMoney(price, lang)} requis.`,
        en: `1 Souvenir Token or ${formatMoney(price, lang)} required.`,
        es: `1 Ficha Souvenir o ${formatMoney(price, lang)} requeridos.`,
        pt: `1 Token Souvenir ou ${formatMoney(price, lang)} necessários.`,
        ru: `Нужен 1 жетон Souvenir или ${formatMoney(price, lang)}.`,
        de: `1 Souvenir-Token oder ${formatMoney(price, lang)} nötig.`
      })
    };
  }
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.skins.length * 13);
  const float = Number((0.02 + rng() * 0.44).toFixed(4));
  const wear = float < 0.07 ? "FN" : float < 0.15 ? "MW" : float < 0.38 ? "FT" : "WW";
  const baseName = PLAYOFF_SOUVENIRS[mapName] ?? "Souvenir AWP | Desert Hydra";
  const roll = rng();
  // Negative EV on $45 cash opens (~$15.58 EV) to prevent infinite money exploit; Tokens keep celebratory odds
  const rarity: "gold" | "red" | "purple" | "blue" = useToken
    ? (roll < 0.05 ? "gold" : roll < 0.2 ? "red" : roll < 0.55 ? "purple" : "blue")
    : (roll < 0.01 ? "gold" : roll < 0.05 ? "red" : roll < 0.25 ? "purple" : "blue");
  const value = useToken
    ? (rarity === "gold" ? 650 : rarity === "red" ? 140 : rarity === "purple" ? 26 : 8)
    : (rarity === "gold" ? 420 : rarity === "red" ? 110 : rarity === "purple" ? 18 : 4.5);
  const skin = {
    id: `souv-${Date.now()}-${randIntWithRng(rng, 100, 999)}`,
    name: `${baseName} [${mapName}]`,
    rarity,
    value,
    float,
    wear: wear as "FN" | "MW" | "FT" | "WW",
    statTrak: false,
    kills: 0
  };
  return {
    ok: true,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      souvenirTokens: useToken ? tokens - 1 : tokens,
      money: useToken ? state.money : Math.round((state.money - price) * 100) / 100,
      skins: [skin, ...state.skins].slice(0, 60)
    },
    msg: pickLang(lang, {
      fr: `📦 Souvenir Playoffs (${mapName}) : ${skin.name} (${wear}, ${formatMoney(value, lang)}) !`,
      en: `📦 Playoff Souvenir (${mapName}): ${skin.name} (${wear}, ${formatMoney(value, lang)})!`,
      es: `📦 Souvenir de Playoffs (${mapName}): ${skin.name} (${wear}, ${formatMoney(value, lang)})!`,
      pt: `📦 Souvenir dos Playoffs (${mapName}): ${skin.name} (${wear}, ${formatMoney(value, lang)})!`,
      ru: `📦 Сувенир плей-офф (${mapName}): ${skin.name} (${wear}, ${formatMoney(value, lang)})!`,
      de: `📦 Playoff-Souvenir (${mapName}): ${skin.name} (${wear}, ${formatMoney(value, lang)})!`
    })
  };
}

export function getMajorCoinTierLabel(
  tier: "Bronze" | "Argent" | "Or" | "Diamant",
  lang: LangCode = "fr"
): string {
  switch (tier) {
    case "Diamant":
      return pickLang(lang, { fr: "Diamant", en: "Diamond", es: "Diamante", pt: "Diamante", ru: "Алмаз", de: "Diamant" });
    case "Or":
      return pickLang(lang, { fr: "Or", en: "Gold", es: "Oro", pt: "Ouro", ru: "Золото", de: "Gold" });
    case "Argent":
      return pickLang(lang, { fr: "Argent", en: "Silver", es: "Plata", pt: "Prata", ru: "Серебро", de: "Silber" });
    default:
      return pickLang(lang, { fr: "Bronze", en: "Bronze", es: "Bronce", pt: "Bronze", ru: "Бронза", de: "Bronze" });
  }
}

export function getMajorCoinProgress(
  state: PlayerState,
  lang: LangCode = "fr"
): {
  tier: "Bronze" | "Argent" | "Or" | "Diamant";
  tierLabel: string;
  score: number;
  maxScore: number;
  pct: number;
  nextHint: string;
} {
  const medalPts = (state.pickemMedals ?? []).length * 2;
  const playoffPts = state.activeMajorBracket?.champion ? 4 : state.activeMajorBracket?.stage && state.activeMajorBracket.stage !== "swiss" ? 2 : 0;
  const majorPts = state.majorsWon * 3;
  const score = clamp(medalPts + playoffPts + majorPts, 0, 12);
  const rawTier = score >= 10 ? "Diamant" : score >= 6 ? "Or" : score >= 3 ? "Argent" : "Bronze";
  const tier = state.year <= 2018 && rawTier === "Diamant" ? "Or" : rawTier;
  const nextHint =
    tier === "Diamant"
      ? pickLang(lang, {
          fr: "Coin Diamant Max débloqué !",
          en: "Max Diamond Coin unlocked!",
          es: "¡Moneda Diamante Máx desbloqueada!",
          pt: "Moeda Diamante Máx desbloqueada!",
          ru: "Максимальная алмазная монета открыта!",
          de: "Max. Diamant-Coin freigeschaltet!"
        })
      : tier === "Or"
        ? pickLang(lang, {
            fr: "Encore 1 Major ou Pick'Em Or+ pour le Diamant",
            en: "1 more Major or Gold+ Pick'Em for Diamond",
            es: "1 Major o Pick'Em Oro+ más para Diamante",
            pt: "Mais 1 Major ou Pick'Em Ouro+ para Diamante",
            ru: "Ещё 1 Major или Gold+ Pick'Em до Алмаза",
            de: "Noch 1 Major oder Gold+-Pick'Em für Diamant"
          })
        : tier === "Argent"
          ? pickLang(lang, {
              fr: "Atteins les Playoffs Major / Pick'Em pour passer Or",
              en: "Reach Major Playoffs / Pick'Em for Gold",
              es: "Llega a Playoffs de Major / Pick'Em para Oro",
              pt: "Chegue aos Playoffs de Major / Pick'Em para Ouro",
              ru: "Выйди в плей-офф Major / Pick'Em для Золота",
              de: "Erreiche Major-Playoffs / Pick'Em für Gold"
            })
          : pickLang(lang, {
              fr: "Participe à un Pick'Em ou Major Bracket pour monter Argent",
              en: "Play a Pick'Em or Major Bracket to reach Silver",
              es: "Juega un Pick'Em o Major Bracket para Plata",
              pt: "Jogue um Pick'Em ou Major Bracket para Prata",
              ru: "Сыграй Pick'Em или Major Bracket для Серебра",
              de: "Spiele ein Pick'Em oder Major-Bracket für Silber"
            });
  return { tier, tierLabel: getMajorCoinTierLabel(tier, lang), score, maxScore: 12, pct: Math.round((score / 12) * 100), nextHint };
}
