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
export const MAX_SEEK_ELO_GAP = 250;

interface SeekCandidate {
  id: string;
  name: string;
  flag: string;
  role: RoleId;
  age: number;
  elo: number;
  rating: number;
  affinityBase: number;
}

const SEEDED_TEMPLATES: ReadonlyArray<Omit<SeekCandidate, "elo" | "rating"> & { eloOffset: number }> = [
  { id: "mkt_1", name: "Kairo", flag: "🇫🇷", role: "AWPer", age: 19, eloOffset: -80, affinityBase: 72 },
  { id: "mkt_2", name: "Nylz", flag: "🇩🇰", role: "IGL", age: 23, eloOffset: 120, affinityBase: 68 },
  { id: "mkt_3", name: "Shyro", flag: "🇷🇺", role: "Entry", age: 18, eloOffset: 40, affinityBase: 64 },
  { id: "mkt_4", name: "Brax", flag: "🇸🇪", role: "Lurker", age: 21, eloOffset: -140, affinityBase: 70 },
  { id: "mkt_5", name: "Trixy", flag: "🇵🇱", role: "Support", age: 22, eloOffset: -200, affinityBase: 76 },
  { id: "mkt_6", name: "Daxen", flag: "🇩🇪", role: "Entry", age: 20, eloOffset: 90, affinityBase: 66 },
  { id: "mkt_7", name: "Lyor", flag: "🇺🇦", role: "AWPer", age: 21, eloOffset: 210, affinityBase: 62 },
  { id: "mkt_8", name: "Mavik", flag: "🇫🇮", role: "Support", age: 24, eloOffset: -40, affinityBase: 78 },
  { id: "mkt_9", name: "Soren", flag: "🇩🇰", role: "IGL", age: 25, eloOffset: 340, affinityBase: 74 },
  { id: "mkt_10", name: "Zekko", flag: "🇫🇷", role: "Lurker", age: 19, eloOffset: -110, affinityBase: 75 },
  { id: "mkt_11", name: "PyroX", flag: "🇧🇷", role: "Entry", age: 20, eloOffset: 180, affinityBase: 69 },
  { id: "mkt_12", name: "Onyx", flag: "🇬🇧", role: "Support", age: 22, eloOffset: -240, affinityBase: 80 }
];

export function buildSeekTeamCandidates(playerElo: number): SeekCandidate[] {
  const safeElo = clamp(Math.round(playerElo), 500, 5000);
  return SEEDED_TEMPLATES.map((tpl) => {
    const elo = clamp(safeElo + tpl.eloOffset, 500, 5000);
    const rating = Number(clamp(0.84 + (elo - 800) * 0.00014, 0.80, 1.24).toFixed(2));
    return {
      id: tpl.id,
      name: tpl.name,
      flag: tpl.flag,
      role: tpl.role,
      age: tpl.age,
      elo,
      rating,
      affinityBase: tpl.affinityBase
    };
  });
}

function calcCompat(state: PlayerState, cand: SeekCandidate): number {
  const eloDiff = Math.abs(state.elo - cand.elo);
  const roleBonus = cand.role !== state.role ? 10 : -8;
  const flagBonus = cand.flag === state.originFlag ? 8 : 0;
  return clamp(Math.round(cand.affinityBase + roleBonus + flagBonus - eloDiff / 120), 32, 99);
}

