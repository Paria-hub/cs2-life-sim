import { useEffect, useMemo, useRef, useState } from "react";
import { pickLang } from "../../i18n/uiText";
import type { LangCode } from "../../types/game";

interface Props {
  mapName: string;
  roundNumber: number;
  side: "CT" | "T";
  won?: boolean;
  seed?: string;
  lang: LangCode;
}

interface SimDot {
  team: "CT" | "T";
  isYou?: boolean;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  diesAt: number; // 0..1 or >1 if survives
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function buildRoundActors(seed: string, side: "CT" | "T", won: boolean): { dots: SimDot[]; plantSite: "A" | "B"; plantAt: number } {
  const h = hashSeed(seed);
  const plantSite: "A" | "B" = (h & 1) === 0 ? "A" : "B";
  const siteX = plantSite === "A" ? 0.78 : 0.22;
  const siteY = plantSite === "A" ? 0.24 : 0.26;
  const ctWon = (side === "CT" && won) || (side === "T" && !won);

  const dots: SimDot[] = [];
  for (let i = 0; i < 5; i++) {
    const r = (hashSeed(`${seed}-ct-${i}`) % 100) / 100;
    const isYou = side === "CT" && i === 0;
    const diesAt = ctWon ? (i < 2 ? 0.45 + r * 0.35 : 1.5) : 0.28 + i * 0.14;
    dots.push({
      team: "CT",
      isYou,
      x0: 0.4 + i * 0.05,
      y0: 0.14 + (r * 0.08),
      x1: clamp01(siteX + (r - 0.5) * 0.24),
      y1: clamp01(siteY + 0.06 + (i * 0.025)),
      diesAt
    });
  }
  for (let i = 0; i < 5; i++) {
    const r = (hashSeed(`${seed}-t-${i}`) % 100) / 100;
    const isYou = side === "T" && i === 0;
    const diesAt = !ctWon ? (i < 2 ? 0.48 + r * 0.32 : 1.5) : 0.3 + i * 0.14;
    dots.push({
      team: "T",
      isYou,
      x0: 0.38 + i * 0.06,
      y0: 0.86 - (r * 0.06),
      x1: clamp01(siteX + (r - 0.5) * 0.18),
      y1: clamp01(siteY + 0.04 + (i * 0.02)),
      diesAt
    });
  }
  return { dots, plantSite, plantAt: 0.52 };
}

function clamp01(v: number): number {
  return Math.max(0.06, Math.min(0.94, v));
}

export function MatchReplay2D({ mapName, roundNumber, side, won = true, seed = "r", lang }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(2);
  const [progress, setProgress] = useState(0.55);
  const [reducedMotion, setReducedMotion] = useState(() => {
    try {
      return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  });

  const sim = useMemo(
    () => buildRoundActors(`${seed}-${mapName}-${roundNumber}-${side}-${won ? 1 : 0}`, side, won),
    [seed, mapName, roundNumber, side, won]
  );

  useEffect(() => {
    if (!playing || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setProgress((prev) => Math.min(1, prev + dt * 0.22 * speed));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, reducedMotion]);

  useEffect(() => {
    if (playing && progress >= 1) setPlaying(false);
  }, [playing, progress]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle tactical radar background
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = "rgba(148,163,184,0.12)";
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Simplified map blocks (lanes + Mid)
    ctx.fillStyle = "rgba(30,41,59,0.88)";
    ctx.strokeStyle = "rgba(148,163,184,0.28)";
    ctx.fillRect(w * 0.34, h * 0.33, w * 0.11, h * 0.28);
    ctx.fillRect(w * 0.55, h * 0.33, w * 0.11, h * 0.28);
    ctx.strokeRect(w * 0.34, h * 0.33, w * 0.11, h * 0.28);
    ctx.strokeRect(w * 0.55, h * 0.33, w * 0.11, h * 0.28);

    // Bombsites A & B
    const drawSite = (label: string, sx: number, sy: number, active: boolean) => {
      const r = 20;
      ctx.fillStyle = active ? "rgba(239,68,68,0.22)" : "rgba(250,204,21,0.10)";
      ctx.strokeStyle = active ? "#ef4444" : "rgba(250,204,21,0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(sx - r, sy - r, r * 2, r * 2, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, sx, sy);
    };
    const c4Active = progress >= sim.plantAt;
    drawSite("B", w * 0.22, h * 0.26, c4Active && sim.plantSite === "B");
    drawSite("A", w * 0.78, h * 0.24, c4Active && sim.plantSite === "A");

    // Smoke puff near active site
    const sx = (sim.plantSite === "A" ? 0.72 : 0.28) * w;
    const sy = 0.36 * h;
    ctx.fillStyle = "rgba(203,213,225,0.24)";
    ctx.beginPath();
    ctx.arc(sx, sy, 18, 0, Math.PI * 2);
    ctx.fill();

    // Players + tracers
    const t = Math.max(0, Math.min(1, progress));
    for (const d of sim.dots) {
      const moveT = Math.min(1, t / Math.min(1, Math.max(0.25, d.diesAt)));
      const x = (d.x0 + (d.x1 - d.x0) * moveT) * w;
      const y = (d.y0 + (d.y1 - d.y0) * moveT) * h;
      const dead = t >= d.diesAt;

      if (dead) {
        ctx.strokeStyle = "rgba(148,163,184,0.6)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4);
        ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4);
        ctx.stroke();
      } else {
        // Light tracer line
        if (t > 0.25 && t < 0.85) {
          ctx.strokeStyle = d.team === "CT" ? "rgba(56,189,248,0.28)" : "rgba(251,146,60,0.28)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo((sim.plantSite === "A" ? 0.78 : 0.22) * w, 0.25 * h);
          ctx.stroke();
        }
        ctx.fillStyle = d.isYou ? "#facc15" : d.team === "CT" ? "#38bdf8" : "#f97316";
        ctx.beginPath();
        ctx.arc(x, y, d.isYou ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0b1220";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Top-left label
    ctx.fillStyle = "rgba(226,232,240,0.85)";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`${mapName.toUpperCase()} • R${roundNumber}`, 8, 12);
    if (c4Active) {
      ctx.fillStyle = "#ef4444";
      ctx.textAlign = "right";
      ctx.fillText(
        pickLang(lang, {
          fr: "C4 POSÉE",
          en: "C4 PLANTED",
          es: "C4 PLANTADA",
          pt: "C4 PLANTADA",
          ru: "C4 УСТАНОВ.",
          de: "C4 GELEGT"
        }),
        w - 8,
        12
      );
    }

    // Mini killfeed synced to timeline progress (P3)
    const feedEvents = sim.dots
      .filter((d) => d.diesAt <= 1.0)
      .sort((a, b) => a.diesAt - b.diesAt)
      .slice(0, 4);
    let fy = 26;
    for (let idx = 0; idx < feedEvents.length; idx++) {
      const ev = feedEvents[idx]!;
      if (t < ev.diesAt) continue;
      const killerTeam = ev.team === "CT" ? "T" : "CT";
      const isHs = (idx + roundNumber) % 2 === 0;
      const tag = `${killerTeam} ${isHs ? "⌖HS" : "▸"} ${ev.team}`;
      ctx.fillStyle = "rgba(15,23,42,0.72)";
      ctx.fillRect(w - 86, fy - 7, 80, 12);
      ctx.fillStyle = killerTeam === "CT" ? "#38bdf8" : "#fb923c";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "right";
      ctx.fillText(tag, w - 9, fy + 2);
      fy += 14;
    }

    // Subtle key-round flash on clutch/finish
    if (!reducedMotion && won && t >= 0.85) {
      ctx.strokeStyle = "rgba(250,204,21,0.75)";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    }
  }, [sim, progress, mapName, roundNumber, lang, won, reducedMotion]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.code === "Space") {
      e.preventDefault();
      e.stopPropagation();
      if (!reducedMotion) {
        if (progress >= 1) setProgress(0);
        setPlaying((p) => !p);
      }
    }
  };

  return (
    <div
      className="schedule-box"
      data-replay-box="true"
      style={{ marginTop: 8, marginBottom: 8, padding: 8 }}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label={pickLang(lang, {
        fr: `Replay 2D round ${roundNumber}`,
        en: `2D Replay round ${roundNumber}`,
        es: `Replay 2D ronda ${roundNumber}`,
        pt: `Replay 2D round ${roundNumber}`,
        ru: `2D-реплей раунда ${roundNumber}`,
        de: `2D-Replay Runde ${roundNumber}`
      })}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
        <strong style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          🎥 {pickLang(lang, { fr: "Replay tactique 2D", en: "2D Tactical Replay", es: "Replay táctico 2D", pt: "Replay tático 2D", ru: "2D-реплей", de: "2D-Taktik-Replay" })} ({mapName} • R{roundNumber})
        </strong>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            style={{ padding: "2px 8px", fontSize: 10.5 }}
            disabled={reducedMotion}
            onClick={() => {
              if (progress >= 1) setProgress(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "⏸" : "▶"}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ padding: "2px 7px", fontSize: 10.5 }}
            onClick={() => { setPlaying(false); setProgress(0); }}
            aria-label={pickLang(lang, { fr: "Redémarrer", en: "Restart", es: "Reiniciar", pt: "Reiniciar", ru: "Сначала", de: "Neustart" })}
          >
            ↺
          </button>
          {([1, 2, 4] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              className={`btn btn-sm ${speed === sp ? "btn-primary" : ""}`}
              style={{ padding: "2px 6px", fontSize: 10 }}
              onClick={() => setSpeed(sp)}
            >
              {sp}×
            </button>
          ))}
          <button
            type="button"
            className={`btn btn-sm ${reducedMotion ? "btn-primary" : ""}`}
            style={{ padding: "2px 6px", fontSize: 10 }}
            onClick={() => { setPlaying(false); setReducedMotion((r) => !r); }}
            title={pickLang(lang, { fr: "Mouvement réduit", en: "Reduced motion", es: "Movimiento reducido", pt: "Movimento reduzido", ru: "Меньше анимации", de: "Weniger Bewegung" })}
          >
            {reducedMotion ? "RM ON" : "RM"}
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={340}
        height={176}
        style={{ width: "100%", maxWidth: 460, height: "auto", display: "block", margin: "0 auto", borderRadius: 6, border: "1px solid var(--border)" }}
      />
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(progress * 100)}
        onChange={(e) => { setPlaying(false); setProgress(Number(e.target.value) / 100); }}
        aria-label={pickLang(lang, { fr: "Timeline du round", en: "Round timeline", es: "Línea del round", pt: "Linha do round", ru: "Таймлайн раунда", de: "Runden-Zeitachse" })}
        style={{ width: "100%", marginTop: 6 }}
      />
    </div>
  );
}
