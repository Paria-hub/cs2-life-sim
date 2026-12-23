import { useEffect, useMemo, useState } from "react";
import type { LangCode } from "../i18n";
import { pickLang } from "../i18n/uiText";
import { checkHofObjectives, unlockCoachRole } from "../engine/balanceEngine";
import { formatMoney, formatStars, getCareerRating, getPlayerStars } from "../engine/utils";
import type { LogEntry, PlayerState } from "../types/game";

interface EndScreenProps {
  state: PlayerState;
  badge: string;
  summary: string;
  onReplay: () => void;
  lang?: LangCode;
}

interface ReconversionDef {
  id: string;
  title: string;
  tag: string;
  desc: string;
  accent: string;
  epilogue: (state: PlayerState, rating: number) => string;
}

const RECONVERSIONS: ReconversionDef[] = [
  {
    id: "coach_t1",
    title: "Coach principal T1",
    tag: "STRATÉGIE",
    desc: "Prends la tête d'un roster d'élite derrière les joueurs sur la scène des Majors.",
    accent: "var(--accent)",
    epilogue: (s, rating) =>
      s.majorsWon > 0
        ? `Fort de ${s.majorsWon} Major(s) et d'un rating de ${rating.toFixed(2)}, ${s.name} devient un coach respecté capable de mener une nouvelle génération vers le trophée.`
        : `Avec son expérience de ${s.matchesPlayed} matchs officiels, ${s.name} construit une discipline tactique solide pour ramener son équipe au sommet Tier 1.`
  },
  {
    id: "caster_major",
    title: "Analyste / Caster de Major",
    tag: "BROADCAST",
    desc: "Rejoins le desk HLTV / BLAST pour décrypter les strats et enflammer les playoffs.",
    accent: "var(--ct)",
    epilogue: (s) =>
      `Voix incontournable de la scène depuis ${s.year}, ${s.name} analyse les plus grands duels en direct devant des centaines de milliers de spectateurs.`
  },
  {
    id: "streamer_star",
    title: "Streameur star",
    tag: "CRÉATEUR",
    desc: "Transforme ta fanbase en empire Twitch & YouTube entre watch-parties et FPL.",
    accent: "#a78bfa",
    epilogue: (s) =>
      `Parti avec ${s.fans.toLocaleString("fr-FR")} fans et ${s.ytSubs.toLocaleString("fr-FR")} abonnés YouTube, ${s.name} devient l'une des figures majeures du streaming CS2.`
  },
  {
    id: "org_founder",
    title: "Fondateur d'org esport",
    tag: "BUSINESS",
    desc: "Investis tes gains en carrière pour bâtir la prochaine grande structure mondiale.",
    accent: "var(--green)",
    epilogue: (s) =>
      `En s'appuyant sur ${formatMoney(s.totalEarned)} de revenus cumulés, ${s.name} lance son propre club et signe les futurs prodiges du matchmaking.`
  }
];

const LOG_ACCENT: Record<LogEntry["kind"], string> = {
  major: "var(--gold)",
  good: "var(--green)",
  bad: "var(--red)",
  leak: "#f97316",
  normal: "var(--border-strong)"
};

