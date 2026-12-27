import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { getMajorRosterLockStatus } from "./grandSlamAndCareerProEngine";
import { formatMoney } from "./utils";

export type InboxCategory = "all" | "analyst" | "mercato" | "tournaments" | "media";

export interface InboxMessage {
  id: string;
  category: Exclude<InboxCategory, "all">;
  sender: string;
  title: string;
  body: string;
  urgent?: boolean;
  targetTab?: "contracts" | "comps" | "hltv" | "social" | "faceit";
}

export function buildUnifiedInbox(state: PlayerState, lang: LangCode = "fr"): InboxMessage[] {
  const items: InboxMessage[] = [];
  const safeYear = Number.isFinite(state.year) ? Math.round(state.year) : 2026;
  const safeMonth = Number.isFinite(state.month) ? Math.max(0, Math.min(11, Math.round(state.month))) : 0;
  const monthKey = `${safeYear}-${String(safeMonth + 1).padStart(2, "0")}`;

  // 1. Mercato urgent items
  if (state.pendingMercatoProposal) {
    const p = state.pendingMercatoProposal;
    items.push({
      id: `prop-${p.id}`,
      category: "mercato",
      sender: p.initiatorTeam,
      urgent: true,
      targetTab: "contracts",
      title: pickLang(lang, {
        fr: `Offre mercato : ${p.giveToPlayerName}`,
        en: `Transfer offer: ${p.giveToPlayerName}`,
        es: `Oferta mercado: ${p.giveToPlayerName}`,
        pt: `Oferta mercado: ${p.giveToPlayerName}`,
        ru: `Трансферное предложение: ${p.giveToPlayerName}`,
        de: `Transfer-Angebot: ${p.giveToPlayerName}`
      }),
      body: p.summary
    });
  }

  if (state.pendingBiddingWar) {
    const w = state.pendingBiddingWar;
    items.push({
      id: `war-${monthKey}-${w.targetName}`,
      category: "mercato",
      sender: w.rivalTeam,
      urgent: true,
      targetTab: "contracts",
      title: pickLang(lang, {
        fr: `Surenchère sur ${w.targetName}`,
        en: `Bidding war for ${w.targetName}`,
        es: `Puja por ${w.targetName}`,
        pt: `Leilão por ${w.targetName}`,
        ru: `Торги за ${w.targetName}`,
        de: `Bietergefecht um ${w.targetName}`
      }),
      body: `${formatMoney(w.matchCash, lang)}`
    });
  }

  if (state.pendingMercatoDrama) {
    items.push({
      id: `drama-${monthKey}-${state.pendingMercatoDrama.kind}`,
      category: "mercato",
      sender: pickLang(lang, { fr: "Direction", en: "Management", es: "Directiva", pt: "Diretoria", ru: "Руководство", de: "Management" }),
      urgent: true,
      targetTab: "contracts",
      title: state.pendingMercatoDrama.title,
      body: state.pendingMercatoDrama.detail
    });
  }

  if (state.pendingTryout) {
    items.push({
      id: `tryout-${state.pendingTryout.teamName}-${monthKey}`,
      category: "mercato",
      sender: state.pendingTryout.teamName,
      urgent: true,
      targetTab: "contracts",
      title: pickLang(lang, {
        fr: `Tryout actif chez ${state.pendingTryout.teamName}`,
        en: `Active tryout with ${state.pendingTryout.teamName}`,
        es: `Prueba activa en ${state.pendingTryout.teamName}`,
        pt: `Teste ativo na ${state.pendingTryout.teamName}`,
        ru: `Трайаут в ${state.pendingTryout.teamName}`,
        de: `Aktives Trial bei ${state.pendingTryout.teamName}`
      }),
      body: `${Number.isFinite(state.pendingTryout.matchesPlayed) ? state.pendingTryout.matchesPlayed : 0}M • ${Number.isFinite(state.pendingTryout.wins) ? state.pendingTryout.wins : 0}W`
    });
  }

  // 2. Tournaments & Roster Lock
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (lock.locked) {
    const mj = lock.upcomingMajorName ?? "Major";
    items.push({
      id: `lock-${monthKey}`,
      category: "tournaments",
      sender: "Valve",
      urgent: false,
      targetTab: "comps",
      title: pickLang(lang, {
        fr: `Roster Lock actif (${mj})`,
        en: `Roster Lock active (${mj})`,
        es: `Roster Lock activo (${mj})`,
        pt: `Roster Lock ativo (${mj})`,
        ru: `Действует Roster Lock (${mj})`,
        de: `Roster Lock aktiv (${mj})`
      }),
      body: pickLang(lang, {
        fr: "Les transferts directs sont suspendus jusqu'après le Major.",
        en: "Direct roster moves are frozen until after the Major.",
        es: "Los cambios directos están bloqueados hasta después del Major.",
        pt: "Mudanças diretas bloqueadas até depois do Major.",
        ru: "Прямые трансферы заморожены до окончания Major.",
        de: "Direkte Roster-Wechsel sind bis nach dem Major gesperrt."
      })
    });
  }

  if (state.activeMajorBracket) {
    items.push({
      id: `major-${monthKey}-${state.activeMajorBracket.stage}`,
      category: "tournaments",
      sender: "HLTV Events",
      urgent: true,
      targetTab: "comps",
      title: pickLang(lang, {
        fr: `Major en cours (${state.activeMajorBracket.stage.toUpperCase()})`,
        en: `Live Major (${state.activeMajorBracket.stage.toUpperCase()})`,
        es: `Major en curso (${state.activeMajorBracket.stage.toUpperCase()})`,
        pt: `Major ao vivo (${state.activeMajorBracket.stage.toUpperCase()})`,
        ru: `Идёт Major (${state.activeMajorBracket.stage.toUpperCase()})`,
        de: `Laufendes Major (${state.activeMajorBracket.stage.toUpperCase()})`
      }),
      body: pickLang(lang, {
        fr: "Joue ton prochain match dans l'onglet LAN / Tournois.",
        en: "Play your next bracket match in the LAN / Tournaments tab.",
        es: "Juega tu próximo partido en la pestaña LAN / Torneos.",
        pt: "Jogue sua próxima partida na aba LAN / Torneios.",
        ru: "Сыграй следующий матч во вкладке LAN / Турниры.",
        de: "Spiele dein nächstes Match im Tab LAN / Turniere."
      })
    });
  }

  // 3. Analyst pre-match brief
  const prac = Number.isFinite(state.pracLevel) ? Math.round(state.pracLevel) : 0;
  const energy = Number.isFinite(state.stats?.energy) ? Math.round(state.stats.energy) : 0;
  const elo = Number.isFinite(state.elo) ? Math.round(state.elo) : 0;
  items.push({
    id: `analyst-${monthKey}`,
    category: "analyst",
    sender: pickLang(lang, { fr: "Analyste", en: "Analyst", es: "Analista", pt: "Analista", ru: "Аналитик", de: "Analyst" }),
    targetTab: "faceit",
    title: pickLang(lang, {
      fr: `Brief ${monthKey} • PRAC ${prac}%`,
      en: `${monthKey} Brief • PRAC ${prac}%`,
      es: `Informe ${monthKey} • PRAC ${prac}%`,
      pt: `Brief ${monthKey} • PRAC ${prac}%`,
      ru: `Сводка ${monthKey} • PRAC ${prac}%`,
      de: `Briefing ${monthKey} • PRAC ${prac}%`
    }),
    body: energy < 35
      ? pickLang(lang, {
          fr: `Fatigue détectée (${energy}% d'énergie). Pense à reposer avant un gros BO3.`,
          en: `Low energy (${energy}%). Rest up before queueing a big BO3.`,
          es: `Energía baja (${energy}%). Descansa antes de un BO3 importante.`,
          pt: `Energia baixa (${energy}%). Descanse antes de um BO3 grande.`,
          ru: `Низкая энергия (${energy}%). Отдохни перед важным BO3.`,
          de: `Wenig Energie (${energy}%). Erhole dich vor dem nächsten BO3.`
        })
      : pickLang(lang, {
          fr: `Condition solide (${energy}% énergie, Elo ${elo}). Prêt pour le prochain match.`,
          en: `Solid shape (${energy}% energy, ${elo} Elo). Ready for the next match.`,
          es: `Buena forma (${energy}% energía, ${elo} Elo). Listo para jugar.`,
          pt: `Boa forma (${energy}% energia, ${elo} Elo). Pronto para jogar.`,
          ru: `Хорошая форма (${energy}% энергии, ${elo} Elo). Можно играть.`,
          de: `Starke Form (${energy}% Energie, ${elo} Elo). Bereit fürs nächste Match.`
        })
  });

  // 4. Media headlines from socialFeed
  for (const post of (state.socialFeed ?? []).slice(0, 4)) {
    items.push({
      id: `media-${post.id}`,
      category: "media",
      sender: post.author,
      targetTab: "social",
      title: post.handle,
      body: post.text
    });
  }

  return items;
}

export function countUnreadInbox(items: InboxMessage[], readIds: Set<string>): number {
  let n = 0;
  for (const it of items) {
    if (!readIds.has(it.id)) n++;
  }
  return n;
}
