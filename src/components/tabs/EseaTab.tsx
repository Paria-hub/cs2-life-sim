import { useMemo } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { ESEA_OFFICIAL_RANKS } from "../../data/gameData";
import { getActiveMapPoolForDate } from "../../data/mapPoolsByEra";
import { applyEseaLeagueResult } from "../../engine/matchRoomEngine";
import { initEseaPlayoffsIfQualified, resolveEseaPlayoffResult } from "../../engine/matchRoomV4Engine";
import { isPlayerRosterIncomplete } from "../../engine/mercatoEngine";
import { clamp, formatMoney, rand } from "../../engine/utils";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  onPlayMatchRoom?: (opp: { id: string; name: string; flag: string; playoffStage?: "semi" | "final" }) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

type PassPlan = "none" | "monthly" | "season";

interface StandingTeam {
  id: string;
  name: string;
  tag: string;
  flag: string;
  region: "EU" | "NA";
  rating: number;
  wins: number;
  losses: number;
  rd: number;
  isPlayer: boolean;
}

const OPPONENT_TEMPLATES: ReadonlyArray<Omit<StandingTeam, "wins" | "losses" | "rd" | "isPlayer">> = [
  { id: "opp_1", name: "Nordic Wolves", tag: "NW", flag: "🇸🇪", region: "EU", rating: 58 },
  { id: "opp_2", name: "Berlin Five", tag: "B5", flag: "🇩🇪", region: "EU", rating: 55 },
  { id: "opp_3", name: "Paris Pulse", tag: "PP", flag: "🇫🇷", region: "EU", rating: 52 },
  { id: "opp_4", name: "Warsaw Strikers", tag: "WS", flag: "🇵🇱", region: "EU", rating: 50 },
  { id: "opp_5", name: "Dallas Outlaws", tag: "DO", flag: "🇺🇸", region: "NA", rating: 49 },
  { id: "opp_6", name: "Toronto Frost", tag: "TF", flag: "🇨🇦", region: "NA", rating: 47 },
  { id: "opp_7", name: "Madrid Kings", tag: "MK", flag: "🇪🇸", region: "EU", rating: 45 }
];

const PASS_OFFERS: ReadonlyArray<{
  id: Exclude<PassPlan, "none">;
  label: string;
  price: number;
  duration: string;
  perks: string[];
}> = [
  {
    id: "monthly",
    label: "ESEA League Pass — 1m",
    price: 12,
    duration: "1m",
    perks: ["Ladder 14 ranks", "EU/NA ranked league matches", "Sub-tick servers + ESEA anti-cheat"]
  },
  {
    id: "season",
    label: "ESEA League Pass — 3m Season",
    price: 30,
    duration: "3m",
    perks: ["All 1m Pass perks (-17%)", "Full season entry guaranteed", "Rank G / Rank S climb bonus"]
  }
];

const SEASON_MATCHES_MAX = 14;

function resolveOriginRegion(origin: string): StandingTeam["region"] {
  if (origin === "NA" || origin === "US" || origin === "CA" || origin === "BR" || origin === "SA" || origin === "AR") return "NA";
  return "EU";
}

function buildInitialStandings(playerTeamName: string, playerFlag: string, origin = "FR"): StandingTeam[] {
  const playerTeam: StandingTeam = {
    id: "player_team",
    name: playerTeamName,
    tag: playerTeamName.slice(0, 3).toUpperCase(),
    flag: playerFlag,
    region: resolveOriginRegion(origin),
    rating: 54,
    wins: 0,
    losses: 0,
    rd: 0,
    isPlayer: true
  };
  const opponents: StandingTeam[] = OPPONENT_TEMPLATES.map((t) => ({
    ...t,
    wins: 0,
    losses: 0,
    rd: 0,
    isPlayer: false
  }));
  return [playerTeam, ...opponents];
}

function formatDate(state: PlayerState): string {
  const d = String(state.day).padStart(2, "0");
  const m = String(state.month + 1).padStart(2, "0");
  return `${d}/${m}/${state.year}`;
}

