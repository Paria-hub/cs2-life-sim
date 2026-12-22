import { useState } from "react";
import { TeamLogo } from "../TeamLogo";
import { generateTeammates } from "../../engine/gameLogic";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function SeekTeamTab({ state, onUpdate, notify }: Props) {
  const [tName, setTName] = useState(state.customTeam.name);
  const [tTag, setTTag] = useState(state.customTeam.tag);

  const saveTeam = () => {
    onUpdate({
      ...state,
      customTeam: { ...state.customTeam, name: tName.trim() || "Mon Stack", tag: (tTag.trim() || "MIX").toUpperCase().slice(0, 5) }
    }, `👥 Équipe renommée : ${tName}`);
    notify("Équipe enregistrée !");
  };

  const autoFill = () => {
    onUpdate({
      ...state,
      customTeam: { ...state.customTeam, members: generateTeammates(false) }
    }, "👥 Roster 5/5 complété via Seek Team.");
    notify("4 coéquipiers recrutés !");
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <TeamLogo teamName={state.customTeam.name} size={28} />
          <h2 style={{ margin: 0 }}>Seek Team — {state.customTeam.name} [{state.customTeam.tag}]</h2>
        </span>
        <span className="tag">{state.customTeam.members.length + 1}/5</span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <input className="input" value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Nom équipe" />
        <input className="input" style={{ width: 90 }} value={tTag} onChange={(e) => setTTag(e.target.value)} maxLength={5} placeholder="TAG" />
        <button className="btn btn-primary btn-sm" onClick={saveTeam}>Enregistrer</button>
        <button className="btn btn-sm" onClick={autoFill}>Recruter 4 mates</button>
      </div>
      <div className="grid-auto">
        {state.customTeam.members.map((m) => (
          <div key={m.id} className="row">
            <span>{m.flag} <strong>{m.name}</strong> <span className="tag">{m.role}</span></span>
            <span className="tag">{m.rating} R</span>
          </div>
        ))}
      </div>
    </div>
  );
}
