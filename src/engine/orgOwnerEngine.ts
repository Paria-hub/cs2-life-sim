import { pickLang } from "../i18n/uiText";
import { clamp, formatMoney, rand } from "./utils";
import type { LangCode, OrgLedgerEntry, OwnTeamState, PlayerState, RoleId } from "../types/game";

export interface ScoutCandidate {
  id: string;
  name: string;
  flag: string;
  role: RoleId;
  elo: number;
  askSalary: number;
}

const SCOUT_NAMES = [
  "k0nfigJr", "zyx", "m0rk", "neptune", "slayy", "kairo", "vortex", "jok3r", "frost", "blaze",
  "s1mpleton", "nikoV", "b1tStar", "ropzey", "flamezito", "torzsius", "spinxer", "jimpphatJr"
];
const SCOUT_FLAGS = ["🇫🇷", "🇩🇪", "🇩🇰", "🇸🇪", "🇺🇦", "🇵🇱", "🇧🇷", "🇷🇺", "🇪🇸", "🇫🇮"];
const ROLES: readonly RoleId[] = ["AWPer", "Entry", "IGL", "Lurker", "Support"];

export function canFoundEndgameOrg(state: PlayerState, lang: LangCode = "fr"): { ok: boolean; reason?: string } {
  if (state.banType || state.ended) {
    return {
      ok: false,
      reason: pickLang(lang, {
        fr: "Carrière terminée ou bannie.",
        en: "Career ended or banned.",
        es: "Carrera terminada o baneada.",
        pt: "Carreira encerrada ou banida.",
        ru: "Карьера завершена или бан.",
        de: "Karriere beendet oder gebannt."
      })
    };
  }
  if (state.ownTeam?.org) {
    return {
      ok: false,
      reason: pickLang(lang, {
        fr: "Tu possèdes déjà une structure.",
        en: "You already own an org.",
        es: "Ya posees un club.",
        pt: "Você já possui uma organização.",
        ru: "У вас уже есть организация.",
        de: "Du besitzt bereits eine Org."
      })
    };
  }
  if (state.money < 12000) {
    return {
      ok: false,
      reason: pickLang(lang, {
        fr: `${formatMoney(12000, lang)} requis pour fonder ta structure.`,
        en: `${formatMoney(12000, lang)} required to found your org.`,
        es: `${formatMoney(12000, lang)} requeridos para fundar tu club.`,
        pt: `${formatMoney(12000, lang)} necessários para fundar sua org.`,
        ru: `Требуется ${formatMoney(12000, lang)} для создания организации.`,
        de: `${formatMoney(12000, lang)} für die Org-Gründung nötig.`
      })
    };
  }
  if (state.age < 24 && !state.isCoach && state.majorsWon === 0 && state.elo < 2000) {
    return {
      ok: false,
      reason: pickLang(lang, {
        fr: "Requis : 24+ ans, ou Coach HoF, ou Major, ou 2000+ Elo.",
        en: "Required: age 24+, HoF Coach, Major win, or 2000+ Elo.",
        es: "Requerido: 24+ años, Coach HoF, Major o 2000+ Elo.",
        pt: "Requerido: 24+ anos, Coach HoF, Major ou 2000+ Elo.",
        ru: "Нужно: 24+ лет, тренер HoF, Major или 2000+ Elo.",
        de: "Erforderlich: 24+ Jahre, HoF-Coach, Major oder 2000+ Elo."
      })
    };
  }
  return { ok: true };
}

export function foundEndgameOrg(
  state: PlayerState,
  rawName: string,
  rawTag: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; reason?: string } {
  const gate = canFoundEndgameOrg(state, lang);
  if (!gate.ok) return { ok: false, next: state, reason: gate.reason };

  const name = rawName.trim().slice(0, 28) || `${state.name} Esports`;
  const tag = (rawTag.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) || "ORG");
  const initialTreasury = 12000;
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;

  const nextOwn: OwnTeamState = state.ownTeam
    ? {
        ...state.ownTeam,
        name,
        tag,
        tier: (state.ownTeam.tier === 0 ? 3 : state.ownTeam.tier) as 0 | 3 | 2 | 1,
        org: { name, treasury: initialTreasury, revenueSplit: 0.25, prestige: 20 }
      }
    : {
        name,
        tag,
        tier: 3,
        members: [],
        localLanWins: 0,
        eseaDiv: "Open",
        eseaWins: 0,
        createdAt: dateStr,
        org: { name, treasury: initialTreasury, revenueSplit: 0.25, prestige: 20 }
      };

  const entry: OrgLedgerEntry = {
    id: `org-init-${Date.now()}`,
    date: dateStr,
    label: pickLang(lang, {
      fr: `Capital initial [${tag}] ${name}`,
      en: `Initial capital [${tag}] ${name}`,
      es: `Capital inicial [${tag}] ${name}`,
      pt: `Capital inicial [${tag}] ${name}`,
      ru: `Начальный капитал [${tag}] ${name}`,
      de: `Startkapital [${tag}] ${name}`
    }),
    amount: initialTreasury,
    kind: "sponsor"
  };

  return {
    ok: true,
    next: {
      ...state,
      contract: null,
      academy: null,
      money: Math.round((state.money - initialTreasury) * 100) / 100,
      ownTeam: nextOwn,
      orgLedger: [entry, ...(state.orgLedger ?? [])].slice(0, 30)
    }
  };
}

