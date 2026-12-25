import { useEffect, useRef, useState } from "react";
import { getActiveMapPoolForDate, getMatchRulesForDate, MAP_SIDE_BIAS_EXT, type OfficialMap } from "../data/mapPoolsByEra";
import { pickMatchScenario, type MatchScenarioDef, type ScenarioChoice } from "../data/roleScenarios";
import { canUseCheatToggle, computeCheatRoundImpact, type BanReasonType, type CheatMatchContext } from "../engine/integrityEngine";
import { calcOfficialFaceitElo, clamp } from "../engine/utils";
import { isSoundEnabled, playArenaCue, toggleSound } from "../engine/sound";
import { computeNextTeamCash, getBuyTypeWinBonus, getLossBonusAmount, type BuyType } from "../engine/matchEconAndHardeningEngine";
import { randIntWithRng, stepSeededRng } from "../engine/seedRngEngine";
import type { LangCode, MatchRecord, PlayerState } from "../types/game";

interface LobbyPlayer {
  name: string;
  flag: string;
  elo: number;
  isYou?: boolean;
  k?: number;
  d?: number;
  rating?: number;
}

interface Props {
  state: PlayerState;
  lang?: LangCode;
  context?: CheatMatchContext;
  onCancel: () => void;
  onCheatTick?: (suspDelta: number, hackDelta: number, mentalDelta: number) => void;
  onBanned?: (banType: BanReasonType, summary: string) => void;
  onComplete: (result: {
    record: MatchRecord;
    eloDelta: number;
    won: boolean;
    rating: number;
    cheatSuspicionDelta?: number;
    cheatHackDelta?: number;
    cheatMentalDelta?: number;
    scenarioRepDelta?: number;
    scenarioFanDelta?: number;
    interviewFx: { mental?: number; rep?: number; form?: number };
  }) => void;
}

const SERVERS = [
  { id: "paris", label: "🇫🇷 Paris", ping: "18ms" },
  { id: "frankfurt", label: "🇩🇪 Frankfurt", ping: "26ms" },
  { id: "stockholm", label: "🇸🇪 Stockholm", ping: "39ms" }
] as const;

const SERVER_CONNECT_CMD = "connect 185.242.11.4:27015";

