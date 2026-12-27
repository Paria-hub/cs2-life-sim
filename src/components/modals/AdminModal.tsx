import { useEffect, useState } from "react";
import { getIntlLocale, pickLang } from "../../i18n/uiText";
import type { LangCode, PlayerState } from "../../types/game";
import { adminResetGlobalStats } from "../../engine/auth";
import {
  ADMIN_MAX_SKINS,
  ADMIN_MAX_SPINS,
  ADMIN_SKIN_PRESETS,
  adminApplyCareerPatch,
  adminApplyResourcePatch,
  adminClearSkins,
  adminGrantCustomSkin,
  adminGrantSpins,
  adminRemoveSkin,
  adminRollFreeSpin,
  adminSetAllStats,
  adminSetSpins,
  adminSetStatValue,
  type AdminLoadoutSlot,
  type AdminRarity
} from "../../engine/adminPanelEngine";
import { equipLoadoutSkin, type SkinWear } from "../../engine/skinsEngine";
import { formatMoney } from "../../engine/utils";
import { PATCH_REVISION } from "../../data/patchNotes";
import { computeSaveChecksum } from "../../engine/matchEconAndHardeningEngine";
import { getStorageQuotaSnapshot } from "../../engine/saveManager";
import { assertCareerInvariants, deriveCareerPhase } from "../../engine/stateInvariantsGuard";

interface Props {
  state: PlayerState;
  lang?: LangCode;
  adminAccessToken?: string;
  adminUsername?: string;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  onClose: () => void;
}

type AdminTab = "resources" | "spins" | "career" | "server";

interface FeedbackItem {
  name?: string;
  stars?: number;
  msg?: string;
  at?: number;
}

function readFeedbacks(): FeedbackItem[] {
  try {
    const raw = localStorage.getItem("cs2_life_sim_feedback");
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is FeedbackItem => typeof item === "object" && item !== null);
  } catch {
    return [];
  }
}

const RARITY_COLOR: Record<string, string> = {
  gold: "#f59e0b",
  red: "#ef4444",
  purple: "#a855f7",
  blue: "#3b82f6"
};

