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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (aimTimerRef.current) window.clearTimeout(aimTimerRef.current);
      if (reactTimeoutRef.current) window.clearTimeout(reactTimeoutRef.current);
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
    } else {
      setSmokeRound(0);
      setSmokeHits(0);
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

  const title = kind === "aim"
    ? pickLang(lang, { fr: "🎯 Aim Reflex (5 cibles)", en: "🎯 Aim Reflex (5 targets)", es: "🎯 Reflejos Aim (5 dianas)", pt: "🎯 Reflexo Aim (5 alvos)", ru: "🎯 Аим-рефлекс (5 целей)", de: "🎯 Aim-Reflex (5 Ziele)" })
    : kind === "reaction"
      ? pickLang(lang, { fr: "⚡ Test Réaction (AWP Mid)", en: "⚡ Reaction Test (Mid AWP)", es: "⚡ Test Reacción (Mid AWP)", pt: "⚡ Teste Reação (Mid AWP)", ru: "⚡ Реакция (AWP мид)", de: "⚡ Reaktionstest (Mid AWP)" })
      : pickLang(lang, { fr: "💨 Smoke Lineup (3 lancers)", en: "💨 Smoke Lineup (3 throws)", es: "💨 Lineup de Humo (3 tiros)", pt: "💨 Lineup Smoke (3 jogadas)", ru: "💨 Раскидка смоков (3 броска)", de: "💨 Smoke-Lineup (3 Würfe)" });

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
        ) : (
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
        )}
      </div>
    </div>
  );
}