export function generateOrgScoutPool(seedKey: string): ScoutCandidate[] {
  let h = 0;
  for (let i = 0; i < seedKey.length; i++) h = (h * 31 + seedKey.charCodeAt(i)) | 0;
  const pick = (n: number, mod: number) => Math.abs((h + n * 7919) % mod);

  return Array.from({ length: 5 }, (_, i) => {
    const elo = 1850 + pick(i + 1, 850);
    const askSalary = Math.round(450 + ((elo - 1800) / 900) * 1900);
    return {
      id: `scout_${seedKey}_${i}`,
      name: SCOUT_NAMES[pick(i + 3, SCOUT_NAMES.length)] ?? `Talent${i}`,
      flag: SCOUT_FLAGS[pick(i + 7, SCOUT_FLAGS.length)] ?? "🇪🇺",
      role: ROLES[i % ROLES.length] ?? "Entry",
      elo,
      askSalary
    };
  });
}

export function recruitOrgPlayer(
  state: PlayerState,
  candidate: ScoutCandidate,
  offerPct: 85 | 100,
  lang: LangCode = "fr"
): { ok: boolean; accepted: boolean; next: PlayerState; reason?: string } {
  const org = state.ownTeam?.org;
  if (!state.ownTeam || !org) {
    return {
      ok: false,
      accepted: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Fonde d'abord ta structure.",
        en: "Found your org first.",
        es: "Funda primero tu club.",
        pt: "Funde primeiro sua organização.",
        ru: "Сначала создайте организацию.",
        de: "Gründe zuerst deine Org."
      })
    };
  }
  if (state.ownTeam.members.length >= 5) {
    return {
      ok: false,
      accepted: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Roster complet (5/5).",
        en: "Roster full (5/5).",
        es: "Plantilla completa (5/5).",
        pt: "Elenco completo (5/5).",
        ru: "Состав полон (5/5).",
        de: "Roster voll (5/5)."
      })
    };
  }
  if (state.ownTeam.members.some((m) => m.name === candidate.name)) {
    return {
      ok: false,
      accepted: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Joueur déjà dans le roster.",
        en: "Player already on roster.",
        es: "Jugador ya en la plantilla.",
        pt: "Jogador já está no elenco.",
        ru: "Игрок уже в составе.",
        de: "Spieler bereits im Roster."
      })
    };
  }

  const signBonus = Math.round(candidate.askSalary * (offerPct / 100));
  const safeTreasury = Number.isFinite(org.treasury) ? org.treasury : 0;
  if (safeTreasury < signBonus) {
    return {
      ok: false,
      accepted: false,
      next: state,
      reason: pickLang(lang, {
        fr: `Trésorerie insuffisante (${formatMoney(signBonus, lang)}).`,
        en: `Insufficient treasury (${formatMoney(signBonus, lang)} required).`,
        es: `Caja insuficiente (${formatMoney(signBonus, lang)} requeridos).`,
        pt: `Caixa insuficiente (${formatMoney(signBonus, lang)} necessários).`,
        ru: `Недостаточно средств (нужно ${formatMoney(signBonus, lang)}).`,
        de: `Kasse zu niedrig (${formatMoney(signBonus, lang)} nötig).`
      })
    };
  }
  if (offerPct === 85 && state.negotiationResults?.[candidate.id] === "lost") {
    return {
      ok: false,
      accepted: false,
      next: state,
      reason: pickLang(lang, {
        fr: `${candidate.name} a déjà refusé ta négo (-15%).`,
        en: `${candidate.name} already rejected your -15% offer.`,
        es: `${candidate.name} ya rechazó tu oferta (-15%).`,
        pt: `${candidate.name} já recusou sua proposta (-15%).`,
        ru: `${candidate.name} уже отклонил скидку (-15%).`,
        de: `${candidate.name} hat dein -15%-Angebot bereits abgelehnt.`
      })
    };
  }

  const accepted = offerPct === 100 || Math.random() < clamp(0.45 + org.prestige * 0.005, 0.45, 0.85);
  if (!accepted) {
    return {
      ok: true,
      accepted: false,
      next: { ...state, negotiationResults: { ...(state.negotiationResults ?? {}), [candidate.id]: "lost" } },
      reason: pickLang(lang, {
        fr: `${candidate.name} a refusé la baisse de salaire.`,
        en: `${candidate.name} declined the pay cut.`,
        es: `${candidate.name} rechazó la rebaja salarial.`,
        pt: `${candidate.name} recusou a redução salarial.`,
        ru: `${candidate.name} отказался от снижения зарплаты.`,
        de: `${candidate.name} lehnte die Gehaltskürzung ab.`
      })
    };
  }

  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const ledgerEntry: OrgLedgerEntry = {
    id: `sign-${Date.now()}`,
    date: dateStr,
    label: pickLang(lang, {
      fr: `Signature ${candidate.name} (${candidate.role})`,
      en: `Signing ${candidate.name} (${candidate.role})`,
      es: `Fichaje ${candidate.name} (${candidate.role})`,
      pt: `Contratação ${candidate.name} (${candidate.role})`,
      ru: `Подписание ${candidate.name} (${candidate.role})`,
      de: `Verpflichtung ${candidate.name} (${candidate.role})`
    }),
    amount: -signBonus,
    kind: "salary"
  };

  return {
    ok: true,
    accepted: true,
    next: {
      ...state,
      ownTeam: {
        ...state.ownTeam,
        members: [
          ...state.ownTeam.members,
          { id: candidate.id, name: candidate.name, flag: candidate.flag, role: candidate.role, elo: candidate.elo }
        ],
        org: { ...org, treasury: Math.max(0, safeTreasury - signBonus) }
      },
      orgLedger: [ledgerEntry, ...(state.orgLedger ?? [])].slice(0, 30)
    }
  };
}