export function AdminModal({ state, lang = "fr", adminAccessToken, adminUsername, onUpdate, notify, onClose }: Props) {
  const [tab, setTab] = useState<AdminTab>("spins");
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>(() => readFeedbacks());
  const [resetBusy, setResetBusy] = useState(false);

  // Resource setters
  const [moneyInput, setMoneyInput] = useState(String(Math.round(state.money)));
  const [eloInput, setEloInput] = useState(String(state.elo));
  const [orgInput, setOrgInput] = useState(String(Math.round(state.orgBudget ?? 0)));
  const [fansInput, setFansInput] = useState(String(state.fans));

  // Spins & Custom Skin Builder
  const [spinInput, setSpinInput] = useState(String(state.souvenirTokens ?? 0));
  const [lastSpinSkin, setLastSpinSkin] = useState<PlayerState["skins"][number] | null>(null);
  const [presetId, setPresetId] = useState(ADMIN_SKIN_PRESETS[0]!.id);
  const [skinName, setSkinName] = useState(ADMIN_SKIN_PRESETS[0]!.name);
  const [skinRarity, setSkinRarity] = useState<AdminRarity>(ADMIN_SKIN_PRESETS[0]!.rarity);
  const [skinValue, setSkinValue] = useState(String(ADMIN_SKIN_PRESETS[0]!.value));
  const [skinWear, setSkinWear] = useState<SkinWear>("FN");
  const [skinFloat, setSkinFloat] = useState("0.015");
  const [skinStatTrak, setSkinStatTrak] = useState(false);
  const [skinEquipSlot, setSkinEquipSlot] = useState<AdminLoadoutSlot>(ADMIN_SKIN_PRESETS[0]!.slot);

  // Career setters
  const [ageInput, setAgeInput] = useState(String(state.age));
  const [yearInput, setYearInput] = useState(String(state.year));
  const [monthInput, setMonthInput] = useState(String(state.month + 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const commitAdmin = (next: PlayerState, label: string) => {
    onUpdate(next, `[ADMIN] ${label}`);
    notify(`${pickLang(lang, { fr: "Admin : ", en: "Admin: ", es: "Admin: ", pt: "Admin: ", ru: "Админ: ", de: "Admin: " })}${label}`);
  };

  const applyPreset = (id: string) => {
    setPresetId(id);
    const p = ADMIN_SKIN_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setSkinName(p.name);
    setSkinRarity(p.rarity);
    setSkinValue(String(p.value));
    setSkinEquipSlot(p.slot);
  };

  const handleServerReset = async () => {
    if (!adminAccessToken) {
      notify(pickLang(lang, {
        fr: "Connecte-toi avec un compte Admin Supabase pour réinitialiser les stats serveur.",
        en: "Sign in with a Supabase Admin account to reset server stats.",
        es: "Inicia sesión como Admin Supabase.",
        pt: "Entre como Admin Supabase.",
        ru: "Войди как Admin Supabase.",
        de: "Als Supabase-Admin anmelden."
      }));
      return;
    }
    if (!window.confirm(pickLang(lang, {
      fr: "Remettre à 0 total_players et total_careers sur Supabase ?",
      en: "Reset total_players and total_careers to 0 on Supabase?",
      es: "¿Reiniciar total_players y total_careers en Supabase?",
      pt: "Zerar total_players e total_careers no Supabase?",
      ru: "Сбросить total_players и total_careers в Supabase?",
      de: "total_players & total_careers auf 0 zurücksetzen?"
    }))) return;
    setResetBusy(true);
    const res = await adminResetGlobalStats(adminAccessToken);
    setResetBusy(false);
    if (res.ok) notify(pickLang(lang, {
      fr: "✅ Stats globales remises à 0 sur Supabase !",
      en: "✅ Global stats reset to 0 on Supabase!",
      es: "✅ Stats globales reiniciadas!",
      pt: "✅ Stats globais zeradas!",
      ru: "✅ Глобальная статистика сброшена!",
      de: "✅ Globale Stats zurückgesetzt!"
    }));
    else notify(`❌ ${res.error ?? "Admin"}`);
  };

  const refreshFeedbacks = () => {
    setFeedbacks(readFeedbacks());
    notify(pickLang(lang, {
      fr: "Feedbacks rechargés.",
      en: "Feedback reloaded.",
      es: "Feedback recargado.",
      pt: "Feedback recarregado.",
      ru: "Отзывы обновлены.",
      de: "Feedback neu geladen."
    }));
  };

  const statRows: Array<{ key: keyof PlayerState["stats"]; label: string }> = [
    { key: "aim", label: "Aim" },
    { key: "sense", label: "Game Sense" },
    { key: "mental", label: "Mental" },
    { key: "clutch", label: "Clutch" },
    { key: "energy", label: pickLang(lang, { fr: "Énergie", en: "Energy", es: "Energía", pt: "Energia", ru: "Энергия", de: "Energie" }) },
    { key: "health", label: pickLang(lang, { fr: "Santé", en: "Health", es: "Salud", pt: "Saúde", ru: "Здоровье", de: "Gesundheit" }) },
    { key: "form", label: pickLang(lang, { fr: "Forme", en: "Form", es: "Forma", pt: "Forma", ru: "Форма", de: "Form" }) },
    { key: "rep", label: "Rep" }
  ];

  const spinsCount = state.souvenirTokens ?? 0;

  return (
    <div className="modal-bg" onClick={onClose} role="dialog" aria-modal="true" aria-label={pickLang(lang, { fr: "Panel Admin", en: "Admin Panel", es: "Panel Admin", pt: "Painel Admin", ru: "Админ-панель", de: "Admin-Panel" })}>
      <div className="card modal-box" style={{ maxWidth: 760, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>🛠️ {pickLang(lang, { fr: "Panel Admin", en: "Admin Panel", es: "Panel Admin", pt: "Painel Admin", ru: "Админ-панель", de: "Admin-Panel" })}</h2>
            <span className="tag tag-gold">{adminAccessToken ? `🛡️ ${adminUsername ?? "Admin"}` : pickLang(lang, { fr: "Debug local", en: "Local debug", es: "Debug local", pt: "Debug local", ru: "Локал. дебаг", de: "Lokaler Debug" })}</span>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label={pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}>✕</button>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          <button type="button" className={`btn btn-sm ${tab === "spins" ? "btn-primary" : ""}`} onClick={() => setTab("spins")}>
            🎰 {pickLang(lang, { fr: "Spins & Skins", en: "Spins & Skins", es: "Spins y Skins", pt: "Spins e Skins", ru: "Спины и Скины", de: "Spins & Skins" })} ({spinsCount} • {state.skins.length}/{ADMIN_MAX_SKINS})
          </button>
          <button type="button" className={`btn btn-sm ${tab === "resources" ? "btn-primary" : ""}`} onClick={() => setTab("resources")}>
            ⚡ {pickLang(lang, { fr: "Ressources & Stats", en: "Resources & Stats", es: "Recursos y Stats", pt: "Recursos e Stats", ru: "Ресурсы и Статы", de: "Ressourcen & Stats" })}
          </button>
          <button type="button" className={`btn btn-sm ${tab === "career" ? "btn-primary" : ""}`} onClick={() => setTab("career")}>
            🏆 {pickLang(lang, { fr: "Carrière", en: "Career", es: "Carrera", pt: "Carreira", ru: "Карьера", de: "Karriere" })}
          </button>
          <button type="button" className={`btn btn-sm ${tab === "server" ? "btn-primary" : ""}`} onClick={() => setTab("server")}>
            🛡️ {pickLang(lang, { fr: "Serveur & QA", en: "Server & QA", es: "Servidor y QA", pt: "Servidor e QA", ru: "Сервер и QA", de: "Server & QA" })}
          </button>
        </div>

        {tab === "spins" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                <strong style={{ color: "var(--gold)", fontSize: 12.5, textTransform: "uppercase" }}>
                  🎟️ {pickLang(lang, { fr: "Spins / Jetons Souvenir", en: "Spins / Souvenir Tokens", es: "Spins / Fichas Souvenir", pt: "Spins / Tokens Souvenir", ru: "Спины / Жетоны Souvenir", de: "Spins / Souvenir-Tokens" })}
                </strong>
                <span className="tag tag-gold">{spinsCount} / {ADMIN_MAX_SPINS}</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                {[1, 5, 25, 100].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const r = adminGrantSpins(state, n, lang);
                      setSpinInput(String(r.next.souvenirTokens ?? 0));
                      commitAdmin(r.next, r.label);
                    }}
                  >
                    +{n}
                  </button>
                ))}
                <input
                  type="number"
                  min={0}
                  max={ADMIN_MAX_SPINS}
                  value={spinInput}
                  onChange={(e) => setSpinInput(e.target.value)}
                  className="input"
                  style={{ width: 82 }}
                  aria-label="Spins"
                />
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    if (spinInput.trim() === "" || !Number.isFinite(Number(spinInput))) return;
                    const r = adminSetSpins(state, Number(spinInput), lang);
                    setSpinInput(String(r.next.souvenirTokens ?? 0));
                    commitAdmin(r.next, r.label);
                  }}
                >
                  {pickLang(lang, { fr: "Définir", en: "Set", es: "Fijar", pt: "Definir", ru: "Задать", de: "Setzen" })}
                </button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    const r = adminRollFreeSpin(state, "any", lang);
                    setLastSpinSkin(r.skin);
                    commitAdmin(r.next, r.label);
                  }}
                >
                  🎲 {pickLang(lang, { fr: "Spin gratuit (aléatoire)", en: "Free spin (random)", es: "Spin gratis (aleatorio)", pt: "Spin grátis (aleatório)", ru: "Беспл. спин (случ.)", de: "Gratis-Spin (Zufall)" })}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    const r = adminRollFreeSpin(state, "red", lang);
                    setLastSpinSkin(r.skin);
                    commitAdmin(r.next, r.label);
                  }}
                >
                  🔴 {pickLang(lang, { fr: "Spin Rouge garanti", en: "Guaranteed Red spin", es: "Spin Rojo garantizado", pt: "Spin Vermelho garantido", ru: "Гарант. Красный", de: "Garantierter Rot-Spin" })}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    const r = adminRollFreeSpin(state, "gold", lang);
                    setLastSpinSkin(r.skin);
                    commitAdmin(r.next, r.label);
                  }}
                >
                  ★ {pickLang(lang, { fr: "Spin Or garanti", en: "Guaranteed Gold spin", es: "Spin Oro garantizado", pt: "Spin Ouro garantido", ru: "Гарант. Золото", de: "Garantierter Gold-Spin" })}
                </button>
              </div>
              {lastSpinSkin && (
                <div className="row" style={{ marginTop: 8, borderLeft: `3px solid ${RARITY_COLOR[lastSpinSkin.rarity] ?? "#94a3b8"}` }}>
                  <strong style={{ fontSize: 12.5 }}>
                    {lastSpinSkin.statTrak ? "StatTrak™ " : ""}{lastSpinSkin.name} ({lastSpinSkin.wear}, {lastSpinSkin.float?.toFixed(4)})
                  </strong>
                  <span className="tag tag-gold">{formatMoney(lastSpinSkin.value, lang)}</span>
                </div>
              )}
            </div>

            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <strong style={{ color: "var(--accent)", fontSize: 12.5, textTransform: "uppercase", display: "block", marginBottom: 8 }}>
                🎨 {pickLang(lang, { fr: "Créer / Choisir un Skin exact", en: "Pick / Create Exact Skin", es: "Elegir / Crear Skin exacto", pt: "Escolher / Criar Skin exato", ru: "Выбрать / Создать скин", de: "Exakten Skin wählen / erstellen" })}
              </strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8, marginBottom: 8 }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Preset", en: "Preset", es: "Preset", pt: "Preset", ru: "Пресет", de: "Vorlage" })}</label>
                  <select className="input" style={{ width: "100%", marginTop: 2, paddingRight: 28, fontSize: 12 }} value={presetId} onChange={(e) => applyPreset(e.target.value)}>
                    {ADMIN_SKIN_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({formatMoney(p.value, lang)})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Nom exact", en: "Exact name", es: "Nombre exacto", pt: "Nome exato", ru: "Точное имя", de: "Exakter Name" })}</label>
                  <input className="input" style={{ width: "100%", marginTop: 2 }} maxLength={64} value={skinName} onChange={(e) => setSkinName(e.target.value)} />
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Rareté", en: "Rarity", es: "Rareza", pt: "Raridade", ru: "Редкость", de: "Seltenheit" })}</label>
                  <select className="input" style={{ width: "100%", marginTop: 2 }} value={skinRarity} onChange={(e) => setSkinRarity(e.target.value as AdminRarity)}>
                    <option value="gold">{pickLang(lang, { fr: "Or (★)", en: "Gold (★)", es: "Oro (★)", pt: "Ouro (★)", ru: "Золото (★)", de: "Gold (★)" })}</option>
                    <option value="red">{pickLang(lang, { fr: "Rouge (Covert)", en: "Red (Covert)", es: "Rojo (Covert)", pt: "Vermelho (Covert)", ru: "Красный (Covert)", de: "Rot (Covert)" })}</option>
                    <option value="purple">{pickLang(lang, { fr: "Violet (Classified)", en: "Purple (Classified)", es: "Morado (Classified)", pt: "Roxo (Classified)", ru: "Фиолетовый (Classified)", de: "Lila (Classified)" })}</option>
                    <option value="blue">{pickLang(lang, { fr: "Bleu (Mil-Spec)", en: "Blue (Mil-Spec)", es: "Azul (Mil-Spec)", pt: "Azul (Mil-Spec)", ru: "Синий (Mil-Spec)", de: "Blau (Mil-Spec)" })}</option>
                  </select>
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Valeur ($)", en: "Value ($)", es: "Valor ($)", pt: "Valor ($)", ru: "Цена ($)", de: "Wert ($)" })}</label>
                  <input className="input" type="number" min={0.01} max={250000} step="0.5" style={{ width: "100%", marginTop: 2 }} value={skinValue} onChange={(e) => setSkinValue(e.target.value)} />
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Usure / Float", en: "Wear / Float", es: "Desgaste / Float", pt: "Desgaste / Float", ru: "Износ / Float", de: "Abnutzung / Float" })}</label>
                  <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                    <select
                      className="input"
                      style={{ width: 68 }}
                      value={skinWear}
                      onChange={(e) => {
                        const w = e.target.value as SkinWear;
                        setSkinWear(w);
                        const fMap: Record<SkinWear, string> = { FN: "0.015", MW: "0.095", FT: "0.22", WW: "0.41", BS: "0.62" };
                        setSkinFloat(fMap[w]);
                      }}
                    >
                      {(["FN", "MW", "FT", "WW", "BS"] as const).map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                    <input className="input" type="number" min={0} max={0.9999} step="0.001" style={{ flex: 1, minWidth: 64 }} value={skinFloat} onChange={(e) => setSkinFloat(e.target.value)} aria-label="Float" />
                  </div>
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Équiper sur", en: "Equip slot", es: "Equipar en", pt: "Equipar em", ru: "Экипировать", de: "Ausrüsten" })}</label>
                  <select className="input" style={{ width: "100%", marginTop: 2 }} value={skinEquipSlot} onChange={(e) => setSkinEquipSlot(e.target.value as AdminLoadoutSlot)}>
                    <option value="none">—</option>
                    <option value="knifeId">{pickLang(lang, { fr: "Couteau", en: "Knife", es: "Cuchillo", pt: "Faca", ru: "Нож", de: "Messer" })}</option>
                    <option value="glovesId">{pickLang(lang, { fr: "Gants", en: "Gloves", es: "Guantes", pt: "Luvas", ru: "Перчатки", de: "Handschuhe" })}</option>
                    <option value="rifleId">{pickLang(lang, { fr: "Fusil / Pistolet", en: "Rifle / Pistol", es: "Rifle / Pistola", pt: "Rifle / Pistola", ru: "Винтовка / Пистолет", de: "Gewehr / Pistole" })}</option>
                    <option value="awpId">AWP</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, cursor: "pointer" }}>
                  <input type="checkbox" checked={skinStatTrak} onChange={(e) => setSkinStatTrak(e.target.checked)} />
                  StatTrak™
                </label>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    const parsedFloat = skinFloat.trim() === "" ? undefined : Number(skinFloat);
                    const r = adminGrantCustomSkin(
                      state,
                      {
                        name: skinName,
                        rarity: skinRarity,
                        value: Number(skinValue),
                        wear: skinWear,
                        float: parsedFloat,
                        statTrak: skinStatTrak,
                        equipSlot: skinEquipSlot
                      },
                      lang
                    );
                    if (!r.ok) { notify(r.label); return; }
                    setLastSpinSkin(r.skin ?? null);
                    commitAdmin(r.next, r.label);
                  }}
                >
                  + {pickLang(lang, { fr: "Ajouter ce skin", en: "Add this skin", es: "Añadir este skin", pt: "Adicionar esta skin", ru: "Добавить скин", de: "Skin hinzufügen" })}
                </button>
              </div>
            </div>

            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 12, textTransform: "uppercase" }}>
                  {pickLang(lang, { fr: "Inventaire", en: "Inventory", es: "Inventario", pt: "Inventário", ru: "Инвентарь", de: "Inventar" })} ({state.skins.length}/{ADMIN_MAX_SKINS})
                </strong>
                {state.skins.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      if (!window.confirm(pickLang(lang, {
                        fr: "Supprimer tous les skins de cette carrière ?",
                        en: "Clear all skins from this career?",
                        es: "¿Eliminar todos los skins?",
                        pt: "Limpar todas as skins?",
                        ru: "Удалить все скины?",
                        de: "Alle Skins entfernen?"
                      }))) return;
                      commitAdmin(adminClearSkins(state), pickLang(lang, { fr: "Skins vidés", en: "Skins cleared", es: "Skins eliminados", pt: "Skins removidas", ru: "Скины очищены", de: "Skins geleert" }));
                    }}
                  >
                    {pickLang(lang, { fr: "Vider", en: "Clear", es: "Vaciar", pt: "Limpar", ru: "Очистить", de: "Leeren" })}
                  </button>
                )}
              </div>
              {state.skins.length === 0 ? (
                <div className="muted" style={{ fontSize: 12.5 }}>{pickLang(lang, { fr: "Aucun skin dans l'inventaire.", en: "No skins in inventory.", es: "Sin skins en el inventario.", pt: "Nenhuma skin no inventário.", ru: "Инвентарь пуст.", de: "Keine Skins im Inventar." })}</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 190, overflowY: "auto" }}>
                  {state.skins.map((s) => (
                    <div key={s.id} className="row" style={{ gap: 6, flexWrap: "wrap", borderLeft: `3px solid ${RARITY_COLOR[s.rarity] ?? "#94a3b8"}` }}>
                      <div style={{ fontSize: 12, minWidth: 160 }}>
                        <strong>{s.statTrak ? "ST™ " : ""}{s.name}</strong>{" "}
                        <span className="muted">{s.wear ?? "—"} • {formatMoney(s.value, lang)}</span>
                      </div>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {(["knifeId", "glovesId", "rifleId", "awpId"] as const).map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            className={`btn btn-sm ${state.equippedLoadout?.[slot] === s.id ? "btn-primary" : ""}`}
                            style={{ padding: "2px 6px", fontSize: 10 }}
                            onClick={() => commitAdmin(equipLoadoutSkin(state, slot, s.id), `${s.name} → ${slot}`)}
                          >
                            {slot === "knifeId" ? "🔪" : slot === "glovesId" ? "🧤" : slot === "awpId" ? "AWP" : "AK"}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          style={{ padding: "2px 7px", fontSize: 10 }}
                          onClick={() => commitAdmin(adminRemoveSkin(state, s.id), `-${s.name}`)}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "resources" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>
                {pickLang(lang, { fr: "Actions rapides", en: "Quick actions", es: "Acciones rápidas", pt: "Ações rápidas", ru: "Быстрые действия", de: "Schnellaktionen" })}
              </strong>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                <button className="btn btn-sm" onClick={() => { const next = adminApplyResourcePatch(state, { money: state.money + 5000 }); setMoneyInput(String(Math.round(next.money))); commitAdmin(next, `+${formatMoney(5000, lang)}`); }}>+{formatMoney(5000, lang)}</button>
                <button className="btn btn-sm" onClick={() => { const next = adminApplyResourcePatch(state, { money: state.money + 50000 }); setMoneyInput(String(Math.round(next.money))); commitAdmin(next, `+${formatMoney(50000, lang)}`); }}>+{formatMoney(50000, lang)}</button>
                <button className="btn btn-sm" onClick={() => { const next = adminApplyResourcePatch(state, { money: state.money + 500000 }); setMoneyInput(String(Math.round(next.money))); commitAdmin(next, `+${formatMoney(500000, lang)}`); }}>+{formatMoney(500000, lang)}</button>
                <button className="btn btn-sm" onClick={() => { const next = adminApplyResourcePatch(state, { orgBudget: (state.orgBudget ?? 0) + 1_000_000 }); setOrgInput(String(Math.round(next.orgBudget ?? 0))); commitAdmin(next, `+${formatMoney(1_000_000, lang)} Org`); }}>+{formatMoney(1_000_000, lang)} Org</button>
                <button className="btn btn-sm" onClick={() => { const next = adminApplyResourcePatch(state, { elo: state.elo + 500 }); setEloInput(String(next.elo)); commitAdmin(next, "+500 Elo"); }}>+500 Elo</button>
                <button className="btn btn-sm btn-primary" onClick={() => { const next = adminApplyResourcePatch(state, { elo: 3100 }); setEloInput(String(next.elo)); commitAdmin(next, "3100 Elo (FPL)"); }}>Set 3100 Elo</button>
                <button className="btn btn-sm" onClick={() => commitAdmin(adminApplyResourcePatch(state, { ap: state.apMax }), `AP ${state.apMax}/${state.apMax}`)}>AP MAX</button>
                <button className="btn btn-sm" onClick={() => { const next = adminApplyResourcePatch(state, { drinks: state.drinks + 10 }); commitAdmin(next, `Drinks ${next.drinks}/20`); }}>+10 Drinks</button>
                <button className="btn btn-sm" onClick={() => { const next = adminApplyResourcePatch(state, { fans: state.fans + 25000 }); setFansInput(String(next.fans)); commitAdmin(next, `Fans ${next.fans.toLocaleString(getIntlLocale(lang))}`); }}>+25k Fans</button>
                <button className="btn btn-sm" onClick={() => commitAdmin(adminApplyResourcePatch(state, { tiltLevel: 0, suspicion: 0, attitudeScore: 95 }), "Tilt 0 / Susp 0 / Att 95")}>Reset Tilt &amp; Susp</button>
                <button className="btn btn-sm" onClick={() => commitAdmin(adminSetStatValue(state, "energy", 100), "Energy 100%")}>{pickLang(lang, { fr: "Énergie 100%", en: "Energy 100%", es: "Energía 100%", pt: "Energia 100%", ru: "Энергия 100%", de: "Energie 100%" })}</button>
                <button className="btn btn-sm" onClick={() => { const next = adminSetAllStats(state, 85); commitAdmin(next, pickLang(lang, { fr: "Stats → 85 (cap âge)", en: "Stats → 85 (age cap)", es: "Stats → 85 (límite edad)", pt: "Stats → 85 (limite idade)", ru: "Статы → 85 (по возрасту)", de: "Stats → 85 (Alterslimit)" })); }}>{pickLang(lang, { fr: "Stats à 85", en: "All stats 85", es: "Stats a 85", pt: "Stats em 85", ru: "Статы 85", de: "Stats auf 85" })}</button>
                <button className="btn btn-sm btn-primary" onClick={() => { const next = adminSetAllStats(state, 99); commitAdmin(next, pickLang(lang, { fr: "Stats → 99 (cap âge)", en: "Stats → 99 (age cap)", es: "Stats → 99 (límite edad)", pt: "Stats → 99 (limite idade)", ru: "Статы → 99 (по возрасту)", de: "Stats → 99 (Alterslimit)" })); }}>{pickLang(lang, { fr: "Stats à 99", en: "All stats 99", es: "Stats a 99", pt: "Stats em 99", ru: "Статы 99", de: "Stats auf 99" })}</button>
              </div>
            </div>

            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Argent ($)", en: "Cash ($)", es: "Dinero ($)", pt: "Dinheiro ($)", ru: "Деньги ($)", de: "Geld ($)" })}</label>
                  <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                    <input type="number" min={0} max={100000000} className="input" style={{ flex: 1, minWidth: 0 }} value={moneyInput} onChange={(e) => setMoneyInput(e.target.value)} />
                    <button className="btn btn-sm btn-primary" onClick={() => { if (moneyInput.trim() === "" || !Number.isFinite(Number(moneyInput))) return; const next = adminApplyResourcePatch(state, { money: Number(moneyInput) }); setMoneyInput(String(Math.round(next.money))); commitAdmin(next, formatMoney(next.money, lang)); }}>OK</button>
                  </div>
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>Org Budget ($)</label>
                  <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                    <input type="number" min={0} max={50000000} className="input" style={{ flex: 1, minWidth: 0 }} value={orgInput} onChange={(e) => setOrgInput(e.target.value)} />
                    <button className="btn btn-sm btn-primary" onClick={() => { if (orgInput.trim() === "" || !Number.isFinite(Number(orgInput))) return; const next = adminApplyResourcePatch(state, { orgBudget: Number(orgInput) }); setOrgInput(String(Math.round(next.orgBudget ?? 0))); commitAdmin(next, `Org ${formatMoney(next.orgBudget ?? 0, lang)}`); }}>OK</button>
                  </div>
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>Elo (100–5000)</label>
                  <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                    <input type="number" min={100} max={5000} className="input" style={{ flex: 1, minWidth: 0 }} value={eloInput} onChange={(e) => setEloInput(e.target.value)} />
                    <button className="btn btn-sm btn-primary" onClick={() => { if (eloInput.trim() === "" || !Number.isFinite(Number(eloInput))) return; const next = adminApplyResourcePatch(state, { elo: Number(eloInput) }); setEloInput(String(next.elo)); commitAdmin(next, `Elo ${next.elo}`); }}>OK</button>
                  </div>
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>Fans</label>
                  <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                    <input type="number" min={0} max={50000000} className="input" style={{ flex: 1, minWidth: 0 }} value={fansInput} onChange={(e) => setFansInput(e.target.value)} />
                    <button className="btn btn-sm btn-primary" onClick={() => { if (fansInput.trim() === "" || !Number.isFinite(Number(fansInput))) return; const next = adminApplyResourcePatch(state, { fans: Number(fansInput) }); setFansInput(String(next.fans)); commitAdmin(next, `Fans ${next.fans.toLocaleString(getIntlLocale(lang))}`); }}>OK</button>
                  </div>
                </div>
              </div>
            </div>

            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <strong style={{ fontSize: 12, textTransform: "uppercase", display: "block", marginBottom: 8 }}>
                {pickLang(lang, { fr: "Sliders Stats (0–100)", en: "Stat sliders (0–100)", es: "Sliders Stats (0–100)", pt: "Sliders Stats (0–100)", ru: "Слайдеры статов (0–100)", de: "Stat-Regler (0–100)" })}
              </strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
                {statRows.map((row) => (
                  <label key={row.key} style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <span>{row.label}</span>
                      <strong>{state.stats[row.key]}</strong>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={state.stats[row.key]}
                      style={{ width: "100%", minWidth: 0, margin: 0 }}
                      onChange={(e) => onUpdate(adminSetStatValue(state, row.key, Number(e.target.value)))}
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "career" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              <button className="btn btn-sm" onClick={() => commitAdmin(adminApplyCareerPatch(state, { majorsWon: state.majorsWon + 1 }), "+1 Major")}>+1 Major</button>
              <button className="btn btn-sm" onClick={() => commitAdmin(adminApplyCareerPatch(state, { majorsWon: state.majorsWon + 3 }), "+3 Majors")}>+3 Majors</button>
              <button className="btn btn-sm" onClick={() => commitAdmin(adminApplyCareerPatch(state, { mvps: state.mvps + 1 }), "+1 MVP")}>+1 MVP</button>
              <button className="btn btn-sm" onClick={() => commitAdmin(adminApplyCareerPatch(state, { sTierWins: state.sTierWins + 1 }), "+1 S-Tier")}>+1 S-Tier</button>
              <button className="btn btn-sm btn-primary" onClick={() => commitAdmin(adminApplyCareerPatch(state, { captainRank: !state.captainRank }), `Captain: ${!state.captainRank ? "ON" : "OFF"}`)}>
                🎖️ {pickLang(lang, { fr: "Capitaine", en: "Captain", es: "Capitán", pt: "Capitão", ru: "Капитан", de: "Kapitän" })}: {state.captainRank ? "ON" : "OFF"}
              </button>
              {state.contract && (
                <>
                  <button className="btn btn-sm" onClick={() => commitAdmin(adminApplyCareerPatch(state, { trust: 100 }), "Trust 100%")}>Trust 100%</button>
                  <button className="btn btn-sm" onClick={() => commitAdmin(adminApplyCareerPatch(state, { clearBench: true }), "Unbench")}>{pickLang(lang, { fr: "Lever Bench", en: "Unbench", es: "Quitar banquillo", pt: "Sair do banco", ru: "Снять запас", de: "Von Bank holen" })}</button>
                </>
              )}
              {state.banType && (
                <button className="btn btn-sm btn-primary" onClick={() => commitAdmin(adminApplyCareerPatch(state, { clearBan: true }), "Unban")}>Unban</button>
              )}
            </div>

            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Âge (14–50)", en: "Age (14–50)", es: "Edad (14–50)", pt: "Idade (14–50)", ru: "Возраст (14–50)", de: "Alter (14–50)" })}</label>
                  <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                    <input type="number" min={14} max={50} className="input" style={{ flex: 1, minWidth: 0 }} value={ageInput} onChange={(e) => setAgeInput(e.target.value)} />
                    <button className="btn btn-sm btn-primary" onClick={() => { if (ageInput.trim() === "" || !Number.isFinite(Number(ageInput))) return; const next = adminApplyCareerPatch(state, { age: Number(ageInput) }); setAgeInput(String(next.age)); commitAdmin(next, `Age ${next.age}`); }}>OK</button>
                  </div>
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Année (2012–2100)", en: "Year (2012–2100)", es: "Año (2012–2100)", pt: "Ano (2012–2100)", ru: "Год (2012–2100)", de: "Jahr (2012–2100)" })}</label>
                  <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                    <input type="number" min={2012} max={2100} className="input" style={{ flex: 1, minWidth: 0 }} value={yearInput} onChange={(e) => setYearInput(e.target.value)} />
                    <button className="btn btn-sm btn-primary" onClick={() => { if (yearInput.trim() === "" || !Number.isFinite(Number(yearInput))) return; const next = adminApplyCareerPatch(state, { year: Number(yearInput) }); setYearInput(String(next.year)); commitAdmin(next, `Year ${next.year}`); }}>OK</button>
                  </div>
                </div>
                <div>
                  <label className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Mois (1–12)", en: "Month (1–12)", es: "Mes (1–12)", pt: "Mês (1–12)", ru: "Месяц (1–12)", de: "Monat (1–12)" })}</label>
                  <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                    <input type="number" min={1} max={12} className="input" style={{ flex: 1, minWidth: 0 }} value={monthInput} onChange={(e) => setMonthInput(e.target.value)} />
                    <button className="btn btn-sm btn-primary" onClick={() => { if (monthInput.trim() === "" || !Number.isFinite(Number(monthInput))) return; const next = adminApplyCareerPatch(state, { month: Number(monthInput) - 1 }); setMonthInput(String(next.month + 1)); commitAdmin(next, `Month ${next.month + 1}`); }}>OK</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "server" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="schedule-box" style={{ marginBottom: 0, borderColor: adminAccessToken ? "var(--gold)" : undefined }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div>
                  <strong style={{ color: "var(--gold)", fontSize: 12, textTransform: "uppercase" }}>
                    🛡️ {pickLang(lang, { fr: "Gestion Serveur (RBAC)", en: "Server Management (RBAC)", es: "Gestión Servidor (RBAC)", pt: "Gestão Servidor (RBAC)", ru: "Управление сервером (RBAC)", de: "Serververwaltung (RBAC)" })}
                  </strong>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    {adminAccessToken
                      ? `Admin (${adminUsername ?? "Admin"})`
                      : pickLang(lang, { fr: "Mode debug local — connecte un compte is_admin pour les actions serveur.", en: "Local debug mode — sign in with an is_admin account for server actions.", es: "Debug local — inicia sesión is_admin.", pt: "Debug local — entre com conta is_admin.", ru: "Локальный дебаг — войди в is_admin.", de: "Lokaler Debug — is_admin nötig." })}
                  </div>
                </div>
                <button type="button" className="btn btn-danger btn-sm" disabled={!adminAccessToken || resetBusy} onClick={handleServerReset}>
                  {resetBusy ? "..." : pickLang(lang, { fr: "Reset Stats Globales", en: "Reset Global Stats", es: "Reset Stats Globales", pt: "Zerar Stats Globais", ru: "Сбросить глобал. статы", de: "Globale Stats zurücksetzen" })}
                </button>
              </div>
            </div>

            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <strong style={{ display: "block", marginBottom: 6 }}>🔬 Diagnostic QA &amp; Telemetry Health</strong>
              {(() => {
                const rawJson = JSON.stringify(state);
                const kb = (rawJson.length / 1024).toFixed(1);
                const quota = getStorageQuotaSnapshot();
                const chk = computeSaveChecksum(rawJson);
                const violations = assertCareerInvariants(state);
                const phase = deriveCareerPhase(state);
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 11.5 }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span className="tag">Phase FSM: {phase}</span>
                      <span className={`tag ${quota.isHighPressure ? "tag-ko" : ""}`}>
                        Slot: {kb} KB • Storage: {quota.usedKb} / {quota.budgetKb} KB ({quota.usagePct}%)
                      </span>
                      <span className="tag">Schema v{state.schemaVersion ?? 3}</span>
                      <span className="tag">FNV-1a: {chk}</span>
                      <span className="tag">PRNG #{state.rngStep ?? 0}</span>
                      <span className="tag">AP {state.ap}/{state.apMax} • Tilt {state.tiltLevel}% • Susp {state.suspicion}%</span>
                      <span className={`tag ${violations.length === 0 ? "tag-ok" : "tag-ko"}`}>
                        Invariants: {violations.length === 0 ? "OK (0)" : `${violations.length} err`}
                      </span>
                      <span className="tag">Telemetry: {state.countedInGlobalStats ? "ON" : "OFF"}</span>
                      <span className="tag tag-gold">{PATCH_REVISION}</span>
                    </div>
                    {violations.length > 0 && (
                      <div style={{ color: "var(--red)", fontSize: 11 }}>
                        {violations.map((v) => `${v.code}: ${v.message}`).join(" | ")}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>
                  Feedbacks ({feedbacks.length})
                </strong>
                <button className="btn btn-sm" onClick={refreshFeedbacks}>{pickLang(lang, { fr: "Actualiser", en: "Refresh", es: "Actualizar", pt: "Atualizar", ru: "Обновить", de: "Aktualisieren" })}</button>
              </div>
              {feedbacks.length === 0 ? (
                <div className="muted" style={{ fontSize: 13 }}>{pickLang(lang, { fr: "Aucun feedback enregistré dans le navigateur.", en: "No feedback saved in browser yet.", es: "Aún no hay feedback guardado.", pt: "Sem feedback salvo ainda.", ru: "Отзывов пока нет.", de: "Noch kein Feedback gespeichert." })}</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 200, overflowY: "auto" }}>
                  {feedbacks.map((fb, idx) => {
                    const starCount = Math.max(0, Math.min(5, Math.round(Number(fb.stars) || 0)));
                    const dateLabel = fb.at ? new Date(fb.at).toLocaleString(getIntlLocale(lang)) : pickLang(lang, { fr: "Date inconnue", en: "Unknown date", es: "Fecha desconocida", pt: "Data desconhecida", ru: "Неизвестная дата", de: "Unbekanntes Datum" });
                    return (
                      <div key={`${fb.at ?? idx}-${idx}`} className="row" style={{ alignItems: "flex-start" }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {fb.name || pickLang(lang, { fr: "Anonyme", en: "Anonymous", es: "Anónimo", pt: "Anônimo", ru: "Аноним", de: "Anonym" })} <span className="muted">• {dateLabel}</span>
                          </div>
                          <div style={{ fontSize: 13, marginTop: 2 }}>{fb.msg || ""}</div>
                        </div>
                        <span className="tag" style={{ color: "#fde047", whiteSpace: "nowrap" }}>
                          {"★".repeat(starCount)}{"☆".repeat(5 - starCount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
