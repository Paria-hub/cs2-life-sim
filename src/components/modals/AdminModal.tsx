import { useEffect, useState } from "react";
import { getIntlLocale, pickLang } from "../../i18n/uiText";
import type { LangCode, PlayerState } from "../../types/game";
import { adminResetGlobalStats } from "../../engine/auth";
import { clamp, formatMoney } from "../../engine/utils";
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

export function AdminModal({ state, lang = "fr", adminAccessToken, adminUsername, onUpdate, notify, onClose }: Props) {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>(() => readFeedbacks());
  const [resetBusy, setResetBusy] = useState(false);

  const handleServerReset = async () => {
    if (!adminAccessToken) {
      notify(pickLang(lang, { fr: "Connecte-toi avec un compte Admin Supabase pour réinitialiser les stats serveur.", en: "Sign in with a Supabase Admin account to reset server stats.", es: "Inicia sesión como Admin Supabase.", pt: "Entre como Admin Supabase.", ru: "Войди как Admin Supabase.", de: "Als Supabase-Admin anmelden." }));
      return;
    }
    if (!window.confirm(pickLang(lang, { fr: "Remettre à 0 total_players et total_careers sur Supabase ?", en: "Reset total_players and total_careers to 0 on Supabase?", es: "¿Reiniciar total_players y total_careers en Supabase?", pt: "Zerar total_players e total_careers no Supabase?", ru: "Сбросить total_players и total_careers в Supabase?", de: "total_players & total_careers auf 0 zurücksetzen?" }))) return;
    setResetBusy(true);
    const res = await adminResetGlobalStats(adminAccessToken);
    setResetBusy(false);
    if (res.ok) notify(pickLang(lang, { fr: "✅ Stats globales remises à 0 sur Supabase !", en: "✅ Global stats reset to 0 on Supabase!", es: "✅ Stats globales reiniciadas!", pt: "✅ Stats globais zeradas!", ru: "✅ Глобальная статистика сброшена!", de: "✅ Globale Stats zurückgesetzt!" }));
    else notify(`❌ ${res.error ?? "Admin"}`);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const apply = (patch: Partial<PlayerState>, label: string) => {
    onUpdate({ ...state, ...patch }, `[ADMIN] ${label}`);
    notify(`Admin : ${label}`);
  };

  const addMoney = (amount: number) => {
    apply(
      { money: state.money + amount, totalEarned: state.totalEarned + amount },
      `+${amount.toLocaleString(getIntlLocale(lang))} $`
    );
  };

  const setAllStats85 = () => {
    apply(
      {
        stats: {
          ...state.stats,
          aim: 85,
          sense: 85,
          mental: 85,
          clutch: 85,
          energy: clamp(Math.max(state.stats.energy, 85), 0, 100),
          health: clamp(Math.max(state.stats.health, 85), 0, 100),
          form: 85,
          rep: 85
        }
      },
      "Stats → 85"
    );
  };

  const refreshFeedbacks = () => {
    setFeedbacks(readFeedbacks());
    notify(pickLang(lang, { fr: "Feedbacks rechargés.", en: "Feedback reloaded.", es: "Feedback recargado.", pt: "Feedback recarregado.", ru: "Отзывы обновлены.", de: "Feedback neu geladen." }));
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="card modal-box" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2>🛠️ Panel Admin</h2>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>

        <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>
          {pickLang(lang, { fr: "Actions rapides", en: "Quick actions", es: "Acciones rápidas", pt: "Ações rápidas", ru: "Быстрые действия", de: "Schnellaktionen" })}
        </strong>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0 16px" }}>
          <button className="btn btn-sm" onClick={() => addMoney(5000)}>+{formatMoney(5000, lang)}</button>
          <button className="btn btn-sm" onClick={() => addMoney(50000)}>+{formatMoney(50000, lang)}</button>
          <button className="btn btn-sm" onClick={() => apply({ elo: state.elo + 500 }, "+500 Elo")}>
            +500 Elo
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => apply({ elo: 3100 }, "3100 Elo (FPL)")}>
            Set 3100 Elo (FPL)
          </button>
          <button className="btn btn-sm" onClick={() => apply({ drinks: state.drinks + 10 }, "+10 Drinks")}>
            +10 Drinks
          </button>
          <button
            className="btn btn-sm"
            onClick={() => apply({ stats: { ...state.stats, energy: 100 } }, "Energy 100%")}
          >
            {pickLang(lang, { fr: "Énergie 100%", en: "Energy 100%", es: "Energía 100%", pt: "Energia 100%", ru: "Энергия 100%", de: "Energie 100%" })}
          </button>
          <button className="btn btn-sm" onClick={setAllStats85}>{pickLang(lang, { fr: "Stats à 85", en: "All stats 85", es: "Stats a 85", pt: "Stats em 85", ru: "Статы 85", de: "Stats auf 85" })}</button>
          <button className="btn btn-sm" onClick={() => apply({ fans: state.fans + 25000 }, "+25k Fans")}>
            +25k Fans
          </button>
          <button className="btn btn-sm" onClick={() => apply({ majorsWon: state.majorsWon + 1 }, "+1 Major")}>
            +1 Major
          </button>
          <button className="btn btn-sm" onClick={() => apply({ mvps: state.mvps + 1 }, "+1 MVP")}>
            +1 MVP
          </button>
          <button className="btn btn-sm" onClick={() => apply({ sTierWins: state.sTierWins + 1 }, "+1 S-Tier")}>
            +1 S-Tier
          </button>
        </div>

        <div className="schedule-box" style={{ marginBottom: 14, borderColor: adminAccessToken ? "var(--gold)" : undefined }}>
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
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={!adminAccessToken || resetBusy}
              onClick={handleServerReset}
            >
              {resetBusy ? "..." : pickLang(lang, { fr: "Reset Stats Globales", en: "Reset Global Stats", es: "Reset Stats Globales", pt: "Zerar Stats Globais", ru: "Сбросить глобал. статы", de: "Globale Stats zurücksetzen" })}
            </button>
          </div>
        </div>

        <div className="schedule-box" style={{ marginBottom: 14 }}>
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

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <strong style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase" }}>
            Feedbacks locaux ({feedbacks.length})
          </strong>
          <button className="btn btn-sm" onClick={refreshFeedbacks}>{pickLang(lang, { fr: "Actualiser", en: "Refresh", es: "Actualizar", pt: "Atualizar", ru: "Обновить", de: "Aktualisieren" })}</button>
        </div>

        {feedbacks.length === 0 ? (
          <div className="muted" style={{ fontSize: 13 }}>{pickLang(lang, { fr: "Aucun feedback enregistré dans le navigateur.", en: "No feedback saved in browser yet.", es: "Aún no hay feedback guardado.", pt: "Sem feedback salvo ainda.", ru: "Отзывов пока нет.", de: "Noch kein Feedback gespeichert." })}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 240, overflowY: "auto" }}>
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
  );
}
