import { useMemo } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { ESEA_OFFICIAL_RANKS, MAPS } from "../../data/gameData";
import { clamp, formatMoney, rand } from "../../engine/utils";
import type { MatchRecord, PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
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
    label: "ESEA League Pass — 1 mois",
    price: 12,
    duration: "1 mois",
    perks: ["Accès ladder officiel 14 rangs", "Matchs de ligue EU/NA classés", "Serveurs 128-tick anti-cheat"]
  },
  {
    id: "season",
    label: "ESEA League Pass — Saison 3 mois",
    price: 30,
    duration: "3 mois",
    perks: ["Tout le Pass 1 mois (-17% éco)", "Inscription saison complète garantie", "Bonus progression Rank G / Rank S"]
  }
];

const SEASON_MATCHES_MAX = 14;

function buildInitialStandings(playerTeamName: string, playerFlag: string): StandingTeam[] {
  const playerTeam: StandingTeam = {
    id: "player_team",
    name: playerTeamName,
    tag: playerTeamName.slice(0, 3).toUpperCase(),
    flag: playerFlag,
    region: "EU",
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

export function EseaTab({ state, onUpdate, notify, lang = "fr" }: Props) {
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
      : buildInitialStandings(playerTeamName, state.originFlag);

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

  const subscribePass = (offer: typeof PASS_OFFERS[number]) => {
    if (state.money < offer.price) {
      notify(`Budget insuffisant (${formatMoney(offer.price)}) pour ${offer.label}.`);
      return;
    }
    const monthsAdded = offer.id === "season" ? 3 : 1;
    const nextMonths = passPlan === offer.id ? passMonthsLeft + monthsAdded : monthsAdded;
    onUpdate(
      {
        ...state,
        money: Math.round((state.money - offer.price) * 100) / 100,
        eseaState: {
          passPlan: offer.id,
          passMonthsLeft: nextMonths,
          rankProgress,
          seasonNumber,
          standings
        }
      },
      `🎟️ Abonnement activé : ${offer.label} (-${formatMoney(offer.price)})`
    );
    notify(`Pass ESEA activé : ${offer.duration} !`);
  };

  const resetSeason = () => {
    const nextSeason = seasonNumber + 1;
    const nextStandings = buildInitialStandings(playerTeamName, state.originFlag);
    onUpdate(
      {
        ...state,
        eseaState: {
          passPlan,
          passMonthsLeft,
          rankProgress,
          seasonNumber: nextSeason,
          standings: nextStandings
        }
      },
      `🔄 Nouvelle saison ESEA #${nextSeason} lancée`
    );
    notify(`Saison #${nextSeason} ESEA lancée !`);
  };

  const runLeagueMatch = (simulated: boolean) => {
    if (!passActive) {
      notify("Active un ESEA League Pass (1 mois ou Saison 3 mois) pour jouer en ligue.");
      return;
    }
    if (seasonFinished) {
      notify("Saison terminée ! Lance une nouvelle saison pour continuer.");
      return;
    }
    if (state.ap <= 0) {
      notify("Plus d'AP aujourd'hui. Passe au jour/mois suivant pour rejouer en ligue.");
      return;
    }

    const opponents = standings.filter((t) => !t.isPlayer);
    const chosenOpp = opponents[rand(0, opponents.length - 1)];
    if (!chosenOpp) return;
    const map = MAPS[rand(0, MAPS.length - 1)] ?? "Mirage";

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
    const roundDiff = myRounds - oppRounds;
    const rating = Number(
      clamp(won ? 1.04 + Math.random() * 0.42 : 0.68 + Math.random() * 0.34, 0.55, 1.75).toFixed(2)
    );
    const eloDelta = won ? rand(8, 16) : -rand(6, 14);
    const side: "CT" | "T" = Math.random() < 0.5 ? "CT" : "T";

    // Rank progression logic
    let nextRankIdx = rankIdx;
    let nextProgress = rankProgress;
    const passBonus = passPlan === "season" ? 10 : 0;

    if (won) {
      nextProgress += rand(45, 65) + passBonus;
      if (nextProgress >= 100) {
        if (nextRankIdx < ESEA_OFFICIAL_RANKS.length - 1) {
          nextRankIdx += 1;
          nextProgress -= 100;
        } else {
          nextProgress = 100;
        }
      }
    } else {
      nextProgress -= rand(30, 48);
      if (nextProgress < 0) {
        if (nextRankIdx > 0) {
          nextRankIdx -= 1;
          nextProgress = 60;
        } else {
          nextProgress = 0;
        }
      }
    }
    // Update all 8 teams for this round of the season
    const otherOpps = opponents.filter((t) => t.id !== chosenOpp.id);
    const shuffled = [...otherOpps].sort(() => Math.random() - 0.5);
    const pairResults = new Map<string, { w: number; l: number; rd: number }>();

    for (let i = 0; i + 1 < shuffled.length; i += 2) {
      const a = shuffled[i];
      const b = shuffled[i + 1];
      if (!a || !b) continue;
      const aWins = Math.random() * 100 < clamp(50 + (a.rating - b.rating) * 2, 25, 75);
      const margin = rand(2, 9);
      pairResults.set(a.id, { w: aWins ? 1 : 0, l: aWins ? 0 : 1, rd: aWins ? margin : -margin });
      pairResults.set(b.id, { w: aWins ? 0 : 1, l: aWins ? 1 : 0, rd: aWins ? -margin : margin });
    }

    const nextStandings: StandingTeam[] = standings.map((team) => {
      if (team.isPlayer) {
        return {
          ...team,
          name: playerTeamName,
          wins: team.wins + (won ? 1 : 0),
          losses: team.losses + (won ? 0 : 1),
          rd: team.rd + roundDiff
        };
      }
      if (team.id === chosenOpp.id) {
        return {
          ...team,
          wins: team.wins + (won ? 0 : 1),
          losses: team.losses + (won ? 1 : 0),
          rd: team.rd - roundDiff
        };
      }
      const sim = pairResults.get(team.id);
      if (!sim) return team;
      return {
        ...team,
        wins: team.wins + sim.w,
        losses: team.losses + sim.l,
        rd: team.rd + sim.rd
      };
    });

    const matchRecord: MatchRecord = {
      date: formatDate(state),
      enemy: `${chosenOpp.flag} ${chosenOpp.name}`,
      map,
      score: `${myRounds}-${oppRounds}`,
      won,
      rating,
      eloDelta,
      side
    };

    const promotedText = nextRankIdx > rankIdx ? ` • 📈 Promotion ${ESEA_OFFICIAL_RANKS[nextRankIdx]} !` : "";
    const demotedText = nextRankIdx < rankIdx ? ` • 📉 Descente ${ESEA_OFFICIAL_RANKS[nextRankIdx]}` : "";
    const cashBonus = won ? rand(18, 45) : 0;
    const fansGain = won ? rand(35, 95) : rand(5, 20);
    const modeTag = simulated ? "SIM" : "LIGUE";

    onUpdate(
      {
        ...state,
        ap: Math.max(0, state.ap - 1),
        matchesPlayed: state.matchesPlayed + 1,
        wins: state.wins + (won ? 1 : 0),
        ratingSum: Number((state.ratingSum + rating).toFixed(2)),
        eseaRankIdx: nextRankIdx,
        elo: Math.max(100, state.elo + Math.round(eloDelta * 0.4)),
        money: Math.round((state.money + cashBonus) * 100) / 100,
        totalEarned: state.totalEarned + cashBonus,
        fans: state.fans + fansGain,
        recentMatches: [matchRecord, ...state.recentMatches].slice(0, 20),
        eseaState: {
          passPlan,
          passMonthsLeft,
          rankProgress: nextProgress,
          seasonNumber,
          standings: nextStandings
        },
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - (simulated ? 6 : 12)),
          mental: clamp(state.stats.mental + (won ? 2 : -1)),
          form: clamp(state.stats.form + (won ? 2 : -1)),
          rep: clamp(state.stats.rep + (won ? 1 : 0))
        }
      },
      `[${modeTag}] ESEA vs ${chosenOpp.name} (${map}) ${myRounds}-${oppRounds} • ${rating.toFixed(2)} rating${promotedText}${demotedText}`
    );

    notify(
      won
        ? `✅ Victoire ESEA ${myRounds}-${oppRounds} vs ${chosenOpp.name}${promotedText}`
        : `❌ Défaite ESEA ${myRounds}-${oppRounds} vs ${chosenOpp.name}${demotedText}`
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Header & Official 14-Rank Ladder */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <div>
            <h2>{tr(lang, "ESEA League & Ladder Officiel")}</h2>
            <div className="muted">{pickLang(lang, { fr: "Progression officielle de D- jusqu'au Rank S", en: "Official progression from D- to Rank S", es: "Progresión oficial de D- a Rank S", pt: "Progressão oficial de D- ao Rank S", ru: "Официальный прогресс от D- до Rank S" })} • #{seasonNumber}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="tag tag-gold">{pickLang(lang, { fr: "Rang actuel :", en: "Current rank:", es: "Rango actual:", pt: "Rank atual:", ru: "Текущий ранг:" })} {currentRank}</span>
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
                      "⚡ FACEIT Premium activé (8 $/mois, +1 Rep, priorité files)"
                    );
                    notify("FACEIT Premium activé (-8 $) !");
                  }}
                >
                  {premiumActive ? "✅ Faceit Premium actif" : "⚡ Faceit Premium (8 $)"}
                </button>
              );
            })()}
            {passActive ? (
              <span className="tag tag-ok">
                ✅ Pass actif ({passPlan === "season" ? "Saison 3 mois" : "1 mois"} • {passMonthsLeft}m restants)
              </span>
            ) : (
              <span className="tag tag-ko">Pass ESEA inactif</span>
            )}
          </div>
        </div>

        {/* Ladder progress bar */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
            <span className="muted">Échelle globale ({ladderPercent}%)</span>
            <span>
              {nextRank ? `Prochain rang : ${nextRank} (${rankProgress}%)` : "Sommet atteint : Rank S 🏆"}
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
              <span className="muted">Progression vers {nextRank}</span>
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
          <h3>Abonnements ESEA League Pass</h3>
          {passActive ? (
            <span className="tag tag-ok">
              ✅ Actif : {passPlan === "season" ? "Saison 3 mois" : "1 mois"} ({passMonthsLeft} mois)
            </span>
          ) : (
            <span className="tag tag-ko">⚠️ Requis pour jouer en ligue</span>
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
                  <strong>{offer.id === "monthly" ? "1 mois — 12 $" : "Saison 3 mois — 30 $"}</strong>
                  {isSelected ? (
                    <span className="tag tag-ok">✅ Actif</span>
                  ) : offer.id === "season" ? (
                    <span className="tag tag-gold">Meilleure offre</span>
                  ) : (
                    <span className="tag">Mensuel</span>
                  )}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 10 }}>
                  {offer.perks.map((perk) => (
                    <div key={perk} style={{ fontSize: 12.5, color: isSelected ? "#d1fae5" : "var(--muted)" }}>
                      {isSelected ? "✅" : "◻️"} {perk}
                    </div>
                  ))}
                </div>

                <button
                  className={`btn ${isSelected ? "" : "btn-primary"} btn-sm`}
                  disabled={state.money < offer.price}
                  onClick={() => subscribePass(offer)}
                >
                  {isSelected
                    ? `Prolonger (+${offer.duration} — ${formatMoney(offer.price)})`
                    : `Activer (${formatMoney(offer.price)})`}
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
            <h3>Classement Saison #{seasonNumber} (8 équipes EU/NA)</h3>
            <div className="muted">
              Position : <strong>#{playerPlace}/8</strong> • Matchs : {playerMatchesPlayed}/{SEASON_MATCHES_MAX}
              {seasonFinished ? " • Saison terminée !" : ""}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="btn btn-primary btn-sm"
              disabled={!passActive || seasonFinished || state.ap <= 0}
              onClick={() => runLeagueMatch(false)}
            >
              ▶ Jouer match de ligue (-1 AP)
            </button>
            <button
              className="btn btn-sm"
              disabled={!passActive || seasonFinished}
              onClick={() => runLeagueMatch(true)}
            >
              ⚡ Simuler match
            </button>
            <button className="btn btn-sm" onClick={resetSeason}>
              🔄 Nouvelle saison
            </button>
          </div>
        </div>

        {!passActive && (
          <div className="row" style={{ marginBottom: 10, borderColor: "rgba(239, 83, 80, 0.45)", background: "rgba(239, 83, 80, 0.08)" }}>
            <span style={{ fontSize: 12.5 }}>⚠️ Active un abonnement ESEA League Pass ci-dessus pour débloquer les matchs de ligue.</span>
          </div>
        )}

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--muted)", textAlign: "left", fontSize: 11.5 }}>
                <th style={{ padding: "8px 10px" }}>#</th>
                <th style={{ padding: "8px 10px" }}>Équipe</th>
                <th style={{ padding: "8px 10px" }}>Région</th>
                <th style={{ padding: "8px 10px", textAlign: "center" }}>V</th>
                <th style={{ padding: "8px 10px", textAlign: "center" }}>D</th>
                <th style={{ padding: "8px 10px", textAlign: "center" }}>Diff. R</th>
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
                      {team.isPlayer && <span className="tag tag-gold" style={{ marginLeft: 4 }}>TOI</span>}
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
          <h3 style={{ marginBottom: 8 }}>Derniers matchs enregistrés</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {state.recentMatches.slice(0, 5).map((m, i) => (
              <div key={`${m.date}-${m.enemy}-${i}`} className="row">
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span className={`tag ${m.won ? "tag-ok" : "tag-ko"}`}>{m.won ? "WIN" : "LOSS"}</span>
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
