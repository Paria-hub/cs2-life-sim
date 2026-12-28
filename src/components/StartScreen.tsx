import { useEffect, useMemo, useState } from "react";
import { ORIGINS } from "../data/gameData";
import { fetchGlobalStats, pingOnlinePresence, type GlobalStats } from "../engine/supabaseStats";
import { getOrCreateDeviceId, isTelemetryEnabled, shouldCountPlayerOnce } from "../engine/telemetry";
import {
  CREATOR_ROLES, getPrestigePoints, rollFamilyOrigin,
  rollStartingTrait, spendPrestigePoints, type FamilyOriginDef, type Rarity, type TraitDef
} from "../data/creatorData";
import { formatMoney, pingGlobalStatRpc } from "../engine/utils";
import type { Translations } from "../i18n";
import type { Difficulty, LangCode, RoleId, SaveSlotSummary } from "../types/game";
import { DropsModal } from "./modals/DropsModal";
import { ProPortrait } from "./ProPortrait";
import { getEraSpotlight, resolveHeroSpotlight } from "../data/eraSpotlight";
import { isProNicknameTaken } from "../engine/nicknameGuard";
import { loadFromSlot } from "../engine/saveManager";
import { APP_VERSION } from "../data/patchNotes";
import { ERA_OPTIONS, getFamilyText, getRoleDesc, getTraitText } from "../i18n/creatorText";
import { getChallengeGoal, getChallengeTitle, HISTORICAL_CHALLENGES, type ChallengeId } from "../engine/challengesEngine";
import { getIntlLocale, pickLang } from "../i18n/uiText";

const RARITY_BORDER: Record<Rarity, string> = {
  common: "var(--rarity-common)",
  rare: "var(--rarity-rare)",
  epic: "var(--rarity-epic)",
  legendary: "var(--rarity-legendary)",
  mythic: "var(--rarity-mythic)",
  secret: "var(--rarity-secret)"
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
  statsRefreshKey?: number;
  onShowPatchNotes: () => void;
  authLabel?: string;
  isAdmin?: boolean;
  onOpenAuth?: () => void;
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
    challengeId?: ChallengeId | null;
  }) => void;
}

const CREATOR_DRAFT_KEY = "cs2_life_sim_creator_draft_v1";

interface CreatorDraft {
  family: FamilyOriginDef;
  traits: TraitDef[];
  familySpins: number;
  traitSpins: number;
}

function loadOrCreateDraft(): CreatorDraft {
  try {
    const raw = localStorage.getItem(CREATOR_DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CreatorDraft>;
      if (
        parsed.family &&
        typeof parsed.family.id === "string" &&
        Array.isArray(parsed.traits) &&
        parsed.traits.length === 2 &&
        typeof parsed.familySpins === "number" &&
        typeof parsed.traitSpins === "number"
      ) {
        return {
          family: parsed.family,
          traits: parsed.traits,
          familySpins: Math.max(0, parsed.familySpins),
          traitSpins: Math.max(0, parsed.traitSpins)
        };
      }
    }
  } catch { /* fallback to fresh roll */ }
  const first = rollStartingTrait();
  const second = rollStartingTrait([first.id]);
  const fresh: CreatorDraft = {
    family: rollFamilyOrigin(),
    traits: [first, second],
    familySpins: 10,
    traitSpins: 5
  };
  try { localStorage.setItem(CREATOR_DRAFT_KEY, JSON.stringify(fresh)); } catch { /* ignore */ }
  return fresh;
}

