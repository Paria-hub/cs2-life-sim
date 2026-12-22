import { useEffect, useState } from "react";
import { TEAMS } from "../../data/gameData";
import { rand } from "../../engine/utils";

interface Props {
  year: number;
  onClose: () => void;
  onResult: (medal: string) => void;
}

export function PickemModal({ year, onClose, onResult }: Props) {
  const top = TEAMS.slice(0, 8);
  const [picks, setPicks] = useState<string[]>([]);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggle = (name: string) => {
    setPicks((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : prev.length < 3 ? [...prev, name] : prev));
  };

  const validate = () => {
    if (picks.length < 3) return;
    const hits = picks.filter(() => rand(1, 100) <= 58).length;
    const medal = hits === 3 ? "💎 Diamant" : hits === 2 ? "🥇 Or" : hits === 1 ? "🥈 Argent" : "🥉 Bronze";
    setResult(`${hits}/3 bons pronostics → Médaille ${medal} !`);
    onResult(medal);
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="card modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <h2>🏆 Pick'Em Major {year}</h2>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>
        <p className="muted" style={{ marginBottom: 10 }}>Choisis 3 équipes qualifiées pour les Playoffs ({picks.length}/3) :</p>
        <div className="grid-2" style={{ marginBottom: 12 }}>
          {top.map((tm) => (
            <button key={tm.name} className={`btn btn-sm ${picks.includes(tm.name) ? "btn-primary" : ""}`} onClick={() => toggle(tm.name)}>
              {tm.country} {tm.name} (#{tm.rank})
            </button>
          ))}
        </div>
        {result ? (
          <div className="tag tag-gold" style={{ fontSize: 13 }}>{result}</div>
        ) : (
          <button className="btn btn-primary" disabled={picks.length < 3} onClick={validate}>Valider le Pick'Em</button>
        )}
      </div>
    </div>
  );
}
