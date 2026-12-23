import { useState } from "react";
import { PRO_PLAYERS, STREAMERS } from "../../data/gameData";
import { ProPortrait } from "../ProPortrait";
import { clamp, formatMoney, formatStars, getMarketValueByStars, getPlayerStars } from "../../engine/utils";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function RelationsTab({ state, onUpdate, notify }: Props) {
  const [sub, setSub] = useState<"friends" | "pros" | "influencers">("pros");
  const affinities = state.affinities ?? {};

  const interactPro = (proId: string, proName: string, kind: "duo" | "clash") => {
    if (state.stats.energy < 6) { notify("Énergie insuffisante (-6 ⚡) !"); return; }
    const delta = kind === "duo" ? 12 : -10;
    const nextAffinities = { ...affinities, [proId]: clamp((affinities[proId] ?? 0) + delta, -100, 100) };
    onUpdate({
      ...state,
      affinities: nextAffinities,
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - 6),
        aim: clamp(state.stats.aim + (kind === "duo" ? 1 : 0)),
        mental: clamp(state.stats.mental + (kind === "duo" ? 3 : 0)),
        rep: clamp(state.stats.rep + (kind === "clash" ? 5 : 0)),
        form: clamp(state.stats.form + (kind === "clash" ? 4 : 0))
      }
    }, kind === "duo" ? `🤝 Duo avec ${proName} (+12 affinité, +1 Aim, +3 Mental)` : `🔥 Clash X avec ${proName} (+5 Rep, +4 Forme)`);
    notify(kind === "duo" ? `Duo avec ${proName} !` : `Clash X viral avec ${proName} !`);
  };

  const replyRival = (id: string, tone: "humble" | "trash" | "ignore") => {
    const nextDMs = state.rivalDMs.map((d) => (d.id === id ? { ...d, resolved: true } : d));
    const fx = tone === "humble" ? { mental: 4, rep: 3, tilt: -10 } : tone === "trash" ? { rep: 8, tilt: 12 } : { form: 2, tilt: 0 };
    onUpdate({
      ...state,
      rivalDMs: nextDMs,
      tiltLevel: clamp(state.tiltLevel + (fx.tilt ?? 0)),
      stats: {
        ...state.stats,
        mental: clamp(state.stats.mental + (fx.mental ?? 0)),
        rep: clamp(state.stats.rep + (fx.rep ?? 0)),
        form: clamp(state.stats.form + (fx.form ?? 0))
      }
    }, `💬 Réponse au rival (${tone})`);
    notify(`Réponse envoyée (${tone}) !`);
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <h2>Relations &amp; DMs</h2>
        <div style={{ display: "flex", gap: 6 }}>
          <button className={`btn btn-sm ${sub === "friends" ? "btn-primary" : ""}`} onClick={() => setSub("friends")}>👥 Amis &amp; Faceit</button>
          <button className={`btn btn-sm ${sub === "pros" ? "btn-primary" : ""}`} onClick={() => setSub("pros")}>🏆 Pros &amp; Légendes</button>
          <button className={`btn btn-sm ${sub === "influencers" ? "btn-primary" : ""}`} onClick={() => setSub("influencers")}>🎬 Influenceurs</button>
        </div>
      </div>

      {state.rivalDMs.filter((d) => !d.resolved).length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <strong style={{ color: "var(--red)" }}>🔥 DMs de Rivalité</strong>
          {state.rivalDMs.filter((d) => !d.resolved).map((d) => (
            <div key={d.id} className="schedule-box" style={{ borderLeftColor: "var(--red)", marginTop: 6 }}>
              <strong>{d.name} ({d.teamName}) {formatStars(d.stars)}</strong>
              <div className="muted" style={{ margin: "4px 0 8px" }}>« {d.text} »</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button className="btn btn-sm" onClick={() => replyRival(d.id, "humble")}>Humble (+Mental, -Tilt)</button>
                <button className="btn btn-danger btn-sm" onClick={() => replyRival(d.id, "trash")}>Trash talk (+8 Rep, +Tilt)</button>
                <button className="btn btn-sm" onClick={() => replyRival(d.id, "ignore")}>Ignorer (+2 Forme)</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {sub === "pros" && (
        <div className="grid-auto">
          {PRO_PLAYERS.filter((p) => state.year >= p.eraStart && state.year <= p.eraEnd).map((p) => {
            const ps = getPlayerStars(p.baseRating, false);
            return (
              <div key={p.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <ProPortrait name={p.name} flag={p.flag} rating={p.baseRating} size={46} teamName={p.team} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>{p.flag} {p.name}</strong>
                      <span className="tag tag-gold">{formatStars(ps)}</span>
                    </div>
                    <div className="muted">{p.team} • {p.role} • {formatMoney(getMarketValueByStars(ps))} • Affinité : {affinities[p.id] ?? 0}</div>
                    <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                      <button className="btn btn-sm" onClick={() => interactPro(p.id, p.name, "duo")}>🤝 Duo (-6 ⚡)</button>
                      <button className="btn btn-danger btn-sm" onClick={() => interactPro(p.id, p.name, "clash")}>🔥 Clash X</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {sub === "friends" && (
        <div className="muted">Ajoute des mates via <strong>Seek Team</strong> ou tes matchs Faceit pour jouer en Duo / Trio / 5-Stack.</div>
      )}

      {sub === "influencers" && (
        <div className="grid-auto">
          {STREAMERS.map((s) => (
            <div key={s.id} className="schedule-box pm" style={{ marginBottom: 0 }}>
              <strong>{s.name} ({s.region})</strong>
              <div className="muted">{s.desc}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
