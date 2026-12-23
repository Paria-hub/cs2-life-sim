import { useMemo, useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { TeamLogo } from "../TeamLogo";
import { generateTeammates } from "../../engine/gameLogic";
import { clamp } from "../../engine/utils";
import type { PlayerState, RoleId, Teammate } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

const ROLE_FILTERS: ReadonlyArray<RoleId | "ALL"> = ["ALL", "AWPer", "Entry", "IGL", "Lurker", "Support"];

const MARKETPLACE_POOL: ReadonlyArray<{
  id: string;
  name: string;
  flag: string;
  role: RoleId;
  age: number;
  elo: number;
  rating: number;
  affinityBase: number;
}> = [
  { id: "mkt_1", name: "Kairo", flag: "🇫🇷", role: "AWPer", age: 19, elo: 2350, rating: 1.14, affinityBase: 72 },
  { id: "mkt_2", name: "Nylz", flag: "🇩🇰", role: "IGL", age: 23, elo: 2480, rating: 1.03, affinityBase: 68 },
  { id: "mkt_3", name: "Shyro", flag: "🇷🇺", role: "Entry", age: 18, elo: 2290, rating: 1.16, affinityBase: 64 },
  { id: "mkt_4", name: "Brax", flag: "🇸🇪", role: "Lurker", age: 21, elo: 2150, rating: 1.08, affinityBase: 70 },
  { id: "mkt_5", name: "Trixy", flag: "🇵🇱", role: "Support", age: 22, elo: 2040, rating: 1.01, affinityBase: 76 },
  { id: "mkt_6", name: "Daxen", flag: "🇩🇪", role: "Entry", age: 20, elo: 2220, rating: 1.11, affinityBase: 66 },
  { id: "mkt_7", name: "Lyor", flag: "🇺🇦", role: "AWPer", age: 21, elo: 2410, rating: 1.18, affinityBase: 62 },
  { id: "mkt_8", name: "Mavik", flag: "🇫🇮", role: "Support", age: 24, elo: 2190, rating: 1.04, affinityBase: 78 },
  { id: "mkt_9", name: "Soren", flag: "🇩🇰", role: "IGL", age: 25, elo: 2620, rating: 1.06, affinityBase: 74 },
  { id: "mkt_10", name: "Zekko", flag: "🇫🇷", role: "Lurker", age: 19, elo: 2080, rating: 1.09, affinityBase: 75 },
  { id: "mkt_11", name: "PyroX", flag: "🇧🇷", role: "Entry", age: 20, elo: 2310, rating: 1.13, affinityBase: 69 },
  { id: "mkt_12", name: "Onyx", flag: "🇬🇧", role: "Support", age: 22, elo: 1990, rating: 0.99, affinityBase: 80 }
];

function calcCompat(state: PlayerState, cand: typeof MARKETPLACE_POOL[number]): number {
  const eloDiff = Math.abs(state.elo - cand.elo);
  const roleBonus = cand.role !== state.role ? 10 : -8;
  const flagBonus = cand.flag === state.originFlag ? 8 : 0;
  return clamp(Math.round(cand.affinityBase + roleBonus + flagBonus - eloDiff / 160), 32, 99);
}

export function SeekTeamTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [tName, setTName] = useState(state.customTeam.name);
  const [tTag, setTTag] = useState(state.customTeam.tag);
  const [roleFilter, setRoleFilter] = useState<RoleId | "ALL">("ALL");

  const filteredCandidates = useMemo(() => {
    const list = roleFilter === "ALL" ? MARKETPLACE_POOL : MARKETPLACE_POOL.filter((c) => c.role === roleFilter);
    return [...list].sort((a, b) => calcCompat(state, b) - calcCompat(state, a));
  }, [roleFilter, state]);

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

  const recruitCandidate = (cand: typeof MARKETPLACE_POOL[number]) => {
    if (state.customTeam.members.some((m) => m.id === cand.id)) {
      notify(`${cand.name} est déjà dans ton roster.`);
      return;
    }
    if (state.customTeam.members.length >= 4) {
      notify("Roster complet (5/5) ! Retire un mate avant d'en recruter un autre.");
      return;
    }
    const compat = calcCompat(state, cand);
    const mate: Teammate = {
      id: cand.id,
      name: cand.name,
      flag: cand.flag,
      role: cand.role,
      age: cand.age,
      affinity: compat,
      rating: cand.rating
    };
    onUpdate({
      ...state,
      customTeam: { ...state.customTeam, members: [...state.customTeam.members, mate] }
    }, `🤝 Recruté dans ${state.customTeam.name} : ${cand.name} (${cand.role}, ${compat}% compat)`);
    notify(`${cand.name} recruté (${compat}% compat) !`);
  };

  const removeMember = (id: string, name: string) => {
    onUpdate({
      ...state,
      customTeam: { ...state.customTeam, members: state.customTeam.members.filter((m) => m.id !== id) }
    }, `🚪 ${name} retiré de ${state.customTeam.name}`);
    notify(`${name} retiré du roster.`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <TeamLogo teamName={state.customTeam.name} size={28} year={state.year} />
            <h2 style={{ margin: 0 }}>{tr(lang, "Seek Team —")} {state.customTeam.name} [{state.customTeam.tag}]</h2>
          </span>
          <span className="tag">{state.customTeam.members.length + 1}/5</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <input className="input" maxLength={24} value={tName} onChange={(e) => setTName(e.target.value)} placeholder={pickLang(lang, { fr: "Nom équipe", en: "Team name", es: "Nombre equipo", pt: "Nome equipa", ru: "Название" })} />
          <input className="input" style={{ width: 90 }} value={tTag} onChange={(e) => setTTag(e.target.value)} maxLength={5} placeholder="TAG" />
          <button className="btn btn-primary btn-sm" onClick={saveTeam}>{pickLang(lang, { fr: "Enregistrer", en: "Save", es: "Guardar", pt: "Guardar", ru: "Сохранить" })}</button>
          <button className="btn btn-sm" onClick={autoFill}>{pickLang(lang, { fr: "Remplir auto (4 mates)", en: "Auto-fill (4 mates)", es: "Auto-llenar (4)", pt: "Auto-preencher (4)", ru: "Автозаполнить (4)" })}</button>
        </div>
        <div className="grid-auto">
          {state.customTeam.members.map((m) => (
            <div key={m.id} className="row">
              <span>{m.flag} <strong>{m.name}</strong> <span className="tag">{m.role}</span></span>
              <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span className="tag">{m.rating.toFixed(2)} R</span>
                <button className="btn btn-danger btn-sm" style={{ padding: "2px 6px" }} onClick={() => removeMember(m.id, m.name)}>✕</button>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h3 style={{ margin: 0 }}>Marketplace Free Agents ({filteredCandidates.length}/12)</h3>
            <div className="muted">Filtre par rôle et recrute les profils avec la meilleure compatibilité</div>
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {ROLE_FILTERS.map((rf) => (
              <button
                key={rf}
                className={`btn btn-sm ${roleFilter === rf ? "btn-primary" : ""}`}
                onClick={() => setRoleFilter(rf)}
              >
                {rf === "ALL" ? "Tous" : rf}
              </button>
            ))}
          </div>
        </div>
        <div className="grid-auto">
          {filteredCandidates.map((cand) => {
            const compat = calcCompat(state, cand);
            const inTeam = state.customTeam.members.some((m) => m.id === cand.id);
            const full = state.customTeam.members.length >= 4;
            return (
              <div key={cand.id} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: compat >= 75 ? "var(--green)" : compat >= 55 ? "var(--accent)" : "var(--muted)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <strong>{cand.flag} {cand.name}</strong>
                  <span className={`tag ${compat >= 75 ? "tag-ok" : compat >= 55 ? "tag-gold" : ""}`}>Compat {compat}%</span>
                </div>
                <div className="muted" style={{ margin: "4px 0 8px", fontSize: 12 }}>
                  {cand.role} • {cand.age} ans • {cand.elo} Elo • {cand.rating.toFixed(2)} R
                </div>
                <button
                  className={`btn btn-sm ${inTeam ? "" : "btn-primary"}`}
                  disabled={inTeam || full}
                  onClick={() => recruitCandidate(cand)}
                >
                  {inTeam ? "✅ Dans le roster" : full ? "Roster plein (5/5)" : "Recruter"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
