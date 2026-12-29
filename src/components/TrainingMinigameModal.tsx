import { useEffect, useRef, useState } from "react";
import type { LangCode } from "../types/game";
import { pickLang } from "../i18n/uiText";
import type { TrainingMinigameKind } from "../engine/trainingMinigamesEngine";

interface Props {
  kind: TrainingMinigameKind;
  mapPoolNames: string[];
  lang: LangCode;
  onFinish: (mapName: string, scorePct: number) => void;
  onClose: () => void;
}

export function TrainingMinigameModal({ kind, mapPoolNames, lang, onFinish, onClose }: Props) {
  const [selectedMap, setSelectedMap] = useState(mapPoolNames[0] ?? "Mirage");
  const [started, setStarted] = useState(false);

  // Aim reflex state
  const [aimHits, setAimHits] = useState(0);
  const [aimRound, setAimRound] = useState(0);
  const [targetPos, setTargetPos] = useState({ x: 50, y: 50 });
  const aimTimerRef = useRef<number | null>(null);

  // Reaction time state
  const [reactPhase, setReactPhase] = useState<"wait" | "go" | "early" | "done">("wait");
  const reactStartRef = useRef(0);
  const reactTimeoutRef = useRef<number | null>(null);
  const [reactMs, setReactMs] = useState<number | null>(null);

  // Smoke lineup state
  const [smokeRound, setSmokeRound] = useState(0);
  const [smokeHits, setSmokeHits] = useState(0);
  const [smokeCursor, setSmokeCursor] = useState(12);
  const smokeDirRef = useRef(1);

  // Defuse / Ninja-Defuse state (hold to defuse, release when enemy peeks!)
  const [defusePct, setDefusePct] = useState(0);
  const [defuseHolding, setDefuseHolding] = useState(false);
  const [enemyState, setEnemyState] = useState<"hidden" | "warn" | "peek">("hidden");
  const [defuseCaught, setDefuseCaught] = useState(false);
  const [defuseDodges, setDefuseDodges] = useState(0);
  const defuseFinishRef = useRef(false);
  const enemyStateRef = useRef<"hidden" | "warn" | "peek">("hidden");
  enemyStateRef.current = enemyState;
  const defuseHoldingRef = useRef(false);
  defuseHoldingRef.current = defuseHolding;

  // Counter-Strafe / Peek Timing state (3 duels, false-start penalty!)
  const [peekRound, setPeekRound] = useState(0);
  const [peekHits, setPeekHits] = useState(0);
  const [peekPhase, setPeekPhase] = useState<"wait" | "open" | "early" | "miss" | "hit">("wait");
  const peekTimerRef = useRef<number | null>(null);

  // Spray Control state (track moving recoil ring for ~2.4s)
  const [sprayT, setSprayT] = useState(0);
  const [sprayInside, setSprayInside] = useState(false);
  const [sprayScore, setSprayScore] = useState(0);
  const sprayInsideRef = useRef(false);
  sprayInsideRef.current = sprayInside;
  const sprayHitsRef = useRef(0);
  const sprayTicksRef = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (aimTimerRef.current) window.clearTimeout(aimTimerRef.current);
      if (reactTimeoutRef.current) window.clearTimeout(reactTimeoutRef.current);
      if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
    };
  }, [onClose]);

  useEffect(() => {
    if (!started || kind !== "smoke") return;
    const id = window.setInterval(() => {
      setSmokeCursor((p) => {
        const next = p + smokeDirRef.current * 3.4;
        if (next >= 96) { smokeDirRef.current = -1; return 96; }
        if (next <= 4) { smokeDirRef.current = 1; return 4; }
        return next;
      });
    }, 24);
    return () => window.clearInterval(id);
  }, [started, kind]);

  // Defuse loop: progress when holding, periodic enemy peek hazard
  useEffect(() => {
    if (!started || kind !== "defuse" || defuseCaught) return;
    let tick = 0;
    const id = window.setInterval(() => {
      if (defuseFinishRef.current) return;
      tick++;
      // Enemy swings predictably with a fair warning window so player can dodge
      const cycle = tick % 56;
      if (cycle === 20) setEnemyState("warn");
      else if (cycle === 32) setEnemyState("peek");
      else if (cycle === 44) {
        if (enemyStateRef.current === "peek") setDefuseDodges((d) => d + 1);
        setEnemyState("hidden");
      }

      if (enemyStateRef.current === "peek" && defuseHoldingRef.current) {
        defuseFinishRef.current = true;
        setDefuseCaught(true);
        window.setTimeout(() => onFinish(selectedMap, 25), 550);
        return;
      }

      if (defuseHoldingRef.current) {
        setDefusePct((p) => {
          const next = Math.min(100, p + 1.85);
          if (next >= 100 && !defuseFinishRef.current) {
            defuseFinishRef.current = true;
            window.setTimeout(() => onFinish(selectedMap, 100), 300);
          }
          return next;
        });
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [started, kind, defuseCaught, onFinish, selectedMap]);

  // Spray control loop (48 ticks * 50ms = 2.4s)
  useEffect(() => {
    if (!started || kind !== "spray") return;
    sprayHitsRef.current = 0;
    sprayTicksRef.current = 0;
    const id = window.setInterval(() => {
      sprayTicksRef.current += 1;
      if (sprayInsideRef.current) sprayHitsRef.current += 1;
      const t = sprayTicksRef.current / 48;
      setSprayT(Math.min(1, t));
      setSprayScore(Math.round((sprayHitsRef.current / Math.max(1, sprayTicksRef.current)) * 100));
      if (sprayTicksRef.current >= 48) {
        window.clearInterval(id);
        const finalPct = Math.round((sprayHitsRef.current / 48) * 100);
        window.setTimeout(() => onFinish(selectedMap, finalPct), 250);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [started, kind, onFinish, selectedMap]);

  const moveTarget = (nextRound: number, hitsSoFar: number) => {
    if (nextRound >= 5) {
      onFinish(selectedMap, Math.round((hitsSoFar / 5) * 100));
      return;
    }
    setAimRound(nextRound);
    setTargetPos({
      x: 14 + Math.floor(Math.random() * 72),
      y: 16 + Math.floor(Math.random() * 68)
    });
    if (aimTimerRef.current) window.clearTimeout(aimTimerRef.current);
    aimTimerRef.current = window.setTimeout(() => moveTarget(nextRound + 1, hitsSoFar), 1400);
  };

  const schedulePeek = (roundIdx: number, hitsSoFar: number) => {
    if (roundIdx >= 3) {
      onFinish(selectedMap, Math.round((hitsSoFar / 3) * 100));
      return;
    }
    setPeekRound(roundIdx);
    setPeekPhase("wait");
    if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
    const delay = 650 + Math.floor(Math.random() * 1100);
    peekTimerRef.current = window.setTimeout(() => {
      setPeekPhase("open");
      peekTimerRef.current = window.setTimeout(() => {
        setPeekPhase("miss");
        peekTimerRef.current = window.setTimeout(() => schedulePeek(roundIdx + 1, hitsSoFar), 450);
      }, 650);
    }, delay);
  };

  const startGame = () => {
    setStarted(true);
    if (kind === "aim") {
      setAimHits(0);
      moveTarget(0, 0);
    } else if (kind === "reaction") {
      setReactPhase("wait");
      setReactMs(null);
      const delay = 1000 + Math.floor(Math.random() * 1800);
      reactTimeoutRef.current = window.setTimeout(() => {
        reactStartRef.current = performance.now();
        setReactPhase("go");
      }, delay);
    } else if (kind === "smoke") {
      setSmokeRound(0);
      setSmokeHits(0);
    } else if (kind === "defuse") {
      defuseFinishRef.current = false;
      setDefusePct(0);
      setDefuseCaught(false);
      setDefuseDodges(0);
      setEnemyState("hidden");
    } else if (kind === "peek") {
      setPeekHits(0);
      schedulePeek(0, 0);
    } else {
      setSprayT(0);
      setSprayScore(0);
    }
  };

  const handleReactClick = () => {
    if (reactPhase === "wait") {
      if (reactTimeoutRef.current) window.clearTimeout(reactTimeoutRef.current);
      setReactPhase("early");
      window.setTimeout(() => onFinish(selectedMap, 25), 500);
    } else if (reactPhase === "go") {
      const ms = Math.round(performance.now() - reactStartRef.current);
      setReactMs(ms);
      setReactPhase("done");
      const score = ms <= 230 ? 100 : ms <= 300 ? 80 : ms <= 400 ? 60 : 35;
      window.setTimeout(() => onFinish(selectedMap, score), 500);
    }
  };

  const handleSmokeLock = () => {
    const hit = smokeCursor >= 38 && smokeCursor <= 62;
    const nextHits = smokeHits + (hit ? 1 : 0);
    const nextRound = smokeRound + 1;
    setSmokeHits(nextHits);
    if (nextRound >= 3) {
      onFinish(selectedMap, Math.round((nextHits / 3) * 100));
    } else {
      setSmokeRound(nextRound);
    }
  };

  const handlePeekAction = () => {
    if (peekPhase === "wait") {
      if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
      setPeekPhase("early");
      peekTimerRef.current = window.setTimeout(() => schedulePeek(peekRound + 1, peekHits), 500);
    } else if (peekPhase === "open") {
      if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
      const nextHits = peekHits + 1;
      setPeekHits(nextHits);
      setPeekPhase("hit");
      peekTimerRef.current = window.setTimeout(() => schedulePeek(peekRound + 1, nextHits), 420);
    }
  };

  // Smooth AK-47 inspired recoil path (x%, y%) inside the arena
  const sprayX = 50 + Math.sin(sprayT * Math.PI * 3.1) * 26 * Math.min(1, sprayT * 1.8);
  const sprayY = 74 - Math.min(1, sprayT * 1.7) * 42 + Math.cos(sprayT * Math.PI * 2) * 8;

  const title =
    kind === "aim"
      ? pickLang(lang, { fr: "🎯 Aim Reflex (5 cibles)", en: "🎯 Aim Reflex (5 targets)", es: "🎯 Reflejos Aim (5 dianas)", pt: "🎯 Reflexo Aim (5 alvos)", ru: "🎯 Аим-рефлекс (5 целей)", de: "🎯 Aim-Reflex (5 Ziele)" })
      : kind === "reaction"
        ? pickLang(lang, { fr: "⚡ Test Réaction (AWP Mid)", en: "⚡ Reaction Test (Mid AWP)", es: "⚡ Test Reacción (Mid AWP)", pt: "⚡ Teste Reação (Mid AWP)", ru: "⚡ Реакция (AWP мид)", de: "⚡ Reaktionstest (Mid AWP)" })
        : kind === "smoke"
          ? pickLang(lang, { fr: "💨 Smoke Lineup (3 lancers)", en: "💨 Smoke Lineup (3 throws)", es: "💨 Lineup de Humo (3 tiros)", pt: "💨 Lineup Smoke (3 jogadas)", ru: "💨 Раскидка смоков (3 броска)", de: "💨 Smoke-Lineup (3 Würfe)" })
          : kind === "defuse"
            ? pickLang(lang, { fr: "🛡️ Clutch Defuse (Maintiens / Esquive)", en: "🛡️ Clutch Defuse (Hold / Dodge)", es: "🛡️ Clutch Defuse (Mantener / Esquivar)", pt: "🛡️ Clutch Defuse (Segurar / Desviar)", ru: "🛡️ Клатч-дефьюз (Удержание / Уклон)", de: "🛡️ Clutch-Defuse (Halten / Ausweichen)" })
            : kind === "peek"
              ? pickLang(lang, { fr: "👀 Counter-Strafe / Peek (3 duels)", en: "👀 Counter-Strafe / Peek (3 duels)", es: "👀 Counter-Strafe / Peek (3 duelos)", pt: "👀 Counter-Strafe / Peek (3 duelos)", ru: "👀 Контр-стрейф / Пик (3 дуэли)", de: "👀 Counter-Strafe / Peek (3 Duelle)" })
              : pickLang(lang, { fr: "🔫 Spray Control (Suis le recul)", en: "🔫 Spray Control (Track recoil)", es: "🔫 Control de Spray (Sigue el retroceso)", pt: "🔫 Controle de Spray (Siga o recuo)", ru: "🔫 Контроль спрея (Отдача)", de: "🔫 Spray Control (Rückstoß folgen)" });

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="card" style={{ maxWidth: 460, width: "100%", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <strong style={{ fontSize: 14 }}>{title}</strong>
          <button type="button" className="btn btn-sm" onClick={onClose}>✕</button>
        </div>

        {!started ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <label className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Map cible (boost Map Pool) :", en: "Target map (Map Pool boost):", es: "Mapa objetivo:", pt: "Mapa alvo:", ru: "Целевая карта:", de: "Ziel-Map:" })}
            </label>
            <select className="select" value={selectedMap} onChange={(e) => setSelectedMap(e.target.value)}>
              {mapPoolNames.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={startGame}>
                ▶️ {pickLang(lang, { fr: "Lancer (-1 AP)", en: "Play (-1 AP)", es: "Jugar (-1 AP)", pt: "Jogar (-1 AP)", ru: "Играть (-1 AP)", de: "Starten (-1 AP)" })}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => onFinish(selectedMap, 50)}>
                ⚡ {pickLang(lang, { fr: "Simuler (50%)", en: "Skip / Sim (50%)", es: "Simular (50%)", pt: "Simular (50%)", ru: "Сим (50%)", de: "Überspringen (50%)" })}
              </button>
            </div>
          </div>
        ) : kind === "aim" ? (
          <div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
              {aimRound + 1}/5 • {pickLang(lang, { fr: "Touchés :", en: "Hits:", es: "Aciertos:", pt: "Acertos:", ru: "Попаданий:", de: "Treffer:" })} <strong>{aimHits}</strong>
            </div>
            <div style={{ position: "relative", height: 220, background: "#0b0e14", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" }}>
              <button
                type="button"
                aria-label="target"
                onClick={() => {
                  const nextHits = aimHits + 1;
                  setAimHits(nextHits);
                  moveTarget(aimRound + 1, nextHits);
                }}
                style={{
                  position: "absolute",
                  left: `${targetPos.x}%`,
                  top: `${targetPos.y}%`,
                  transform: "translate(-50%, -50%)",
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: "var(--accent)",
                  border: "2px solid #fff",
                  cursor: "pointer"
                }}
              />
            </div>
          </div>
        ) : kind === "reaction" ? (
          <button
            type="button"
            onClick={handleReactClick}
            style={{
              width: "100%",
              height: 180,
              borderRadius: 8,
              border: "2px solid var(--border)",
              background: reactPhase === "go" ? "var(--green)" : reactPhase === "early" ? "var(--red)" : "#1e293b",
              color: "#fff",
              fontSize: 18,
              fontWeight: 800,
              cursor: "pointer"
            }}
          >
            {reactPhase === "wait"
              ? pickLang(lang, { fr: "Attends le VERT…", en: "Wait for GREEN…", es: "Espera el VERDE…", pt: "Espere o VERDE…", ru: "Жди ЗЕЛЁНЫЙ…", de: "Warte auf GRÜN…" })
              : reactPhase === "go"
                ? pickLang(lang, { fr: "TIRE MAINTENANT !", en: "SHOOT NOW!", es: "¡DISPARA!", pt: "ATIRE!", ru: "СТРЕЛЯЙ!", de: "JETZT SCHIESSEN!" })
                : reactPhase === "early"
                  ? pickLang(lang, { fr: "Trop tôt !", en: "Too early!", es: "¡Muy pronto!", pt: "Cedo demais!", ru: "Рано!", de: "Zu früh!" })
                  : `${reactMs} ms`}
          </button>
        ) : kind === "smoke" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="muted" style={{ fontSize: 12 }}>
              {smokeRound + 1}/3 • {pickLang(lang, { fr: "Alignements réussis :", en: "Lineups hit:", es: "Aciertos:", pt: "Acertos:", ru: "Попаданий:", de: "Treffer:" })} <strong>{smokeHits}</strong>
            </div>
            <div style={{ position: "relative", height: 28, background: "#0b0e14", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ position: "absolute", left: "38%", width: "24%", top: 0, bottom: 0, background: "rgba(34,197,94,0.38)", borderLeft: "2px solid var(--green)", borderRight: "2px solid var(--green)" }} />
              <div style={{ position: "absolute", left: `${smokeCursor}%`, top: 0, bottom: 0, width: 4, background: "#fff" }} />
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSmokeLock}>
              💨 {pickLang(lang, { fr: "Lancer la smoke", en: "Throw smoke", es: "Lanzar humo", pt: "Jogar smoke", ru: "Бросить смок", de: "Smoke werfen" })}
            </button>
          </div>
        ) : kind === "defuse" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12 }}>
              <span className={`tag ${enemyState === "peek" ? "tag-ko" : enemyState === "warn" ? "tag-gold" : "tag-ok"}`}>
                {enemyState === "peek"
                  ? pickLang(lang, { fr: "🚨 ENNEMI PEEK — LÂCHE !", en: "🚨 ENEMY PEEK — RELEASE!", es: "🚨 ¡ENEMIGO — SUELTA!", pt: "🚨 INIMIGO — SOLTE!", ru: "🚨 ПИК ВРАГА — ОТПУСТИ!", de: "🚨 GEGNER PEEKT — LOSLASSEN!" })
                  : enemyState === "warn"
                    ? pickLang(lang, { fr: "⚠️ Pas entendus…", en: "⚠️ Footsteps…", es: "⚠️ Pasos…", pt: "⚠️ Passos…", ru: "⚠️ Шаги…", de: "⚠️ Schritte…" })
                    : pickLang(lang, { fr: "Zone calme — maintiens", en: "Clear — hold defuse", es: "Despejado — mantén", pt: "Calmo — segure", ru: "Тихо — держи", de: "Frei — halten" })}
              </span>
              <span className="muted">{Math.round(defusePct)}% • {defuseDodges}</span>
            </div>
            <div style={{ position: "relative", height: 22, background: "#0b0e14", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: `${defusePct}%`, height: "100%", background: defuseCaught ? "var(--red)" : "var(--ct)", transition: "width 0.06s linear" }} />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={defuseCaught || defusePct >= 100}
              style={{ height: 64, fontSize: 15, fontWeight: 800, touchAction: "none", userSelect: "none" }}
              onPointerDown={() => setDefuseHolding(true)}
              onPointerUp={() => setDefuseHolding(false)}
              onPointerLeave={() => setDefuseHolding(false)}
              onPointerCancel={() => setDefuseHolding(false)}
            >
              {defuseCaught
                ? pickLang(lang, { fr: "💀 Pris pendant le defuse !", en: "💀 Caught sticking!", es: "💀 ¡Pillado!", pt: "💀 Pego!", ru: "💀 Поймали на дефьюзе!", de: "💀 Beim Defusen erwischt!" })
                : defuseHolding
                  ? pickLang(lang, { fr: "🛡️ Défuse en cours…", en: "🛡️ Defusing…", es: "🛡️ Desactivando…", pt: "🛡️ Desarmando…", ru: "🛡️ Дефьюз…", de: "🛡️ Entschärfe…" })
                  : pickLang(lang, { fr: "MAINTIENS pour désamorcer", en: "HOLD to defuse", es: "MANTÉN para desactivar", pt: "SEGURE para desarmar", ru: "УДЕРЖИВАЙ для дефьюза", de: "HALTEN zum Entschärfen" })}
            </button>
          </div>
        ) : kind === "peek" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="muted" style={{ fontSize: 12 }}>
              {peekRound + 1}/3 • {pickLang(lang, { fr: "Duels gagnés :", en: "Duels won:", es: "Duelos ganados:", pt: "Duelos vencidos:", ru: "Дуэлей выиграно:", de: "Duelle gewonnen:" })} <strong>{peekHits}</strong>
            </div>
            <button
              type="button"
              onClick={handlePeekAction}
              style={{
                width: "100%",
                height: 180,
                borderRadius: 8,
                border: "2px solid var(--border)",
                background: peekPhase === "open" ? "#1e293b" : peekPhase === "hit" ? "var(--green)" : peekPhase === "early" || peekPhase === "miss" ? "var(--red)" : "#0b0e14",
                color: "#fff",
                fontSize: 17,
                fontWeight: 800,
                cursor: "pointer"
              }}
            >
              {peekPhase === "wait"
                ? pickLang(lang, { fr: "⏳ Attends le peek… (clic tôt = faux départ)", en: "⏳ Wait for peek… (early = false start)", es: "⏳ Espera el peek…", pt: "⏳ Espere o peek…", ru: "⏳ Жди пик…", de: "⏳ Warte auf Peek…" })
                : peekPhase === "open"
                  ? pickLang(lang, { fr: "👤 TIRE MAINTENANT !", en: "👤 SHOOT NOW!", es: "👤 ¡DISPARA!", pt: "👤 ATIRE!", ru: "👤 СТРЕЛЯЙ!", de: "👤 JETZT!" })
                  : peekPhase === "hit"
                    ? pickLang(lang, { fr: "🎯 One-tap !", en: "🎯 One-tap!", es: "🎯 ¡One-tap!", pt: "🎯 One-tap!", ru: "🎯 Ван-тап!", de: "🎯 One-Tap!" })
                    : peekPhase === "early"
                      ? pickLang(lang, { fr: "✕ Faux départ !", en: "✕ False start!", es: "✕ ¡Salida en falso!", pt: "✕ Queimou!", ru: "✕ Фальстарт!", de: "✕ Fehlstart!" })
                      : pickLang(lang, { fr: "✕ Trop lent !", en: "✕ Too slow!", es: "✕ ¡Lento!", pt: "✕ Lento!", ru: "✕ Медленно!", de: "✕ Zu langsam!" })}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="muted" style={{ fontSize: 12, display: "flex", justifyContent: "space-between" }}>
              <span>{pickLang(lang, { fr: "Garde le curseur dans le cercle (recul AK-47)", en: "Keep pointer inside the ring (AK-47 recoil)", es: "Mantén el cursor en el círculo", pt: "Mantenha o cursor no círculo", ru: "Держи курсор в круге (AK-47)", de: "Zeiger im Kreis halten (AK-47)" })}</span>
              <strong>{sprayScore}%</strong>
            </div>
            <div
              style={{ position: "relative", height: 220, background: "#0b0e14", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden", touchAction: "none" }}
              onPointerLeave={() => setSprayInside(false)}
            >
              <div
                onPointerEnter={() => setSprayInside(true)}
                onPointerDown={() => setSprayInside(true)}
                onPointerMove={() => setSprayInside(true)}
                onPointerLeave={() => setSprayInside(false)}
                style={{
                  position: "absolute",
                  left: `${sprayX}%`,
                  top: `${sprayY}%`,
                  transform: "translate(-50%, -50%)",
                  width: 58,
                  height: 58,
                  borderRadius: "50%",
                  border: `3px solid ${sprayInside ? "var(--green)" : "var(--accent)"}`,
                  background: sprayInside ? "rgba(34,197,94,0.28)" : "rgba(232,154,44,0.16)",
                  boxShadow: sprayInside ? "0 0 14px rgba(34,197,94,0.45)" : undefined,
                  cursor: "crosshair"
                }}
              />
            </div>
            <div style={{ height: 6, background: "var(--bg)", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: `${Math.round(sprayT * 100)}%`, height: "100%", background: "var(--accent)" }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