export function EndScreen({ state, badge, summary, onReplay, lang = "fr" }: EndScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rating = getCareerRating(state);
  const stars = getPlayerStars(rating);
  const winRate =
    state.matchesPlayed > 0
      ? Math.round((state.wins / state.matchesPlayed) * 100)
      : 0;

  const highlights = useMemo(() => {
    const important = state.logs.filter(
      (l) => l.kind === "major" || l.kind === "good" || l.kind === "bad" || l.kind === "leak"
    );
    const source = important.length >= 3 ? important : state.logs;
    return source.slice(0, 12);
  }, [state.logs]);

  const selectedReconversion =
    RECONVERSIONS.find((r) => r.id === selectedId) ?? null;

  const hofCheck = useMemo(() => checkHofObjectives(state), [state]);
  const isRetired = !state.banType && !badge.toLowerCase().includes("banni");

  useEffect(() => {
    if (isRetired && hofCheck.allDone) {
      unlockCoachRole();
    }
  }, [isRetired, hofCheck.allDone]);

  return (
    <div className="app-shell">
      <div className="card start-wrap" style={{ borderTop: `3px solid ${isRetired ? "var(--gold)" : "var(--red)"}` }}>
        {!isRetired && (
          <div
            className="schedule-box"
            style={{
              marginBottom: 14,
              borderLeftColor: "var(--red)",
              background: "rgba(239, 68, 68, 0.1)",
              borderColor: "rgba(239, 68, 68, 0.4)"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 4 }}>
              <strong style={{ color: "var(--red)", fontSize: 15 }}>⛔ FIN DE PARTIE — {state.banType ?? badge.toUpperCase()}</strong>
              <span className="tag tag-ko">SANCTION DÉFINITIVE</span>
            </div>
            <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>
              Ton compte et ta carrière sont définitivement bannis et inscrits au <strong>Wall of Shame</strong> (Hall of Fame).
              Reconversion <strong>Coach HoF</strong> verrouillée • Trophées suspects marqués <em>vacated</em> • Suspicion : <strong>{state.suspicion}%</strong> • Hackusations : <strong>{state.hackusations ?? 0}%</strong>.
            </div>
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12
          }}
        >
          <span className="badge">
            <span className="dot" /> {badge}
          </span>
          <span className="tag" style={{ fontFamily: "var(--mono)" }}>
            {state.year} • {state.age} ans • {state.role}
          </span>
        </div>

        <h1 className="title" style={{ marginBottom: 6 }}>
          {state.originFlag} {state.name}{" "}
          <span style={{ color: "var(--gold)" }}>— Fin de carrière</span>
        </h1>
        <p className="muted" style={{ fontSize: 14, marginBottom: 20, color: "var(--text-secondary)" }}>
          {summary}
        </p>

        {/* Career KPIs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 10,
            marginBottom: 22
          }}
        >
          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--accent)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              Elo FACEIT
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.elo}
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--gold)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              Rating Carrière
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {rating.toFixed(2)}{" "}
              <span style={{ fontSize: 12, color: "var(--gold)" }}>{formatStars(stars)}</span>
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--gold)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              Majors / S-Tier
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.majorsWon} / {state.sTierWins}
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--ct)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              MVPs / LANs
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.mvps} / {state.lansPlayed}
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--green)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              Matchs (Winrate)
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.matchesPlayed} ({winRate}%)
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--green)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              Gains totaux
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {formatMoney(state.totalEarned)}
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "#a78bfa" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              Communauté
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.fans.toLocaleString("fr-FR")} fans
            </div>
          </div>
        </div>

        {/* Post-Career Reconversion */}
        <div style={{ marginBottom: 22 }}>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--accent)",
              marginBottom: 10
            }}
          >
            Reconversion post-carrière
          </div>
          <div className="grid-2" style={{ gap: 10 }}>
            {RECONVERSIONS.map((rec) => {
              const active = selectedId === rec.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedId(rec.id)}
                  className="schedule-box"
                  style={{
                    marginBottom: 0,
                    textAlign: "left",
                    cursor: "pointer",
                    color: "var(--text)",
                    background: active ? "var(--surface-3)" : "var(--surface-2)",
                    borderColor: active ? rec.accent : "var(--border)",
                    borderLeftColor: rec.accent
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 4
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>{rec.title}</strong>
                    <span className="tag" style={{ color: rec.accent, fontSize: 10 }}>
                      {active ? "✓ CHOISI" : rec.tag}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {rec.desc}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedReconversion && (
            <div
              className="row"
              style={{
                marginTop: 10,
                borderLeft: `3px solid ${selectedReconversion.accent}`,
                background: "var(--surface-2)"
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: selectedReconversion.accent, textTransform: "uppercase", marginBottom: 2 }}>
                  Épilogue — {selectedReconversion.title}
                </div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  {selectedReconversion.epilogue(state, rating)}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* HoF Objectives & Coach Role Unlock */}
        <div className="schedule-box" style={{ marginBottom: 20, borderColor: isRetired && hofCheck.allDone ? "var(--gold)" : undefined }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            <strong style={{ fontSize: 13 }}>
              {isRetired && hofCheck.allDone
                ? "🔓 Hall of Fame complété — Rôle Coach débloqué !"
                : "🏆 Progression Hall of Fame (Rôle Coach)"}
            </strong>
            <span className={`tag ${isRetired && hofCheck.allDone ? "tag-gold" : ""}`}>
              {hofCheck.doneCount} / {hofCheck.total}
            </span>
          </div>
          <div className="grid-auto" style={{ marginBottom: 8 }}>
            {hofCheck.objectives.map((obj) => (
              <div key={obj.id} className="row" style={{ padding: "6px 10px" }}>
                <span style={{ fontSize: 12 }}>{obj.done ? "✅" : "⏳"} {obj.label}</span>
                <span className={`tag ${obj.done ? "tag-ok" : ""}`}>{obj.current} / {obj.target}</span>
              </div>
            ))}
          </div>
          <div className="muted" style={{ fontSize: 11.5 }}>
            {isRetired && hofCheck.allDone
              ? "Félicitations ! Le rôle principal Coach est débloqué sur ton profil — son gameplay dédié arrivera dans une future mise à jour."
              : "Termine une carrière en retraite en validant 100 % des objectifs HoF pour débloquer le rôle principal Coach (bientôt disponible)."}
          </div>
        </div>

        {/* Career Highlights Log */}
        <div style={{ marginBottom: 22 }}>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--accent)",
              marginBottom: 10
            }}
          >
            Moments forts de la carrière
          </div>
          {highlights.length === 0 ? (
            <div className="muted" style={{ fontSize: 13 }}>
              Aucun fait marquant enregistré pour cette carrière.
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                maxHeight: 240,
                overflowY: "auto",
                paddingRight: 4
              }}
            >
              {highlights.map((entry, idx) => (
                <div
                  key={`${entry.date}-${idx}`}
                  className="row"
                  style={{
                    borderLeft: `3px solid ${LOG_ACCENT[entry.kind]}`,
                    padding: "8px 12px"
                  }}
                >
                  <span style={{ fontSize: 12.5, color: "var(--text)" }}>{entry.text}</span>
                  <span className="muted" style={{ fontSize: 11, fontFamily: "var(--mono)", whiteSpace: "nowrap", marginLeft: 10 }}>
                    {entry.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" className="btn btn-primary" onClick={onReplay}>
            {pickLang(lang, { fr: "Nouvelle carrière", en: "New career", es: "Nueva carrera", pt: "Nova carreira", ru: "Новая карьера" })}
          </button>
        </div>
      </div>
    </div>
  );
}
