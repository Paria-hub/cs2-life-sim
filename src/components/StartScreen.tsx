import { useEffect, useState } from "react";
import { ORIGINS } from "../data/gameData";
import { fetchGlobalStats, type GlobalStats } from "../engine/supabaseStats";
import {
  CREATOR_ROLES, getPrestigePoints, hasHoFCompletion, rollFamilyOrigin,
  rollStartingTrait, spendPrestigePoints, type FamilyOriginDef, type Rarity, type TraitDef
} from "../data/creatorData";
import { formatMoney } from "../engine/utils";
import type { Translations } from "../i18n";
import type { Difficulty, LangCode, RoleId, SaveSlotSummary } from "../types/game";
import { DropsModal } from "./modals/DropsModal";
import { APP_VERSION } from "../data/patchNotes";

const RARITY_BORDER: Record<Rarity, string> = {
  common: "var(--rarity-common)",
  rare: "var(--rarity-rare)",
  epic: "var(--rarity-epic)",
  legendary: "var(--rarity-legendary)",
  mythic: "var(--rarity-mythic)"
};

interface Props {
  lang: LangCode;
  t: Translations;
  slot: number;
  slots: Array<SaveSlotSummary | null>;
  darkMode: boolean;
  onToggleTheme: () => void;
  onChangeLang: (code: LangCode) => void;
  onSelectSlot: (n: number) => void;
  onLoadSlot: (n: number) => void;
  onDeleteSlot: (n: number) => void;
  onShowPatchNotes: () => void;
  onStart: (opts: {
    name: string;
    originId: string;
    role: RoleId | "Coach";
    startYear: number;
    birthYear: number;
    birthDay: number;
    birthMonth: number;
    difficulty: Difficulty;
    family: FamilyOriginDef;
    traits: TraitDef[];
  }) => void;
}

