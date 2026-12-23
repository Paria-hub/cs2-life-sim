import { useEffect, useState } from "react";
import { ORIGINS } from "../data/gameData";
import { fetchGlobalStats, type GlobalStats } from "../engine/supabaseStats";
import { getOrCreateDeviceId, isTelemetryEnabled } from "../engine/telemetry";
import {
  CREATOR_ROLES, getPrestigePoints, hasHoFCompletion, rollFamilyOrigin,
  rollStartingTrait, spendPrestigePoints, type FamilyOriginDef, type Rarity, type TraitDef
} from "../data/creatorData";
import { formatMoney } from "../engine/utils";
import type { Translations } from "../i18n";
import type { Difficulty, LangCode, RoleId, SaveSlotSummary } from "../types/game";
import { DropsModal } from "./modals/DropsModal";
import { ProPortrait } from "./ProPortrait";
import { getEraSpotlight } from "../data/eraSpotlight";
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
  const isFr = lang === "fr";
  const hofUnlocked = hasHoFCompletion();

  const telemetryOn = isTelemetryEnabled();

  useEffect(() => {
    getOrCreateDeviceId();
    if (!telemetryOn) return;
    void fetchGlobalStats().then((st) => { if (st) setGlobalStats(st); });
  }, [telemetryOn]);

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

  const activeRole = CREATOR_ROLES.find((r) => r.id === role) ?? CREATOR_ROLES[0]!;
  const spotlight = getEraSpotlight(startYear);
  const podiumOrder = [spotlight.top3[1], spotlight.top3[0], spotlight.top3[2]];
  const usedSlotsCount = slots.filter(Boolean).length;

  return (
    <div className="aaa-start-shell">
      {/* Slim top bar */}
      <header className="aaa-start-topbar">
        <div className="aaa-status-line">
          <span className="aaa-live-dot" />
          <span>{isFr ? "EN LIGNE" : "ONLINE"}</span>
          {globalStats && (
            <>
              <span className="aaa-sep">•</span>
              <span>{globalStats.totalPlayers.toLocaleString("fr-FR")} {isFr ? "appareils uniques" : "unique devices"}</span>
              <span className="aaa-sep">•</span>
              <span>{globalStats.totalCareers.toLocaleString("fr-FR")} {isFr ? "carrières" : "careers"}</span>
            </>
          )}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <select className="select" style={{ padding: "4px 6px", fontSize: 11.5 }} value={lang} onChange={(e) => onChangeLang(e.target.value as LangCode)} aria-label="Langue">
            <option value="fr">FR</option>
            <option value="en">EN</option>
            <option value="es">ES</option>
            <option value="pt">PT</option>
            <option value="ru">RU</option>
          </select>
          <button
            className="btn btn-sm"
            onClick={onToggleTheme}
            title={isFr ? (theme === "dark" ? "Mode clair" : "Mode sombre") : (theme === "dark" ? "Light mode" : "Dark mode")}
            aria-label={isFr ? "Changer de thème" : "Toggle theme"}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          <button className="btn btn-sm" onClick={() => setShowDrops(true)}>{isFr ? "Probabilités" : "Drop rates"}</button>
          <button className="btn btn-sm" onClick={onShowPatchNotes}>{t.patchNotes}</button>
        </div>
      </header>

      {/* Split-screen body */}
      <main className="aaa-start-grid">
        {/* LEFT: Dynamic Trophy Hero + Top 3 Era Spotlight + 4 Save Slots */}
        <section className="aaa-hero-col">
          <div
            className="hero-spotlight-card"
            style={{ ["--era-glow" as string]: spotlight.glowColor }}
          >
            <div className="hero-spotlight-top">
              <span className="hero-era-badge">{spotlight.badge} • {startYear}</span>
              <span className="hero-era-sub">{spotlight.subtitle}</span>
            </div>

            <h1 className="hero-spotlight-title">
              CS2 <span>LIFE SIM</span>
            </h1>

            {/* Lit Trophy + Dynamic Era Top 3 Crossfade Podium */}
            <div key={spotlight.key} className="hero-stage-crossfade">
              <div className="hero-trophy-wrap" aria-hidden="true">
                <svg width="76" height="72" viewBox="0 0 80 76" className="hero-trophy-svg">
                  <defs>
                    <linearGradient id="ht-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fde68a" />
                      <stop offset="50%" stopColor="#e89a2c" />
                      <stop offset="100%" stopColor="#92400e" />
                    </linearGradient>
                  </defs>
                  <path d="M22 10 H58 V28 C58 41 49 48 40 48 C31 48 22 41 22 28 Z" fill="url(#ht-gold)" />
                  <path d="M22 16 H11 C11 29 16 35 24 35" fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
                  <path d="M58 16 H69 C69 29 64 35 56 35" fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
                  <rect x="36" y="48" width="8" height="10" fill="#b45309" />
                  <rect x="26" y="58" width="28" height="6" rx="2" fill="url(#ht-gold)" />
                  <rect x="21" y="64" width="38" height="5" rx="2" fill="#1e2431" stroke="#e89a2c" strokeWidth="1" />
                  <polygon points="40,18 45,28 40,34 35,28" fill="#12161f" opacity="0.55" />
                </svg>
              </div>

              <div className="hero-podium-row">
                {podiumOrder.map((p, idx) => {
                  const isFirst = p.rank === 1;
                  return (
                    <div
                      key={p.name}
                      className={`hero-podium-card ${isFirst ? "rank-1" : ""}`}
                      style={{ animationDelay: `${idx * 65}ms` }}
                      title={`${p.name} • ${p.team} • ${p.role} • ${p.rating.toFixed(2)} R`}
                    >
                      <span className="hero-podium-rank">#{p.rank}</span>
                      <ProPortrait name={p.name} flag={p.flag} rating={p.rating} size={isFirst ? 50 : 40} />
                      <strong className="hero-podium-name">{p.flag} {p.name}</strong>
                      <span className="hero-podium-meta">{p.rating.toFixed(2)} R</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hero-spotlight-foot">
              <span>ROAD TO TIER 1 / v{APP_VERSION}</span>
              <span>HLTV TOP 3 • {spotlight.key}</span>
            </div>
          </div>

          <div className="hero-saves-head">
            <strong>{isFr ? "Mes carrières" : "My careers"}</strong>
            <span>{usedSlotsCount} / 4</span>
          </div>

          <div className="aaa-slots-list">
            {slots.map((s, idx) => {
              const n = idx + 1;
              const isSelected = slot === n;
              return (
                <div
                  key={n}
                  className={`aaa-slot-row ${isSelected ? "selected" : ""} ${s ? "" : "empty"}`}
                  onClick={() => onSelectSlot(n)}
                >
                  <div className="aaa-slot-num">{String(n).padStart(2, "0")}</div>
                  <div className="aaa-slot-info">
                    {s ? (
                      <>
                        <strong>{s.name}</strong>
                        <span className="aaa-slot-meta">
                          {s.team} • {s.elo.toLocaleString("fr-FR")} Elo • {formatMoney(s.money)}
                        </span>
                      </>
                    ) : (
                      <span className="aaa-slot-empty">{isFr ? "Emplacement vide" : "Empty Slot"}</span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }} onClick={(e) => e.stopPropagation()}>
                    {s ? (
                      <>
                        <button type="button" className="btn btn-sm" onClick={() => onLoadSlot(n)}>
                          {isFr ? "CHARGER" : "LOAD"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          style={{ padding: "4px 8px" }}
                          onClick={() => onDeleteSlot(n)}
                          aria-label={isFr ? "Supprimer" : "Delete"}
                        >
                          ×
                        </button>
                      </>
                    ) : (
                      <span className="aaa-slot-pick">{isSelected ? (isFr ? "ACTIF" : "ACTIVE") : (isFr ? "CHOISIR" : "SELECT")}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* RIGHT: Borderless underline Career Creator */}
        <section className="aaa-creator-col">
          <div className="aaa-eyebrow">
            <span className="dot" /> {isFr ? "NOUVELLE CARRIÈRE" : "NEW CAREER"} &nbsp;•&nbsp; SLOT 0{slot}
          </div>

          <div className="aaa-field-group">
            <label className="aaa-field-label" htmlFor="cs2-nickname">{isFr ? "PSEUDO" : "NICKNAME"}</label>
            <input
              id="cs2-nickname"
              className="aaa-underline-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kovax"
            />
          </div>

          <div className="aaa-two-fields">
            <div className="aaa-field-group">
              <label className="aaa-field-label" htmlFor="cs2-era">{isFr ? "ÈRE DE DÉPART" : "ERA"}</label>
              <select
                id="cs2-era"
                className="aaa-underline-select"
                value={startYear}
                onChange={(e) => setStartYear(Number(e.target.value))}
              >
                <option value={2013}>2013 — Début CS:GO</option>
                <option value={2015}>2015 — Fnatic / EnVyUs</option>
                <option value={2017}>2017 — SK / FaZe</option>
                <option value={2019}>2019 — Astralis / Liquid</option>
                <option value={2021}>2021 — s1mple / NAVI</option>
                <option value={2023}>2023 — Sortie CS2</option>
                <option value={2025}>2025 — CS2 Moderne</option>
              </select>
            </div>
            <div className="aaa-field-group">
              <label className="aaa-field-label" htmlFor="cs2-diff">{isFr ? "DIFFICULTÉ" : "DIFFICULTY"}</label>
              <select
                id="cs2-diff"
                className="aaa-underline-select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              >
                <option value="normal">{isFr ? "Normal" : "Normal"}</option>
                <option value="hard">{isFr ? "Difficile" : "Hard"}</option>
              </select>
            </div>
          </div>

          <div className="aaa-field-group">
            <span className="aaa-field-label">{isFr ? "DATE D'ANNIVERSAIRE" : "BIRTHDAY"}</span>
            <div style={{ display: "flex", gap: 10 }}>
              <input className="aaa-underline-input" style={{ width: 64 }} type="number" min={1} max={30} value={birthDay} onChange={(e) => setBirthDay(Number(e.target.value))} aria-label="Jour" />
              <select className="aaa-underline-select" style={{ flex: 1 }} value={birthMonth} onChange={(e) => setBirthMonth(Number(e.target.value))} aria-label="Mois">
                {t.months.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <input className="aaa-underline-input" style={{ width: 88 }} type="number" min={1988} max={2011} value={birthYear} onChange={(e) => setBirthYear(Number(e.target.value))} aria-label="Année" />
            </div>
          </div>

          <div className="aaa-field-group">
            <span className="aaa-field-label">{isFr ? "RÉGION" : "REGION"}</span>
            <div className="aaa-region-pills">
              {ORIGINS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`aaa-region-pill ${originId === o.id ? "active" : ""}`}
                  onClick={() => setOriginId(o.id)}
                >
                  {o.id}
                </button>
              ))}
            </div>
          </div>

          <div className="aaa-field-group">
            <span className="aaa-field-label">{isFr ? "RÔLE PRINCIPAL" : "ROLE"}</span>
            <div className="aaa-role-segment">
              {CREATOR_ROLES.map((r) => {
                const locked = !!r.requiresHoF && !hofUnlocked;
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setRole(r.id)}
                    className={`aaa-role-btn ${active ? "active" : ""} ${locked ? "locked" : ""}`}
                    title={r.desc}
                  >
                    {r.id === "Entry" ? "Entry" : r.id === "Coach" ? (locked ? "Coach*" : "Coach") : r.id}
                  </button>
                );
              })}
            </div>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>
              {activeRole.desc} <span style={{ color: "var(--accent)", fontFamily: "var(--mono)" }}>• {activeRole.bonusText}</span>
            </div>
          </div>

          <div className="aaa-field-group">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="aaa-field-label">{isFr ? "ORIGINE & TRAITS" : "ORIGIN & TRAITS"}</span>
              <button
                type="button"
                className="aaa-inline-link"
                disabled={prestige < 500}
                onClick={handleBuySpin}
              >
                +1 Spin (500 pts • {prestige})
              </button>
            </div>
            <div className="aaa-traits-strip">
              <button
                type="button"
                className="aaa-reroll-icon"
                disabled={familySpins <= 0}
                onClick={handleRerollFamily}
                title={isFr ? `Relancer famille (${familySpins})` : `Reroll family (${familySpins})`}
              >
                ↺ {familySpins}
              </button>
              <div className="aaa-traits-text">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: RARITY_BORDER[family.rarity], display: "inline-block" }} />
                  <strong>{family.name}</strong>
                </span>
                {([0, 1] as const).map((idx) => {
                  const tr = traits[idx];
                  if (!tr) return null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className="aaa-trait-chip"
                      disabled={traitSpins <= 0}
                      onClick={() => handleRerollSingleTrait(idx)}
                      title={`${tr.desc} — cliquer pour relancer (${traitSpins})`}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: RARITY_BORDER[tr.rarity], display: "inline-block" }} />
                      {tr.name}
                    </button>
                  );
                })}
              </div>
              <span className="aaa-reroll-count" title="Spins traits restants">{traitSpins}</span>
            </div>
          </div>

          <button
            type="button"
            className="aaa-cta-btn"
            onClick={() => onStart({ name, originId, role, startYear, birthYear, birthDay, birthMonth, difficulty, family, traits })}
          >
            {isFr ? "LANCER LA CARRIÈRE →" : "START CAREER →"}
          </button>
        </section>
      </main>

      {showDrops && <DropsModal onClose={() => setShowDrops(false)} />}
    </div>
  );
}
