import { useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { clamp, formatMoney, getFaceitLvl } from "../../engine/utils";
import { isFplEligible, playFplMatch } from "../../engine/proCareerEngine";
import { reviewOverwatchCase } from "../../engine/overwatchAndUpgradesEngine";
import { getTrustFactorStatus } from "../../engine/prestigePerksEngine";
import { analyzeLastMatchReplay } from "../../engine/replayAnalysisEngine";
import { findActiveNemesisRivalry } from "../../engine/captainAndTryoutEngine";
import {
  computeCumulativeCtTProfile,
  computeFaceitStreak,
  filterFaceitMatches,
  getTiltAlertStatus
} from "../../engine/matchRoomV4Engine";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onStartMatch: (opts?: { isFiveStack?: boolean }) => void;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

type QueueMode = "solo" | "duo" | "trio" | "stack5";

interface QueueOption {
  id: QueueMode;
  label: string;
  maxFriends: number;
  eloBonusLabel: string;
  bonusText: string;
}

interface MockFriend {
  id: string;
  name: string;
  flag: string;
  role: string;
  elo: number;
}

interface LevelBound {
  lvl: number;
  min: number;
  max: number;
}

const MAX_FACEIT_ELO = 5000;

const LEVEL_BOUNDS: ReadonlyArray<LevelBound> = [
  { lvl: 1, min: 100, max: 500 },
  { lvl: 2, min: 501, max: 750 },
  { lvl: 3, min: 751, max: 900 },
  { lvl: 4, min: 901, max: 1050 },
  { lvl: 5, min: 1051, max: 1200 },
  { lvl: 6, min: 1201, max: 1350 },
  { lvl: 7, min: 1351, max: 1530 },
  { lvl: 8, min: 1531, max: 1750 },
  { lvl: 9, min: 1751, max: 2000 },
  { lvl: 10, min: 2001, max: MAX_FACEIT_ELO }
];

const QUEUE_OPTIONS: ReadonlyArray<QueueOption> = [
  {
    id: "solo",
    label: "Solo Q",
    maxFriends: 0,
    eloBonusLabel: "Base Elo",
    bonusText: "Solo Q • Standard Elo"
  },
  {
    id: "duo",
    label: "Duo",
    maxFriends: 1,
    eloBonusLabel: "Duo Pact",
    bonusText: "Duo = 1 friend (+Duo Pact)"
  },
  {
    id: "trio",
    label: "Trio",
    maxFriends: 2,
    eloBonusLabel: "Mid control",
    bonusText: "Trio = 2 friends • Balanced teamplay"
  },
  {
    id: "stack5",
    label: "5-Stack",
    maxFriends: 4,
    eloBonusLabel: "+3 / -2 Elo",
    bonusText: "5-Stack = 4 friends • +3 Elo win / -2 loss"
  }
];

const MOCK_FRIENDS: ReadonlyArray<MockFriend> = [
  { id: "luka7", name: "Luka7", flag: "🇫🇷", role: "Entry", elo: 1680 },
  { id: "mikkel_dk", name: "MikkelDK", flag: "🇩🇰", role: "IGL", elo: 1920 },
  { id: "ramiro_br", name: "RamiroBR", flag: "🇧🇷", role: "Lurker", elo: 1540 },
  { id: "nox_pl", name: "NoxPL", flag: "🇵🇱", role: "Support", elo: 1810 }
];

const LADDER_STEPS: ReadonlyArray<{
  id: string;
  label: string;
  minElo: number;
  desc: string;
}> = [
  { id: "pugs", label: "Pugs Faceit", minElo: 100, desc: "LVL 1–10" },
  { id: "fplc", label: "FPL-C", minElo: 2600, desc: "2600+ Elo" },
  { id: "fpl", label: "FPL", minElo: 3400, desc: "3400+ Elo" }
];

function getLevelColor(lvl: number): string {
  if (lvl >= 10) return "#ff5722";
  if (lvl >= 8) return "#f59e0b";
  if (lvl >= 4) return "#eab308";
  return "#22c55e";
}

function getCurrentLadderStep(elo: number): string {
  if (elo >= 3400) return "FPL";
  if (elo >= 2600) return "FPL-C";
  return "Pugs Faceit";
}

export function FaceitTab({ state, onStartMatch, onUpdate, notify, lang = "fr" }: Props) {
  const [queueMode, setQueueMode] = useState<QueueMode>("solo");
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);

  const lvl = getFaceitLvl(state.elo);
  const levelBound = LEVEL_BOUNDS[lvl - 1] ?? LEVEL_BOUNDS[0]!;
  const isMaxLevel = lvl >= 10;
  const isMaxElo = state.elo >= MAX_FACEIT_ELO;
  const lvlColor = getLevelColor(lvl);

  const progressPct = isMaxElo
    ? 100
    : clamp(
        Math.round(
          ((state.elo - levelBound.min) / Math.max(1, levelBound.max - levelBound.min)) * 100
        ),
        0,
        100
      );

  const nextLevelLabel = isMaxLevel
    ? `MAX ${MAX_FACEIT_ELO}`
    : `LVL ${lvl + 1} (${levelBound.max + 1} Elo)`;

  const activeQueue = QUEUE_OPTIONS.find((q) => q.id === queueMode) ?? QUEUE_OPTIONS[0]!;
  const playDisabled = state.ap <= 0 || state.stats.energy < 16;
  const currentLadder = getCurrentLadderStep(state.elo);
  const rivalry = state.nemesisNames && state.nemesisNames.length > 0 ? findActiveNemesisRivalry(state) : null;

  const handleSelectMode = (option: QueueOption) => {
    setQueueMode(option.id);
    if (option.maxFriends === 0) {
      setSelectedFriends([]);
    } else if (option.id === "stack5") {
      setSelectedFriends(MOCK_FRIENDS.map((f) => f.id));
    } else if (selectedFriends.length > option.maxFriends) {
      setSelectedFriends((prev) => prev.slice(0, option.maxFriends));
    }
    notify(`FACEIT: ${option.label} (${option.eloBonusLabel})`);
  };

  const handleToggleFriend = (friend: MockFriend) => {
    if (queueMode === "solo") {
      notify(pickLang(lang, { fr: "Passe en Duo, Trio ou 5-Stack pour inviter des amis.", en: "Switch to Duo, Trio or 5-Stack to invite friends.", es: "Cambia a Duo, Trio o 5-Stack para invitar amigos.", pt: "Mude para Duo, Trio ou 5-Stack para convidar amigos.", ru: "Выбери Duo, Trio или 5-Stack для приглашения друзей.", de: "Wechsle zu Duo, Trio oder 5-Stack für Freunde." }));
      return;
    }

    setSelectedFriends((prev) => {
      if (prev.includes(friend.id)) {
        return prev.filter((id) => id !== friend.id);
      }
      if (prev.length >= activeQueue.maxFriends) {
        notify(`${activeQueue.label} max ${activeQueue.maxFriends}`);
        return prev;
      }
      return [...prev, friend.id];
    });
  };

  const handleStart = () => {
    if (playDisabled) {
      if (state.ap <= 0) {
        notify(pickLang(lang, { fr: "Plus d'AP disponibles aujourd'hui.", en: "No AP left today.", es: "Sin AP hoy.", pt: "Sem AP hoje.", ru: "Нет AP на сегодня.", de: "Keine AP mehr übrig." }));
      } else {
        notify(pickLang(lang, { fr: "Énergie insuffisante (16 minimum requis pour jouer).", en: "Not enough energy (16 minimum required).", es: "Energía insuficiente (mín. 16).", pt: "Energia insuficiente (mín. 16).", ru: "Мало энергии (минимум 16).", de: "Zu wenig Energie (min. 16)." }));
      }
      return;
    }
    onStartMatch({ isFiveStack: queueMode === "stack5" && selectedFriends.length === 4 });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* LOT DP — Active Nemesis Rivalry Banner */}
      {rivalry && (
        <div
          className="card"
          style={{
            padding: "8px 12px",
            borderColor: "rgba(239, 68, 68, 0.55)",
            background: "rgba(239, 68, 68, 0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 6,
            fontSize: 12
          }}
        >
          <strong>⚔️ {pickLang(lang, { fr: "RIVALITÉ ACTIVE", en: "ACTIVE RIVALRY", es: "RIVALIDAD ACTIVA", pt: "RIVALIDADE ATIVA", ru: "АКТИВНОЕ СОПЕРНИЧЕСТВО", de: "AKTIVE RIVALITÄT" })}: {rivalry.rivalName} (+2 Rep / +400 Fans)</strong>
        </div>
      )}

      {/* Analyse de Démo Anti-Cheat (15+ matchs & 1500+ Elo) */}
      <div className="card" style={{ padding: "10px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <strong>👁️ {pickLang(lang, { fr: "Analyse de Démo Anti-Cheat", en: "Anti-Cheat Demo Review", es: "Revisión Anti-Cheat", pt: "Revisão Anti-Cheat", ru: "Разбор демо", de: "Anti-Cheat Demo-Analyse" })}</strong>
            {(() => {
              const tf = getTrustFactorStatus(state);
              return <span className={`tag tag-${tf.tone}`} style={{ marginLeft: 8 }}>🛡️ {tf.label}</span>;
            })()}
            <div className="muted" style={{ fontSize: 11.5 }}>
              {(state.matchesPlayed >= 15 && state.elo >= 1500)
                ? `1×/${pickLang(lang, { fr: "mois", en: "mo", es: "mes", pt: "mês", ru: "мес", de: "Mon." })} • +${formatMoney(150, lang)}, +3 Rep, +1 Sense`
                : `🔒 ${pickLang(lang, { fr: "15 matchs & 1 500 Elo requis", en: "15 matches & 1,500 Elo required", es: "15 partidos y 1,500 Elo", pt: "15 jogos e 1,500 Elo", ru: "15 матчей и 1500 Elo", de: "15 Matches & 1.500 Elo" })}`}
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={state.matchesPlayed < 15 || state.elo < 1500 || state.overwatchMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}`}
              onClick={() => {
                const res = reviewOverwatchCase(state, "guilty", lang);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              🚫 {pickLang(lang, { fr: "Suspect Coupable", en: "Guilty", es: "Culpable", pt: "Culpado", ru: "Виновен", de: "Schuldig" })}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={state.matchesPlayed < 15 || state.elo < 1500 || state.overwatchMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}`}
              onClick={() => {
                const res = reviewOverwatchCase(state, "clean", lang);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              ✅ {pickLang(lang, { fr: "Joueur Clean", en: "Clean", es: "Limpio", pt: "Limpo", ru: "Чист", de: "Sauber" })}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={state.replayAnalyzedDayKey === `${state.year}-${state.month + 1}-${state.day}` || state.recentMatches.length === 0 || state.ap < 1}
              onClick={() => {
                const res = analyzeLastMatchReplay(state, lang);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              🎥 Replay (-1 AP)
            </button>
          </div>
        </div>
      </div>

      {/* FACEIT Level Pill & Progression Ladder */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 12
          }}
        >
          <div>
            <h2>{tr(lang, "FACEIT — Matchmaking CS2")}</h2>
            <div className="muted" style={{ marginTop: 2 }}>
              Pugs Faceit → FPL-C → FPL • {pickLang(lang, { fr: "Rang actuel :", en: "Current rank:", es: "Rango actual:", pt: "Rank atual:", ru: "Текущий ранг:", de: "Aktueller Rang:" })} <strong>{currentLadder}</strong>
            </div>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 14px",
              borderRadius: 999,
              border: `1.5px solid ${lvlColor}`,
              background: "rgba(15, 23, 42, 0.75)",
              fontFamily: "var(--mono)",
              fontWeight: 800,
              fontSize: 13
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                background: lvlColor,
                display: "inline-block"
              }}
            />
            <span>
              LVL {lvl} • {state.elo} Elo
            </span>
          </div>
        </div>

        {/* Progress toward next level or MAX 4100 */}
        <div style={{ marginBottom: 12 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12,
              marginBottom: 4
            }}
          >
            <span className="muted">
              {isMaxElo
                ? `Sommet atteint — MAX ${MAX_FACEIT_ELO}`
                : isMaxLevel
                ? `Progression vers MAX ${MAX_FACEIT_ELO}`
                : `Progression vers ${nextLevelLabel}`}
            </span>
            <span style={{ fontFamily: "var(--mono)", fontWeight: 700 }}>
              {isMaxElo ? `MAX ${MAX_FACEIT_ELO}` : `${progressPct}%`}
            </span>
          </div>
          <div className="stat-bar" style={{ height: 10 }}>
            <div
              className="stat-fill"
              style={{
                width: `${progressPct}%`,
                background: isMaxLevel
                  ? "linear-gradient(90deg, var(--accent), #ff5722)"
                  : "linear-gradient(90deg, var(--ct), var(--accent))"
              }}
            />
          </div>
        </div>

        {/* LOT JA — Streak / Tilt Alert + CT vs T Profile */}
        {(() => {
          const faceitOnly = filterFaceitMatches(state.recentMatches);
          const streak = computeFaceitStreak(faceitOnly);
          const tiltAlert = getTiltAlertStatus(streak, state.stats.mental);
          const faceitTrace =
            state.lastMatchTrace && (!state.lastMatchTrace.competition || state.lastMatchTrace.competition === "faceit")
              ? state.lastMatchTrace
              : undefined;
          const sideProfile = computeCumulativeCtTProfile(faceitOnly, faceitTrace);
          const lastRec = faceitOnly[0];
          const breakdown = lastRec?.eloBreakdown ?? null;
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {streak.count >= 2 && (
                  <span className={`tag ${streak.kind === "win" ? "tag-ok" : "tag-ko"}`} style={{ fontSize: 11 }}>
                    {streak.kind === "win"
                      ? pickLang(lang, { fr: `🔥 Série : ${streak.count}V`, en: `🔥 Streak: ${streak.count}W`, es: `🔥 Racha: ${streak.count}V`, pt: `🔥 Série: ${streak.count}V`, ru: `🔥 Серия: ${streak.count}В`, de: `🔥 Serie: ${streak.count}S` })
                      : pickLang(lang, { fr: `🧊 Série : ${streak.count}D`, en: `🧊 Slump: ${streak.count}L`, es: `🧊 Racha: ${streak.count}D`, pt: `🧊 Queda: ${streak.count}D`, ru: `🧊 Спад: ${streak.count}П`, de: `🧊 Serie: ${streak.count}N` })}
                  </span>
                )}
                <span className="tag" style={{ fontSize: 11, fontFamily: "var(--mono)" }}>
                  🛡️ CT {sideProfile.ctAvg.toFixed(2)} R • 💣 T {sideProfile.tAvg.toFixed(2)} R
                </span>
                {lastRec && breakdown && (
                  <span
                    className="tag"
                    style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}
                    title={pickLang(lang, {
                      fr: "Détail Elo réel du dernier match FACEIT (Base ± Série ± Stack ± MVP)",
                      en: "Actual last FACEIT Elo breakdown (Base ± Streak ± Stack ± MVP)",
                      es: "Detalle Elo real último FACEIT (Base ± Racha ± Stack ± MVP)",
                      pt: "Detalhe Elo real último FACEIT (Base ± Série ± Stack ± MVP)",
                      ru: "Реальные детали Elo FACEIT (База ± Серия ± Стак ± MVP)",
                      de: "Echte FACEIT-Elo-Aufschlüsselung (Basis ± Serie ± Stack ± MVP)"
                    })}
                  >
                    FACEIT Δ Elo: {breakdown.base >= 0 ? `+${breakdown.base}` : breakdown.base}
                    {breakdown.streakBonus > 0 ? ` +${breakdown.streakBonus}🔥` : breakdown.streakBonus < 0 ? ` ${breakdown.streakBonus}🧊` : ""}
                    {breakdown.lobbyBonus !== 0 ? ` ${breakdown.lobbyBonus > 0 ? `+${breakdown.lobbyBonus}` : breakdown.lobbyBonus}👥` : ""}
                    {breakdown.mvpBonus > 0 ? ` +${breakdown.mvpBonus}⭐` : ""}
                    {breakdown.cappedAt5000 ? ` = ${lastRec.eloDelta >= 0 ? `+${lastRec.eloDelta}` : lastRec.eloDelta} · CAP 5000` : ""}
                  </span>
                )}
                {lastRec && !breakdown && (
                  <span className="tag" style={{ fontSize: 10.5, fontFamily: "var(--mono)" }}>
                    FACEIT Δ Elo: {lastRec.eloDelta >= 0 ? `+${lastRec.eloDelta}` : lastRec.eloDelta}
                  </span>
                )}
              </div>
              {tiltAlert.show && tiltAlert.level === "warn" && (
                <div
                  className="row"
                  style={{ padding: "5px 10px", fontSize: 11.5, borderColor: "rgba(239, 68, 68, 0.55)", background: "rgba(239, 68, 68, 0.08)" }}
                  role="status"
                >
                  <span>
                    🧘 {pickLang(lang, {
                      fr: "Alerte Tilt : série difficile ou mental bas — pense à une pause / psy esport avant de relancer !",
                      en: "Tilt Warning: rough slump or low mental — consider a quick reset / sports psych before queuing!",
                      es: "Alerta Tilt: mala racha o mental bajo — ¡haz una pausa antes de volver a jugar!",
                      pt: "Alerta Tilt: sequência ruim ou mental baixo — faça uma pausa antes de jogar!",
                      ru: "Осторожно, тильт: серия поражений или низкий ментал — сделай паузу!",
                      de: "Tilt-Warnung: Pechsträhne oder tiefes Mental — mach kurz Pause!"
                    })}
                  </span>
                </div>
              )}
            </div>
          );
        })()}

        {/* Ladder step strip */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {LADDER_STEPS.map((step) => {
            const reached = state.elo >= step.minElo;
            const active = currentLadder === step.label;
            return (
              <div
                key={step.id}
                style={{
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: active
                    ? "1.5px solid var(--accent)"
                    : reached
                    ? "1px solid rgba(56, 193, 114, 0.45)"
                    : "1px solid var(--border)",
                  background: active
                    ? "var(--accent-soft)"
                    : reached
                    ? "rgba(56, 193, 114, 0.1)"
                    : "var(--bg)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 6
                }}
              >
                <span style={{ fontWeight: active ? 800 : 600, fontSize: 12.5 }}>
                  {step.label}
                </span>
                <span className="muted" style={{ fontSize: 11, fontFamily: "var(--mono)" }}>
                  {step.desc}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Queue Stack Selector + Launch Action */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 10
          }}
        >
          <div>
            <h3>{pickLang(lang, { fr: "File d'attente & Stack", en: "Queue & Stack", es: "Cola y Stack", pt: "Fila e Stack", ru: "Очередь и стак", de: "Warteschlange & Stack" })}</h3>
            <div className="muted">{activeQueue.bonusText}</div>
          </div>
          <span className={`tag ${queueMode === "solo" ? "tag-gold" : "tag-ok"}`}>
            {activeQueue.label} • {activeQueue.eloBonusLabel}
          </span>
        </div>

        {/* Stack buttons */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            gap: 8,
            marginBottom: 12
          }}
        >
          {QUEUE_OPTIONS.map((option) => {
            const isActive = queueMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`btn btn-sm ${isActive ? "btn-primary" : ""}`}
                onClick={() => handleSelectMode(option)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 2,
                  padding: "8px 10px"
                }}
              >
                <span style={{ fontWeight: 800 }}>{option.label}</span>
                <span style={{ fontSize: 10.5, opacity: 0.9 }}>
                  {option.eloBonusLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mock Friends Checkboxes */}
        <div className="schedule-box" style={{ marginBottom: 12 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8
            }}
          >
            <strong style={{ fontSize: 13 }}>
              {pickLang(lang, { fr: "Amis disponibles", en: "Available friends", es: "Amigos disponibles", pt: "Amigos disponíveis", ru: "Друзья", de: "Verfügbare Freunde" })} ({selectedFriends.length}/{activeQueue.maxFriends})
            </strong>
            <span className="muted" style={{ fontSize: 11.5 }}>
              {queueMode === "solo"
                ? pickLang(lang, { fr: "Solo Q = Elo standard (aucun ami invité)", en: "Solo Q = standard Elo (no friends invited)", es: "Solo Q = Elo estándar", pt: "Solo Q = Elo padrão", ru: "Solo Q = стандартное Elo", de: "Solo Q = Standard-Elo" })
                : queueMode === "stack5"
                  ? `4/4 (${selectedFriends.length}/4) • +3 / -2 Elo`
                  : pickLang(lang, { fr: `Sélectionne jusqu'à ${activeQueue.maxFriends} ami(s)`, en: `Select up to ${activeQueue.maxFriends} friend(s)`, es: `Elige hasta ${activeQueue.maxFriends} amigo(s)`, pt: `Escolha até ${activeQueue.maxFriends} amigo(s)`, ru: `Выбери до ${activeQueue.maxFriends} др.`, de: `Wähle bis zu ${activeQueue.maxFriends} Freund(e)` })}
            </span>
          </div>

          <div className="grid-2" style={{ gap: 8 }}>
            {MOCK_FRIENDS.map((friend) => {
              const checked = selectedFriends.includes(friend.id);
              const disabled = queueMode === "solo";
              return (
                <label
                  key={friend.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "7px 10px",
                    borderRadius: 8,
                    border: checked
                      ? "1px solid var(--accent)"
                      : "1px solid var(--border)",
                    background: checked ? "var(--accent-soft)" : "var(--bg)",
                    cursor: disabled ? "not-allowed" : "pointer",
                    opacity: disabled ? 0.55 : 1,
                    fontSize: 12.5
                  }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => handleToggleFriend(friend)}
                    />
                    <span>
                      {friend.flag} <strong>{friend.name}</strong>
                    </span>
                    <span className="muted" style={{ fontSize: 11 }}>
                      {friend.role}
                    </span>
                  </span>
                  <span className="tag" style={{ fontFamily: "var(--mono)" }}>
                    {friend.elo}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Play Button */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10
          }}
        >
          <div className="muted" style={{ fontSize: 12 }}>
            AP : <strong>{state.ap}/{state.apMax}</strong> • {pickLang(lang, { fr: "Énergie", en: "Energy", es: "Energía", pt: "Energia", ru: "Энергия", de: "Energie" })}:{" "}
            <strong
              style={{
                color: state.stats.energy < 16 ? "var(--red)" : undefined
              }}
            >
              {state.stats.energy}/100
            </strong>
            {state.stats.energy < 16 && ` (min 16)`}
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={playDisabled}
            onClick={handleStart}
          >
            ▶ {tr(lang, "Jouer")} (-1 AP)
          </button>
        </div>
      </div>

      {/* FPL / Rank S Pro Queue */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>⚡ {pickLang(lang, { fr: "FPL / Rank S (Sur invitation)", en: "FPL / Rank S (Invite-only)", es: "FPL / Rank S (Por invitación)", pt: "FPL / Rank S (Convite)", ru: "FPL / Rank S (По инвайту)", de: "FPL / Rank S (Auf Einladung)" })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: `Débloqué à FACEIT Lvl 10 (2001+ Elo) ou ESEA Rank A+ • ${state.fplWeeklyPoints ?? 0} pts • ${state.fplSeasonWins ?? 0} victoires`, en: `Unlocked at FACEIT Lvl 10 (2001+ Elo) or ESEA Rank A+ • ${state.fplWeeklyPoints ?? 0} pts • ${state.fplSeasonWins ?? 0} wins`, es: `FACEIT Lvl 10 o ESEA Rank A+ • ${state.fplWeeklyPoints ?? 0} pts • ${state.fplSeasonWins ?? 0} vic.`, pt: `FACEIT Lvl 10 ou ESEA Rank A+ • ${state.fplWeeklyPoints ?? 0} pts • ${state.fplSeasonWins ?? 0} vit.`, ru: `FACEIT Lvl 10 или ESEA Rank A+ • ${state.fplWeeklyPoints ?? 0} очк. • ${state.fplSeasonWins ?? 0} побед`, de: `FACEIT Lvl 10 oder ESEA Rank A+ • ${state.fplWeeklyPoints ?? 0} Pkt • ${state.fplSeasonWins ?? 0} Siege` })}
            </div>
          </div>
          {(() => {
            const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
            const fplUsed = state.fplMonthKey === mk ? (state.fplMatchesThisMonth ?? 0) : 0;
            const fplDisabled = !isFplEligible(state) || state.ap < 1 || state.stats.energy < 12 || fplUsed >= 4;
            return (
              <button
                className="btn btn-primary btn-sm"
                disabled={fplDisabled}
                onClick={() => {
                  const res = playFplMatch(state);
                  if (!res.ok) {
                    notify(res.reason ?? pickLang(lang, { fr: "Indisponible.", en: "Unavailable.", es: "No disponible.", pt: "Indisponível.", ru: "Недоступно.", de: "Nicht verfügbar." }));
                    return;
                  }
                  const msg = res.won
                    ? pickLang(lang, { fr: `⚡ Victoire FPL/Rank S (+${res.pointsDelta} pts, +${formatMoney(res.cash, lang)})`, en: `⚡ FPL/Rank S Win (+${res.pointsDelta} pts, +${formatMoney(res.cash, lang)})`, es: `⚡ Victoria FPL/Rank S (+${res.pointsDelta} pts, +${formatMoney(res.cash, lang)})`, pt: `⚡ Vitória FPL/Rank S (+${res.pointsDelta} pts, +${formatMoney(res.cash, lang)})`, ru: `⚡ Победа FPL/Rank S (+${res.pointsDelta} очк., +${formatMoney(res.cash, lang)})`, de: `⚡ FPL/Rank S Sieg (+${res.pointsDelta} Pkt, +${formatMoney(res.cash, lang)})` })
                    : pickLang(lang, { fr: `⚡ Défaite FPL/Rank S (${res.pointsDelta} pts)`, en: `⚡ FPL/Rank S Loss (${res.pointsDelta} pts)`, es: `⚡ Derrota FPL/Rank S (${res.pointsDelta} pts)`, pt: `⚡ Derrota FPL/Rank S (${res.pointsDelta} pts)`, ru: `⚡ Поражение FPL/Rank S (${res.pointsDelta} очк.)`, de: `⚡ FPL/Rank S Niederlage (${res.pointsDelta} Pkt)` });
                  onUpdate(res.next, msg);
                  notify(msg);
                }}
              >
                {isFplEligible(state)
                  ? pickLang(lang, {
                      fr: `Jouer FPL / Rank S (-1 AP • ${fplUsed}/4)`,
                      en: `Play FPL / Rank S (-1 AP • ${fplUsed}/4)`,
                      es: `Jugar FPL / Rank S (-1 AP • ${fplUsed}/4)`,
                      pt: `Jogar FPL / Rank S (-1 AP • ${fplUsed}/4)`,
                      ru: `Играть FPL / Rank S (-1 AP • ${fplUsed}/4)`,
                      de: `FPL / Rank S spielen (-1 AP • ${fplUsed}/4)`
                    })
                  : pickLang(lang, { fr: "🔒 Lvl 10 / Rank A+ requis", en: "🔒 Lvl 10 / Rank A+ required", es: "🔒 Lvl 10 / Rank A+", pt: "🔒 Lvl 10 / Rank A+", ru: "🔒 Нужен Lvl 10 / Rank A+", de: "🔒 Lvl 10 / Rank A+ nötig" })}
              </button>
            );
          })()}
        </div>
      </div>

      {/* LOT CS — Timeline Round-par-Round du Dernier Match */}
      {state.lastMatchTrace && (!state.lastMatchTrace.competition || state.lastMatchTrace.competition === "faceit") && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            <h3 style={{ margin: 0 }}>🎬 {pickLang(lang, { fr: "Timeline du match", en: "Match Timeline", es: "Timeline del partido", pt: "Timeline da partida", ru: "Таймлайн матча", de: "Match-Timeline" })} ({state.lastMatchTrace.map} • {state.lastMatchTrace.finalScore})</h3>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              {state.lastMatchTrace.startSide && (
                <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                  {state.lastMatchTrace.startSide} → {state.lastMatchTrace.side}
                </span>
              )}
              {state.lastMatchTrace.halftimeScore && (
                <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                  HT {state.lastMatchTrace.halftimeScore}
                </span>
              )}
              {state.lastMatchTrace.overtimePlayed && (
                <span className="tag tag-gold" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                  🔥 OT
                </span>
              )}
              {(typeof state.lastMatchTrace.ctRating === "number" || typeof state.lastMatchTrace.tRating === "number") && (
                <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                  CT {(state.lastMatchTrace.ctRating ?? state.lastMatchTrace.rating).toFixed(2)} • T {(state.lastMatchTrace.tRating ?? state.lastMatchTrace.rating).toFixed(2)}
                </span>
              )}
              {typeof state.lastMatchTrace.adr === "number" && (
                <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                  {state.lastMatchTrace.adr} ADR • {state.lastMatchTrace.hsPct ?? 45}% HS
                </span>
              )}
              {state.lastMatchTrace.mvpName && (
                <span className="tag tag-gold" style={{ fontSize: 10.5 }}>
                  ⭐ {state.lastMatchTrace.mvpName}
                </span>
              )}
              <span className={`tag ${state.lastMatchTrace.won ? "tag-ok" : "tag-ko"}`}>
                {state.lastMatchTrace.won ? "W" : "L"} • {state.lastMatchTrace.rating.toFixed(2)} R • {state.lastMatchTrace.eloDelta >= 0 ? `+${state.lastMatchTrace.eloDelta}` : state.lastMatchTrace.eloDelta} Elo
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {state.lastMatchTrace.rounds.map((r) => (
              <span
                key={r.roundIdx}
                className={`tag ${r.won ? "tag-ok" : "tag-ko"}`}
                title={`${r.label} (${r.buyType.toUpperCase()} • ${r.pct}% win prob)`}
                style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}
              >
                R{r.roundIdx} [{r.buyType}] {r.us}-{r.them}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recent Faceit Matches */}
      {(() => {
        const faceitRecent = filterFaceitMatches(state.recentMatches);
        return (
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8
          }}
        >
          <h3>Recent Faceit Matches</h3>
          <span className="tag">{faceitRecent.length}</span>
        </div>

        {faceitRecent.length === 0 ? (
          <div className="muted" style={{ fontSize: 13 }}>
            {pickLang(lang, {
              fr: "Aucun match enregistré pour le moment. Lance un match FACEIT pour voir ton historique.",
              en: "No matches recorded yet. Play a FACEIT match to see your history.",
              es: "Sin partidos registrados aún. Juega un partido FACEIT.",
              pt: "Nenhuma partida registrada ainda. Jogue uma partida FACEIT.",
              ru: "Матчей пока нет. Сыграй матч FACEIT.",
              de: "Noch keine Matches gespeichert. Spiele ein FACEIT-Match."
            })}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {faceitRecent.slice(0, 12).map((m, i) => (
              <div key={`${m.date}-${m.enemy}-${i}`} className="row">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap"
                  }}
                >
                  <span className={`tag ${m.won ? "tag-ok" : "tag-ko"}`}>
                    {m.won ? "W" : "L"}
                  </span>
                  <strong>{m.score}</strong>
                  <span>{m.map}</span>
                  <span className="tag">{m.side}</span>
                  <span className="muted" style={{ fontSize: 12 }}>
                    vs {m.enemy}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    fontFamily: "var(--mono)",
                    fontSize: 12
                  }}
                >
                  <span
                    style={{
                      color: m.eloDelta >= 0 ? "var(--green)" : "var(--red)",
                      fontWeight: 700
                    }}
                  >
                    {m.eloDelta >= 0 ? `+${m.eloDelta}` : m.eloDelta} Elo
                  </span>
                  <span>{m.rating.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
        );
      })()}
    </div>
  );
}