export function StartScreen({
  lang, t, slot, slots, darkMode, onToggleTheme, onChangeLang, onSelectSlot, onLoadSlot, onDeleteSlot, statsRefreshKey, onShowPatchNotes, authLabel, isAdmin, onOpenAuth, onStart
}: Props) {
  const [name, setName] = useState("Kovax");
  const [originId, setOriginId] = useState("FR");
  const [role, setRole] = useState<RoleId | "Coach">("AWPer");
  const [startYear, setStartYear] = useState(2027);
  const [birthDay, setBirthDay] = useState(14);
  const [birthMonth, setBirthMonth] = useState(0);
  const [birthYear, setBirthYear] = useState(2011);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");

  const [initialDraft] = useState<CreatorDraft>(() => loadOrCreateDraft());
  const [familySpins, setFamilySpins] = useState(initialDraft.familySpins);
  const [traitSpins, setTraitSpins] = useState(initialDraft.traitSpins);
  const [prestige, setPrestige] = useState(() => getPrestigePoints());
  const [challengeId, setChallengeId] = useState<ChallengeId | "">("");
  const minBirthYear = challengeId === "prodigy_19" ? startYear - 18 : challengeId === "last_dance" ? startYear - 32 : startYear - 30;
  const maxBirthYear = challengeId === "last_dance" ? startYear - 28 : startYear - 14;
  useEffect(() => {
    setBirthYear((prev) => {
      if (prev < minBirthYear || prev > maxBirthYear) {
        if (challengeId === "last_dance") return startYear - 30;
        return startYear - 16;
      }
      return prev;
    });
  }, [startYear, minBirthYear, maxBirthYear, challengeId]);
  const [family, setFamily] = useState<FamilyOriginDef>(initialDraft.family);
  const [traits, setTraits] = useState<TraitDef[]>(initialDraft.traits);

  // Persist current roll & remaining spins so F5 NEVER grants free rerolls
  useEffect(() => {
    try {
      const draft: CreatorDraft = { family, traits, familySpins, traitSpins };
      localStorage.setItem(CREATOR_DRAFT_KEY, JSON.stringify(draft));
    } catch { /* ignore quota */ }
  }, [family, traits, familySpins, traitSpins]);
  const [showDrops, setShowDrops] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<{ prompt: () => Promise<void> } | null>(null);
  const [isStandalone, setIsStandalone] = useState(() => {
    try {
      return (
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
      );
    } catch {
      return false;
    }
  });
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as unknown as { prompt: () => Promise<void> });
    };
    const onAppInstalled = () => {
      setIsStandalone(true);
      setInstallPrompt(null);
      setShowInstallModal(false);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      try {
        await installPrompt.prompt();
        return;
      } catch {
        /* fallback to instructions modal */
      }
    }
    setShowInstallModal(true);
  };
  const theme = darkMode ? "dark" : "light";

  const telemetryOn = isTelemetryEnabled();

  useEffect(() => {
    const deviceId = getOrCreateDeviceId();
    if (!telemetryOn) return;
    let alive = true;
    const syncStats = async () => {
      if (shouldCountPlayerOnce()) {
        await pingGlobalStatRpc("increment_total_players");
      }
      const [st, onlineNow] = await Promise.all([
        fetchGlobalStats(),
        pingOnlinePresence(deviceId)
      ]);
      if (!alive) return;
      if (st || onlineNow !== null) {
        setGlobalStats({
          totalPlayers: st?.totalPlayers ?? 0,
          totalCareers: st?.totalCareers ?? 0,
          onlineNow: onlineNow ?? undefined
        });
      }
    };
    void syncStats();
    const id = window.setInterval(() => {
      void Promise.all([fetchGlobalStats(), pingOnlinePresence(deviceId)]).then(([st, onlineNow]) => {
        if (!alive) return;
        if (st || onlineNow !== null) {
          setGlobalStats({
            totalPlayers: st?.totalPlayers ?? 0,
            totalCareers: st?.totalCareers ?? 0,
            onlineNow: onlineNow ?? undefined
          });
        }
      });
    }, 30_000);
    return () => { alive = false; window.clearInterval(id); };
  }, [telemetryOn, statsRefreshKey]);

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
  const hasSlotSave = Boolean(slots[slot - 1]);
  const selectedSave = useMemo(() => (hasSlotSave ? loadFromSlot(slot) : null), [hasSlotSave, slot]);
  const sameEraSave = selectedSave && getEraSpotlight(selectedSave.year).key === getEraSpotlight(startYear).key ? selectedSave : null;
  const spotlight = resolveHeroSpotlight(startYear, sameEraSave);
  const podiumOrder = [spotlight.top3[1], spotlight.top3[0], spotlight.top3[2]];
  const usedSlotsCount = slots.filter(Boolean).length;

  return (
    <div className="aaa-start-shell">
      {/* Slim top bar */}
      <header className="aaa-start-topbar">
        <div className="aaa-status-line">
          <span className="aaa-live-dot" />
          <span>{pickLang(lang, { fr: "EN LIGNE", en: "ONLINE", es: "EN LÍNEA", pt: "ONLINE", ru: "ОНЛАЙН", de: "ONLINE" })}</span>
          {globalStats && (
            <>
              {typeof globalStats.onlineNow === "number" && (
                <>
                  <span className="aaa-sep">•</span>
                  <span style={{ color: "var(--green)", fontWeight: 700 }}>
                    {globalStats.onlineNow.toLocaleString(getIntlLocale(lang))} {pickLang(lang, { fr: "en ligne", en: "online", es: "en línea", pt: "online", ru: "в сети", de: "online" })}
                  </span>
                </>
              )}
              <span className="aaa-sep">•</span>
              <span>{globalStats.totalPlayers.toLocaleString(getIntlLocale(lang))} {pickLang(lang, { fr: "appareils uniques", en: "unique devices", es: "dispositivos", pt: "dispositivos", ru: "игроков", de: "Geräte" })}</span>
              <span className="aaa-sep">•</span>
              <span>{globalStats.totalCareers.toLocaleString(getIntlLocale(lang))} {pickLang(lang, { fr: "carrières", en: "careers", es: "carreras", pt: "carreiras", ru: "карьер", de: "Karrieren" })}</span>
            </>
          )}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          {onOpenAuth && (
            <button
              type="button"
              className={`btn btn-sm ${isAdmin ? "btn-primary" : ""}`}
              onClick={onOpenAuth}
            >
              {isAdmin ? "🛡️ " : "👤 "}{authLabel || pickLang(lang, { fr: "Compte", en: "Account", es: "Cuenta", pt: "Conta", ru: "Аккаунт", de: "Konto" })}
            </button>
          )}
          <select className="select" style={{ padding: "4px 6px", fontSize: 11.5 }} value={lang} onChange={(e) => onChangeLang(e.target.value as LangCode)} aria-label="Langue">
            <option value="fr">Français</option>
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="pt">Português</option>
            <option value="ru">Русский</option>
            <option value="de">Deutsch</option>
          </select>
          <button
            className="btn btn-sm"
            onClick={onToggleTheme}
            title={
              theme === "dark"
                ? pickLang(lang, { fr: "Mode clair", en: "Light mode", es: "Modo claro", pt: "Modo claro", ru: "Светлая тема", de: "Heller Modus" })
                : pickLang(lang, { fr: "Mode sombre", en: "Dark mode", es: "Modo oscuro", pt: "Modo escuro", ru: "Тёмная тема", de: "Dunkler Modus" })
            }
            aria-label={pickLang(lang, { fr: "Changer de thème", en: "Toggle theme", es: "Cambiar tema", pt: "Alternar tema", ru: "Сменить тему", de: "Theme wechseln" })}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          {!isStandalone && (
            <button type="button" className="btn btn-sm" onClick={() => void handleInstallClick()}>
              📲 {pickLang(lang, { fr: "Installer", en: "Install", es: "Instalar", pt: "Instalar", ru: "Установить", de: "Installieren" })}
            </button>
          )}
          <button className="btn btn-sm" onClick={() => setShowDrops(true)}>{pickLang(lang, { fr: "Probabilités", en: "Drop rates", es: "Probabilidades", pt: "Probabilidades", ru: "Шансы", de: "Drop-Raten" })}</button>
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
              <span className="hero-era-badge">
                {spotlight.isLive
                  ? spotlight.badge
                  : startYear >= 2027
                    ? pickLang(lang, {
                        fr: "SAISON 2027+ • EN COURS",
                        en: "2027+ SEASON • ONGOING",
                        es: "TEMPORADA 2027+ • EN CURSO",
                        pt: "TEMPORADA 2027+ • EM CURSO",
                        ru: "СЕЗОН 2027+ • ИДЁТ",
                        de: "SAISON 2027+ • LAUFEND"
                      })
                    : `${spotlight.badge} • ${startYear}`}
              </span>
              <span className="hero-era-sub">{spotlight.subtitle}</span>
            </div>

            <h1 className="hero-spotlight-title">
              CS2 <span>LIFE SIM</span>
            </h1>

            {/* Arena Key Art shows the illuminated golden trophy; Top 3 crossfade sits cleanly over the crowd */}
            <div key={spotlight.key} className="hero-stage-crossfade">
              <div className="hero-arena-spacer" aria-hidden="true" />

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
                      <ProPortrait name={p.name} flag={p.flag} rating={p.rating} size={isFirst ? 34 : 28} teamName={p.team} />
                      <div style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.15 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <span className="hero-podium-rank">#{p.rank}</span>
                          <strong className="hero-podium-name">{p.name}</strong>
                        </span>
                        <span className="hero-podium-meta">{p.flag} {p.rating.toFixed(2)} R</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hero-spotlight-foot">
              <span>ROAD TO TIER 1 / v{APP_VERSION}+</span>
              <span>HLTV TOP 3 • {spotlight.key}</span>
            </div>
          </div>

          <div className="hero-saves-head">
            <strong>{pickLang(lang, { fr: "Mes carrières", en: "My careers", es: "Mis carreras", pt: "Minhas carreiras", ru: "Мои карьеры", de: "Meine Karrieren" })}</strong>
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
                          {s.team} • {s.elo.toLocaleString(getIntlLocale(lang))} Elo • {formatMoney(s.money, lang)}
                        </span>
                      </>
                    ) : (
                      <span className="aaa-slot-empty">{pickLang(lang, { fr: "Emplacement vide", en: "Empty Slot", es: "Ranura vacía", pt: "Slot vazio", ru: "Пустой слот", de: "Leerer Slot" })}</span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }} onClick={(e) => e.stopPropagation()}>
                    {s ? (
                      <>
                        <button type="button" className="btn btn-sm" onClick={() => onLoadSlot(n)}>
                          {pickLang(lang, { fr: "CHARGER", en: "LOAD", es: "CARGAR", pt: "CARREGAR", ru: "ЗАГРУЗИТЬ", de: "LADEN" })}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          style={{ padding: "4px 8px" }}
                          onClick={() => onDeleteSlot(n)}
                          aria-label={pickLang(lang, { fr: "Supprimer", en: "Delete", es: "Eliminar", pt: "Apagar", ru: "Удалить", de: "Löschen" })}
                        >
                          ×
                        </button>
                      </>
                    ) : (
                      <span className="aaa-slot-pick">{isSelected ? pickLang(lang, { fr: "ACTIF", en: "ACTIVE", es: "ACTIVO", pt: "ATIVO", ru: "АКТИВЕН", de: "AKTIV" }) : pickLang(lang, { fr: "CHOISIR", en: "SELECT", es: "ELEGIR", pt: "ESCOLHER", ru: "ВЫБРАТЬ", de: "WÄHLEN" })}</span>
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
            <span className="dot" /> {pickLang(lang, { fr: "NOUVELLE CARRIÈRE", en: "NEW CAREER", es: "NUEVA CARRERA", pt: "NOVA CARREIRA", ru: "НОВАЯ КАРЬЕРА", de: "NEUE KARRIERE" })} &nbsp;•&nbsp; SLOT 0{slot}
          </div>

          <div className="aaa-field-group">
            <label className="aaa-field-label" htmlFor="cs2-nickname">{pickLang(lang, { fr: "PSEUDO", en: "NICKNAME", es: "APODO", pt: "APELIDO", ru: "НИКНЕЙМ", de: "SPITZNAME" })}</label>
            <input
              id="cs2-nickname"
              className="aaa-underline-input"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kovax"
            />
            {isProNicknameTaken(name) && (
              <div style={{ fontSize: 11.5, color: "var(--red)", marginTop: 4 }}>
                {pickLang(lang, {
              fr: "⛔ Pseudo réservé à un joueur pro (toutes ères confondues). Choisis un autre pseudo.",
              en: "⛔ Nickname reserved for a pro player (all eras). Pick another nickname.",
              es: "⛔ Apodo reservado a un jugador pro. Elige otro.",
              pt: "⛔ Apelido reservado a um jogador pro. Escolhe outro.",
              ru: "⛔ Никнейм зарезервирован за про-игроком. Выбери другой.",
              de: "⛔ Spitzname ist für einen Pro-Spieler reserviert (alle Ären). Wähle einen anderen."
            })}
              </div>
            )}
          </div>

          <div className="aaa-two-fields">
            <div className="aaa-field-group">
              <label className="aaa-field-label" htmlFor="cs2-era">{pickLang(lang, { fr: "ÈRE DE DÉPART", en: "STARTING ERA", es: "ERA INICIAL", pt: "ERA INICIAL", ru: "ЭРА СТАРТА", de: "START-ÄRA" })}</label>
              <select
                id="cs2-era"
                className="aaa-underline-select"
                value={startYear}
                onChange={(e) => setStartYear(Number(e.target.value))}
              >
                {ERA_OPTIONS.map((eo) => (
                  <option key={eo.year} value={eo.year}>{pickLang(lang, eo.label)}</option>
                ))}
              </select>
            </div>
            <div className="aaa-field-group">
              <label className="aaa-field-label" htmlFor="cs2-diff">{pickLang(lang, { fr: "DIFFICULTÉ", en: "DIFFICULTY", es: "DIFICULTAD", pt: "DIFICULDADE", ru: "СЛОЖНОСТЬ", de: "SCHWIERIGKEIT" })}</label>
              <select
                id="cs2-diff"
                className="aaa-underline-select"
                value={difficulty}
                onChange={(e) => {
                  if (e.target.value === "normal") setDifficulty("normal");
                }}
              >
                <option value="normal">{pickLang(lang, { fr: "Normal", en: "Normal", es: "Normal", pt: "Normal", ru: "Обычная", de: "Normal" })}</option>
                <option value="hard" disabled>{pickLang(lang, { fr: "🔒 Difficile / Realism+ (Verrouillé)", en: "🔒 Hard / Realism+ (Locked)", es: "🔒 Difícil / Realism+ (Bloqueado)", pt: "🔒 Difícil / Realism+ (Bloqueado)", ru: "🔒 Сложный / Realism+ (Закрыто)", de: "🔒 Schwer / Realism+ (Gesperrt)" })}</option>
              </select>
              <div className="muted" style={{ fontSize: 10.5, marginTop: 4 }}>
                {pickLang(lang, {
                  fr: "Normal : économie équilibrée (le mode Difficile / Realism+ est temporairement verrouillé).",
                  en: "Normal: balanced economy (Hard / Realism+ mode is currently locked).",
                  es: "Normal: economía equilibrada (Difícil / Realism+ bloqueado por ahora).",
                  pt: "Normal: economia equilibrada (Difícil / Realism+ bloqueado por agora).",
                  ru: "Обычная: сбалансированная экономика (сложный режим временно закрыт).",
                  de: "Normal: ausgewogene Wirtschaft (Schwer / Realism+ vorerst gesperrt)."
                })}
              </div>
            </div>
          </div>

          <div className="aaa-field-group">
            <span className="aaa-field-label">{pickLang(lang, { fr: "DATE D'ANNIVERSAIRE", en: "BIRTHDAY", es: "CUMPLEAÑOS", pt: "ANIVERSÁRIO", ru: "ДАТА РОЖДЕНИЯ", de: "GEBURTSTAG" })}</span>
            <div style={{ display: "flex", gap: 10 }}>
              <input
                className="aaa-underline-input"
                style={{ width: 64 }}
                type="number"
                min={1}
                max={new Date(birthYear, birthMonth + 1, 0).getDate()}
                value={birthDay}
                onChange={(e) => {
                  const maxD = new Date(birthYear, birthMonth + 1, 0).getDate();
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) setBirthDay(Math.max(1, Math.min(maxD, Math.round(val))));
                }}
                onBlur={() => {
                  const maxD = new Date(birthYear, birthMonth + 1, 0).getDate();
                  setBirthDay((d) => Math.max(1, Math.min(maxD, Math.round(Number.isFinite(d) ? d : 1))));
                }}
                aria-label={pickLang(lang, { fr: "Jour", en: "Day", es: "Día", pt: "Dia", ru: "День", de: "Tag" })}
              />
              <select
                className="aaa-underline-select"
                style={{ flex: 1 }}
                value={birthMonth}
                onChange={(e) => {
                  const nextM = Number(e.target.value);
                  const maxD = new Date(birthYear, nextM + 1, 0).getDate();
                  setBirthMonth(nextM);
                  setBirthDay((d) => Math.max(1, Math.min(maxD, d)));
                }}
                aria-label={pickLang(lang, { fr: "Mois", en: "Month", es: "Mes", pt: "Mês", ru: "Месяц", de: "Monat" })}
              >
                {t.months.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <input
                className="aaa-underline-input"
                style={{ width: 88 }}
                type="number"
                min={minBirthYear}
                max={maxBirthYear}
                value={birthYear}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    setBirthYear(val);
                    if (val >= minBirthYear && val <= maxBirthYear) {
                      const maxD = new Date(val, birthMonth + 1, 0).getDate();
                      setBirthDay((d) => Math.max(1, Math.min(maxD, d)));
                    }
                  }
                }}
                onBlur={() => setBirthYear((y) => {
                  const clampedY = Math.max(minBirthYear, Math.min(maxBirthYear, y));
                  const maxD = new Date(clampedY, birthMonth + 1, 0).getDate();
                  setBirthDay((d) => Math.max(1, Math.min(maxD, d)));
                  return clampedY;
                })}
                aria-label={pickLang(lang, { fr: "Année", en: "Year", es: "Año", pt: "Ano", ru: "Год", de: "Jahr" })}
              />
            </div>
            <div className="muted" style={{ fontSize: 10.5, marginTop: 3 }}>
              {pickLang(lang, {
                fr: `Année de naissance valide pour ${startYear} : ${minBirthYear}–${maxBirthYear} (14–30 ans)`,
                en: `Valid birth year for ${startYear}: ${minBirthYear}–${maxBirthYear} (14–30 y/o)`,
                es: `Año válido para ${startYear}: ${minBirthYear}–${maxBirthYear} (14–30 años)`,
                pt: `Ano válido para ${startYear}: ${minBirthYear}–${maxBirthYear} (14–30 anos)`,
                ru: `Допустимый год для ${startYear}: ${minBirthYear}–${maxBirthYear} (14–30 лет)`,
                de: `Gültiges Geburtsjahr für ${startYear}: ${minBirthYear}–${maxBirthYear} (14–30 J.)`
              })}
            </div>
            {(() => {
              const startAge = Math.max(14, Math.min(30, startYear - birthYear));
              const isMinor = startAge < 18;
              return (
                <div style={{ marginTop: 6, fontSize: 11.2, lineHeight: 1.35, color: "var(--gold)" }}>
                  <span className="tag tag-gold" style={{ marginRight: 6, fontSize: 9.5 }}>
                    {isMinor
                      ? `🎓 ${pickLang(lang, { fr: `Mineur (${startAge} ans)`, en: `Minor (${startAge} y/o)`, es: `Menor (${startAge} años)`, pt: `Menor (${startAge} anos)`, ru: `Юниор (${startAge} лет)`, de: `Minderjährig (${startAge} J.)` })}`
                      : `💼 ${pickLang(lang, { fr: `Majeur (${startAge} ans)`, en: `Adult (${startAge} y/o)`, es: `Adulto (${startAge} años)`, pt: `Adulto (${startAge} anos)`, ru: `Взрослый (${startAge} лет)`, de: `Erwachsen (${startAge} J.)` })}`}
                  </span>
                  {isMinor
                    ? pickLang(lang, {
                        fr: "Commence jeune talent : le passage par une Académie est le chemin le plus simple (progression rapide + indemnité, petits jobs uniquement).",
                        en: "Start as a youth talent: joining an Academy is the easiest path (fast growth + stipend, minor jobs only).",
                        es: "Empieza como joven talento: entrar en una Academia es el camino más fácil (progreso rápido + beca, trabajos menores).",
                        pt: "Começa como jovem talento: entrar numa Academia é o caminho mais fácil (evolução rápida + bolsa, empregos menores).",
                        ru: "Старт как юниор: Академия — самый простой путь (быстрый рост + стипендия, подработки для несовершеннолетних).",
                        de: "Starte als Nachwuchstalent: Eine Academy ist der einfachste Weg (schnelles Wachstum + Stipendium, nur Nebenjobs)."
                      })
                    : pickLang(lang, {
                        fr: "Accès direct aux jobs Part-Time / Full-Time et aux contrats pro sans contrainte d'âge.",
                        en: "Direct access to Part-Time / Full-Time jobs and pro contracts.",
                        es: "Acceso directo a trabajos Part-Time / Full-Time y contratos pro.",
                        pt: "Acesso direto a empregos Part-Time / Full-Time e contratos pro.",
                        ru: "Прямой доступ к Part-Time / Full-Time работе и про-контрактам.",
                        de: "Direkter Zugang zu Teilzeit-/Vollzeitjobs und Pro-Verträgen ohne Altersbeschränkung."
                      })}
                </div>
              );
            })()}
          </div>

          <div className="aaa-field-group">
            <span className="aaa-field-label">{pickLang(lang, { fr: "RÉGION", en: "REGION", es: "REGIÓN", pt: "REGIÃO", ru: "РЕГИОН", de: "REGION" })}</span>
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
            <div style={{ marginTop: 6, fontSize: 11.2, lineHeight: 1.35, color: "var(--gold)" }}>
              {pickLang(lang, {
                fr: "🌍 Nationalité de ton joueur (pas la langue du jeu — pour changer la langue, utilise le menu en haut à droite).",
                en: "🌍 Your player's nationality (not the game language — use the top-right selector to change UI language).",
                es: "🌍 Nacionalidad de tu jugador (no el idioma del juego — usa el menú arriba a la derecha para cambiar el idioma).",
                pt: "🌍 Nacionalidade do teu jogador (não o idioma do jogo — usa o menu no canto superior direito para mudar o idioma).",
                ru: "🌍 Национальность твоего игрока (не язык интерфейса — язык игры меняется в меню вверху справа).",
                de: "🌍 Nationalität deines Spielers (nicht die Spielsprache — nutze das Menü oben rechts für die UI-Sprache)."
              })}
            </div>
          </div>

          <div className="aaa-field-group">
            <span className="aaa-field-label">{pickLang(lang, { fr: "RÔLE PRINCIPAL", en: "ROLE", es: "ROL PRINCIPAL", pt: "FUNÇÃO PRINCIPAL", ru: "ОСНОВНАЯ РОЛЬ", de: "HAUPTROLLE" })}</span>
            <div className="aaa-role-segment">
              {CREATOR_ROLES.map((r) => {
                const isCoachRole = r.id === "Coach";
                const locked = isCoachRole;
                const active = role === r.id;
                const coachTitle = pickLang(lang, {
                  fr: "🔒 Rôle Coach verrouillé pour le moment (reviendra dans une future MAJ dédiée)",
                  en: "🔒 Coach role is currently locked (planned for a later dedicated update)",
                  es: "🔒 Rol Coach bloqueado por ahora",
                  pt: "🔒 Função Coach bloqueada por enquanto",
                  ru: "🔒 Роль Тренера временно закрыта",
                  de: "🔒 Coach-Rolle vorerst gesperrt"
                });
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      if (!locked) setRole(r.id);
                    }}
                    className={`aaa-role-btn ${active ? "active" : ""}`}
                    title={isCoachRole ? coachTitle : getRoleDesc(r.id, lang, r.desc)}
                  >
                    {isCoachRole ? "🔒 Coach" : r.id}
                  </button>
                );
              })}
            </div>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>
              {getRoleDesc(activeRole.id, lang, activeRole.desc)} <span style={{ color: "var(--accent)", fontFamily: "var(--mono)" }}>• {activeRole.bonusText}</span>
            </div>
          </div>

          <div className="aaa-field-group">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="aaa-field-label">{pickLang(lang, { fr: "ORIGINE & TRAITS", en: "ORIGIN & TRAITS", es: "ORIGEN Y RASGOS", pt: "ORIGEM E TRAÇOS", ru: "ПРОИСХОЖДЕНИЕ И ЧЕРТЫ", de: "HERKUNFT & MERKMALE" })}</span>
              <button
                type="button"
                className="aaa-inline-link"
                disabled={prestige < 500}
                onClick={handleBuySpin}
              >
                +1 Spin (500 pts • {prestige})
              </button>
            </div>
            <div className="reroll-list">
              <div className="reroll-row">
                <div className="reroll-info">
                  <span className="reroll-kind">{pickLang(lang, { fr: "ORIGINE", en: "ORIGIN", es: "ORIGEN", pt: "ORIGEM", ru: "СЕМЬЯ", de: "HERKUNFT" })}</span>
                  <span className="reroll-name" title={getFamilyText(family.id, lang, family).desc}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: RARITY_BORDER[family.rarity], display: "inline-block" }} />
                    <strong>{getFamilyText(family.id, lang, family).name}</strong>
                    <span className="tag" style={{ fontSize: 9 }}>{family.rarity.toUpperCase()}</span>
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={familySpins <= 0}
                  onClick={handleRerollFamily}
                >
                  ↺ {pickLang(lang, { fr: "Relancer", en: "Reroll", es: "Relanzar", pt: "Rerolar", ru: "Реролл", de: "Neu würfeln" })} ({familySpins})
                </button>
              </div>
              {([0, 1] as const).map((idx) => {
                const tr = traits[idx];
                if (!tr) return null;
                const trText = getTraitText(tr.id, lang, tr);
                return (
                  <div key={idx} className="reroll-row">
                    <div className="reroll-info">
                      <span className="reroll-kind">
                        {pickLang(lang, { fr: `TRAIT ${idx + 1}`, en: `TRAIT ${idx + 1}`, es: `RASGO ${idx + 1}`, pt: `TRAÇO ${idx + 1}`, ru: `ЧЕРТА ${idx + 1}`, de: `MERKMAL ${idx + 1}` })}
                      </span>
                      <span className="reroll-name" title={trText.desc}>
                        <span style={{ width: 7, height: 7, borderRadius: "50%", background: RARITY_BORDER[tr.rarity], display: "inline-block" }} />
                        <strong>{trText.name}</strong>
                        <span className="tag" style={{ fontSize: 9 }}>{tr.rarity.toUpperCase()}</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={traitSpins <= 0}
                      onClick={() => handleRerollSingleTrait(idx)}
                    >
                      ↺ {pickLang(lang, { fr: "Relancer", en: "Reroll", es: "Relanzar", pt: "Rerolar", ru: "Реролл", de: "Neu würfeln" })} ({traitSpins})
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
            <label className="muted" style={{ fontSize: 11 }} htmlFor="cs2-challenge">
              🎯 {pickLang(lang, { fr: "Mode Défi Historique (optionnel)", en: "Historical Challenge (optional)", es: "Desafío Histórico", pt: "Desafio Histórico", ru: "Исторический вызов", de: "Historische Challenge" })}
            </label>
            <select
              id="cs2-challenge"
              className="select"
              disabled={true}
              value=""
              onChange={() => {
                setChallengeId("");
              }}
            >
              <option value="">{pickLang(lang, { fr: "Carrière Libre (Défis Carrières verrouillés pour plus tard)", en: "Free Career (Challenges locked for later)", es: "Carrera Libre (Desafíos bloqueados)", pt: "Carreira Livre (Desafios bloqueados)", ru: "Свободная карьера (Вызовы закрыты)", de: "Freie Karriere (Challenges gesperrt)" })}</option>
              {HISTORICAL_CHALLENGES.map((ch) => (
                <option key={ch.id} value={ch.id} disabled={true}>
                  {ch.icon} {getChallengeTitle(ch, lang)} — {getChallengeGoal(ch, lang)}
                </option>
              ))}
            </select>
            <div className="muted" style={{ fontSize: 10.5, marginTop: 4 }}>
              {pickLang(lang, {
                fr: "🔒 Les Défis Carrières (Sauver Titan, Prodige, Academy to T1, Last Dance, Zero-to-Owner) sont temporairement verrouillés.",
                en: "🔒 Career Challenges (Save Titan, Prodigy, Academy to T1, Last Dance, Zero-to-Owner) are temporarily locked.",
                es: "🔒 Los Desafíos de Carrera están temporalmente bloqueados.",
                pt: "🔒 Os Desafios de Carreira estão temporariamente bloqueados.",
                ru: "🔒 Сюжетные вызовы карьеры временно закрыты.",
                de: "🔒 Karriere-Challenges sind vorübergehend gesperrt."
              })}
            </div>
          </div>

          <button
            type="button"
            className="aaa-cta-btn"
            disabled={!name.trim() || isProNicknameTaken(name)}
            onClick={() => {
              if (isProNicknameTaken(name)) return;
              const safeChallenge =
                challengeId && !HISTORICAL_CHALLENGES.find((c) => c.id === challengeId)?.locked
                  ? challengeId
                  : null;
              const maxD = new Date(birthYear, birthMonth + 1, 0).getDate();
              const safeBirthDay = Math.max(1, Math.min(maxD, Math.round(Number.isFinite(birthDay) ? birthDay : 1)));
              onStart({
                name,
                originId,
                role,
                startYear,
                birthYear,
                birthDay: safeBirthDay,
                birthMonth,
                difficulty: "normal",
                family,
                traits,
                challengeId: safeChallenge
              });
            }}
          >
            {pickLang(lang, { fr: "LANCER LA CARRIÈRE →", en: "START CAREER →", es: "INICIAR CARRERA →", pt: "INICIAR CARREIRA →", ru: "НАЧАТЬ КАРЬЕРУ →", de: "KARRIERE STARTEN →" })}
          </button>
        </section>
      </main>

      <footer
        style={{
          textAlign: "center",
          fontSize: 11,
          color: "var(--muted)",
          padding: "10px 16px 14px",
          opacity: 0.78
        }}
      >
        {pickLang(lang, {
          fr: "Projet fan-game non officiel — non affilié à Valve, HLTV, FACEIT, ESEA ni aux équipes citées.",
          en: "Unofficial fan game — not affiliated with Valve, HLTV, FACEIT, ESEA, or any teams featured.",
          es: "Juego fan no oficial — sin afiliación con Valve, HLTV, FACEIT, ESEA ni equipos.",
          pt: "Jogo fan não oficial — sem afiliação com Valve, HLTV, FACEIT, ESEA ou equipas.",
          ru: "Неофициальная фан-игра — не связана с Valve, HLTV, FACEIT, ESEA или командами.",
          de: "Inoffizielles Fan-Spiel — nicht verbunden mit Valve, HLTV, FACEIT, ESEA oder genannten Teams."
        })}
      </footer>

      {showDrops && <DropsModal lang={lang} onClose={() => setShowDrops(false)} />}
      {showInstallModal && (
        <div className="modal-bg" onClick={() => setShowInstallModal(false)} role="dialog" aria-modal="true" aria-label={pickLang(lang, { fr: "Installer la PWA", en: "Install PWA", es: "Instalar PWA", pt: "Instalar PWA", ru: "Установить PWA", de: "PWA installieren" })}>
          <div className="card modal-box" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0 }}>📲 {pickLang(lang, { fr: "Installer CS2 Life Sim", en: "Install CS2 Life Sim", es: "Instalar CS2 Life Sim", pt: "Instalar CS2 Life Sim", ru: "Установить CS2 Life Sim", de: "CS2 Life Sim installieren" })}</h2>
              <button className="btn btn-sm" onClick={() => setShowInstallModal(false)}>✕</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
              <div className="schedule-box" style={{ marginBottom: 0 }}>
                <strong>🍎 Apple (iPhone / iPad — Safari)</strong>
                <div className="muted" style={{ marginTop: 4, lineHeight: 1.45 }}>
                  {pickLang(lang, {
                    fr: "1. Appuie sur le bouton Partager (carré avec flèche vers le haut) en bas de Safari.\n2. Choisis « Sur l'écran d'accueil » puis « Ajouter ».",
                    en: "1. Tap the Share button (square with upward arrow) in Safari.\n2. Tap 'Add to Home Screen' then 'Add'.",
                    es: "1. Pulsa Compartir en Safari.\n2. Elige 'Añadir a pantalla de inicio' y 'Añadir'.",
                    pt: "1. Toca em Partilhar no Safari.\n2. Escolhe 'Ecrã principal' e 'Adicionar'.",
                    ru: "1. Нажми «Поделиться» в Safari.\n2. Выбери «На экран Домой» и «Добавить».",
                    de: "1. Tippe in Safari auf Teilen (Quadrat mit Pfeil nach oben).\n2. Wähle „Zum Home-Bildschirm“ und dann „Hinzufügen“."
                  })}
                </div>
              </div>
              <div className="schedule-box" style={{ marginBottom: 0 }}>
                <strong>🤖 Android / PC (Chrome / Edge)</strong>
                <div className="muted" style={{ marginTop: 4, lineHeight: 1.45 }}>
                  {pickLang(lang, {
                    fr: "Ouvre le menu ⋮ du navigateur puis appuie sur « Installer l'application » (ou l'icône d'installation dans la barre d'adresse).",
                    en: "Open the browser ⋮ menu and tap 'Install app' (or the install icon in the address bar).",
                    es: "Abre el menú ⋮ del navegador y pulsa 'Instalar aplicación'.",
                    pt: "Abre o menu ⋮ do navegador e toca em 'Instalar aplicação'.",
                    ru: "Открой меню ⋮ браузера и нажми «Установить приложение».",
                    de: "Öffne das ⋮-Menü des Browsers und tippe auf „App installieren“ (oder das Symbol in der Adressleiste)."
                  })}
                </div>
              </div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                ✅ {pickLang(lang, {
                  fr: "Mode plein écran sans barre d'adresse + jouable hors-ligne avec tes 4 sauvegardes.",
                  en: "Fullscreen standalone mode + offline playable with your 4 local saves.",
                  es: "Modo pantalla completa + jugable sin conexión.",
                  pt: "Modo ecrã inteiro + jogável offline.",
                  ru: "Полноэкранный режим + игра оффлайн.",
                  de: "Vollbildmodus ohne Adressleiste + offline spielbar mit deinen 4 Spielständen."
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