export function playOrgTeamMatch(
  state: PlayerState,
  isMajorRun: boolean,
  lang: LangCode = "fr"
): { ok: boolean; won: boolean; prize: number; next: PlayerState; reason?: string } {
  const own = state.ownTeam;
  const org = own?.org;
  if (!own || !org) {
    return {
      ok: false,
      won: false,
      prize: 0,
      next: state,
      reason: pickLang(lang, {
        fr: "Structure requise.",
        en: "Org required.",
        es: "Club requerido.",
        pt: "Organização necessária.",
        ru: "Нужна организация.",
        de: "Org erforderlich."
      })
    };
  }
  if (own.members.length < 3) {
    return {
      ok: false,
      won: false,
      prize: 0,
      next: state,
      reason: pickLang(lang, {
        fr: "Recrute au moins 3 joueurs.",
        en: "Recruit at least 3 players.",
        es: "Ficha al menos 3 jugadores.",
        pt: "Contrate pelo menos 3 jogadores.",
        ru: "Наберите минимум 3 игроков.",
        de: "Rekrutiere mindestens 3 Spieler."
      })
    };
  }
  if (state.ap < 1) {
    return {
      ok: false,
      won: false,
      prize: 0,
      next: state,
      reason: pickLang(lang, {
        fr: "1 AP requis.",
        en: "1 AP required.",
        es: "1 AP requerido.",
        pt: "1 AP necessário.",
        ru: "Требуется 1 AP.",
        de: "1 AP erforderlich."
      })
    };
  }
  if (isMajorRun && org.prestige < 60) {
    return {
      ok: false,
      won: false,
      prize: 0,
      next: state,
      reason: pickLang(lang, {
        fr: "60+ Prestige requis pour le circuit Major.",
        en: "60+ Prestige required for the Major circuit.",
        es: "60+ Prestigio requerido para el circuito Major.",
        pt: "60+ Prestígio necessário para o circuito Major.",
        ru: "Нужно 60+ престижа для Major-серии.",
        de: "60+ Prestige für die Major-Tour erforderlich."
      })
    };
  }

  const avgElo = own.members.reduce((s, m) => s + m.elo, 0) / own.members.length;
  const winProb = clamp(0.42 + (avgElo - 2000) / 1400 + org.prestige * 0.002 + (state.isCoach ? 0.06 : 0), 0.25, 0.82);
  const won = Math.random() < winProb;
  const basePrize = isMajorRun ? (won ? rand(18000, 45000) : rand(1500, 4000)) : won ? rand(1800, 5500) : rand(0, 400);
  const ownerCut = Math.round(basePrize * org.revenueSplit);
  const orgTreasuryGain = basePrize - ownerCut;
  const prestigeDelta = won ? (isMajorRun ? 10 : 5) : -2;
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;

  const matchLabel = isMajorRun
    ? pickLang(lang, { fr: "Circuit Major", en: "Major Circuit", es: "Circuito Major", pt: "Circuito Major", ru: "Серия Major", de: "Major-Circuit" })
    : pickLang(lang, { fr: "Tournoi Org", en: "Org Cup", es: "Torneo Club", pt: "Torneio Org", ru: "Турнир клуба", de: "Org-Turnier" });
  const nextLedger = basePrize > 0
    ? [
        {
          id: `org-match-${Date.now()}`,
          date: dateStr,
          label: `${matchLabel} (${won ? "W" : "L"})`,
          amount: orgTreasuryGain,
          kind: "prize" as const
        },
        ...(state.orgLedger ?? [])
      ].slice(0, 30)
    : state.orgLedger;

  return {
    ok: true,
    won,
    prize: basePrize,
    next: {
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money + ownerCut) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + ownerCut) * 100) / 100,
      majorsWon: isMajorRun && won ? state.majorsWon + 1 : state.majorsWon,
      ownTeam: {
        ...own,
        org: {
          ...org,
          treasury: Math.max(0, org.treasury + orgTreasuryGain),
          prestige: clamp(org.prestige + prestigeDelta, 0, 100)
        }
      },
      orgLedger: nextLedger
    }
  };
}

