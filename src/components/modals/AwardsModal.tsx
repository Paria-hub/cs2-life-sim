import { useEffect, useMemo } from "react";
import { PRO_PLAYERS, TEAMS } from "../../data/gameData";
import { formatMoney, formatStars, getCareerRating, getPlayerStars } from "../../engine/utils";
import { PickemCoin } from "../PickemCoin";
import type { PlayerState, ProPlayerDef } from "../../types/game";

interface Props {
  state: PlayerState;
  onRecord?: (entry: { year: number; rank: number | null; awper: boolean; igl: boolean; rookie: boolean }) => void;
  onClose: () => void;
}

interface HighlightItem {
  category: string;
  name: string;
  team: string;
  flag: string;
  detail: string;
  isPlayer: boolean;
}

function estimateTop20Rank(rating: number, majors: number, mvps: number, sTierWins: number): number | null {
  const score =
    (rating - 1.0) * 100 +
    majors * 12 +
    mvps * 7 +
    sTierWins * 3;
  if (score < 8) return null;
  const raw = Math.round(21 - score / 2.2);
  return Math.max(1, Math.min(20, raw));
}

function pickBestPro(
  pool: ProPlayerDef[],
  predicate: (p: ProPlayerDef) => boolean
): ProPlayerDef | null {
  const filtered = pool.filter(predicate);
  if (!filtered.length) return null;
  return filtered.reduce((best, curr) => (curr.baseRating > best.baseRating ? curr : best));
}