export function MatchRoom({ state, lang = "fr", context = "online", onCancel, onCheatTick, onBanned, onComplete }: Props) {
  const isFr = lang === "fr";
  const [phase, setPhase] = useState<"veto" | "knife" | "play" | "interview">("veto");
  const [arenaAudio, setArenaAudio] = useState(() => isSoundEnabled());
  const [buyType, setBuyType] = useState<BuyType>("full");
  const [teamCash, setTeamCash] = useState(4200);
  const [lossStreak, setLossStreak] = useState(0);
  const hasCheatGear = canUseCheatToggle(state);
  const [cheatActive, setCheatActive] = useState(false);
  const [accumSusp, setAccumSusp] = useState(0);
  const [accumHack, setAccumHack] = useState(0);
  const [accumMental, setAccumMental] = useState(0);
  const [accumRep, setAccumRep] = useState(0);
  const [accumFans, setAccumFans] = useState(0);
  const roundLockRef = useRef(false);
  const scenarioResolvedRef = useRef(false);
  const matchRngRef = useRef<(() => number) | null>(null);
  const getRng = () => {
    if (!matchRngRef.current) {
      matchRngRef.current = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.matchesPlayed * 37 + state.month * 7);
    }
    return matchRngRef.current;
  };
  const nextInt = (min: number, max: number) => randIntWithRng(getRng(), min, max);
  const eraRules = getMatchRulesForDate(state.year, state.month);
  const eraPool = getActiveMapPoolForDate(state.year, state.month);
  const [remainingMaps, setRemainingMaps] = useState<string[]>(() => [...eraPool]);
  const [pickedMap, setPickedMap] = useState<string>(() => eraPool[0] ?? "Mirage");
  const [activeScenario, setActiveScenario] = useState<MatchScenarioDef | null>(null);
  const [scenarioShown, setScenarioShown] = useState(false);
  const [side, setSide] = useState<"CT" | "T">("CT");
  const [serverId, setServerId] = useState<typeof SERVERS[number]["id"]>("paris");
  const [ipToast, setIpToast] = useState<string | null>(null);
  const [timeoutUsed, setTimeoutUsed] = useState(false);
  const [timeoutRounds, setTimeoutRounds] = useState(0);
  const [oppElo] = useState(() => Math.max(500, state.elo + nextInt(-140, 140)));

  const [us, setUs] = useState(0);
  const [them, setThem] = useState(0);
  const [log, setLog] = useState<string[]>([]);

  // Mini-jeu timing
  const [cursor, setCursor] = useState(10);
  const dirRef = useRef(1);
  const zoneWidth = Math.max(8, 22 - Math.round(state.tiltLevel * 0.12));
  const zoneLeft = 50 - zoneWidth / 2;

  // Lobby 5v5
  const [allies] = useState<LobbyPlayer[]>(() => [
    { name: state.name, flag: state.originFlag, elo: state.elo, isYou: true },
    { name: "Kairo12", flag: "🇫🇷", elo: Math.max(500, state.elo + nextInt(-80, 80)) },
    { name: "Soren77", flag: "🇩🇰", elo: Math.max(500, state.elo + nextInt(-80, 80)) },
    { name: "Trixy09", flag: "🇸🇪", elo: Math.max(500, state.elo + nextInt(-80, 80)) },
    { name: "Valk31", flag: "🇵🇱", elo: Math.max(500, state.elo + nextInt(-80, 80)) }
  ]);
  const [opps] = useState<LobbyPlayer[]>(() => [
    { name: "Daxen44", flag: "🇷🇺", elo: Math.max(500, oppElo + nextInt(-80, 80)) },
    { name: "Nylz88", flag: "🇺🇦", elo: Math.max(500, oppElo + nextInt(-80, 80)) },
    { name: "Brax23", flag: "🇩🇪", elo: Math.max(500, oppElo + nextInt(-80, 80)) },
    { name: "Mavik55", flag: "🇫🇮", elo: Math.max(500, oppElo + nextInt(-80, 80)) },
    { name: "PyroX19", flag: "🇪🇸", elo: Math.max(500, oppElo + nextInt(-80, 80)) }
  ]);

  const [finalScoreboard, setFinalScoreboard] = useState<LobbyPlayer[]>([]);
  const submittedRef = useRef(false);
  const pendingResultRef = useRef<Parameters<Props["onComplete"]>[0] | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    return () => {
      if (!submittedRef.current && pendingResultRef.current) {
        submittedRef.current = true;
        onCompleteRef.current(pendingResultRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (phase !== "play") return;
    const id = window.setInterval(() => {
      setCursor((prev) => {
        let next = prev + dirRef.current * 2.8;
        if (next >= 96) { dirRef.current = -1; next = 96; }
        if (next <= 2) { dirRef.current = 1; next = 2; }
        return next;
      });
    }, 28);
    return () => window.clearInterval(id);
  }, [phase]);

  const banMap = (m: string) => {
    const next = remainingMaps.filter((x) => x !== m);
    if (next.length > 1) {
      const botBan = next[nextInt(0, next.length - 1)];
      const after = next.filter((x) => x !== botBan);
      if (after.length === 1) {
        setPickedMap(after[0] ?? m);
        setRemainingMaps(after);
        setPhase("knife");
        return;
      }
      setRemainingMaps(after);
    } else if (next.length === 1) {
      setPickedMap(next[0] ?? m);
      setRemainingMaps(next);
      setPhase("knife");
    }
  };

  const finishMatch = (finalUs: number, finalThem: number) => {
    const rng = getRng();
    const won = finalUs > finalThem;
    const rating = Number((won ? 1.08 + rng() * 0.42 : 0.72 + rng() * 0.34).toFixed(2));
    setFinalScoreboard(
      allies.map((p) => ({
        ...p,
        k: p.isYou ? Math.round(11 + rating * 10) : nextInt(9, 22),
        d: p.isYou ? Math.max(7, Math.round(21 - rating * 5)) : nextInt(10, 20),
        rating: p.isYou ? rating : Number((0.76 + rng() * 0.56).toFixed(2))
      })).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    );
    const delta = calcOfficialFaceitElo(state.elo, oppElo, won);
    pendingResultRef.current = {
      won,
      eloDelta: delta,
      rating,
      cheatSuspicionDelta: onCheatTick ? 0 : accumSusp,
      cheatHackDelta: onCheatTick ? 0 : accumHack,
      cheatMentalDelta: onCheatTick ? 0 : accumMental,
      scenarioRepDelta: accumRep,
      scenarioFanDelta: accumFans,
      interviewFx: {},
      record: {
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`,
        enemy: `Mix ${oppElo}`,
        map: pickedMap,
        score: `${finalUs}-${finalThem}`,
        won,
        rating,
        eloDelta: delta,
        side
      }
    };
    setUs(finalUs);
    setThem(finalThem);
    setPhase("interview");
  };

  const copyServerIp = () => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(SERVER_CONNECT_CMD).catch(() => {});
    }
    setIpToast(`Copié : ${SERVER_CONNECT_CMD}`);
    setLog((prev) => [`📋 ${SERVER_CONNECT_CMD}`, ...prev].slice(0, 6));
    window.setTimeout(() => setIpToast(null), 2600);
  };

  const callTimeout = () => {
    if (timeoutUsed) return;
    setTimeoutUsed(true);
    setTimeoutRounds(2);
    setLog((prev) => ["⏸ Timeout tactique activé (+6% morale/round pendant 2 rounds)", ...prev].slice(0, 6));
  };

  const playRound = (bonus: number, label: string) => {
    if (roundLockRef.current) return;
    roundLockRef.current = true;
    window.setTimeout(() => { roundLockRef.current = false; }, 120);
    const cheatRes = cheatActive
      ? computeCheatRoundImpact(state.bmOwned.length, context, state.suspicion, state.hackusations ?? 0)
      : null;
    if (cheatRes?.instantBan && cheatRes.banType) {
      submittedRef.current = true;
      const msg = cheatRes.banType === "ADMIN LAN BAN"
        ? `Contrôle admin LAN en plein match sur ${pickedMap} — matériel suspect détecté. Disqualification & ban définitif.`
        : `Déconnexion serveur anti-cheat en plein match sur ${pickedMap} — comportement illégal détecté.`;
      if (onBanned) onBanned(cheatRes.banType, msg);
      return;
    }
    if (cheatRes) {
      setAccumSusp((v) => v + cheatRes.suspicionDelta);
      setAccumHack((v) => v + cheatRes.hackusationDelta);
      setAccumMental((v) => v + cheatRes.mentalDelta);
      // Persist immediately so F5 mid-match cannot erase cheat suspicion
      if (onCheatTick) onCheatTick(cheatRes.suspicionDelta, cheatRes.hackusationDelta, cheatRes.mentalDelta);
    }
    const bias = MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced";
    const sideBonus = bias === side ? 4 : bias === "Balanced" ? 0 : -2;
    const timeoutBonus = timeoutRounds > 0 ? 6 : 0;
    const buyBonus = getBuyTypeWinBonus(buyType);
    const cheatBonus = cheatRes?.winBoost ?? 0;
    const pct = clamp(
      Math.round(
        50 + (state.stats.aim + state.stats.sense - 90) * 0.35 +
        (state.stats.form - 50) * 0.2 + (state.stats.health < 50 ? -8 : 0) -
        state.tiltLevel * 0.2 + sideBonus + timeoutBonus + buyBonus + cheatBonus + bonus
      ),
      15, 95
    );
    if (timeoutRounds > 0) setTimeoutRounds((r) => Math.max(0, r - 1));
    const wonR = getRng()() * 100 < pct;
    const nextStreak = wonR ? 0 : Math.min(4, lossStreak + 1);
    setLossStreak(nextStreak);
    setTeamCash((c) => computeNextTeamCash(c, buyType, wonR, nextStreak));
    const gain = nextInt(2, 4);
    const nUs = wonR ? us + gain : us + Math.max(0, gain - 2);
    const nThem = wonR ? them + Math.max(0, gain - 2) : them + gain;
    setLog((prev) => [`${wonR ? "✅" : "❌"} ${label}${cheatActive ? " [TOGGLE]" : ""}${timeoutBonus > 0 ? " [TO +6%]" : ""} (${pct}%) → ${nUs}-${nThem}`, ...prev].slice(0, 6));
    const rWin = eraRules.roundsToWin;
    const otStart = eraRules.otStart;
    if (nUs >= rWin && nUs > nThem) { finishMatch(rWin, Math.min(rWin - 2, nThem)); return; }
    if (nThem >= rWin && nThem > nUs) { finishMatch(Math.min(rWin - 2, nUs), rWin); return; }
    if (nUs >= otStart && nThem >= otStart) {
      const otWin = otStart + 4;
      const otLose = otStart + 2;
      finishMatch(wonR ? otWin : otLose, wonR ? otLose : otWin);
      return;
    }
    setUs(nUs);
    setThem(nThem);
    // Trigger 1 dynamic Role x Map tactical scenario mid-match
    if (!scenarioShown && !activeScenario && (nUs + nThem) >= 4) {
      setScenarioShown(true);
      setActiveScenario(pickMatchScenario(state.role, pickedMap, stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.matchesPlayed)));
    }
  };

  const resolveScenarioChoice = (choice: ScenarioChoice) => {
    if (scenarioResolvedRef.current) return;
    scenarioResolvedRef.current = true;
    setActiveScenario(null);
    if (choice.mentalDelta) setAccumMental((v) => v + choice.mentalDelta!);
    if (choice.repDelta) setAccumRep((v) => v + choice.repDelta!);
    if (choice.fanDelta) setAccumFans((v) => v + choice.fanDelta!);
    if (choice.hackDelta) {
      setAccumHack((v) => v + choice.hackDelta!);
      if (onCheatTick) onCheatTick(0, choice.hackDelta, choice.mentalDelta ?? 0);
    } else if (choice.mentalDelta && onCheatTick) {
      onCheatTick(0, 0, choice.mentalDelta);
    }
    playRound(choice.winBonus, `🎭 ${choice.summary}`);
  };

  const shootTiming = () => {
    const hit = cursor >= zoneLeft && cursor <= zoneLeft + zoneWidth;
    playRound(hit ? 20 : -12, hit ? "🎯 Tir parfait !" : "😬 Tir manqué");
  };

  const quickSim = () => {
    if (cheatActive || accumSusp > 0) return;
    const rWin = eraRules.roundsToWin;
    const won = getRng()() * 100 < clamp(50 + (state.stats.aim + state.stats.sense - 90) * 0.4 - state.tiltLevel * 0.2, 20, 85);
    finishMatch(won ? rWin : nextInt(5, rWin - 2), won ? nextInt(5, rWin - 2) : rWin);
  };

  const completeWithInterview = (tone: "humble" | "confident" | "trash") => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const won = us > them;
    const delta = calcOfficialFaceitElo(state.elo, oppElo, won);
    const yourRow = finalScoreboard.find((r) => r.isYou);
    const rating = yourRow?.rating ?? (won ? 1.15 : 0.88);
    const fx = tone === "humble" ? { mental: 4, rep: 3 } : tone === "confident" ? { rep: 7, form: 4 } : { rep: 12, mental: -3 };
    onComplete({
      won,
      eloDelta: delta,
      rating,
      cheatSuspicionDelta: onCheatTick ? 0 : accumSusp,
      cheatHackDelta: onCheatTick ? 0 : accumHack,
      cheatMentalDelta: onCheatTick ? 0 : accumMental,
      scenarioRepDelta: accumRep,
      scenarioFanDelta: accumFans,
      interviewFx: fx,
      record: {
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`,
        enemy: `Mix ${oppElo}`,
        map: pickedMap,
        score: `${us}-${them}`,
        won,
        rating,
        eloDelta: delta,
        side
      }
    });
  };

  return (
    <div className="schedule-box" style={{ borderColor: "var(--accent)", marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <strong>🎮 MATCH ROOM 5v5 [{eraRules.engineLabel} {eraRules.format}] — {pickedMap} ({side}) • {us} : {them}</strong>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <select
            className="select"
            value={serverId}
            onChange={(e) => setServerId(e.target.value as typeof SERVERS[number]["id"])}
            aria-label="Serveur"
          >
            {SERVERS.map((s) => (
              <option key={s.id} value={s.id}>{s.label} ({s.ping})</option>
            ))}
          </select>
          <button className="btn btn-sm" onClick={copyServerIp} title={SERVER_CONNECT_CMD}>📋 IP</button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const next = toggleSound();
              setArenaAudio(next);
              if (next) playArenaCue("crowd");
            }}
            title="Audio LAN Arena"
          >
            {arenaAudio ? "🎧 Arena ON" : "🔇 Arena OFF"}
          </button>
          {arenaAudio && (
            <>
              <button type="button" className="btn btn-sm" onClick={() => playArenaCue("clutch")} title="Clutch 1v3">⚡</button>
              <button type="button" className="btn btn-sm" onClick={() => playArenaCue("c4")} title="C4 Beep">💣</button>
            </>
          )}
          {phase === "play" && (
            <button
              className="btn btn-sm"
              disabled={cheatActive || accumSusp > 0}
              title={cheatActive || accumSusp > 0 ? (isFr ? "Désactivé après activation du Toggle" : "Disabled after Toggle activation") : (isFr ? "Simuler la fin du match" : "Simulate to end")}
              onClick={quickSim}
            >
              {isFr ? "⚡ Simuler la fin" : "⚡ Sim to End"}
            </button>
          )}
          {phase !== "interview" && <button className="btn btn-danger btn-sm" onClick={onCancel}>{isFr ? "Quitter" : "Leave"}</button>}
        </div>
      </div>

      {phase === "play" && (
        <div className="row" style={{ marginBottom: 8, fontSize: 12, gap: 6, flexWrap: "wrap" }}>
          <span>💰 ${teamCash} • Loss Bonus: ${getLossBonusAmount(lossStreak)}</span>
          <div style={{ display: "flex", gap: 4 }}>
            {(["full", "force", "eco"] as const).map((bt) => (
              <button
                key={bt}
                type="button"
                className={`btn btn-sm ${buyType === bt ? "btn-primary" : ""}`}
                onClick={() => setBuyType(bt)}
              >
                {bt === "full" ? "Full Buy" : bt === "force" ? "Force" : "Eco"}
              </button>
            ))}
          </div>
        </div>
      )}

      {ipToast && (
        <div className="tag tag-ok" style={{ marginBottom: 8, display: "inline-block" }}>
          {ipToast}
        </div>
      )}

      {hasCheatGear && phase !== "interview" && (
        <div
          className="row"
          style={{
            marginBottom: 8,
            borderColor: cheatActive ? "var(--red)" : "rgba(239, 68, 68, 0.35)",
            background: cheatActive ? "rgba(239, 68, 68, 0.14)" : undefined
          }}
        >
          <span style={{ fontSize: 12 }}>
            <strong>⚙️ Équipement Marché Noir ({state.bmOwned.length})</strong>
            <span className="muted" style={{ marginLeft: 6 }}>
              {them - us >= 3 ? "Tu es mené — toggle tentant mais risque de ban élevé !" : `Risque ${context === "lan" ? "LAN 2.2×" : context === "esea" ? "ESEA 1.35×" : "Online 1.0×"}`}
            </span>
          </span>
          <button
            type="button"
            className={`btn btn-sm ${cheatActive ? "btn-danger" : ""}`}
            onClick={() => setCheatActive((v) => !v)}
          >
            {cheatActive ? "🔴 Désactiver Toggle" : "⚠️ Activer Toggle"}
          </button>
        </div>
      )}

      <div className="grid-2" style={{ marginBottom: 10 }}>
        <div>{allies.map((p) => <div key={p.name} className="muted" style={{ fontSize: 11.5 }}>{p.flag} <strong style={{ color: p.isYou ? "var(--gold)" : "var(--text)" }}>{p.name}</strong> • {p.elo}</div>)}</div>
        <div>{opps.map((p) => <div key={p.name} className="muted" style={{ fontSize: 11.5 }}>{p.flag} <strong>{p.name}</strong> • {p.elo}</div>)}</div>
      </div>

      {phase === "veto" && (
        <div>
          <div className="muted" style={{ marginBottom: 6 }}><strong>Veto Lobby King</strong> — {isFr ? "clique sur une map à bannir :" : "click a map to ban:"}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {remainingMaps.map((m) => (
              <button key={m} className="btn btn-danger btn-sm" onClick={() => banMap(m)}>BAN {m}</button>
            ))}
          </div>
        </div>
      )}

      {phase === "knife" && (
        <div>
          <div className="muted" style={{ marginBottom: 6 }}>
            🔪 <strong>{isFr ? `Knife Round gagné sur ${pickedMap}` : `Knife Round won on ${pickedMap}`}</strong> ({isFr ? "tendance officielle" : "official bias"} : <strong>{MAP_SIDE_BIAS_EXT[pickedMap as OfficialMap] ?? "Balanced"}</strong>) — {isFr ? "choisis ton side :" : "pick your side:"}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={() => { setSide("CT"); setPhase("play"); }}>🛡️ CT (!stay)</button>
            <button className="btn btn-primary btn-sm" onClick={() => { setSide("T"); setPhase("play"); }}>💣 T (!switch)</button>
          </div>
        </div>
      )}

      {phase === "play" && (
        <div>
          {activeScenario && (
            <div className="schedule-box" style={{ borderLeftColor: "var(--gold)", marginBottom: 10, background: "rgba(250, 204, 21, 0.08)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <strong style={{ color: "var(--gold)" }}>🎭 {activeScenario.title}</strong>
                <span className="tag tag-gold" style={{ fontSize: 9.5 }}>
                  {activeScenario.scope === "map" ? `MAP • ${activeScenario.map}` : `${isFr ? "RÔLE" : "ROLE"} • ${activeScenario.role}`}
                </span>
              </div>
              <div style={{ fontSize: 12.5, marginBottom: 8 }}>{activeScenario.prompt}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {activeScenario.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => resolveScenarioChoice(ch)}
                  >
                    {ch.label} (+{ch.winBonus}%)
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="muted" style={{ marginBottom: 6 }}>
            🎯 {isFr ? "Mini-jeu de timing (zone dorée :" : "Timing minigame (gold zone:"} <strong>{zoneWidth}%</strong>
            {state.tiltLevel > 0 ? ` • Tilt ${state.tiltLevel}%` : ""}
            {` • Moral ${us >= them ? "🔥" : "❄️"} ${clamp(50 + (us - them) * 8, 10, 95)}%`}
          </div>
          <div style={{ position: "relative", height: 22, background: "#0b0e14", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden", marginBottom: 8 }}>
            <div style={{ position: "absolute", left: `${zoneLeft}%`, width: `${zoneWidth}%`, top: 0, bottom: 0, background: "rgba(250,204,21,0.45)", borderLeft: "2px solid var(--gold)", borderRight: "2px solid var(--gold)" }} />
            <div style={{ position: "absolute", left: `${cursor}%`, top: 0, bottom: 0, width: 4, background: "#fff", boxShadow: "0 0 8px #fff" }} />
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8, alignItems: "center" }}>
            <button className="btn btn-primary btn-sm" onClick={shootTiming}>{isFr ? "🎯 TIRER !" : "🎯 SHOOT!"}</button>
            <button className="btn btn-sm" onClick={() => playRound(6, isFr ? "Clutch sécurisé" : "Safe clutch")}>{isFr ? "Jouer safe" : "Play Safe"}</button>
            <button className="btn btn-sm" onClick={() => playRound(10, isFr ? "Entry agressif" : "Aggressive entry")}>{isFr ? "Push agressif" : "Aggressive Push"}</button>
            <button className="btn btn-sm" onClick={() => playRound(getRng()() < (state.role === "IGL" ? 0.68 : 0.56) ? 12 : -5, isFr ? "IGL Call : A-Split Execute" : "IGL Call: A-Split Execute")}>{isFr ? "🧠 Call A-Split" : "🧠 Call A-Split"}</button>
            <button className="btn btn-sm" onClick={() => playRound(getRng()() < (state.role === "IGL" ? 0.62 : 0.50) ? 11 : -6, isFr ? "IGL Eco/Force-Buy" : "IGL Eco/Force-Buy")}>{isFr ? "💰 Force / Eco" : "💰 Force / Eco"}</button>
            <button className="btn btn-sm" disabled={timeoutUsed} onClick={callTimeout}>
              {timeoutUsed ? (timeoutRounds > 0 ? `⏸ Timeout (${timeoutRounds})` : (isFr ? "⏸ Timeout utilisé" : "⏸ Timeout used")) : "⏸ Timeout"}
            </button>
          </div>
          <div className="log-list" style={{ maxHeight: 100 }}>
            {log.map((l, i) => <div key={i} className="log-item">{l}</div>)}
          </div>
        </div>
      )}

      {phase === "interview" && (
        <div>
          <strong style={{ color: us > them ? "var(--green)" : "var(--red)" }}>
            {us > them ? (isFr ? "🏆 VICTOIRE" : "🏆 VICTORY") : (isFr ? "💔 DÉFAITE" : "💔 DEFEAT")} {us} – {them} ({pickedMap})
          </strong>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, margin: "8px 0" }}>
            {finalScoreboard.map((p) => (
              <div key={p.name} className="row" style={{ padding: "4px 8px", fontSize: 12 }}>
                <span style={{ color: p.isYou ? "var(--gold)" : undefined }}>{p.flag} <strong>{p.name}</strong></span>
                <span className="tag">{p.k}/{p.d} • {p.rating} R</span>
              </div>
            ))}
          </div>
          <div className="muted" style={{ marginBottom: 6 }}>{isFr ? "Interview d'après-match :" : "Post-match interview:"}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button className="btn btn-sm" onClick={() => completeWithInterview("humble")}>{isFr ? "Humble (+Mental, +Rep)" : "Humble (+Mental, +Rep)"}</button>
            <button className="btn btn-primary btn-sm" onClick={() => completeWithInterview("confident")}>{isFr ? "Confiant (+Rep, +Forme)" : "Confident (+Rep, +Form)"}</button>
            <button className="btn btn-danger btn-sm" onClick={() => completeWithInterview("trash")}>Trash talk (+12 Rep, -Mental)</button>
          </div>
        </div>
      )}
    </div>
  );
}
