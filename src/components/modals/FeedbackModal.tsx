import { useEffect, useState } from "react";

interface Props {
  defaultName: string;
  onClose: () => void;
  onSent: () => void;
}

export function FeedbackModal({ defaultName, onClose, onSent }: Props) {
  const [stars, setStars] = useState(5);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = () => {
    if (!msg.trim()) return;
    try {
      const prev = JSON.parse(localStorage.getItem("cs2_life_sim_feedback") ?? "[]") as unknown[];
      prev.unshift({ name: defaultName, stars, msg: msg.trim(), at: Date.now() });
      localStorage.setItem("cs2_life_sim_feedback", JSON.stringify(prev.slice(0, 50)));
    } catch { /* ignore */ }
    onSent();
    onClose();
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="card modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <h2>💬 Envoyer un Feedback</h2>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className={`btn btn-sm ${n <= stars ? "btn-primary" : ""}`} onClick={() => setStars(n)}>★</button>
          ))}
        </div>
        <textarea
          className="input"
          style={{ width: "100%", minHeight: 90, marginBottom: 10 }}
          maxLength={500}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder="Un bug, une idée ou un avis ?"
        />
        <button className="btn btn-primary" disabled={!msg.trim()} onClick={send}>Envoyer</button>
      </div>
    </div>
  );
}