export function AwardsModal({ state, onRecord, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const ceremony = useMemo(() => {
    const rating = getCareerRating(state);
    const rank = estimateTop20Rank(rating, state.majorsWon, state.mvps, state.sTierWins);
    const activePros = PRO_PLAYERS.filter((p) => state.year >= p.eraStart && state.year <= p.eraEnd);
    const pool = activePros.length >= 3 ? activePros : PRO_PLAYERS;

    const bestTeam = state.majorsWon >= 2 && state.contract?.tier === 1
      ? { name: state.contract.teamName, country: state.contract.country, note: "Domination Major & régularité Tier 1" }
      : {
          name: TEAMS[0]?.name ?? "Team Vitality",
          country: TEAMS[0]?.country ?? "🇫🇷",
          note: "Régularité au sommet du classement mondial"
        };

    const topAwper = pickBestPro(pool, (p) => p.role === "AWPer");
    const topIgl = pickBestPro(pool, (p) => p.role === "IGL");
    const topRookie = [...pool].sort((a, b) => b.eraStart - a.eraStart || b.baseRating - a.baseRating)[0];

    const playerWinsAwper = state.role === "AWPer" && rating >= (topAwper?.baseRating ?? 1.25);
    const playerWinsIgl = state.role === "IGL" && state.majorsWon >= 1 && rating >= 1.05;
    const playerWinsRookie = state.age <= 20 && rating >= 1.12;

    const highlights: HighlightItem[] = [
      {
        category: "Rookie de l'année",
        name: playerWinsRookie ? state.name : (topRookie?.name ?? "N/A"),
        team: playerWinsRookie ? (state.contract?.teamName ?? "Free Agent") : (topRookie?.team ?? ""),
        flag: playerWinsRookie ? state.originFlag : (topRookie?.flag ?? "🌍"),
        detail: playerWinsRookie
          ? `Rating ${rating.toFixed(2)} à ${state.age} ans`
          : `Révélation ${topRookie?.eraStart ?? state.year} • Rating ${(topRookie?.baseRating ?? 1.2).toFixed(2)}`,
        isPlayer: playerWinsRookie
      },
      {
        category: "AWPer de l'année",
        name: playerWinsAwper ? state.name : (topAwper?.name ?? "N/A"),
        team: playerWinsAwper ? (state.contract?.teamName ?? "Free Agent") : (topAwper?.team ?? ""),
        flag: playerWinsAwper ? state.originFlag : (topAwper?.flag ?? "🌍"),
        detail: playerWinsAwper
          ? `Rating ${rating.toFixed(2)} • ${state.mvps} MVP`
          : `Impact décisif • Rating ${(topAwper?.baseRating ?? 1.28).toFixed(2)}`,
        isPlayer: playerWinsAwper
      },
      {
        category: "IGL de l'année",
        name: playerWinsIgl ? state.name : (topIgl?.name ?? "N/A"),
        team: playerWinsIgl ? (state.contract?.teamName ?? "Free Agent") : (topIgl?.team ?? ""),
        flag: playerWinsIgl ? state.originFlag : (topIgl?.flag ?? "🌍"),
        detail: playerWinsIgl
          ? `${state.majorsWon} Major(s) • Rating ${rating.toFixed(2)}`
          : `Leadership & titres • Rating ${(topIgl?.baseRating ?? 0.98).toFixed(2)}`,
        isPlayer: playerWinsIgl
      }
    ];

    return { rating, rank, stars: getPlayerStars(rating), bestTeam, highlights, playerWinsAwper, playerWinsIgl, playerWinsRookie };
  }, [state]);

  const handleClose = () => {
    onRecord?.({
      year: state.year,
      rank: ceremony.rank,
      awper: ceremony.playerWinsAwper,
      igl: ceremony.playerWinsIgl,
      rookie: ceremony.playerWinsRookie
    });
    onClose();
  };

  return (
    <div className="modal-bg" onClick={handleClose}>
      <div className="card modal-box" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2>🏆 HLTV Awards {state.year}</h2>
          <button className="btn btn-sm" onClick={handleClose}>✕</button>
        </div>

        <div
          className="row"
          style={{
            marginBottom: 14,
            borderLeft: "3px solid #fde047",
            alignItems: "center"
          }}
        >
          <div>
            <div style={{ fontSize: 12, textTransform: "uppercase", color: "var(--accent)", fontWeight: 700 }}>
              Classement Top 20 estimé
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>
              {ceremony.rank !== null ? `#${ceremony.rank} Mondial` : "Hors Top 20"}
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
              {state.originFlag} {state.name} • Rating {ceremony.rating.toFixed(2)} • {state.majorsWon} Major(s) • {state.mvps} MVP • {state.sTierWins} S-Tier
            </div>
          </div>
          <span className="tag" style={{ color: "#fde047" }}>{formatStars(ceremony.stars)}</span>
        </div>

        <div className="dash-kpi-strip" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", marginTop: 0 }}>
          <div className="dash-kpi-item">
            <span>Winrate</span>
            <strong>{state.matchesPlayed > 0 ? Math.round((state.wins / state.matchesPlayed) * 100) : 0}%</strong>
          </div>
          <div className="dash-kpi-item">
            <span>Elo FACEIT</span>
            <strong>{state.elo}</strong>
          </div>
          <div className="dash-kpi-item">
            <span>Gains</span>
            <strong>{formatMoney(state.totalEarned)}</strong>
          </div>
          <div className="dash-kpi-item">
            <span>Pick&apos;Em</span>
            <strong style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              {(state.pickemMedals ?? []).find((m) => m.year === state.year)
                ? <PickemCoin year={state.year} medal={(state.pickemMedals ?? []).find((m) => m.year === state.year)!.medal} size={22} />
                : "—"}
            </strong>
          </div>
        </div>

        <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>
          Équipe de l'année
        </strong>
        <div className="row" style={{ margin: "8px 0 14px", borderLeft: "3px solid #38bdf8" }}>
          <div>
            <strong>{ceremony.bestTeam.country} {ceremony.bestTeam.name}</strong>
            <div className="muted">{ceremony.bestTeam.note}</div>
          </div>
          <span className="tag">Team of the Year</span>
        </div>

        <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>
          Distinctions individuelles
        </strong>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, margin: "8px 0 14px" }}>
          {ceremony.highlights.map((h) => (
            <div
              key={h.category}
              className="row"
              style={{ borderLeft: `3px solid ${h.isPlayer ? "#fde047" : "#94a3b8"}` }}
            >
              <div>
                <strong>{h.flag} {h.name}</strong>{" "}
                <span className="muted">{h.team ? `(${h.team})` : ""}</span>
                <div className="muted">{h.detail}</div>
              </div>
              <span className="tag" style={h.isPlayer ? { color: "#fde047" } : undefined}>
                {h.category}
              </span>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button className="btn btn-primary" onClick={handleClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
}
