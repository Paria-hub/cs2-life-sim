import { useEffect, useState } from "react";
import { pickLang } from "../../i18n/uiText";
import type { LangCode } from "../../types/game";

interface Props {
  defaultName: string;
  onClose: () => void;
  onSent: () => void;
  lang?: LangCode;
}

export function FeedbackModal({ defaultName, onClose, onSent, lang = "fr" }: Props) {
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
          <h2>💬 {pickLang(lang, { fr: "Envoyer un Feedback", en: "Send Feedback", es: "Enviar Comentarios", pt: "Enviar Feedback", ru: "Отправить отзыв", de: "Feedback senden" })}</h2>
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
          placeholder={pickLang(lang, { fr: "Un bug, une idée ou un avis ?", en: "A bug, an idea or feedback?", es: "¿Un bug, una idea o una opinión?", pt: "Um bug, uma ideia ou opinião?", ru: "Баг, идея или отзыв?", de: "Ein Bug, eine Idee oder Feedback?" })}
        />
        <button className="btn btn-primary" disabled={!msg.trim()} onClick={send}>{pickLang(lang, { fr: "Envoyer", en: "Send", es: "Enviar", pt: "Enviar", ru: "Отправить", de: "Senden" })}</button>
      </div>
    </div>
  );
}