export function StartScreen({
  lang, t, slot, slots, darkMode, onToggleTheme, onChangeLang, onSelectSlot, onLoadSlot, onDeleteSlot, onShowPatchNotes, onStart
}: Props) {
  const [name, setName] = useState("Kovax");
  const [originId, setOriginId] = useState("FR");
  const [role, setRole] = useState<RoleId | "Coach">("AWPer");
  const [startYear, setStartYear] = useState(2025);
  const [birthDay, setBirthDay] = useState(14);
  const [birthMonth, setBirthMonth] = useState(0);
  const [birthYear, setBirthYear] = useState(2009);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");

  const [familySpins, setFamilySpins] = useState(10);
  const [traitSpins, setTraitSpins] = useState(5);
  const [prestige, setPrestige] = useState(() => getPrestigePoints());
  const [family, setFamily] = useState<FamilyOriginDef>(() => rollFamilyOrigin());
  const [traits, setTraits] = useState<TraitDef[]>(() => {
    const first = rollStartingTrait();
    const second = rollStartingTrait([first.id]);
    return [first, second];
  });
  const [showDrops, setShowDrops] = useState(false);
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const theme = darkMode ? "dark" : "light";

  useEffect(() => {
    void fetchGlobalStats().then((st) => { if (st) setGlobalStats(st); });
  }, []);

  const toggleTheme = onToggleTheme;
  const isFr = lang === "fr";

  const hofUnlocked = hasHoFCompletion();

  const handleRerollFamily = () => {
    if (familySpins <= 0) return;
    setFamilySpins((s) => s - 1);
    setFamily(rollFamilyOrigin());
  };

  const handleRerollSingleTrait = (idx: 0 | 1) => {
    if (traitSpins <= 0) return;
    const otherId = traits[idx === 0 ? 1 : 0]?.id;
    const nextTrait = rollStartingTrait(otherId ? [otherId] : []);
    setTraitSpins((s) => s - 1);
    setTraits((prev) => {
      const a = prev[0] ?? nextTrait;
      const b = prev[1] ?? nextTrait;
      return idx === 0 ? [nextTrait, b] : [a, nextTrait];
    });
  };

  const handleBuySpin = () => {
    if (!spendPrestigePoints(500)) return;
    setPrestige(getPrestigePoints());
    setFamilySpins((s) => s + 1);
  };

  return (
    <div className="app-shell">
      <div className="card start-wrap">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <button className="badge" onClick={onShowPatchNotes} style={{ cursor: "pointer" }}>
            <span className="dot" /> CS2 LIFE SIM v{APP_VERSION} • PRE-ALPHA
          </button>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select className="select" value={lang} onChange={(e) => onChangeLang(e.target.value as LangCode)}>
              <option value="fr">🇫🇷 FR</option>
              <option value="en">🇬🇧 EN</option>
              <option value="es">🇪🇸 ES</option>
              <option value="pt">🇧🇷 PT</option>
              <option value="ru">🇷🇺 RU</option>
            </select>
            <button
              className="btn btn-sm"
              onClick={toggleTheme}
              title={isFr ? (theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre") : (theme === "dark" ? "Switch to light mode" : "Switch to dark mode")}
              aria-label={isFr ? "Changer de thème" : "Toggle theme"}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
            <button className="btn btn-sm" onClick={() => setShowDrops(true)}>Probabilités</button>
            <button className="btn btn-sm" onClick={onShowPatchNotes}>{t.patchNotes}</button>
          </div>
        </div>

        <h1 className="title">CS2 <span>LIFE</span> SIM <small style={{ fontSize: 16, color: "var(--ct)" }}>v{APP_VERSION}</small></h1>
        {globalStats && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <span className="tag tag-ok">● En ligne</span>
            <span className="tag">{globalStats.totalPlayers.toLocaleString("fr-FR")} joueurs • {globalStats.totalCareers.toLocaleString("fr-FR")} carrières</span>
          </div>
        )}
        <p className="muted" style={{ marginBottom: 16 }}>{t.subtitle}</p>

        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div>
            <div className="muted" style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", marginBottom: 5 }}>
              {lang === "fr" ? "Ton pseudo & Date d'anniversaire" : "Nickname & Birthday"}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <input className="input" style={{ flex: 1 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Pseudo" />
              <input className="input" style={{ width: 58 }} type="number" min={1} max={30} value={birthDay} onChange={(e) => setBirthDay(Number(e.target.value))} title="Jour" />
              <select className="select" value={birthMonth} onChange={(e) => setBirthMonth(Number(e.target.value))} title="Mois">
                {t.months.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <input className="input" style={{ width: 74 }} type="number" min={1988} max={2011} value={birthYear} onChange={(e) => setBirthYear(Number(e.target.value))} title="Année" />
            </div>
          </div>

          <div>
            <div className="muted" style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", marginBottom: 5 }}>
              {lang === "fr" ? "Année de départ & Difficulté" : "Starting Era & Difficulty"}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <select className="select" style={{ flex: 1 }} value={startYear} onChange={(e) => setStartYear(Number(e.target.value))}>
                <option value={2013}>2013 (Début CS:GO)</option>
                <option value={2015}>2015 (Ère Fnatic / EnVyUs)</option>
                <option value={2017}>2017 (Ère SK / FaZe)</option>
                <option value={2019}>2019 (AUG Week / Astralis)</option>
                <option value={2021}>2021 (Ère s1mple / NAVI)</option>
                <option value={2023}>2023 (Sortie CS2 !)</option>
                <option value={2025}>2025 (Ère CS2 moderne)</option>
              </select>
              <select className="select" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                <option value="normal">Normal</option>
                <option value="hard">Difficile</option>
              </select>
            </div>
          </div>
        </div>

        <div className="muted" style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", marginBottom: 5 }}>
          {lang === "fr" ? "Région / Scène d'origine" : "Region / Origin"}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
          {ORIGINS.map((o) => (
            <button key={o.id} className={`btn btn-sm ${originId === o.id ? "btn-primary" : ""}`} onClick={() => setOriginId(o.id)}>
              {o.flag} {o.name}
            </button>
          ))}
        </div>

        <div className="muted" style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", marginBottom: 5 }}>
          {lang === "fr" ? "Rôle principal" : "Main Role"}
        </div>

        <div className="grid-3" style={{ marginBottom: 14 }}>
          {CREATOR_ROLES.map((r) => {
            const locked = !!r.requiresHoF && !hofUnlocked;
            return (
              <button
                key={r.id}
                className="schedule-box"
                style={{
                  textAlign: "left",
                  color: "var(--text)",
                  cursor: locked ? "not-allowed" : "pointer",
                  opacity: locked ? 0.52 : 1,
                  background: role === r.id ? "var(--surface-3)" : "var(--surface-2)",
                  borderColor: role === r.id ? "var(--accent)" : "var(--border)",
                  marginBottom: 0
                }}
                disabled={locked}
                onClick={() => setRole(r.id)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                  <strong style={{ color: role === r.id ? "var(--gold)" : locked ? "var(--muted)" : "var(--text)", fontSize: 13.5 }}>{r.name}</strong>
                  {role === r.id && <span className="tag tag-gold" style={{ fontSize: 9.5 }}>ACTIF</span>}
                  {locked && <span className="tag" style={{ fontSize: 9.5 }}>HOF</span>}
                </div>
                <div className="muted" style={{ fontSize: 11.5 }}>{r.desc}</div>
                <div style={{ fontSize: 11, color: role === r.id ? "var(--accent)" : "var(--muted)", marginTop: 5, fontFamily: "var(--mono)" }}>{r.bonusText}</div>
              </button>
            );
          })}
        </div>

        <div className="schedule-box">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <strong style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: RARITY_BORDER[family.rarity], display: "inline-block" }} />
              {family.name}
              <span className="tag">{family.rarity.toUpperCase()} • {family.chance}%</span>
            </strong>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button className="btn btn-sm" disabled={prestige < 500} onClick={handleBuySpin}>+1 Spin (500 pts • {prestige})</button>
              <button className="btn btn-sm" disabled={familySpins <= 0} onClick={handleRerollFamily}>Relancer famille ({familySpins})</button>
              <span className="tag tag-gold">Traits : {traitSpins}</span>
            </div>
          </div>
          <div className="muted" style={{ marginTop: 4 }}>{family.desc}</div>
        </div>

        <div className="grid-2" style={{ marginBottom: 14 }}>
          {([0, 1] as const).map((idx) => {
            const tr = traits[idx];
            if (!tr) return null;
            return (
              <div key={idx} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: RARITY_BORDER[tr.rarity], display: "inline-block" }} />
                    {tr.name}
                  </strong>
                  <span className="tag">{tr.rarity.toUpperCase()} • {tr.chance}%</span>
                </div>
                <div className="muted" style={{ margin: "4px 0 8px" }}>{tr.desc}</div>
                <button className="btn btn-sm" disabled={traitSpins <= 0} onClick={() => handleRerollSingleTrait(idx)}>
                  Relancer ce trait ({traitSpins})
                </button>
              </div>
            );
          })}
        </div>

        <button
          className="btn btn-primary"
          onClick={() => onStart({ name, originId, role, startYear, birthYear, birthDay, birthMonth, difficulty, family, traits })}
        >
          {t.startBtn} (Slot {slot}/4)
        </button>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
          <div className="muted" style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
            {isFr ? "Sauvegardes locales (4 emplacements)" : "Local saves (4 slots)"}
          </div>
          <div className="grid-2">
            {slots.map((s, idx) => {
              const n = idx + 1;
              return (
                <div key={n} className="row" style={{ borderColor: slot === n ? "var(--accent)" : undefined }}>
                  <div>
                    <strong>{s ? `${s.originFlag} Slot ${n} — ${s.name}` : `Slot ${n} — ${isFr ? "Vide" : "Empty"}`}</strong>
                    <div className="muted">{s ? `${s.team} • ${s.age}${isFr ? "a" : "y"} • ${s.elo} Elo • ${formatMoney(s.money)}` : (isFr ? "Emplacement libre" : "Free slot")}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {s ? (
                      <>
                        <button className="btn btn-primary btn-sm" onClick={() => onLoadSlot(n)}>{isFr ? "Charger" : "Load"}</button>
                        <button className="btn btn-danger btn-sm" onClick={() => onDeleteSlot(n)} title={isFr ? "Supprimer" : "Delete"} aria-label={isFr ? "Supprimer" : "Delete"}>×</button>
                      </>
                    ) : (
                      <button className="btn btn-sm" onClick={() => onSelectSlot(n)}>{slot === n ? (isFr ? "✓ Actif" : "✓ Active") : (isFr ? "Choisir" : "Select")}</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showDrops && <DropsModal onClose={() => setShowDrops(false)} />}
    </div>
  );
}