export function EseaTab({ state, onUpdate, onPlayMatchRoom, notify, lang = "fr" }: Props) {
  const playerTeamName =
    state.contract?.teamName ||
    state.academy?.name ||
    (state.customTeam.name ? state.customTeam.name : `${state.name} Stack`);

  const passPlan: PassPlan = state.eseaState?.passPlan ?? "none";
  const passMonthsLeft = state.eseaState?.passMonthsLeft ?? 0;
  const rankProgress = state.eseaState?.rankProgress ?? 0;
  const seasonNumber = state.eseaState?.seasonNumber ?? 1;
  const standings: StandingTeam[] =
    state.eseaState?.standings && state.eseaState.standings.length > 0
      ? state.eseaState.standings
      : buildInitialStandings(playerTeamName, state.originFlag, state.origin);

  const rankIdx = clamp(state.eseaRankIdx, 0, ESEA_OFFICIAL_RANKS.length - 1);
  const currentRank = ESEA_OFFICIAL_RANKS[rankIdx];
  const nextRank = rankIdx < ESEA_OFFICIAL_RANKS.length - 1 ? ESEA_OFFICIAL_RANKS[rankIdx + 1] : null;
  const ladderPercent = Math.round((rankIdx / (ESEA_OFFICIAL_RANKS.length - 1)) * 100);
  const passActive = passPlan !== "none" && passMonthsLeft > 0;

  const sortedStandings = useMemo(() => {
    return [...standings].sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.rd !== a.rd) return b.rd - a.rd;
      return a.losses - b.losses;
    });
  }, [standings]);

  const playerStanding = standings.find((t) => t.isPlayer);
  const playerMatchesPlayed = playerStanding ? playerStanding.wins + playerStanding.losses : 0;
  const seasonFinished = playerMatchesPlayed >= SEASON_MATCHES_MAX;
  const playerPlace = sortedStandings.findIndex((t) => t.isPlayer) + 1;
  const playoffs = state.eseaState?.playoffs && state.eseaState.playoffs.seasonNumber === seasonNumber ? state.eseaState.playoffs : null;
  const divisionTrophies = state.eseaState?.divisionTrophies ?? [];
  const playoffPending = Boolean(playoffs && (playoffs.stage === "semi" || playoffs.stage === "final"));
  const canEnterPlayoffs = seasonFinished && playerPlace >= 1 && playerPlace <= 4 && !playoffs;

  const subscribePass = (offer: typeof PASS_OFFERS[number]) => {
    if (state.money < offer.price) {
      notify(pickLang(lang, { fr: `Budget insuffisant (${formatMoney(offer.price, lang)}) pour ${offer.label}.`, en: `Insufficient funds (${formatMoney(offer.price, lang)}) for ${offer.label}.`, es: `Saldo insuficiente (${formatMoney(offer.price, lang)}).`, pt: `Saldo insuficiente (${formatMoney(offer.price, lang)}).`, ru: `Недостаточно средств (${formatMoney(offer.price, lang)}).`, de: `Zu wenig Geld (${formatMoney(offer.price, lang)}).` }));
      return;
    }
    const monthsAdded = offer.id === "season" ? 3 : 1;
    const nextMonths = passPlan === offer.id ? passMonthsLeft + monthsAdded : monthsAdded;
    onUpdate(
      {
        ...state,
        money: Math.round((state.money - offer.price) * 100) / 100,
        eseaState: {
          ...(state.eseaState ?? {}),
          passPlan: offer.id,
          passMonthsLeft: nextMonths,
          rankProgress,
          seasonNumber,
          standings
        }
      },
      pickLang(lang, { fr: `🎟️ Abonnement activé : ${offer.label} (-${formatMoney(offer.price, lang)})`, en: `🎟️ Pass activated: ${offer.label} (-${formatMoney(offer.price, lang)})`, es: `🎟️ Pase activado: ${offer.label} (-${formatMoney(offer.price, lang)})`, pt: `🎟️ Passe ativado: ${offer.label} (-${formatMoney(offer.price, lang)})`, ru: `🎟️ Пропуск активирован: ${offer.label} (-${formatMoney(offer.price, lang)})`, de: `🎟️ Pass aktiviert: ${offer.label} (-${formatMoney(offer.price, lang)})` })
    );
    notify(`ESEA Pass (${offer.duration}) ✓`);
  };

  const resetSeason = () => {
    if (playoffPending) {
      notify(pickLang(lang, { fr: "Termine d'abord les Playoffs Top 4 !", en: "Finish Top 4 Playoffs first!", es: "¡Termina los Playoffs Top 4 primero!", pt: "Termine os Playoffs Top 4 primeiro!", ru: "Сначала завершите плей-офф Топ-4!", de: "Beende zuerst die Top-4-Playoffs!" }));
      return;
    }
    const nextSeason = seasonNumber + 1;
    const nextStandings = buildInitialStandings(playerTeamName, state.originFlag, state.origin);
    onUpdate(
      {
        ...state,
        eseaState: {
          passPlan,
          passMonthsLeft,
          rankProgress,
          seasonNumber: nextSeason,
          standings: nextStandings,
          playoffs: undefined,
          ...(divisionTrophies.length > 0 ? { divisionTrophies } : {})
        }
      },
      pickLang(lang, { fr: `🔄 Nouvelle saison ESEA #${nextSeason} lancée`, en: `🔄 New ESEA Season #${nextSeason} started`, es: `🔄 Nueva temporada ESEA #${nextSeason}`, pt: `🔄 Nova temporada ESEA #${nextSeason}`, ru: `🔄 Новый сезон ESEA #${nextSeason}`, de: `🔄 Neue ESEA-Saison #${nextSeason}` })
    );
    notify(pickLang(lang, { fr: `Saison #${nextSeason} ESEA lancée !`, en: `ESEA Season #${nextSeason} started!`, es: `¡Temporada ESEA #${nextSeason} iniciada!`, pt: `Temporada ESEA #${nextSeason} iniciada!`, ru: `Сезон ESEA #${nextSeason} начат!`, de: `ESEA-Saison #${nextSeason} gestartet!` }));
  };

  const runLeagueMatch = (simulated: boolean) => {
    if (!passActive) {
      notify(pickLang(lang, {
        fr: "Active un ESEA League Pass (1 mois ou Saison 3 mois) pour jouer en ligue.",
        en: "Activate an ESEA League Pass (1 mo or 3 mo season) to play.",
        es: "Activa un ESEA League Pass para jugar.",
        pt: "Ative um ESEA League Pass para jogar.",
        ru: "Активируйте ESEA League Pass для игры.",
        de: "Aktiviere einen ESEA League Pass zum Spielen."
      }));
      return;
    }
    if (isPlayerRosterIncomplete(state)) {
      notify(pickLang(lang, {
        fr: "⚠️ Effectif incomplet (4/5) — recrute un 5e joueur dans Contrats.",
        en: "⚠️ Incomplete roster (4/5) — add a 5th player in Contracts.",
        es: "⚠️ Plantilla incompleta (4/5) — añade un 5.º jugador.",
        pt: "⚠️ Elenco incompleto (4/5) — adicione um 5.º jogador.",
        ru: "⚠️ Неполный состав (4/5) — добавь 5-го игрока.",
        de: "⚠️ Unvollständiges Roster (4/5) — 5. Spieler nötig."
      }));
      return;
    }
    if (seasonFinished) {
      notify(pickLang(lang, { fr: "Saison terminée ! Lance une nouvelle saison pour continuer.", en: "Season finished! Start a new season to continue.", es: "¡Temporada terminada! Inicia una nueva.", pt: "Temporada encerrada! Inicie uma nova.", ru: "Сезон завершён! Начните новый.", de: "Saison beendet! Starte eine neue." }));
      return;
    }
    if (state.ap <= 0) {
      notify(pickLang(lang, { fr: "Plus d'AP aujourd'hui. Passe au jour/mois suivant pour rejouer en ligue.", en: "No AP left today. Advance to the next month.", es: "Sin AP hoy. Avanza al siguiente mes.", pt: "Sem AP hoje. Avance ao próximo mês.", ru: "Нет AP на сегодня. Перейдите к следующему месяцу.", de: "Keine AP mehr übrig. Nächsten Monat starten." }));
      return;
    }
    const minEnergy = simulated ? 6 : 12;
    if (state.stats.energy < minEnergy) {
      notify(pickLang(lang, { fr: `Énergie insuffisante (${minEnergy}⚡ requis).`, en: `Not enough energy (${minEnergy}⚡ required).`, es: `Energía insuficiente (${minEnergy}⚡).`, pt: `Energia insuficiente (${minEnergy}⚡).`, ru: `Мало энергии (${minEnergy}⚡).`, de: `Zu wenig Energie (${minEnergy}⚡).` }));
      return;
    }

    const opponents = standings.filter((t) => !t.isPlayer);
    const chosenOpp = opponents[rand(0, opponents.length - 1)];
    if (!chosenOpp) return;
    const eseaPool = getActiveMapPoolForDate(state.year, state.month);
    const map = eseaPool[rand(0, eseaPool.length - 1)] ?? "Mirage";

    const playerPower =
      state.stats.aim * 0.32 +
      state.stats.sense * 0.25 +
      state.stats.mental * 0.2 +
      state.stats.form * 0.15 +
      state.pracLevel * 0.12 -
      state.tiltLevel * 0.18 +
      (simulated ? 0 : 4);
    const oppPower = chosenOpp.rating + rand(-8, 10);
    const winProb = clamp(Math.round(50 + (playerPower - oppPower) * 1.1), 22, 84);
    const won = Math.random() * 100 < winProb;

    const oppRounds = won ? rand(4, 11) : 13;
    const myRounds = won ? 13 : rand(4, 11);
    const rating = Number(
      clamp(won ? 1.04 + Math.random() * 0.42 : 0.68 + Math.random() * 0.34, 0.55, 1.75).toFixed(2)
    );
    const eloDelta = won ? rand(8, 16) : -rand(6, 14);
    const side: "CT" | "T" = Math.random() < 0.5 ? "CT" : "T";
    const res = applyEseaLeagueResult(state, {
      oppId: chosenOpp.id,
      oppName: chosenOpp.name,
      oppFlag: chosenOpp.flag,
      map,
      myRounds,
      oppRounds,
      rating,
      eloDelta,
      side,
      simulated,
      lang
    });
    onUpdate(res.next, `${res.log} (${formatDate(state)})`);
    notify(
      res.won
        ? `✅ ${pickLang(lang, { fr: "Victoire ESEA", en: "ESEA Win", es: "Victoria ESEA", pt: "Vitória ESEA", ru: "Победа ESEA", de: "ESEA-Sieg" })} ${myRounds}-${oppRounds} vs ${chosenOpp.name}${res.promotedText}`
        : `❌ ${pickLang(lang, { fr: "Défaite ESEA", en: "ESEA Loss", es: "Derrota ESEA", pt: "Derrota ESEA", ru: "Поражение ESEA", de: "ESEA-Niederlage" })} ${myRounds}-${oppRounds} vs ${chosenOpp.name}${res.demotedText}`
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Header & Official 14-Rank Ladder */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <div>
            <h2>{tr(lang, "ESEA League & Ladder Officiel")}</h2>
            <div className="muted">{pickLang(lang, { fr: "Progression officielle de D- jusqu'au Rank S", en: "Official progression from D- to Rank S", es: "Progresión oficial de D- a Rank S", pt: "Progressão oficial de D- ao Rank S", ru: "Официальный прогресс от D- до Rank S", de: "Offizieller Aufstieg von D- bis Rank S" })} • #{seasonNumber}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="tag tag-gold">{pickLang(lang, { fr: "Rang actuel :", en: "Current rank:", es: "Rango actual:", pt: "Rank atual:", ru: "Текущий ранг:", de: "Aktueller Rang:" })} {currentRank}</span>
            <span className="tag">{rankIdx + 1} / {ESEA_OFFICIAL_RANKS.length}</span>
            <span className="tag">
              RWS : {(state.matchesPlayed > 0 ? clamp(8.5 + (state.ratingSum / state.matchesPlayed - 0.9) * 9, 6, 17.5) : 10.2).toFixed(2)}
            </span>
            {(() => {
              const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
              const premiumActive = state.faceitPremiumMonthKey === monthKey;
              return (
                <button
                  className="btn btn-sm"
                  disabled={premiumActive || state.money < 8}
                  onClick={() => {
                    onUpdate(
                      {
                        ...state,
                        faceitPremiumMonthKey: monthKey,
                        money: Math.round((state.money - 8) * 100) / 100,
                        stats: { ...state.stats, rep: clamp(state.stats.rep + 1) }
                      },
                      pickLang(lang, {
                        fr: `⚡ FACEIT Premium activé (${formatMoney(8, lang)}/mois, +1 Rep, priorité files)`,
                        en: `⚡ FACEIT Premium activated (${formatMoney(8, lang)}/mo, +1 Rep, queue priority)`,
                        es: `⚡ FACEIT Premium activo (${formatMoney(8, lang)}/mes, +1 Rep)`,
                        pt: `⚡ FACEIT Premium ativo (${formatMoney(8, lang)}/mês, +1 Rep)`,
                        ru: `⚡ FACEIT Premium активен (${formatMoney(8, lang)}/мес, +1 реп.)`,
                        de: `⚡ FACEIT Premium aktiv (${formatMoney(8, lang)}/Mon., +1 Rep)`
                      })
                    );
                    notify(`FACEIT Premium (-${formatMoney(8, lang)}) ✓`);
                  }}
                >
                  {premiumActive ? pickLang(lang, { fr: "✅ Faceit Premium actif", en: "✅ Faceit Premium active", es: "✅ Faceit Premium activo", pt: "✅ Faceit Premium ativo", ru: "✅ Faceit Premium активен", de: "✅ Faceit Premium aktiv" }) : `⚡ Faceit Premium (${formatMoney(8, lang)})`}
                </button>
              );
            })()}
            {passActive ? (
              <span className="tag tag-ok">
                ✅ {pickLang(lang, { fr: `Pass actif (${passMonthsLeft}m)`, en: `Pass active (${passMonthsLeft}m)`, es: `Pase activo (${passMonthsLeft}m)`, pt: `Passe ativo (${passMonthsLeft}m)`, ru: `Пропуск активен (${passMonthsLeft}м)`, de: `Pass aktiv (${passMonthsLeft}M)` })}
              </span>
            ) : (
              <span className="tag tag-ko">{pickLang(lang, { fr: "Pass ESEA inactif", en: "ESEA Pass inactive", es: "Pase ESEA inactivo", pt: "Passe ESEA inativo", ru: "Пропуск неактивен", de: "ESEA-Pass inaktiv" })}</span>
            )}
          </div>
        </div>

        {/* Ladder progress bar */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
            <span className="muted">{pickLang(lang, { fr: "Échelle globale", en: "Overall ladder", es: "Escalera global", pt: "Escada global", ru: "Общая шкала", de: "Gesamt-Ladder" })} ({ladderPercent}%)</span>
            <span>
              {nextRank ? `${pickLang(lang, { fr: "Prochain rang :", en: "Next rank:", es: "Siguiente:", pt: "Próximo:", ru: "След. ранг:", de: "Nächster Rang:" })} ${nextRank} (${rankProgress}%)` : pickLang(lang, { fr: "Sommet atteint : Rank S 🏆", en: "Top reached: Rank S 🏆", es: "Cima: Rank S 🏆", pt: "Topo: Rank S 🏆", ru: "Вершина: Rank S 🏆", de: "Spitze: Rank S 🏆" })}
            </span>
          </div>
          <div className="stat-bar" style={{ height: 10 }}>
            <div
              className="stat-fill"
              style={{
                width: `${ladderPercent}%`,
                background: "linear-gradient(90deg, var(--ct), var(--accent), var(--gold))"
              }}
            />
          </div>
        </div>

        {/* 14-rank visual strip */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(56px, 1fr))", gap: 6 }}>
          {ESEA_OFFICIAL_RANKS.map((rank, i) => {
            const isCurrent = i === rankIdx;
            const isUnlocked = i < rankIdx;
            return (
              <div
                key={rank}
                style={{
                  textAlign: "center",
                  padding: "7px 4px",
                  borderRadius: 8,
                  fontSize: 11.5,
                  fontWeight: 800,
                  fontFamily: "var(--mono)",
                  border: isCurrent
                    ? "2px solid var(--accent)"
                    : isUnlocked
                    ? "1px solid rgba(56, 193, 114, 0.45)"
                    : "1px solid var(--border)",
                  background: isCurrent
                    ? "var(--accent-soft)"
                    : isUnlocked
                    ? "rgba(56, 193, 114, 0.12)"
                    : "var(--bg)",
                  color: isCurrent ? "#fff" : isUnlocked ? "#86efac" : "var(--muted)",
                  boxShadow: isCurrent ? "0 0 12px rgba(229, 155, 44, 0.35)" : "none"
                }}
              >
                {rank}
              </div>
            );
          })}
        </div>

        {/* Promo progress meter */}
        {nextRank && (
          <div style={{ marginTop: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
              <span className="muted">{pickLang(lang, { fr: "Progression vers", en: "Progress to", es: "Progreso hacia", pt: "Progresso para", ru: "Прогресс до", de: "Fortschritt zu" })} {nextRank}</span>
              <span style={{ fontFamily: "var(--mono)" }}>{rankProgress}%</span>
            </div>
            <div className="stat-bar">
              <div
                className="stat-fill"
                style={{ width: `${clamp(rankProgress, 0, 100)}%`, background: "var(--green)" }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ESEA League Pass Subscriptions */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <h3>{pickLang(lang, { fr: "Abonnements ESEA League Pass", en: "ESEA League Pass Subscriptions", es: "Suscripciones ESEA League Pass", pt: "Assinaturas ESEA League Pass", ru: "Подписки ESEA League Pass", de: "ESEA League Pass Abos" })}</h3>
          {passActive ? (
            <span className="tag tag-ok">
              ✅ {pickLang(lang, { fr: "Actif", en: "Active", es: "Activo", pt: "Ativo", ru: "Активен", de: "Aktiv" })}: {passPlan === "season" ? pickLang(lang, { fr: "Saison 3 mois", en: "3-Month Season", es: "Temporada 3 meses", pt: "Temporada 3 meses", ru: "Сезон 3 мес.", de: "3-Monats-Saison" }) : pickLang(lang, { fr: "1 mois", en: "1 Month", es: "1 mes", pt: "1 mês", ru: "1 мес.", de: "1 Monat" })} ({passMonthsLeft}m)
            </span>
          ) : (
            <span className="tag tag-ko">⚠️ {pickLang(lang, { fr: "Requis pour jouer en ligue", en: "Required to play league matches", es: "Requerido para liga", pt: "Necessário para liga", ru: "Нужно для лиги", de: "Für Ligamatches nötig" })}</span>
          )}
        </div>

        <div className="grid-2">
          {PASS_OFFERS.map((offer) => {
            const isSelected = passPlan === offer.id && passActive;
            return (
              <div
                key={offer.id}
                className="schedule-box"
                style={{
                  marginBottom: 0,
                  borderLeftColor: isSelected ? "var(--green)" : offer.id === "season" ? "var(--gold)" : "var(--accent)",
                  borderColor: isSelected ? "rgba(56, 193, 114, 0.55)" : undefined
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <strong>{offer.id === "monthly" ? pickLang(lang, { fr: "1 mois — 12 $", en: "1 Month — $12", es: "1 mes — $12", pt: "1 mês — $12", ru: "1 мес. — $12", de: "1 Monat — $12" }) : pickLang(lang, { fr: "Saison 3 mois — 30 $", en: "3-Month Season — $30", es: "Temporada 3 meses — $30", pt: "Temporada 3 meses — $30", ru: "Сезон 3 мес. — $30", de: "3-Monats-Saison — $30" })}</strong>
                  {isSelected ? (
                    <span className="tag tag-ok">✅ {pickLang(lang, { fr: "Actif", en: "Active", es: "Activo", pt: "Ativo", ru: "Активен", de: "Aktiv" })}</span>
                  ) : offer.id === "season" ? (
                    <span className="tag tag-gold">{pickLang(lang, { fr: "Meilleure offre", en: "Best value", es: "Mejor oferta", pt: "Melhor oferta", ru: "Выгодно", de: "Bestes Angebot" })}</span>
                  ) : (
                    <span className="tag">{pickLang(lang, { fr: "Mensuel", en: "Monthly", es: "Mensual", pt: "Mensal", ru: "Месячный", de: "Monatlich" })}</span>
                  )}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 10 }}>
                  {offer.perks.map((perk) => (
                    <div key={perk} style={{ fontSize: 12.5, color: isSelected ? "#d1fae5" : "var(--muted)" }}>
                      {isSelected ? "✅" : "◻️"} {tr(lang, perk)}
                    </div>
                  ))}
                </div>

                <button
                  className={`btn ${isSelected ? "" : "btn-primary"} btn-sm`}
                  disabled={state.money < offer.price}
                  onClick={() => subscribePass(offer)}
                >
                  {isSelected
                    ? `${pickLang(lang, { fr: "Prolonger", en: "Extend", es: "Extender", pt: "Estender", ru: "Продлить", de: "Verlängern" })} (+${offer.duration} — ${formatMoney(offer.price, lang)})`
                    : `${pickLang(lang, { fr: "Activer", en: "Activate", es: "Activar", pt: "Ativar", ru: "Активировать", de: "Aktivieren" })} (${formatMoney(offer.price, lang)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 8-Team Season Standing Table & Actions */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <div>
            <h3>{pickLang(lang, { fr: `Classement Saison #${seasonNumber} (8 équipes EU/NA)`, en: `Season #${seasonNumber} Standings (8 EU/NA teams)`, es: `Tabla Temporada #${seasonNumber} (8 equipos)`, pt: `Tabela Temporada #${seasonNumber} (8 times)`, ru: `Таблица сезона #${seasonNumber} (8 команд)`, de: `Saison #${seasonNumber} Tabelle (8 Teams)` })}</h3>
            <div className="muted">
              {pickLang(lang, { fr: "Position", en: "Rank", es: "Posición", pt: "Posição", ru: "Место", de: "Platz" })}: <strong>#{playerPlace}/8</strong> • {pickLang(lang, { fr: "Matchs", en: "Matches", es: "Partidos", pt: "Partidas", ru: "Матчи", de: "Matches" })}: {playerMatchesPlayed}/{SEASON_MATCHES_MAX}
              {seasonFinished ? pickLang(lang, { fr: " • Saison terminée !", en: " • Season finished!", es: " • ¡Temporada terminada!", pt: " • Temporada concluída!", ru: " • Сезон окончен!", de: " • Saison beendet!" }) : ""}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {onPlayMatchRoom && (
              <button
                className="btn btn-primary btn-sm"
                disabled={!passActive || seasonFinished || state.ap <= 0 || state.stats.energy < 16 || isPlayerRosterIncomplete(state)}
                onClick={() => {
                  const opps = standings.filter((t) => !t.isPlayer);
                  const chosen = opps[rand(0, opps.length - 1)];
                  if (chosen) onPlayMatchRoom({ id: chosen.id, name: chosen.name, flag: chosen.flag });
                }}
              >
                🎮 {pickLang(lang, {
                  fr: "Jouer en MatchRoom (-1 AP, -16⚡)",
                  en: "Play in MatchRoom (-1 AP, -16⚡)",
                  es: "Jugar en MatchRoom (-1 AP, -16⚡)",
                  pt: "Jogar na MatchRoom (-1 AP, -16⚡)",
                  ru: "Играть в MatchRoom (-1 AP, -16⚡)",
                  de: "In MatchRoom spielen (-1 AP, -16⚡)"
                })}
              </button>
            )}
            <button
              className="btn btn-primary btn-sm"
              disabled={!passActive || seasonFinished || state.ap <= 0 || state.stats.energy < 12 || isPlayerRosterIncomplete(state)}
              onClick={() => runLeagueMatch(false)}
            >
              ▶ {pickLang(lang, { fr: "Jouer match de ligue (-1 AP, -12⚡)", en: "Play league match (-1 AP, -12⚡)", es: "Jugar partido (-1 AP, -12⚡)", pt: "Jogar partida (-1 AP, -12⚡)", ru: "Сыграть матч (-1 AP, -12⚡)", de: "Ligamatch spielen (-1 AP, -12⚡)" })}
            </button>
            <button
              className="btn btn-sm"
              disabled={!passActive || seasonFinished || state.ap <= 0 || state.stats.energy < 6 || isPlayerRosterIncomplete(state)}
              onClick={() => runLeagueMatch(true)}
            >
              ⚡ {pickLang(lang, { fr: "Simuler match (-1 AP, -6⚡)", en: "Sim match (-1 AP, -6⚡)", es: "Simular partido (-1 AP, -6⚡)", pt: "Simular partida (-1 AP, -6⚡)", ru: "Симулировать (-1 AP, -6⚡)", de: "Match simulieren (-1 AP, -6⚡)" })}
            </button>
            <button className="btn btn-sm" disabled={!passActive || !seasonFinished || playoffPending || canEnterPlayoffs} onClick={resetSeason}>
              🔄 {pickLang(lang, { fr: "Nouvelle saison", en: "New season", es: "Nueva temporada", pt: "Nova temporada", ru: "Новый сезон", de: "Neue Saison" })}
            </button>
          </div>
        </div>

        {/* LOT JB — Playoffs ESEA Top 4 */}
        {(canEnterPlayoffs || playoffs || divisionTrophies.length > 0) && (
          <div className="schedule-box" style={{ marginBottom: 12, borderLeftColor: "var(--gold)", background: "rgba(250, 204, 21, 0.06)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <strong style={{ fontSize: 13 }}>
                  🏆 {pickLang(lang, { fr: `Playoffs ESEA Top 4 — Saison #${seasonNumber}`, en: `ESEA Top 4 Playoffs — Season #${seasonNumber}`, es: `Playoffs ESEA Top 4 — Temporada #${seasonNumber}`, pt: `Playoffs ESEA Top 4 — Temporada #${seasonNumber}`, ru: `Плей-офф ESEA Топ-4 — Сезон #${seasonNumber}`, de: `ESEA Top-4-Playoffs — Saison #${seasonNumber}` })}
                </strong>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  {canEnterPlayoffs
                    ? pickLang(lang, { fr: `Qualifié #${playerPlace}/8 ! Lance le bracket (Demi-Finale + Finale, 1 map).`, en: `Qualified #${playerPlace}/8! Launch the bracket (single-map Semi + Final).`, es: `¡Clasificado #${playerPlace}/8! Inicia el bracket (Semi + Final, 1 mapa).`, pt: `Classificado #${playerPlace}/8! Inicie o bracket (Semi + Final, 1 mapa).`, ru: `Квалификация #${playerPlace}/8! Плей-офф (1 карта: ПФ + Финал).`, de: `Qualifiziert #${playerPlace}/8! Starte die Playoffs (HF + Finale, 1 Map).` })
                    : playoffs?.stage === "semi"
                      ? `${pickLang(lang, { fr: "Demi-Finale", en: "Semi-Final", es: "Semifinal", pt: "Semifinal", ru: "Полуфинал", de: "Halbfinale" })} vs ${playoffs.semiOpponent.flag} ${playoffs.semiOpponent.name}`
                      : playoffs?.stage === "final"
                        ? `${pickLang(lang, { fr: "Finale Division", en: "Division Final", es: "Final División", pt: "Final Divisão", ru: "Финал дивизиона", de: "Divisionsfinale" })} vs ${playoffs.finalOpponent.flag} ${playoffs.finalOpponent.name} (SF ${playoffs.semiScore ?? ""})`
                        : playoffs?.stage === "champion"
                          ? `🥇 ${pickLang(lang, { fr: "CHAMPION !", en: "CHAMPION!", es: "¡CAMPEÓN!", pt: "CAMPEÃO!", ru: "ЧЕМПИОН!", de: "CHAMPION!" })} (${playoffs.finalScore ?? ""}) • +${formatMoney(playoffs.championReward ?? 0, lang)}`
                          : playoffs?.stage === "eliminated"
                            ? `❌ ${pickLang(lang, { fr: "Éliminé des Playoffs", en: "Eliminated from Playoffs", es: "Eliminado", pt: "Eliminado", ru: "Вылетел", de: "Ausgeschieden" })}`
                            : `${pickLang(lang, { fr: "Titres Division :", en: "Division Titles:", es: "Títulos:", pt: "Títulos:", ru: "Титулы:", de: "Titel:" })} ${divisionTrophies.length}`}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {canEnterPlayoffs && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const res = initEseaPlayoffsIfQualified(state);
                      if (!res.ok) { notify(res.reason ?? "Error"); return; }
                      onUpdate(res.next, pickLang(lang, { fr: `🏆 Playoffs ESEA Top 4 Saison #${seasonNumber} débloqués !`, en: `🏆 ESEA Season #${seasonNumber} Top 4 Playoffs unlocked!`, es: `🏆 ¡Playoffs ESEA Top 4 T#${seasonNumber} desbloqueados!`, pt: `🏆 Playoffs ESEA Top 4 T#${seasonNumber} liberados!`, ru: `🏆 Плей-офф ESEA Топ-4 С#${seasonNumber} открыт!`, de: `🏆 ESEA Saison #${seasonNumber} Top-4-Playoffs gestartet!` }));
                      notify(pickLang(lang, { fr: "Playoffs ESEA Top 4 lancés !", en: "ESEA Top 4 Playoffs started!", es: "¡Playoffs ESEA Top 4 iniciados!", pt: "Playoffs ESEA Top 4 iniciados!", ru: "Плей-офф ESEA Топ-4 начат!", de: "ESEA Top-4-Playoffs gestartet!" }));
                    }}
                  >
                    🏆 {pickLang(lang, { fr: "Lancer Playoffs", en: "Start Playoffs", es: "Iniciar Playoffs", pt: "Iniciar Playoffs", ru: "Начать плей-офф", de: "Playoffs starten" })}
                  </button>
                )}
                {playoffs && (playoffs.stage === "semi" || playoffs.stage === "final") && (() => {
                  const stage = playoffs.stage;
                  const opp = stage === "semi" ? playoffs.semiOpponent : playoffs.finalOpponent;
                  return (
                    <>
                      {onPlayMatchRoom && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={state.ap <= 0 || state.stats.energy < 16 || isPlayerRosterIncomplete(state)}
                          onClick={() => onPlayMatchRoom({ id: opp.id, name: opp.name, flag: opp.flag, playoffStage: stage })}
                        >
                          🎮 MatchRoom ({stage === "semi" ? "SF" : "F"}) (-1 AP, -16⚡)
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={state.ap <= 0 || state.stats.energy < 6 || isPlayerRosterIncomplete(state)}
                        onClick={() => {
                          const winProb = clamp(0.5 + (55 - opp.rating) * 0.012 + (state.elo - 1600) * 0.0002, 0.25, 0.8);
                          const won = Math.random() < winProb;
                          const score = won ? `13-${rand(6, 11)}` : `${rand(6, 11)}-13`;
                          const res = resolveEseaPlayoffResult(state, { won, score, stage });
                          if (!res.ok) return;
                          const pool = getActiveMapPoolForDate(state.year, state.month);
                          const pickedMap = pool[rand(0, pool.length - 1)] ?? "Mirage";
                          const rec = {
                            date: formatDate(state),
                            enemy: `${opp.name} (${stage === "semi" ? "SF" : "F"})`,
                            map: pickedMap,
                            score,
                            won,
                            rating: Number((won ? 1.12 : 0.88).toFixed(2)),
                            eloDelta: 0,
                            side: (Math.random() < 0.5 ? "CT" : "T") as "CT" | "T",
                            competition: "esea_playoff" as const
                          };
                          const msg = res.champion
                            ? pickLang(lang, { fr: `🏆 CHAMPION ESEA S${seasonNumber} (${score}) ! +${formatMoney(res.reward, lang)}${res.promoted ? " • PROMOTION !" : ""}`, en: `🏆 ESEA S${seasonNumber} CHAMPION (${score})! +${formatMoney(res.reward, lang)}${res.promoted ? " • PROMOTED!" : ""}`, es: `🏆 ¡CAMPEÓN ESEA T${seasonNumber} (${score})! +${formatMoney(res.reward, lang)}`, pt: `🏆 CAMPEÃO ESEA T${seasonNumber} (${score})! +${formatMoney(res.reward, lang)}`, ru: `🏆 ЧЕМПИОН ESEA S${seasonNumber} (${score})! +${formatMoney(res.reward, lang)}`, de: `🏆 ESEA S${seasonNumber} CHAMPION (${score})! +${formatMoney(res.reward, lang)}` })
                            : won
                              ? pickLang(lang, { fr: `✅ Victoire Demi-Finale ESEA (${score}) — en Finale !`, en: `✅ ESEA Semifinal Win (${score}) — to the Final!`, es: `✅ Victoria Semifinal ESEA (${score}) — ¡a la Final!`, pt: `✅ Vitória Semifinal ESEA (${score}) — na Final!`, ru: `✅ Победа в полуфинале ESEA (${score}) — в Финал!`, de: `✅ ESEA-Halbfinalsieg (${score}) — ins Finale!` })
                              : pickLang(lang, { fr: `❌ Défaite Playoffs ESEA (${score}).`, en: `❌ ESEA Playoffs Loss (${score}).`, es: `❌ Derrota Playoffs ESEA (${score}).`, pt: `❌ Derrota Playoffs ESEA (${score}).`, ru: `❌ Поражение в плей-офф ESEA (${score}).`, de: `❌ ESEA-Playoff-Niederlage (${score}).` });
                          onUpdate({
                            ...res.next,
                            ap: Math.max(0, res.next.ap - 1),
                            matchesPlayed: res.next.matchesPlayed + 1,
                            wins: res.next.wins + (won ? 1 : 0),
                            ratingSum: Number((res.next.ratingSum + rec.rating).toFixed(2)),
                            stats: { ...res.next.stats, energy: clamp(res.next.stats.energy - 6, 0, 100) },
                            recentMatches: [rec, ...res.next.recentMatches].slice(0, 40)
                          }, msg);
                          notify(msg);
                        }}
                      >
                        ⚡ {pickLang(lang, { fr: "Simuler", en: "Sim", es: "Simular", pt: "Simular", ru: "Сим", de: "Sim" })} ({stage === "semi" ? "SF" : "F"}) (-1 AP, -6⚡)
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
            {divisionTrophies.length > 0 && (
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6 }}>
                {divisionTrophies.map((t, i) => (
                  <span key={`${t}-${i}`} className="tag tag-gold" style={{ fontSize: 10 }}>🏆 {t}</span>
                ))}
              </div>
            )}
          </div>
        )}

        {!passActive && (
          <div className="row" style={{ marginBottom: 10, borderColor: "rgba(239, 83, 80, 0.45)", background: "rgba(239, 83, 80, 0.08)" }}>
            <span style={{ fontSize: 12.5 }}>⚠️ {pickLang(lang, { fr: "Active un abonnement ESEA League Pass ci-dessus pour débloquer les matchs de ligue.", en: "Activate an ESEA League Pass above to unlock league matches.", es: "Activa un Pase ESEA arriba para jugar la liga.", pt: "Ative um Passe ESEA acima para jogar a liga.", ru: "Активируйте пропуск ESEA выше для матчей лиги.", de: "Aktiviere oben einen ESEA-Pass für Ligamatches." })}</span>
          </div>
        )}

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--muted)", textAlign: "left", fontSize: 11.5 }}>
                <th style={{ padding: "8px 10px" }}>#</th>
                <th style={{ padding: "8px 10px" }}>{pickLang(lang, { fr: "Équipe", en: "Team", es: "Equipo", pt: "Time", ru: "Команда", de: "Team" })}</th>
                <th style={{ padding: "8px 10px" }}>{pickLang(lang, { fr: "Région", en: "Region", es: "Región", pt: "Região", ru: "Регион", de: "Region" })}</th>
                <th style={{ padding: "8px 10px", textAlign: "center" }}>{pickLang(lang, { fr: "V", en: "W", es: "V", pt: "V", ru: "В", de: "S" })}</th>
                <th style={{ padding: "8px 10px", textAlign: "center" }}>{pickLang(lang, { fr: "D", en: "L", es: "D", pt: "D", ru: "П", de: "N" })}</th>
                <th style={{ padding: "8px 10px", textAlign: "center" }}>{pickLang(lang, { fr: "Diff. R", en: "RD", es: "Dif. R", pt: "Saldo R", ru: "Разн. Р", de: "RD" })}</th>
                <th style={{ padding: "8px 10px", textAlign: "center" }}>Pts</th>
              </tr>
            </thead>
            <tbody>
              {sortedStandings.map((team, idx) => {
                const isPlayoff = idx < 4;
                const pts = team.wins * 3;
                return (
                  <tr
                    key={team.id}
                    style={{
                      borderBottom: "1px solid rgba(38, 49, 68, 0.6)",
                      background: team.isPlayer
                        ? "rgba(229, 155, 44, 0.14)"
                        : isPlayoff
                        ? "rgba(56, 193, 114, 0.04)"
                        : "transparent",
                      fontWeight: team.isPlayer ? 800 : 500
                    }}
                  >
                    <td style={{ padding: "8px 10px", fontFamily: "var(--mono)" }}>
                      <span className={idx === 0 ? "tag tag-gold" : isPlayoff ? "tag tag-ok" : "tag"}>
                        {idx + 1}
                      </span>
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      {team.flag} {team.isPlayer ? playerTeamName : team.name}{" "}
                      {team.isPlayer && <span className="tag tag-gold" style={{ marginLeft: 4 }}>{pickLang(lang, { fr: "TOI", en: "YOU", es: "TÚ", pt: "VC", ru: "ВЫ", de: "DU" })}</span>}
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <span className="tag">{team.region}</span>
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "center", color: "var(--green)", fontFamily: "var(--mono)" }}>
                      {team.wins}
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "center", color: "var(--red)", fontFamily: "var(--mono)" }}>
                      {team.losses}
                    </td>
                    <td
                      style={{
                        padding: "8px 10px",
                        textAlign: "center",
                        fontFamily: "var(--mono)",
                        color: team.rd > 0 ? "var(--green)" : team.rd < 0 ? "var(--red)" : "var(--muted)"
                      }}
                    >
                      {team.rd > 0 ? `+${team.rd}` : team.rd}
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "center", fontFamily: "var(--mono)", fontWeight: 800 }}>
                      {pts}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent matches preview */}
      {state.recentMatches.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>
            {pickLang(lang, {
              fr: "Derniers matchs enregistrés",
              en: "Recent Matches",
              es: "Últimos partidos",
              pt: "Últimas partidas",
              ru: "Последние матчи",
              de: "Letzte Matches"
            })}
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {state.recentMatches.slice(0, 5).map((m, i) => (
              <div key={`${m.date}-${m.enemy}-${i}`} className="row">
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span className={`tag ${m.won ? "tag-ok" : "tag-ko"}`}>{m.won ? "WIN" : "LOSS"}</span>
                  <span className="tag" style={{ fontSize: 10, fontFamily: "var(--mono)" }}>
                    {m.competition === "esea_playoff" ? "ESEA PO" : m.competition === "esea" ? "ESEA" : "FACEIT"}
                  </span>
                  <strong>{m.enemy}</strong>
                  <span className="muted">{m.map} • {m.score} • {m.side}</span>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", fontFamily: "var(--mono)", fontSize: 12 }}>
                  <span>Rating {m.rating.toFixed(2)}</span>
                  <span style={{ color: m.eloDelta >= 0 ? "var(--green)" : "var(--red)" }}>
                    {m.eloDelta >= 0 ? `+${m.eloDelta}` : m.eloDelta}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