export function tickOrgMonthlyPayroll(
  state: PlayerState,
  lang: LangCode = "fr"
): { next: PlayerState; log: string | null } {
  const org = state.ownTeam?.org;
  if (!state.ownTeam || !org || state.ownTeam.members.length === 0) return { next: state, log: null };

  const payroll = state.ownTeam.members.reduce((sum, m) => sum + Math.round(350 + Math.max(0, m.elo - 1800) * 1.4), 0);
  const safeTreasury = Number.isFinite(org.treasury) ? org.treasury : 0;
  const nextTreasury = Math.max(0, safeTreasury - payroll);
  const dateStr = `1/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const count = state.ownTeam.members.length;
  const entry: OrgLedgerEntry = {
    id: `payroll-${state.year}-${state.month}`,
    date: dateStr,
    label: pickLang(lang, {
      fr: `Salaires roster (${count} joueurs)`,
      en: `Roster payroll (${count} players)`,
      es: `Salarios roster (${count} jugadores)`,
      pt: `Salários elenco (${count} jogadores)`,
      ru: `Зарплаты состава (${count} игр.)`,
      de: `Roster-Gehälter (${count} Spieler)`
    }),
    amount: -payroll,
    kind: "salary"
  };

  return {
    next: {
      ...state,
      ownTeam: {
        ...state.ownTeam,
        org: { ...org, treasury: nextTreasury }
      },
      orgLedger: [entry, ...(state.orgLedger ?? [])].slice(0, 30)
    },
    log: pickLang(lang, {
      fr: `🏢 Salaires Structure [${state.ownTeam.tag}] : -${formatMoney(payroll, lang)} (Trésorerie : ${formatMoney(nextTreasury, lang)}).`,
      en: `🏢 Org Payroll [${state.ownTeam.tag}]: -${formatMoney(payroll, lang)} (Treasury: ${formatMoney(nextTreasury, lang)}).`,
      es: `🏢 Nómina Club [${state.ownTeam.tag}]: -${formatMoney(payroll, lang)} (Caja: ${formatMoney(nextTreasury, lang)}).`,
      pt: `🏢 Folha Org [${state.ownTeam.tag}]: -${formatMoney(payroll, lang)} (Caixa: ${formatMoney(nextTreasury, lang)}).`,
      ru: `🏢 Зарплаты [${state.ownTeam.tag}]: -${formatMoney(payroll, lang)} (Казна: ${formatMoney(nextTreasury, lang)}).`,
      de: `🏢 Org-Gehälter [${state.ownTeam.tag}]: -${formatMoney(payroll, lang)} (Kasse: ${formatMoney(nextTreasury, lang)}).`
    })
  };
}