export function SeekTeamTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [tName, setTName] = useState(state.customTeam.name);
  const [tTag, setTTag] = useState(state.customTeam.tag);
  const [roleFilter, setRoleFilter] = useState<RoleId | "ALL">("ALL");

  const candidates = useMemo(() => buildSeekTeamCandidates(state.elo), [state.elo]);
  const filteredCandidates = useMemo(() => {
    const list = roleFilter === "ALL" ? candidates : candidates.filter((c) => c.role === roleFilter);
    return [...list].sort((a, b) => calcCompat(state, b) - calcCompat(state, a));
  }, [candidates, roleFilter, state]);

  const saveTeam = () => {
    const nextName = tName.trim() || "Mon Stack";
    const nextTag = (tTag.trim() || "MIX").toUpperCase().slice(0, 5);
    onUpdate({
      ...state,
      customTeam: { ...state.customTeam, name: nextName, tag: nextTag }
    }, `👥 ${pickLang(lang, { fr: "Équipe renommée", en: "Team renamed", es: "Equipo renombrado", pt: "Equipa renomeada", ru: "Команда переименована", de: "Team umbenannt" })} : ${nextName}`);
    notify(pickLang(lang, { fr: "Équipe enregistrée !", en: "Team saved!", es: "¡Equipo guardado!", pt: "Equipa guardada!", ru: "Команда сохранена!", de: "Team gespeichert!" }));
  };

  const autoFill = () => {
    const base = generateTeammates(false);
    const maxRating = Number(clamp(0.84 + (state.elo + MAX_SEEK_ELO_GAP - 800) * 0.00014, 0.80, 1.24).toFixed(2));
    const leveled = base.map((m) => ({ ...m, rating: Math.min(m.rating, maxRating) }));
    onUpdate({
      ...state,
      customTeam: { ...state.customTeam, members: leveled }
    }, pickLang(lang, {
      fr: "👥 Roster 5/5 complété à ton niveau Elo via Seek Team.",
      en: "👥 5/5 roster filled at your Elo via Seek Team.",
      es: "👥 Roster 5/5 completado a tu Elo en Seek Team.",
      pt: "👥 Elenco 5/5 preenchido no seu Elo via Seek Team.",
      ru: "👥 Состав 5/5 собран под твой Elo.",
      de: "👥 5/5-Roster auf deinem Elo aufgefüllt."
    }));
    notify(pickLang(lang, {
      fr: "4 coéquipiers de ton Elo recrutés !",
      en: "4 teammates at your Elo recruited!",
      es: "¡4 compañeros de tu Elo reclutados!",
      pt: "4 companheiros do seu Elo recrutados!",
      ru: "4 тиммейта твоего Elo приглашены!",
      de: "4 Mitspieler auf deinem Elo verpflichtet!"
    }));
  };

  const recruitCandidate = (cand: SeekCandidate) => {
    if (cand.elo > state.elo + MAX_SEEK_ELO_GAP) {
      notify(pickLang(lang, {
        fr: `Elo trop élevé (${cand.elo} > ${state.elo + MAX_SEEK_ELO_GAP} max).`,
        en: `Elo too high (${cand.elo} > ${state.elo + MAX_SEEK_ELO_GAP} max).`,
        es: `Elo demasiado alto (${cand.elo} > ${state.elo + MAX_SEEK_ELO_GAP} máx).`,
        pt: `Elo muito alto (${cand.elo} > ${state.elo + MAX_SEEK_ELO_GAP} máx).`,
        ru: `Elo слишком высокий (${cand.elo} > ${state.elo + MAX_SEEK_ELO_GAP}).`,
        de: `Elo zu hoch (${cand.elo} > ${state.elo + MAX_SEEK_ELO_GAP} max).`
      }));
      return;
    }
    if (state.customTeam.members.some((m) => m.id === cand.id)) {
      notify(pickLang(lang, {
        fr: `${cand.name} est déjà dans ton roster.`,
        en: `${cand.name} is already on your roster.`,
        es: `${cand.name} ya está en tu roster.`,
        pt: `${cand.name} já está no elenco.`,
        ru: `${cand.name} уже в составе.`,
        de: `${cand.name} ist schon im Roster.`
      }));
      return;
    }
    if (state.customTeam.members.length >= 4) {
      notify(pickLang(lang, {
        fr: "Roster complet (5/5) ! Retire un joueur avant d'en recruter un autre.",
        en: "Roster full (5/5)! Remove a player before recruiting.",
        es: "¡Roster completo (5/5)! Quita un jugador primero.",
        pt: "Elenco cheio (5/5)! Remova um jogador primeiro.",
        ru: "Состав полон (5/5)! Удали игрока сначала.",
        de: "Roster voll (5/5)! Entferne zuerst einen Spieler."
      }));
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
    }, `🤝 ${cand.name} (${cand.role}, ${cand.elo} Elo, ${compat}%)`);
    notify(pickLang(lang, {
      fr: `${cand.name} recruté (${compat}% compat) !`,
      en: `${cand.name} recruited (${compat}% compat)!`,
      es: `¡${cand.name} fichado (${compat}% compat)!`,
      pt: `${cand.name} recrutado (${compat}% compat)!`,
      ru: `${cand.name} добавлен (${compat}% совп.)!`,
      de: `${cand.name} verpflichtet (${compat}% Komp.)!`
    }));
  };

  const removeMember = (id: string, name: string) => {
    onUpdate({
      ...state,
      customTeam: { ...state.customTeam, members: state.customTeam.members.filter((m) => m.id !== id) }
    }, `🚪 ${name}`);
    notify(pickLang(lang, {
      fr: `${name} retiré du roster.`,
      en: `${name} removed from roster.`,
      es: `${name} eliminado del roster.`,
      pt: `${name} removido do elenco.`,
      ru: `${name} убран из состава.`,
      de: `${name} aus Roster entfernt.`
    }));
  };

  const maxAllowedElo = state.elo + MAX_SEEK_ELO_GAP;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <TeamLogo teamName={state.customTeam.name} size={28} year={state.year} />
            <h2 style={{ margin: 0 }}>{tr(lang, "Seek Team —")} {state.customTeam.name} [{state.customTeam.tag}]</h2>
          </span>
          <span className="tag">{state.customTeam.members.length + 1}/5</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <input className="input" maxLength={24} value={tName} onChange={(e) => setTName(e.target.value)} placeholder={pickLang(lang, { fr: "Nom équipe", en: "Team name", es: "Nombre equipo", pt: "Nome equipa", ru: "Название", de: "Teamname" })} />
          <input className="input" style={{ width: 90 }} value={tTag} onChange={(e) => setTTag(e.target.value)} maxLength={5} placeholder="TAG" />
          <button className="btn btn-primary btn-sm" onClick={saveTeam}>{pickLang(lang, { fr: "Enregistrer", en: "Save", es: "Guardar", pt: "Guardar", ru: "Сохранить", de: "Speichern" })}</button>
          <button className="btn btn-sm" onClick={autoFill}>{pickLang(lang, { fr: "Remplir auto (4 mates)", en: "Auto-fill (4 mates)", es: "Auto-llenar (4)", pt: "Auto-preencher (4)", ru: "Автозаполнить (4)", de: "Auto-Fill (4)" })}</button>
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
            <h3 style={{ margin: 0 }}>
              {pickLang(lang, {
                fr: `Agents Libres (${filteredCandidates.length}/12 • Max ${maxAllowedElo} Elo)`,
                en: `Free Agents (${filteredCandidates.length}/12 • Max ${maxAllowedElo} Elo)`,
                es: `Agentes Libres (${filteredCandidates.length}/12 • Máx ${maxAllowedElo} Elo)`,
                pt: `Agentes Livres (${filteredCandidates.length}/12 • Máx ${maxAllowedElo} Elo)`,
                ru: `Свободные агенты (${filteredCandidates.length}/12 • Макс ${maxAllowedElo} Elo)`,
                de: `Free Agents (${filteredCandidates.length}/12 • Max ${maxAllowedElo} Elo)`
              })}
            </h3>
            <div className="muted">
              {pickLang(lang, {
                fr: `Recrute des joueurs proches de ton Elo (+${MAX_SEEK_ELO_GAP} Elo max)`,
                en: `Recruit players close to your Elo (+${MAX_SEEK_ELO_GAP} Elo max)`,
                es: `Recluta jugadores cerca de tu Elo (+${MAX_SEEK_ELO_GAP} Elo máx)`,
                pt: `Recrute jogadores próximos ao seu Elo (+${MAX_SEEK_ELO_GAP} Elo máx)`,
                ru: `Приглашай игроков близких к твоему Elo (+${MAX_SEEK_ELO_GAP} макс)`,
                de: `Rekrutiere Spieler nah an deinem Elo (+${MAX_SEEK_ELO_GAP} max)`
              })}
            </div>
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {ROLE_FILTERS.map((rf) => (
              <button
                key={rf}
                className={`btn btn-sm ${roleFilter === rf ? "btn-primary" : ""}`}
                onClick={() => setRoleFilter(rf)}
              >
                {rf === "ALL" ? pickLang(lang, { fr: "Tous", en: "All", es: "Todos", pt: "Todos", ru: "Все", de: "Alle" }) : rf}
              </button>
            ))}
          </div>
        </div>
        <div className="grid-auto">
          {filteredCandidates.map((cand) => {
            const compat = calcCompat(state, cand);
            const inTeam = state.customTeam.members.some((m) => m.id === cand.id);
            const full = state.customTeam.members.length >= 4;
            const tooHigh = cand.elo > maxAllowedElo;
            return (
              <div
                key={cand.id}
                className="schedule-box"
                style={{
                  marginBottom: 0,
                  opacity: tooHigh && !inTeam ? 0.65 : 1,
                  borderLeftColor: tooHigh ? "var(--muted)" : compat >= 75 ? "var(--green)" : compat >= 55 ? "var(--accent)" : "var(--muted)"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <strong>{cand.flag} {cand.name}</strong>
                  <span className={`tag ${compat >= 75 ? "tag-ok" : compat >= 55 ? "tag-gold" : ""}`}>
                    {pickLang(lang, { fr: `Compat ${compat}%`, en: `Fit ${compat}%`, es: `Compat ${compat}%`, pt: `Compat ${compat}%`, ru: `Совп. ${compat}%`, de: `Fit ${compat}%` })}
                  </span>
                </div>
                <div className="muted" style={{ margin: "4px 0 8px", fontSize: 12 }}>
                  {cand.role} • {cand.age}{pickLang(lang, { fr: "a", en: "y", es: "a", pt: "a", ru: "л", de: "J" })} • {cand.elo} Elo • {cand.rating.toFixed(2)} R
                </div>
                <button
                  className={`btn btn-sm ${inTeam || tooHigh ? "" : "btn-primary"}`}
                  disabled={inTeam || full || tooHigh}
                  onClick={() => recruitCandidate(cand)}
                >
                  {inTeam
                    ? pickLang(lang, { fr: "✅ Dans le roster", en: "✅ On roster", es: "✅ En roster", pt: "✅ No elenco", ru: "✅ В составе", de: "✅ Im Roster" })
                    : tooHigh
                      ? pickLang(lang, { fr: `🔒 Elo trop haut (+${cand.elo - state.elo})`, en: `🔒 Elo too high (+${cand.elo - state.elo})`, es: `🔒 Elo muy alto (+${cand.elo - state.elo})`, pt: `🔒 Elo muito alto (+${cand.elo - state.elo})`, ru: `🔒 Выше Elo (+${cand.elo - state.elo})`, de: `🔒 Elo zu hoch (+${cand.elo - state.elo})` })
                      : full
                        ? pickLang(lang, { fr: "Roster plein (5/5)", en: "Roster full (5/5)", es: "Roster lleno (5/5)", pt: "Elenco cheio (5/5)", ru: "Состав полон (5/5)", de: "Roster voll (5/5)" })
                        : pickLang(lang, { fr: "Recruter", en: "Recruit", es: "Fichar", pt: "Recrutar", ru: "Пригласить", de: "Rekrutieren" })}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
