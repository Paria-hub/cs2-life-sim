import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Calendar } from "lucide-react";
import { pickLang } from "../../i18n/uiText";
import { LazyErrorBoundary } from "../LazyErrorBoundary";
const SeasonSummaryModal = lazy(() => import("../modals/SeasonSummaryModal").then((m) => ({ default: m.SeasonSummaryModal })));
import { SUPABASE_CONFIG } from "../../data/gameData";
import { getCareerArchetype, getCareerObjectives } from "../../data/objectivesData";
import { formatMoney, getCareerRating } from "../../engine/utils";
import { downloadHltvCareerCardPng } from "../../engine/proCareerEngine";
import { buildCareerTimelineEntries, buildShareableCareerSummary } from "../../engine/captainAndTryoutEngine";
import { filterCareerTimeline, type TimelineFilterId } from "../../engine/historyFilterEngine";
import { buildAnnualSeasonSnapshot, buildCareerCompareVerdictText, buildCareerEconomySummary, buildCareerJsonExport, buildCareerMarkdownReport, parseCareerJsonExport, type ParsedCareerComparison } from "../../engine/mercatoEngine";
import { ACHIEVEMENT_DEFS, getAchievementDesc, getAchievementTitle, loadUnlockedAchievements, syncAchievements } from "../../engine/achievementsEngine";
import { getChallengeGoal, getChallengeTitle, HISTORICAL_CHALLENGES, validateHofSubmission } from "../../engine/challengesEngine";
import { buildSeasonSummary, getHardcoreLegacyMultiplier } from "../../engine/hardcoreAndPrEngine";
import { buildCareerCompareCode, parseCareerCompareCode, type CareerCompareSnapshot } from "../../engine/coachGearPodcastEngine";
import { claimCommunityBounty, COMMUNITY_BOUNTIES } from "../../engine/bountiesPickemAudioEngine";
import { buildTrophyCabinetSummary, getIntegrityBadge } from "../../engine/overwatchAndUpgradesEngine";
import { getEraLegendsComparison } from "../../engine/academyScholarshipEngine";
import { getRoleHeadToHeadComparison } from "../../engine/standInDerbyPinsEngine";
import { buildHltvYearTop20 } from "../../engine/signatureAndAwardsEngine";
import { loadUnlockedPerks, PRESTIGE_PERKS, unlockPrestigePerk } from "../../engine/prestigePerksEngine";
import { CareerChartSvg } from "../CareerChartSvg";
import type { LangCode, PlayerState } from "../../types/game";

interface HofRow {
  name: string;
  account_username?: string | null;
  legacy_score: number;
  majors: number;
  rating: number;
  fans: number;
}

interface LocalHofEntry {
  id: string;
  name: string;
  accountUsername?: string;
  legacy_score: number;
  majors: number;
  mvps: number;
  rating: number;
  elo: number;
  fans: number;
  totalEarned: number;
  year: number;
  prestigeAwarded: number;
  suspicion: number;
  banned: boolean;
  banType?: string;
  retiredAt: string;
}

interface Props {
  state: PlayerState;
  lang?: LangCode;
  onRetire?: () => void;
  onUpdate?: (next: PlayerState, msg?: string) => void;
}

type HofSubtab = "global" | "local" | "shame";
type HofSort = "score" | "majors" | "rating" | "fans";

const LOCAL_HOF_KEY = "cs2_life_sim_hof";
const PRESTIGE_KEY = "cs2_life_sim_prestige_pts";

function loadLocalHof(): LocalHofEntry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_HOF_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is LocalHofEntry => (
      typeof item === "object" && item !== null &&
      typeof (item as LocalHofEntry).name === "string" &&
      typeof (item as LocalHofEntry).legacy_score === "number"
    ));
  } catch {
    return [];
  }
}

function loadPrestige(): number {
  try {
    const raw = window.localStorage.getItem(PRESTIGE_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

function calcLegacyScore(state: PlayerState, rating: number): number {
  const raw =
    state.majorsWon * 1500 +
    state.mvps * 350 +
    state.sTierWins * 280 +
    state.lansPlayed * 45 +
    Math.max(0, state.elo - 800) * 0.45 +
    Math.max(0, rating - 0.85) * 900 +
    Math.round(state.fans / 250) +
    Math.round(state.totalEarned / 500);
  return Math.round(raw * getHardcoreLegacyMultiplier(state));
}

export function HofTab({ state, lang = "fr", onRetire, onUpdate }: Props) {
  const [subtab, setSubtab] = useState<HofSubtab>("global");
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilterId>("all");
  const [timelineQuery, setTimelineQuery] = useState("");
  const [compareInput, setCompareInput] = useState("");
  const [friendSnap, setFriendSnap] = useState<CareerCompareSnapshot | null>(null);
  const [comparedJson, setComparedJson] = useState<ParsedCareerComparison | null>(null);
  const compareFileRef = useRef<HTMLInputElement | null>(null);
  const [unlockedPerks, setUnlockedPerks] = useState(() => loadUnlockedPerks());
  const [globalRows, setGlobalRows] = useState<HofRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [localRows] = useState<LocalHofEntry[]>(() => loadLocalHof());
  const [prestige, setPrestige] = useState<number>(() => loadPrestige());
  const [retiredMsg, setRetiredMsg] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<HofSort>("score");
  const [showSeasonModal, setShowSeasonModal] = useState(false);

  const rating = getCareerRating(state);
  const legacyScore = calcLegacyScore(state, rating);

  const sortedGlobal = [...globalRows].sort((a, b) => {
    if (sortBy === "majors") return b.majors - a.majors || b.legacy_score - a.legacy_score;
    if (sortBy === "rating") return Number(b.rating) - Number(a.rating) || b.legacy_score - a.legacy_score;
    if (sortBy === "fans") return b.fans - a.fans || b.legacy_score - a.legacy_score;
    return b.legacy_score - a.legacy_score;
  });

  const sortedLocal = [...localRows].sort((a, b) => {
    if (sortBy === "majors") return b.majors - a.majors || b.legacy_score - a.legacy_score;
    if (sortBy === "rating") return Number(b.rating) - Number(a.rating) || b.legacy_score - a.legacy_score;
    if (sortBy === "fans") return b.fans - a.fans || b.legacy_score - a.legacy_score;
    return b.legacy_score - a.legacy_score;
  });

  const shareCareer = async () => {
    const txt = `🏆 CS2 Life Sim — ${state.name} (${state.year})\nLegacy: ${legacyScore} pts | Rating: ${rating.toFixed(2)} | Elo: ${state.elo} | Majors: ${state.majorsWon} | MVPs: ${state.mvps} | ${pickLang(lang, { fr: "Gains", en: "Earnings", es: "Ganancias", pt: "Ganhos", ru: "Заработано", de: "Einnahmen" })}: ${formatMoney(state.totalEarned, lang)}`;
    try {
      await navigator.clipboard.writeText(txt);
      setRetiredMsg(pickLang(lang, {
        fr: "📋 Résumé de carrière copié dans le presse-papiers !",
        en: "📋 Career summary copied to clipboard!",
        es: "📋 ¡Resumen de carrera copiado al portapapeles!",
        pt: "📋 Resumo da carreira copiado!",
        ru: "📋 Сводка карьеры скопирована в буфер!",
        de: "📋 Karriere-Zusammenfassung kopiert!"
      }));
    } catch {
      setRetiredMsg(`📋 ${pickLang(lang, { fr: "Copie manuelle", en: "Manual copy", es: "Copia manual", pt: "Cópia manual", ru: "Ручное копирование", de: "Manuell kopieren" })} : ${txt.replace(/\n/g, " — ")}`);
    }
  };

  const copyShareableSummary = async () => {
    const summary = buildShareableCareerSummary(state);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(summary);
        setRetiredMsg(pickLang(lang, {
          fr: "📋 Résumé partageable (𝕏 / Discord) copié !",
          en: "📋 Shareable summary (𝕏 / Discord) copied!",
          es: "📋 ¡Resumen compartible (𝕏 / Discord) copiado!",
          pt: "📋 Resumo compartilhável (𝕏 / Discord) copiado!",
          ru: "📋 Сводка для 𝕏 / Discord скопирована!",
          de: "📋 Teilbare Zusammenfassung (𝕏 / Discord) kopiert!"
        }));
        return;
      }
      throw new Error("Clipboard API unavailable");
    } catch {
      setRetiredMsg(`📋 ${pickLang(lang, { fr: "Copie manuelle", en: "Manual copy", es: "Copia manual", pt: "Cópia manual", ru: "Ручное копирование", de: "Manuell kopieren" })} : ${summary.replace(/\n/g, " — ")}`);
    }
  };

  const downloadMarkdownReport = () => {
    const md = buildCareerMarkdownReport(state);
    const safeName = state.name.toLowerCase().replace(/[^a-z0-9_-]+/g, "") || "player";
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cs2-life-sim-${safeName}-${state.year}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setRetiredMsg(pickLang(lang, {
      fr: "📝 Bilan de carrière (.md) téléchargé !",
      en: "📝 Career report (.md) downloaded!",
      es: "📝 Informe de carrera (.md) descargado!",
      pt: "📝 Relatório de carreira (.md) baixado!",
      ru: "📝 Отчёт о карьере (.md) загружен!",
      de: "📝 Karrierebericht (.md) heruntergeladen!"
    }));
  };

  const handleCompareJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 65_536) {
      setRetiredMsg(pickLang(lang, {
        fr: "❌ Fichier JSON trop volumineux (max 64 Ko).",
        en: "❌ JSON file too large (max 64 KB).",
        es: "❌ Archivo JSON demasiado grande (máx. 64 KB).",
        pt: "❌ Arquivo JSON grande demais (máx. 64 KB).",
        ru: "❌ Файл JSON слишком большой (макс. 64 КБ).",
        de: "❌ JSON-Datei zu groß (max. 64 KB)."
      }));
      return;
    }
    let text = "";
    try {
      text = await file.text();
    } catch {
      setRetiredMsg(pickLang(lang, {
        fr: "❌ Impossible de lire le fichier JSON.",
        en: "❌ Could not read the JSON file.",
        es: "❌ No se pudo leer el archivo JSON.",
        pt: "❌ Não foi possível ler o arquivo JSON.",
        ru: "❌ Не удалось прочитать файл JSON.",
        de: "❌ JSON-Datei konnte nicht gelesen werden."
      }));
      return;
    }
    const res = parseCareerJsonExport(text);
    if (!res.ok) {
      const errMap: Record<string, string> = {
        empty: pickLang(lang, { fr: "fichier vide", en: "empty file", es: "archivo vacío", pt: "arquivo vazio", ru: "пустой файл", de: "leere Datei" }),
        too_large: pickLang(lang, { fr: "max 64 Ko", en: "max 64 KB", es: "máx. 64 KB", pt: "máx. 64 KB", ru: "макс. 64 КБ", de: "max. 64 KB" }),
        invalid_json: pickLang(lang, { fr: "JSON corrompu", en: "malformed JSON", es: "JSON inválido", pt: "JSON inválido", ru: "ошибка JSON", de: "fehlerhaftes JSON" }),
        invalid_schema: pickLang(lang, { fr: "schéma incompatible", en: "incompatible schema", es: "esquema incompatible", pt: "esquema incompatível", ru: "неверная схема", de: "inkompatibles Schema" }),
        missing_sections: pickLang(lang, { fr: "champs manquants", en: "missing fields", es: "campos faltantes", pt: "campos ausentes", ru: "нет нужных полей", de: "fehlende Felder" }),
        invalid_types: pickLang(lang, { fr: "types invalides", en: "invalid types", es: "tipos inválidos", pt: "tipos inválidos", ru: "неверные типы", de: "ungültige Typen" })
      };
      const reason = errMap[res.error] ?? errMap.invalid_json;
      setRetiredMsg(pickLang(lang, {
        fr: `❌ Export JSON invalide (${reason}).`,
        en: `❌ Invalid JSON export (${reason}).`,
        es: `❌ Exportación JSON inválida (${reason}).`,
        pt: `❌ Exportação JSON inválida (${reason}).`,
        ru: `❌ Неверный экспорт JSON (${reason}).`,
        de: `❌ Ungültiger JSON-Export (${reason}).`
      }));
      return;
    }
    setComparedJson(res.data);
    setRetiredMsg(pickLang(lang, {
      fr: `📤 Carrière comparée chargée : ${res.data.name} (${res.data.year}) !`,
      en: `📤 Comparison loaded: ${res.data.name} (${res.data.year})!`,
      es: `📤 Comparación cargada: ${res.data.name} (${res.data.year})!`,
      pt: `📤 Comparação carregada: ${res.data.name} (${res.data.year})!`,
      ru: `📤 Карьера для сравнения загружена: ${res.data.name} (${res.data.year})!`,
      de: `📤 Vergleich geladen: ${res.data.name} (${res.data.year})!`
    }));
  };

  const downloadJsonExport = () => {
    const json = buildCareerJsonExport(state);
    const safeName = state.name.toLowerCase().replace(/[^a-z0-9_-]+/g, "") || "player";
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cs2-career-${safeName}-${state.year}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setRetiredMsg(
      pickLang(lang, {
        fr: "📥 Export carrière (.json) téléchargé !",
        en: "📥 Career export (.json) downloaded!",
        es: "📥 Exportación (.json) descargada!",
        pt: "📥 Exportação (.json) baixada!",
        ru: "📥 Экспорт карьеры (.json) загружен!",
        de: "📥 Karriere-Export (.json) heruntergeladen!"
      })
    );
  };

  useEffect(() => {
    let active = true;
    const headers = { apikey: SUPABASE_CONFIG.anonKey, Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}` };
    const fetchLeaderboard = async () => {
      const normalize = (rows: Array<Partial<HofRow> & { legacy?: number }>): HofRow[] =>
        rows
          .filter((row): row is Partial<HofRow> & { legacy?: number; name: string } => typeof row?.name === "string")
          .map((row) => ({
            name: row.name,
            account_username: typeof row.account_username === "string" ? row.account_username : null,
            legacy_score: Number(row.legacy_score ?? row.legacy ?? 0),
            majors: Number(row.majors ?? 0),
            rating: Number(row.rating ?? 1),
            fans: Number(row.fans ?? 0)
          }));
      const r = await fetch(
        `${SUPABASE_CONFIG.url}/rest/v1/hof_scores?select=name,account_username,legacy,majors,rating,fans&order=legacy.desc&limit=100`,
        { headers }
      );
      if (!r.ok) return [];
      const data = (await r.json()) as unknown;
      return Array.isArray(data) ? normalize(data as Array<Partial<HofRow> & { legacy?: number }>) : [];
    };
    fetchLeaderboard()
      .then((rows) => { if (active) { setGlobalRows(rows); setLoading(false); } })
      .catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const milestones = getCareerObjectives(state, lang);
  const doneCount = milestones.filter((m) => m.done).length;
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>(() => loadUnlockedAchievements());
  useEffect(() => {
    setUnlockedBadges(syncAchievements(state));
  }, [state]);
  const archetype = getCareerArchetype(state);

  const guestTag = `@${pickLang(lang, { fr: "Invité", en: "Guest", es: "Invitado", pt: "Convidado", ru: "Гость", de: "Gast" })}`;
  const shameEntries: Array<{ id: string; name: string; accountTag: string; suspicion: number; reason: string; badge: string }> = [];
  if (state.suspicion >= 50 || state.bmOwned.length > 0) {
    shameEntries.push({
      id: "current_player",
      name: `${state.name} (${pickLang(lang, { fr: "actuel", en: "current", es: "actual", pt: "atual", ru: "текущий", de: "aktuell" })})`,
      accountTag: state.accountUsername ? `@${state.accountUsername}` : guestTag,
      suspicion: state.suspicion,
      reason: state.suspicion >= 80
        ? pickLang(lang, {
            fr: "Suspicion critique Anti-Cheat / Risque ban LAN",
            en: "Critical Anti-Cheat suspicion / LAN ban risk",
            es: "Sospecha crítica Anti-Cheat / Riesgo de ban LAN",
            pt: "Suspeita crítica Anti-Cheat / Risco de ban LAN",
            ru: "Критическое подозрение античита / риск бана LAN",
            de: "Kritischer Anti-Cheat-Verdacht / LAN-Ban-Risiko"
          })
        : pickLang(lang, {
            fr: "Objets suspects détectés / Surveillance AC",
            en: "Suspicious gear detected / AC watch",
            es: "Objetos sospechosos detectados / Vigilancia AC",
            pt: "Itens suspeitos detectados / Vigilância AC",
            ru: "Подозрительные предметы / надзор античита",
            de: "Verdächtiges Gear erkannt / AC-Überwachung"
          }),
      badge: state.suspicion >= 80
        ? pickLang(lang, { fr: "BAN IMMINENT", en: "BAN IMMINENT", es: "BAN INMINENTE", pt: "BAN IMINENTE", ru: "СКОРО БАН", de: "BAN DROHT" })
        : pickLang(lang, { fr: "SUSPECT", en: "SUSPECT", es: "SOSPECHOSO", pt: "SUSPEITO", ru: "ПОДОЗРЕНИЕ", de: "VERDÄCHTIG" })
    });
  }
  for (const entry of localRows) {
    if (entry.banned || entry.suspicion >= 50) {
      shameEntries.push({
        id: entry.id,
        name: entry.name,
        accountTag: entry.accountUsername ? `@${entry.accountUsername}` : guestTag,
        suspicion: entry.suspicion,
        reason: entry.banned
          ? pickLang(lang, {
              fr: `Banni définitivement (${entry.banType ?? "AC / ESIC"})`,
              en: `Permanently banned (${entry.banType ?? "AC / ESIC"})`,
              es: `Baneado permanentemente (${entry.banType ?? "AC / ESIC"})`,
              pt: `Banido permanentemente (${entry.banType ?? "AC / ESIC"})`,
              ru: `Постоянный бан (${entry.banType ?? "AC / ESIC"})`,
              de: `Dauerhaft gesperrt (${entry.banType ?? "AC / ESIC"})`
            })
          : pickLang(lang, {
              fr: `Retraite sous suspicion AC (${entry.suspicion}%)`,
              en: `Retired under AC suspicion (${entry.suspicion}%)`,
              es: `Retirado bajo sospecha AC (${entry.suspicion}%)`,
              pt: `Aposentado sob suspeita AC (${entry.suspicion}%)`,
              ru: `Завершил под подозрением AC (${entry.suspicion}%)`,
              de: `Unter AC-Verdacht zurückgetreten (${entry.suspicion}%)`
            }),
        badge: entry.banned
          ? (entry.banType ?? pickLang(lang, { fr: "BANNI", en: "BANNED", es: "BANEADO", pt: "BANIDO", ru: "БАН", de: "GESPERRT" }))
          : pickLang(lang, { fr: "SUSPECT", en: "SUSPECT", es: "SOSPECHOSO", pt: "SUSPEITO", ru: "ПОДОЗРЕНИЕ", de: "VERDÄCHTIG" })
      });
    }
  }

  const retireCareer = () => {
    const check = validateHofSubmission(state);
    if (!check.ok) {
      setRetiredMsg(`🚫 ${check.reason}`);
      return;
    }
    if (state.ended) {
      setRetiredMsg(pickLang(lang, {
        fr: "Cette carrière est déjà retraitée.",
        en: "This career is already retired.",
        es: "Esta carrera ya está retirada.",
        pt: "Esta carreira já foi aposentada.",
        ru: "Эта карьера уже завершена.",
        de: "Diese Karriere ist bereits beendet."
      }));
      return;
    }
    const prestigeAwarded = Math.max(10, Math.round(legacyScore / 50));
    const ok = window.confirm(
      pickLang(lang, {
        fr: `Prendre la retraite DÉFINITIVE de ${state.name} ?\nLegacy Score : ${legacyScore} pts\nPoints de Prestige gagnés : +${prestigeAwarded}`,
        en: `Permanently retire ${state.name}?\nLegacy Score: ${legacyScore} pts\nPrestige earned: +${prestigeAwarded}`,
        es: `¿Retirar definitivamente a ${state.name}?\nLegacy Score: ${legacyScore} pts\nPrestigio ganado: +${prestigeAwarded}`,
        pt: `Aposentar definitivamente ${state.name}?\nLegacy Score: ${legacyScore} pts\nPrestígio ganho: +${prestigeAwarded}`,
        ru: `Окончательно завершить карьеру ${state.name}?\nLegacy Score: ${legacyScore} очк.\nПрестиж: +${prestigeAwarded}`,
        de: `${state.name} endgültig in den Ruhestand schicken?\nLegacy Score: ${legacyScore} Pkt.\nPrestige erhalten: +${prestigeAwarded}`
      })
    );
    if (!ok) return;

    if (onRetire) {
      onRetire();
      return;
    }
    setRetiredMsg(pickLang(lang, {
      fr: "Retraite indisponible hors carrière active.",
      en: "Retirement unavailable outside an active career.",
      es: "Retiro no disponible fuera de una carrera activa.",
      pt: "Aposentadoria indisponível fora de uma carreira ativa.",
      ru: "Завершение недоступно вне активной карьеры.",
      de: "Ruhestand außerhalb einer aktiven Karriere nicht verfügbar."
    }));
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <h2>{pickLang(lang, { fr: "Hall of Fame & Top 100 Mondial", en: "Hall of Fame & Global Top 100", es: "Hall of Fame y Top 100 Mundial", pt: "Hall of Fame e Top 100 Mundial", ru: "Зал славы и Мировой Топ-100", de: "Hall of Fame & Globale Top 100" })}</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="pill">✨ Prestige : {prestige}</span>
          <button className="btn btn-sm" onClick={() => void shareCareer()}>
            📋 {pickLang(lang, { fr: "Partager", en: "Share", es: "Compartir", pt: "Partilhar", ru: "Поделиться", de: "Teilen" })}
          </button>
          <button
            className="btn btn-sm"
            onClick={() => void copyShareableSummary()}
          >
            📋 {pickLang(lang, { fr: "Copier Résumé (𝕏 / Discord)", en: "Copy Summary (𝕏 / Discord)", es: "Copiar Resumen", pt: "Copiar Resumo", ru: "Копировать сводку", de: "Zusammenfassung kopieren" })}
          </button>
          <button
            className="btn btn-sm"
            onClick={downloadMarkdownReport}
          >
            📝 {pickLang(lang, { fr: "Bilan .md", en: "Report .md", es: "Informe .md", pt: "Relatório .md", ru: "Отчёт .md", de: "Bericht .md" })}
          </button>
          <button
            className="btn btn-sm"
            onClick={downloadJsonExport}
          >
            📥 {pickLang(lang, { fr: "Export JSON", en: "Export JSON", es: "Exportar JSON", pt: "Exportar JSON", ru: "Экспорт JSON", de: "JSON-Export" })}
          </button>
          <input
            ref={compareFileRef}
            type="file"
            accept=".json,application/json"
            style={{ display: "none" }}
            aria-label={pickLang(lang, { fr: "Importer un JSON de carrière", en: "Import career JSON", es: "Importar JSON de carrera", pt: "Importar JSON de carreira", ru: "Импорт JSON карьеры", de: "Karriere-JSON importieren" })}
            onChange={(e) => void handleCompareJsonFile(e)}
          />
          <button
            className="btn btn-sm"
            onClick={() => compareFileRef.current?.click()}
          >
            📤 {pickLang(lang, { fr: "Comparer JSON", en: "Compare JSON", es: "Comparar JSON", pt: "Comparar JSON", ru: "Сравнить JSON", de: "JSON vergleichen" })}
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => {
              if (downloadHltvCareerCardPng(state)) {
                setRetiredMsg(pickLang(lang, {
                  fr: "🖼️ Carte HLTV (.png) téléchargée !",
                  en: "🖼️ HLTV Card (.png) downloaded!",
                  es: "🖼️ ¡Tarjeta HLTV (.png) descargada!",
                  pt: "🖼️ Cartão HLTV (.png) baixado!",
                  ru: "🖼️ Карта HLTV (.png) скачана!",
                  de: "🖼️ HLTV-Karte (.png) heruntergeladen!"
                }));
              }
            }}
          >
            🪪 {pickLang(lang, { fr: "Carte HLTV PNG", en: "HLTV Card PNG", es: "Tarjeta HLTV", pt: "Cartão HLTV", ru: "Карта HLTV", de: "HLTV-Karte PNG" })}
          </button>
          <button className="btn btn-sm" onClick={retireCareer}>
            {pickLang(lang, { fr: "Prendre ma retraite", en: "Retire Career", es: "Retirarse", pt: "Reformar-se", ru: "Завершить карьеру", de: "Karriere beenden" })}
          </button>
        </div>
      </div>

      {retiredMsg && (
        <div className="row" style={{ marginBottom: 10 }}>
          <span style={{ overflowWrap: "anywhere", minWidth: 0 }}>{retiredMsg}</span>
        </div>
      )}

      <div className="grid-3" style={{ margin: "10px 0 14px" }}>
        <div className="row"><span>Rating</span><strong>{rating}</strong></div>
        <div className="row"><span>{pickLang(lang, { fr: "Matchs", en: "Matches", es: "Partidos", pt: "Jogos", ru: "Матчи", de: "Matches" })}</span><strong>{state.matchesPlayed}</strong></div>
        <div className="row"><span>Majors</span><strong>{state.majorsWon}</strong></div>
        <div className="row"><span>MVPs</span><strong>{state.mvps}</strong></div>
        <div className="row"><span>Elo</span><strong>{state.elo}</strong></div>
        <div className="row"><span>{pickLang(lang, { fr: "Gains totaux", en: "Total Earned", es: "Ganancias", pt: "Ganhos totais", ru: "Заработано", de: "Gesamtverdienst" })}</span><strong>{formatMoney(state.totalEarned, lang)}</strong></div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <strong>{pickLang(lang, { fr: "Objectifs de carrière", en: "Career Objectives", es: "Objetivos de carrera", pt: "Objetivos de carreira", ru: "Цели карьеры", de: "Karriereziele" })} ({doneCount}/{milestones.length})</strong>
          <span className="tag" style={{ borderColor: archetype.color, color: archetype.color }}>
            {pickLang(lang, { fr: "Archétype", en: "Archetype", es: "Arquetipo", pt: "Arquétipo", ru: "Архетип", de: "Archetyp" })} : {archetype.label}
          </span>
        </div>
        <div className="grid-auto" style={{ gap: 10 }}>
          {milestones.map((m) => (
            <div key={m.id} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: m.done ? "var(--green)" : m.optional ? "var(--gold)" : "var(--border-strong)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <span>{m.done ? "✅" : m.optional ? "⭐" : "⬜"} <strong>{m.label}</strong></span>
                <span className={`tag ${m.done ? "tag-ok" : ""}`} style={{ fontSize: 10.5 }}>{m.detail}</span>
              </div>
              <div className="muted" style={{ fontSize: 11.8, lineHeight: 1.4, marginBottom: 4 }}>{m.description}</div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 6 }}>
                <strong>{pickLang(lang, { fr: "Comment :", en: "How:", es: "Cómo:", pt: "Como:", ru: "Как:", de: "Wie:" })}</strong> {m.howTo}
              </div>
              <div className="stat-bar" style={{ marginBottom: 6, height: 5 }}>
                <div className="stat-fill" style={{ width: `${m.progressPct}%`, background: m.done ? "var(--green)" : "var(--accent)" }} />
              </div>
              <span className="tag tag-gold" style={{ fontSize: 9.5 }}>🎁 {m.reward}</span>
            </div>
          ))}
        </div>
      </div>

      <CareerChartSvg
        points={state.eloHistory ?? []}
        lang={lang}
        label={pickLang(lang, { fr: "Courbe Elo & Rating", en: "Elo & Rating Curve", es: "Curva Elo y Rating", pt: "Curva Elo e Rating", ru: "График Elo и Рейтинга", de: "Elo & Rating-Kurve" })}
      />

      {/* Musée des Trophées & Seed de Run */}
      <div className="schedule-box" style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <strong>🏆 {pickLang(lang, { fr: "Musée des Trophées", en: "Trophy Museum", es: "Museo de Trofeos", pt: "Museu de Troféus", ru: "Музей трофеев", de: "Trophäen-Museum" })} : {state.majorsWon} Major(s) • {state.mvps} MVP • {state.coachAwards ?? 0} Coach🏆 • {(state.majorStickers ?? []).length} Sticker(s)</strong>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {state.difficulty === "hard" && <span className="tag tag-ko">🔥 HARDCORE 1.5×</span>}
            {(() => {
              const sum = buildSeasonSummary(state);
              return (
                <button type="button" className="btn btn-sm" onClick={() => setShowSeasonModal(true)}>
                  📊 {pickLang(lang, { fr: `Bilan ${sum.year}`, en: `Summary ${sum.year}`, es: `Resumen ${sum.year}`, pt: `Resumo ${sum.year}`, ru: `Итоги ${sum.year}`, de: `Bilanz ${sum.year}` })}
                </button>
              );
            })()}
            {state.runSeed && (
              <span className="tag" style={{ fontFamily: "var(--mono)" }}>Seed : {state.runSeed}</span>
            )}
            {(state.mentorPerks ?? []).length > 0 && (
              <span className="tag tag-ok">🎓 {state.mentorPerks?.length} Perk(s)</span>
            )}
            {state.careerRecords && (
              <span className="tag">
                🏅 {pickLang(lang, {
                  fr: `Pic Rating ${state.careerRecords.bestMatchRating.toFixed(2)} • Série ${state.careerRecords.bestWinStreak}W`,
                  en: `Peak Rating ${state.careerRecords.bestMatchRating.toFixed(2)} • Streak ${state.careerRecords.bestWinStreak}W`,
                  es: `Pico Rating ${state.careerRecords.bestMatchRating.toFixed(2)} • Racha ${state.careerRecords.bestWinStreak}W`,
                  pt: `Pico Rating ${state.careerRecords.bestMatchRating.toFixed(2)} • Sequência ${state.careerRecords.bestWinStreak}W`,
                  ru: `Пик Rating ${state.careerRecords.bestMatchRating.toFixed(2)} • Серия ${state.careerRecords.bestWinStreak}W`,
                  de: `Peak-Rating ${state.careerRecords.bestMatchRating.toFixed(2)} • Serie ${state.careerRecords.bestWinStreak}W`
                })}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Comparateur de Carrière vs Légendes HLTV */}
      <div className="schedule-box" style={{ marginBottom: 12 }}>
        <strong style={{ display: "block", marginBottom: 6 }}>
          ⚖️ {pickLang(lang, { fr: "Comparateur vs Légendes HLTV", en: "Career vs HLTV Legends", es: "Comparador vs Leyendas", pt: "Comparador vs Lendas", ru: "Сравнение с легендами", de: "Vergleich vs HLTV-Legenden" })}
        </strong>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 6, fontSize: 12 }}>
          {buildHltvYearTop20(state).entries.filter((e) => !e.isPlayer).slice(0, 4).map((leg) => (
            <div key={leg.name} className="row" style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
              <strong>{leg.flag} {leg.name} ({leg.team})</strong>
              <span className="muted">
                Rating: <strong>{rating.toFixed(2)}</strong> vs {leg.rating.toFixed(2)} • MVPs: <strong>{state.mvps}</strong> vs {leg.mvps}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Défi Historique & Timeline de Carrière */}
      {state.challengeId && (
        <div className="schedule-box" style={{ marginBottom: 12, borderLeftColor: state.challengeStatus === "won" ? "var(--green)" : state.challengeStatus === "failed" ? "var(--red)" : "var(--gold)" }}>
          {(() => {
            const ch = HISTORICAL_CHALLENGES.find((c) => c.id === state.challengeId);
            if (!ch) return null;
            return (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                <span><strong>{ch.icon} {getChallengeTitle(ch, lang)}</strong> — {getChallengeGoal(ch, lang)}</span>
                <span className={`tag ${state.challengeStatus === "won" ? "tag-ok" : state.challengeStatus === "failed" ? "tag-ko" : "tag-gold"}`}>
                  {state.challengeStatus === "won"
                    ? `✅ ${pickLang(lang, { fr: "RÉUSSI", en: "PASSED", es: "SUPERADO", pt: "CONCLUÍDO", ru: "ПРОЙДЕНО", de: "BESTANDEN" })}`
                    : state.challengeStatus === "failed"
                      ? `❌ ${pickLang(lang, { fr: "ÉCHOUÉ", en: "FAILED", es: "FALLIDO", pt: "FALHOU", ru: "ПРОВАЛЕНО", de: "GESCHEITERT" })}`
                      : `⏳ ${pickLang(lang, { fr: "EN COURS", en: "IN PROGRESS", es: "EN CURSO", pt: "EM ANDAMENTO", ru: "В ПРОЦЕССЕ", de: "LÄUFT" })}`}
                </span>
              </div>
            );
          })()}
        </div>
      )}

      {(state.careerTimeline ?? []).length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <strong>📜 {pickLang(lang, { fr: "Timeline de Carrière", en: "Career Timeline", es: "Línea de Tiempo", pt: "Linha do Tempo", ru: "Хронология карьеры", de: "Karriere-Timeline" })}</strong>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6, maxHeight: 150, overflowY: "auto" }}>
            {(state.careerTimeline ?? []).map((ev, idx) => (
              <div key={idx} className="row" style={{ fontSize: 12, padding: "5px 8px" }}>
                <span>{ev.title}</span>
                <span className="muted" style={{ fontFamily: "var(--mono)" }}>{String(ev.month + 1).padStart(2, "0")}/{ev.year}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LOT HL — Mini-Carte Snapshot Carrière · Année */}
      {(() => {
        const snap = buildAnnualSeasonSnapshot(state);
        return (
          <div className="schedule-box" style={{ marginBottom: 14, minWidth: 0, overflowX: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
              <strong>📅 {pickLang(lang, { fr: `Carrière · ${snap.year}`, en: `Career · ${snap.year}`, es: `Carrera · ${snap.year}`, pt: `Carreira · ${snap.year}`, ru: `Карьера · ${snap.year}`, de: `Karriere · ${snap.year}` })}</strong>
              <span className="tag" style={{ fontFamily: "var(--mono)" }}>{snap.winratePct}% WR</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 12 }}>
              <span className="tag" style={{ fontFamily: "var(--mono)" }}>
                {pickLang(lang, { fr: "Matchs", en: "Matches", es: "Partidos", pt: "Jogos", ru: "Матчи", de: "Spiele" })}: {snap.matchesPlayed} ({snap.wins}W)
              </span>
              <span className="tag" style={{ fontFamily: "var(--mono)" }}>
                {pickLang(lang, { fr: "Rating", en: "Rating", es: "Rating", pt: "Rating", ru: "Рейтинг", de: "Rating" })}: {snap.avgRating.toFixed(2)}
              </span>
              <span className="tag" style={{ fontFamily: "var(--mono)" }}>
                {pickLang(lang, { fr: "Sal./Cap", en: "Sal./Cap", es: "Sal./Cap", pt: "Sal./Cap", ru: "ЗП/Кэп", de: "Geh./Cap" })}: {snap.capPct}%
              </span>
              <span className="tag tag-gold" style={{ fontFamily: "var(--mono)" }}>
                {pickLang(lang, { fr: "Trophées", en: "Trophies", es: "Trofeos", pt: "Troféus", ru: "Трофеи", de: "Trophäen" })}: {snap.majorsWon}M · {snap.sTierWins}S
              </span>
              <span
                className="tag"
                style={{ fontFamily: "var(--mono)" }}
                title={pickLang(lang, {
                  fr: "Basé sur les 24 derniers mouvements mercato enregistrés (hors trades IA↔IA).",
                  en: "Based on up to the last 24 recorded transfer moves (excluding AI↔AI swaps).",
                  es: "Basado en los últimos 24 movimientos registrados (sin IA↔IA).",
                  pt: "Baseado nos últimos 24 movimentos registrados (sem IA↔IA).",
                  ru: "По последним 24 записанным сделкам (без ИИ↔ИИ).",
                  de: "Basierend auf bis zu 24 erfassten Transfers (ohne KI↔KI)."
                })}
              >
                {pickLang(lang, { fr: `Moves ${snap.year}`, en: `Moves ${snap.year}`, es: `Mov. ${snap.year}`, pt: `Mov. ${snap.year}`, ru: `Сделки ${snap.year}`, de: `Deals ${snap.year}` })}: {snap.mercatoDealsThisYear}
              </span>
            </div>
          </div>
        );
      })()}

      {/* LOT GC — Parcours Économique & Ères */}
      {(() => {
        const econ = buildCareerEconomySummary(state);
        const badgeLabel =
          econ.styleBadge === "galactique"
            ? pickLang(lang, { fr: "Galactique", en: "Galactico", es: "Galáctico", pt: "Galáctico", ru: "Галактикос", de: "Galaktisch" })
            : econ.styleBadge === "econome"
              ? pickLang(lang, { fr: "Économe", en: "Frugal", es: "Económico", pt: "Econômico", ru: "Экономный", de: "Sparsam" })
              : econ.styleBadge === "mercenaire"
                ? pickLang(lang, { fr: "Mercenaire", en: "Mercenary", es: "Mercenario", pt: "Mercenário", ru: "Наёмник", de: "Söldner" })
                : pickLang(lang, { fr: "Équilibré", en: "Balanced", es: "Equilibrado", pt: "Equilibrado", ru: "Сбаланс.", de: "Ausgeglichen" });
        return (
          <div className="schedule-box" style={{ marginBottom: 14, minWidth: 0, overflowX: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
              <strong>💼 {pickLang(lang, { fr: "Parcours Économique & Ères", en: "Economic & Era Journey", es: "Recorrido Económico y Eras", pt: "Percurso Econômico e Eras", ru: "Экономика и Эры", de: "Wirtschafts- & Ära-Bilanz" })}</strong>
              <span className={`tag ${econ.styleBadge === "econome" ? "tag-ok" : econ.styleBadge === "galactique" ? "tag-gold" : ""}`}>💰 {badgeLabel}</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 12 }}>
              <span className="tag" style={{ fontFamily: "var(--mono)" }}>
                {pickLang(lang, { fr: "Salaire actuel", en: "Current salary", es: "Salario actual", pt: "Salário atual", ru: "Текущая ЗП", de: "Akt. Gehalt" })}: {formatMoney(econ.currentSalary, lang)}
              </span>
              {econ.careerPeakSalary > econ.currentSalary && (
                <span className="tag" style={{ fontFamily: "var(--mono)" }}>
                  {pickLang(lang, { fr: "Record salarial", en: "Peak salary", es: "Récord salarial", pt: "Recorde salarial", ru: "Пик ЗП", de: "Rekordgehalt" })}: {formatMoney(econ.careerPeakSalary, lang)}
                </span>
              )}
              {econ.biggestBuyoutPaid > 0 && (
                <span className="tag tag-gold" style={{ fontFamily: "var(--mono)" }}>
                  {pickLang(lang, { fr: "Plus gros buyout", en: "Biggest buyout", es: "Mayor buyout", pt: "Maior buyout", ru: "Макс. выкуп", de: "Größter Buyout" })}: {formatMoney(econ.biggestBuyoutPaid, lang)}
                </span>
              )}
              <span className="tag" style={{ fontFamily: "var(--mono)" }}>
                {pickLang(lang, { fr: "Moves mercato", en: "Market moves", es: "Movimientos", pt: "Movimentos", ru: "Сделки", de: "Transfers" })}: {econ.movesCount}
              </span>
              <span className={`tag ${econ.netMercatoBalance >= 0 ? "tag-ok" : "tag-ko"}`} style={{ fontFamily: "var(--mono)" }}>
                {pickLang(lang, { fr: "Balance", en: "Balance", es: "Balance", pt: "Balanço", ru: "Баланс", de: "Bilanz" })}: {econ.netMercatoBalance >= 0 ? `+${formatMoney(econ.netMercatoBalance, lang)}` : formatMoney(econ.netMercatoBalance, lang)}
              </span>
              {econ.totalOrgPrizeMoney > 0 && (
                <span className="tag tag-ok" style={{ fontFamily: "var(--mono)" }}>
                  {pickLang(lang, { fr: "Dotations org", en: "Org prizes", es: "Premios club", pt: "Prêmios org", ru: "Призовые клуба", de: "Vereins-Preisgeld" })}: +{formatMoney(econ.totalOrgPrizeMoney, lang)}
                </span>
              )}
              {econ.sellOnEarnedTotal > 0 && (
                <span className="tag tag-ok" style={{ fontFamily: "var(--mono)" }}>
                  {pickLang(lang, { fr: "Sell-on encaissés", en: "Sell-on earned", es: "Sell-on cobrado", pt: "Sell-on ganho", ru: "Доход sell-on", de: "Sell-on Erlös" })}: +{formatMoney(econ.sellOnEarnedTotal, lang)}
                </span>
              )}
              {econ.deadlineDealsCount > 0 && (
                <span className="tag tag-gold" style={{ fontFamily: "var(--mono)" }}>
                  {pickLang(lang, { fr: "Deals Deadline Day", en: "Deadline deals", es: "Deals Deadline", pt: "Deals Deadline", ru: "Сделки дедлайна", de: "Deadline-Deals" })}: {econ.deadlineDealsCount}
                </span>
              )}
              {econ.activeSellOnCount > 0 && (
                <span className="tag tag-gold" style={{ fontFamily: "var(--mono)" }}>
                  {pickLang(lang, { fr: "Clauses revente", en: "Sell-on clauses", es: "Cláusulas reventa", pt: "Cláusulas revenda", ru: "Клаузулы", de: "Weiterverkauf" })}: {econ.activeSellOnCount}
                </span>
              )}
              {econ.incomingSellOnCount > 0 && (
                <span className="tag tag-ok" style={{ fontFamily: "var(--mono)" }}>
                  {pickLang(lang, { fr: "Sell-on à encaisser", en: "Sell-on receivable", es: "Por cobrar", pt: "A receber", ru: "К получению", de: "Sell-on Guthaben" })}: {econ.incomingSellOnCount}
                </span>
              )}
              {econ.captainGoalsCompleted > 0 && (
                <span className={`tag ${econ.isExemplaryLeader ? "tag-gold" : ""}`} style={{ fontFamily: "var(--mono)" }}>
                  {econ.isExemplaryLeader ? "🎖️ " : "🎯 "}
                  {econ.isExemplaryLeader
                    ? pickLang(lang, { fr: "Leader Exemplaire (+10%)", en: "Exemplary Leader (+10%)", es: "Líder Ejemplar (+10%)", pt: "Líder Exemplar (+10%)", ru: "Лидер (+10%)", de: "Vorbild-Leader (+10%)" })
                    : pickLang(lang, { fr: "Obj. Capitaine", en: "Captain goals", es: "Obj. Capitán", pt: "Obj. Capitão", ru: "Цели кап.", de: "Kapitänsziele" })}: {econ.captainGoalsCompleted}
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* LOT HG / HK — Face-à-Face Comparateur JSON avec score & deltas */}
      {comparedJson && (() => {
        const myEcon = buildCareerEconomySummary(state);
        const safeElo = Number.isFinite(state.elo) ? Math.round(state.elo) : 0;
        const safeMajors = Number.isFinite(state.majorsWon) ? Math.round(state.majorsWon) : 0;
        const safeMyPeak = Math.round(myEcon.careerPeakSalary);
        const safeMyBuyout = Math.round(myEcon.biggestBuyoutPaid);
        const safeMyBal = Math.round(myEcon.netMercatoBalance);
        const eloDiff = safeElo - comparedJson.elo;
        const rDiff = Number((rating - comparedJson.rating).toFixed(2)) || 0;
        const mDiff = safeMajors - comparedJson.majorsWon;
        const pDiff = safeMyPeak - comparedJson.careerPeakSalary;
        const bDiff = safeMyBuyout - comparedJson.biggestBuyoutPaid;
        const balDiff = safeMyBal - comparedJson.netMercatoBalance;
        const gDiff = myEcon.captainGoalsCompleted - comparedJson.captainGoalsCompleted;
        const fmtIntDelta = (d: number) => `${d >= 0 ? "+" : ""}${d}`;
        const fmtMoneyDelta = (d: number) => `${d >= 0 ? "+" : ""}${formatMoney(d, lang)}`;
        const rows: Array<{ label: string; mine: string; other: string; diff: number; deltaStr: string }> = [
          { label: "Elo", mine: String(safeElo), other: String(comparedJson.elo), diff: eloDiff, deltaStr: fmtIntDelta(eloDiff) },
          { label: pickLang(lang, { fr: "Rating", en: "Rating", es: "Rating", pt: "Rating", ru: "Рейтинг", de: "Rating" }), mine: rating.toFixed(2), other: comparedJson.rating.toFixed(2), diff: rDiff, deltaStr: `${rDiff >= 0 ? "+" : ""}${rDiff.toFixed(2)}` },
          { label: "Majors", mine: String(safeMajors), other: String(comparedJson.majorsWon), diff: mDiff, deltaStr: fmtIntDelta(mDiff) },
          { label: pickLang(lang, { fr: "Pic Salaire", en: "Peak salary", es: "Récord sal.", pt: "Pico sal.", ru: "Пик ЗП", de: "Rekordgehalt" }), mine: formatMoney(safeMyPeak, lang), other: formatMoney(comparedJson.careerPeakSalary, lang), diff: pDiff, deltaStr: fmtMoneyDelta(pDiff) },
          { label: pickLang(lang, { fr: "Plus gros buyout", en: "Biggest buyout", es: "Mayor buyout", pt: "Maior buyout", ru: "Макс. выкуп", de: "Größter Buyout" }), mine: formatMoney(safeMyBuyout, lang), other: formatMoney(comparedJson.biggestBuyoutPaid, lang), diff: bDiff, deltaStr: fmtMoneyDelta(bDiff) },
          { label: pickLang(lang, { fr: "Balance Mercato", en: "Market balance", es: "Balance", pt: "Balanço", ru: "Баланс", de: "Bilanz" }), mine: formatMoney(safeMyBal, lang), other: formatMoney(comparedJson.netMercatoBalance, lang), diff: balDiff, deltaStr: fmtMoneyDelta(balDiff) },
          { label: pickLang(lang, { fr: "Obj. Capitaine", en: "Captain goals", es: "Obj. Capitán", pt: "Obj. Capitão", ru: "Цели кап.", de: "Kapitänsziele" }), mine: String(myEcon.captainGoalsCompleted), other: String(comparedJson.captainGoalsCompleted), diff: gDiff, deltaStr: fmtIntDelta(gDiff) }
        ];
        const myWins = rows.filter((r) => r.diff > 0).length;
        const otherWins = rows.filter((r) => r.diff < 0).length;
        const youLabel = pickLang(lang, { fr: "Toi", en: "You", es: "Tú", pt: "Você", ru: "Ты", de: "Du" });
        const copyVerdict = async () => {
          const text = buildCareerCompareVerdictText({
            playerName: state.name,
            rivalName: comparedJson.name,
            myWins,
            otherWins,
            eloDiff,
            ratingDiff: rDiff,
            majorsDiff: mDiff,
            lang
          });
          try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
              await navigator.clipboard.writeText(text);
              setRetiredMsg(pickLang(lang, {
                fr: "📋 Verdict copié (Discord / 𝕏) !",
                en: "📋 Verdict copied (Discord / 𝕏)!",
                es: "📋 Veredicto copiado (Discord / 𝕏)!",
                pt: "📋 Veredito copiado (Discord / 𝕏)!",
                ru: "📋 Вердикт скопирован (Discord / 𝕏)!",
                de: "📋 Vergleichs-Urteil kopiert (Discord / 𝕏)!"
              }));
              return;
            }
            throw new Error("Clipboard unavailable");
          } catch {
            setRetiredMsg(text);
          }
        };
        return (
          <div className="schedule-box" style={{ marginBottom: 14, borderLeftColor: "var(--accent)", minWidth: 0, overflowX: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
                <strong style={{ overflowWrap: "anywhere" }}>
                  ⚖️ {state.name} vs {comparedJson.name} ({comparedJson.team} · {comparedJson.year})
                </strong>
                <span className={`tag ${myWins > otherWins ? "tag-ok" : myWins < otherWins ? "tag-ko" : ""}`} style={{ fontFamily: "var(--mono)", overflowWrap: "anywhere", maxWidth: "100%" }}>
                  {youLabel} {myWins} – {otherWins} {comparedJson.name}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void copyVerdict()}
                >
                  📋 {pickLang(lang, { fr: "Copier Verdict", en: "Copy Verdict", es: "Copiar Veredicto", pt: "Copiar Veredito", ru: "Копировать", de: "Urteil kopieren" })}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setComparedJson(null)}
                  aria-label={pickLang(lang, { fr: "Fermer comparateur", en: "Close comparator", es: "Cerrar comparador", pt: "Fechar comparador", ru: "Закрыть сравнение", de: "Vergleich schließen" })}
                >
                  ✕
                </button>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12 }}>
              {rows.map((r) => (
                <div key={r.label} className="row" style={{ padding: "4px 8px", flexWrap: "wrap", gap: 6 }}>
                  <span className="muted">{r.label}</span>
                  <span style={{ fontFamily: "var(--mono)", display: "inline-flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                    <strong style={{ color: r.diff > 0 ? "var(--green)" : r.diff < 0 ? "var(--red)" : undefined }}>{r.mine}</strong>
                    <span className="muted">vs</span>
                    <strong>{r.other}</strong>
                    <span style={{ fontSize: 10.5, color: r.diff > 0 ? "var(--green)" : r.diff < 0 ? "var(--red)" : "var(--muted)" }}>({r.deltaStr})</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* LOT DR — Year-by-Year Career Timeline */}
      {(() => {
        const timelineRows = buildCareerTimelineEntries(state);
        if (timelineRows.length === 0) return null;
        const filteredTimeline = filterCareerTimeline(timelineRows, timelineFilter, timelineQuery);
        const tPills: Array<{ id: TimelineFilterId; label: string }> = [
          { id: "all", label: pickLang(lang, { fr: "Tout", en: "All", es: "Todo", pt: "Tudo", ru: "Все", de: "Alle" }) },
          { id: "titles", label: pickLang(lang, { fr: "Titres", en: "Titles", es: "Títulos", pt: "Títulos", ru: "Титулы", de: "Titel" }) },
          { id: "transfers", label: pickLang(lang, { fr: "Transferts", en: "Transfers", es: "Fichajes", pt: "Transferências", ru: "Трансферы", de: "Transfers" }) }
        ];
        return (
          <div className="schedule-box" style={{ marginBottom: 14, minWidth: 0, overflowX: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Calendar size={14} aria-hidden="true" />
                {pickLang(lang, {
                  fr: "Frise Chronologique de Carrière",
                  en: "Career Timeline",
                  es: "Línea Temporal de Carrera",
                  pt: "Linha do Tempo da Carreira",
                  ru: "Хронология карьеры",
                  de: "Karriere-Zeitachse"
                })}{" "}
                <span className="muted" style={{ fontSize: 11, fontWeight: 400 }}>
                  ({filteredTimeline.length}/{timelineRows.length})
                </span>
              </strong>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", maxWidth: "100%" }}>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }} role="group" aria-label={pickLang(lang, {
                  fr: "Filtrer la frise chronologique",
                  en: "Filter career timeline",
                  es: "Filtrar línea temporal",
                  pt: "Filtrar linha do tempo",
                  ru: "Фильтр хронологии",
                  de: "Zeitachse filtern"
                })}>
                  {tPills.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`btn btn-sm ${timelineFilter === p.id ? "btn-primary" : ""}`}
                      style={{ fontSize: 10.5, padding: "2px 8px" }}
                      aria-pressed={timelineFilter === p.id}
                      onClick={() => setTimelineFilter(p.id)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <input
                  className="input"
                  style={{ width: 150, maxWidth: "100%", boxSizing: "border-box", padding: "3px 8px" }}
                  value={timelineQuery}
                  onChange={(e) => setTimelineQuery(e.target.value)}
                  aria-label={pickLang(lang, {
                    fr: "Rechercher une équipe ou année",
                    en: "Search team or year",
                    es: "Buscar equipo o año",
                    pt: "Buscar time ou ano",
                    ru: "Поиск команды или года",
                    de: "Team oder Jahr suchen"
                  })}
                  placeholder={pickLang(lang, {
                    fr: "Équipe / année...",
                    en: "Team / year...",
                    es: "Equipo / año...",
                    pt: "Time / ano...",
                    ru: "Команда / год...",
                    de: "Team / Jahr..."
                  })}
                />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {filteredTimeline.length === 0 ? (
                <div className="muted" style={{ fontSize: 11.5 }}>
                  {pickLang(lang, {
                    fr: "Aucune saison ne correspond à ce filtre.",
                    en: "No seasons match this filter.",
                    es: "Ninguna temporada coincide con este filtro.",
                    pt: "Nenhuma temporada corresponde a este filtro.",
                    ru: "Нет сезонов по этому фильтру.",
                    de: "Keine Saisons für diesen Filter."
                  })}
                </div>
              ) : filteredTimeline.map((row) => (
                <div
                  key={row.year}
                  className="row"
                  style={{
                    fontSize: 11.5,
                    padding: "6px 8px",
                    flexWrap: "wrap",
                    alignItems: "flex-start",
                    gap: 6
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
                    <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>{row.year}</span>
                    <strong style={{ wordBreak: "break-word" }}>
                      {row.team === "Agent Libre"
                        ? pickLang(lang, { fr: "Agent Libre", en: "Free Agent", es: "Agente Libre", pt: "Agente Livre", ru: "Свободный агент", de: "Free Agent" })
                        : row.team}
                    </strong>
                    <span className="muted">{row.role}</span>
                    <span className="tag tag-ok" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>{row.rating.toFixed(2)} R</span>
                  </div>
                  {(row.titles.length > 0 || row.milestones.length > 0) && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, minWidth: 0 }}>
                      {row.titles.map((t, idx) => (
                        <span key={`t-${row.year}-${idx}`} className="tag tag-gold" style={{ fontSize: 10 }}>
                          🏆 {t}
                        </span>
                      ))}
                      {row.milestones.map((ms, idx) => (
                        <span key={`m-${row.year}-${idx}`} className="tag" style={{ fontSize: 10 }}>
                          {ms}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* LOT AN — Comparateur de Carrière Ami & Badge Realism+ */}
      <div className="schedule-box" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
          <strong>⚖️ {pickLang(lang, { fr: "Comparateur de Carrière (Code Ami)", en: "Friend Career Comparator", es: "Comparador de Carrera", pt: "Comparador de Carreira", ru: "Сравнение карьер", de: "Karriere-Vergleich" })}</strong>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {state.difficulty === "hard" && <span className="tag tag-gold">🔥 Realism+</span>}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                const code = buildCareerCompareCode(state);
                setCompareInput(code);
                try { void navigator.clipboard.writeText(code); } catch { /* ignore */ }
              }}
            >
              📋 {pickLang(lang, { fr: "Copier mon Code", en: "Copy My Code", es: "Copiar mi Código", pt: "Copiar meu Código", ru: "Копировать код", de: "Code kopieren" })}
            </button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 160, maxWidth: "100%", boxSizing: "border-box" }}
            placeholder={pickLang(lang, { fr: "Colle le Code JSON d'un ami pour comparer...", en: "Paste a friend's JSON compare code...", es: "Pega el código JSON...", pt: "Cola o código JSON...", ru: "Вставь JSON код друга...", de: "Freundes-Code einfügen..." })}
            value={compareInput}
            onChange={(e) => setCompareInput(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setFriendSnap(parseCareerCompareCode(compareInput))}
          >
            {pickLang(lang, { fr: "Comparer", en: "Compare", es: "Comparar", pt: "Comparar", ru: "Сравнить", de: "Vergleichen" })}
          </button>
        </div>
        {friendSnap && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, marginTop: 8, fontSize: 12 }}>
            <div className="row"><strong>{state.name} {state.difficulty === "hard" ? "🔥" : ""}</strong><span>{state.elo} Elo • {rating.toFixed(2)} R • {state.majorsWon}M</span></div>
            <div className="row"><strong>{friendSnap.name} {friendSnap.difficulty === "hard" ? "🔥 Realism+" : ""}</strong><span>{friendSnap.elo} Elo • {friendSnap.rating.toFixed(2)} R • {friendSnap.majors}M</span></div>
          </div>
        )}
      </div>

      {/* LOT BB — Vitrine des Trophées & Badge Intégrité */}
      <div className="schedule-box" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
          <strong>🏆 {pickLang(lang, { fr: "Vitrine des Trophées", en: "Trophy Cabinet", es: "Vitrina de Trofeos", pt: "Vitrina de Troféus", ru: "Витрина трофеев", de: "Trophäenvitrine" })}</strong>
          {(() => {
            const integ = getIntegrityBadge(state, lang);
            return <span className={`tag tag-${integ.tone}`}>🛡️ {integ.label}</span>;
          })()}
        </div>
        {(() => {
          const cab = buildTrophyCabinetSummary(state);
          const eraCmp = getEraLegendsComparison(state);
          const h2h = getRoleHeadToHeadComparison(state, lang);
          const mvpMedals = state.namedMvpMedals ?? [];
          const pins = state.genuinePins ?? [];
          const highlights = state.careerHighlights ?? [];
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12 }}>
                <span className="tag tag-gold">🏆 {cab.majors} Majors</span>
                {cab.grandSlamWins > 0 && <span className="tag tag-gold">💎 {cab.grandSlamWins} Grand Slam ($1M)</span>}
                <span className="tag">🥇 {cab.sTier} S-Tier</span>
                <span className="tag">⭐ {cab.mvps} MVPs</span>
                <span className="tag">🧠 {cab.coachAwards} Coach Awards</span>
                <span className="tag">🪙 {cab.pickemCoins} Pick&apos;Em Coins</span>
                {(state.standInChampionCount ?? 0) > 0 && (
                  <span className="tag tag-gold">🦸 Stand-in Champion ×{state.standInChampionCount}</span>
                )}
                {(state.seasonDerbyWins ?? 0) > 0 && (
                  <span className="tag">
                    ⚔️ {pickLang(lang, { fr: "Derbies", en: "Derbies", es: "Derbis", pt: "Clássicos", ru: "Дерби", de: "Derbys" })} : {state.seasonDerbyWins}
                  </span>
                )}
                {state.franchiseTeam && <span className="tag tag-ok">🛡️ Franchise: {state.franchiseTeam}</span>}
                <span className={`tag ${eraCmp.beatsTop1 ? "tag-ok" : ""}`}>⚔️ vs {eraCmp.top1Name}: {eraCmp.playerRating.toFixed(2)} / {eraCmp.top1Rating.toFixed(2)} R</span>
              </div>
              <div className="row" style={{ fontSize: 12, padding: "6px 10px", flexWrap: "wrap", gap: 6 }}>
                <strong>
                  ⚔️{" "}
                  {pickLang(lang, {
                    fr: "Duel de Poste",
                    en: "Role Head-to-Head",
                    es: "Duelo de Rol",
                    pt: "Duelo de Função",
                    ru: "Дуэль ролей",
                    de: "Rollen-Duell"
                  })}{" "}
                  ({h2h.role})
                </strong>
                <span>
                  <span className={`tag ${h2h.beatsLegend ? "tag-ok" : ""}`} style={{ marginRight: 6 }}>
                    {h2h.playerRating} R • {h2h.playerKd} K/D • {h2h.playerMajors} Majors
                  </span>
                  vs{" "}
                  <strong>
                    {h2h.legendFlag} {h2h.legendName} ({h2h.legendRating} R, {h2h.legendKd} K/D, {h2h.legendMajors ?? 0} Majors)
                  </strong>
                </span>
              </div>
              {pins.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", fontSize: 11.5 }}>
                  <strong>
                    📌{" "}
                    {pickLang(lang, {
                      fr: "Pins Valve :",
                      en: "Valve Pins:",
                      es: "Pines de Valve:",
                      pt: "Pins Valve:",
                      ru: "Значки Valve:",
                      de: "Valve-Pins:"
                    })}
                  </strong>
                  {pins.map((pin) => (
                    <span key={pin.id} className={`tag ${pin.rarity === "gold" ? "tag-gold" : ""}`}>
                      {pin.icon} {pin.name}
                    </span>
                  ))}
                </div>
              )}
              {highlights.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11.5 }}>
                  <strong>
                    🎬{" "}
                    {pickLang(lang, {
                      fr: "Top Highlights",
                      en: "Top Highlights",
                      es: "Mejores Jugadas",
                      pt: "Melhores Lances",
                      ru: "Лучшие хайлайты",
                      de: "Top-Highlights"
                    })}
                  </strong>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {highlights.map((hl, idx) => (
                      <span key={`${hl.year}-${hl.label}-${idx}`} className="tag tag-gold">
                        {hl.label} ({hl.year}{hl.map ? ` • ${hl.map}` : ""}) • {hl.rating.toFixed(2)} R
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {mvpMedals.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 11 }}>
                  {mvpMedals.slice(0, 8).map((m) => (
                    <span key={`${m.year}-${m.eventName}`} className="tag tag-gold">
                      ⭐ MVP {m.eventName} ({m.year}) • {m.rating.toFixed(2)} R
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* LOT BV — Records Personnels & LOT BT — Prestige Perks */}
      <div className="schedule-box" style={{ marginBottom: 14 }}>
        <strong style={{ display: "block", marginBottom: 6 }}>📊 {pickLang(lang, { fr: "Records Personnels & Perks Prestige", en: "Personal Records & Prestige Perks", es: "Récords y Perks", pt: "Recordes e Perks", ru: "Личные рекорды и Перки", de: "Rekorde & Prestige-Perks" })}</strong>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8, fontSize: 12 }}>
          <span className="tag">🎯 Best Rating: {(state.careerRecords?.bestMatchRating ?? 0).toFixed(2)}</span>
          <span className="tag">🔥 Best Streak: {state.careerRecords?.bestWinStreak ?? 0}</span>
          <span className="tag">💰 Biggest Prize: {formatMoney(state.careerRecords?.biggestPrize ?? 0, lang)}</span>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {PRESTIGE_PERKS.map((pk) => {
            const has = unlockedPerks.includes(pk.id);
            return (
              <button
                key={pk.id}
                type="button"
                className={`btn btn-sm ${has ? "btn-primary" : ""}`}
                disabled={has}
                onClick={() => {
                  const res = unlockPrestigePerk(pk.id);
                  setUnlockedPerks(res.perks);
                  setPrestige(loadPrestige());
                  setRetiredMsg(res.msg);
                }}
                title={pk.desc}
              >
                {has ? `✓ ${pk.name}` : `✨ ${pk.name} (${pk.cost}✨)`}
              </button>
            );
          })}
        </div>
      </div>

      {/* LOT AP — Défis Communautaires Hebdomadaires */}
      <div className="schedule-box" style={{ marginBottom: 14 }}>
        <strong style={{ display: "block", marginBottom: 6 }}>🌍 {pickLang(lang, { fr: "Défis Communautaires (Bounties)", en: "Community Bounties", es: "Desafíos Comunitarios", pt: "Desafios Comunitários", ru: "Задания сообщества", de: "Community-Bounties" })}</strong>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {COMMUNITY_BOUNTIES.map((b) => {
            const cur = b.getCurrent(state);
            const claimed = (state.claimedBounties ?? []).includes(b.id);
            const ready = cur >= b.target && !claimed;
            return (
              <div key={b.id} className="row" style={{ fontSize: 12 }}>
                <span>{b.title} ({Math.min(cur, b.target)}/{b.target})</span>
                <button
                  type="button"
                  className={`btn btn-sm ${ready ? "btn-primary" : ""}`}
                  disabled={!ready || !onUpdate}
                  onClick={() => {
                    if (!onUpdate) return;
                    const res = claimCommunityBounty(state, b.id);
                    if (res.ok) onUpdate(res.next, res.msg);
                  }}
                >
                  {claimed ? "✓" : `+$${b.rewardCash} / +${b.rewardFans} fans`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Succès & Badges de Compte */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <strong>🏅 {pickLang(lang, { fr: "Succès & Badges de Compte", en: "Account Badges & Achievements", es: "Logros de Cuenta", pt: "Conquistas da Conta", ru: "Достижения аккаунта", de: "Account-Erfolge" })} ({unlockedBadges.length}/{ACHIEVEMENT_DEFS.length})</strong>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 8 }}>
          {ACHIEVEMENT_DEFS.map((ach) => {
            const ok = unlockedBadges.includes(ach.id);
            return (
              <div key={ach.id} className="schedule-box" style={{ marginBottom: 0, opacity: ok ? 1 : 0.48, borderLeftColor: ok ? "var(--gold)" : "var(--border)" }}>
                <div style={{ fontWeight: 700, fontSize: 12.5 }}>{ach.icon} {getAchievementTitle(ach, lang)}</div>
                <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>{getAchievementDesc(ach, lang)}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button className={`btn btn-sm ${subtab === "global" ? "btn-primary" : ""}`} onClick={() => setSubtab("global")}>
            🌍 {pickLang(lang, { fr: "Top 100 Mondial", en: "Global Top 100", es: "Top 100 Mundial", pt: "Top 100 Mundial", ru: "Мировой Топ-100", de: "Globale Top 100" })}
          </button>
          <button className={`btn btn-sm ${subtab === "local" ? "btn-primary" : ""}`} onClick={() => setSubtab("local")}>
            💻 {pickLang(lang, { fr: "Mes carrières locales", en: "Local Careers", es: "Carreras locales", pt: "Carreiras locais", ru: "Локальные карьеры", de: "Lokale Karrieren" })} ({localRows.length})
          </button>
          <button className={`btn btn-sm ${subtab === "shame" ? "btn-primary" : ""}`} onClick={() => setSubtab("shame")}>
            ☠️ {pickLang(lang, { fr: "Mur de la Honte", en: "Wall of Shame", es: "Muro de la Vergüenza", pt: "Mural da Vergonha", ru: "Стена позора", de: "Mauer der Schande" })} ({shameEntries.length})
          </button>
        </div>
        {subtab !== "shame" && (
          <select
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as HofSort)}
            aria-label={pickLang(lang, {
              fr: "Trier le classement",
              en: "Sort leaderboard",
              es: "Ordenar clasificación",
              pt: "Ordenar classificação",
              ru: "Сортировка таблицы",
              de: "Rangliste sortieren"
            })}
          >
            <option value="score">{pickLang(lang, { fr: "Tri : Legacy Score", en: "Sort: Legacy Score", es: "Orden: Legacy Score", pt: "Ordem: Legacy Score", ru: "Сорт.: Legacy Score", de: "Sort.: Legacy Score" })}</option>
            <option value="majors">{pickLang(lang, { fr: "Tri : Majors", en: "Sort: Majors", es: "Orden: Majors", pt: "Ordem: Majors", ru: "Сорт.: Мейджоры", de: "Sort.: Majors" })}</option>
            <option value="rating">{pickLang(lang, { fr: "Tri : Rating", en: "Sort: Rating", es: "Orden: Rating", pt: "Ordem: Rating", ru: "Сорт.: Рейтинг", de: "Sort.: Rating" })}</option>
            <option value="fans">{pickLang(lang, { fr: "Tri : Fans", en: "Sort: Fans", es: "Orden: Fans", pt: "Ordem: Fãs", ru: "Сорт.: Фанаты", de: "Sort.: Fans" })}</option>
          </select>
        )}
      </div>

      {subtab === "global" && (
        <div>
          <strong style={{ display: "block", marginBottom: 8 }}>{pickLang(lang, { fr: "🌍 Top 100 Mondial (en direct)", en: "🌍 Global Top 100 (Live)", es: "🌍 Top 100 Mundial (en vivo)", pt: "🌍 Top 100 Mundial (ao vivo)", ru: "🌍 Мировой Топ-100 (онлайн)", de: "🌍 Globale Top 100 (Live)" })}</strong>
          {loading ? (
            <div className="muted">{pickLang(lang, { fr: "Chargement...", en: "Loading...", es: "Cargando...", pt: "Carregando...", ru: "Загрузка...", de: "Lädt..." })}</div>
          ) : (
            <div className="log-list">
              {sortedGlobal.length === 0 ? (
                <div className="muted">{pickLang(lang, { fr: "Aucun score en ligne disponible.", en: "No online scores yet.", es: "Aún no hay puntuaciones en línea.", pt: "Nenhuma pontuação online ainda.", ru: "Онлайн-результатов пока нет.", de: "Noch keine Online-Scores." })}</div>
              ) : sortedGlobal.map((r, i) => (
                <div key={`${r.name}_${i}`} className="row">
                  <span>
                    <strong>#{i + 1}</strong> <strong>{r.name}</strong>
                    {r.account_username ? <span className="muted" style={{ fontSize: 11.5 }}> • @{r.account_username}</span> : null}
                  </span>
                  <span className="tag tag-gold">{r.legacy_score} pts • {r.majors}M • {Number(r.rating).toFixed(2)} R</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subtab === "local" && (
        <div>
          <strong style={{ display: "block", marginBottom: 8 }}>
            💻{" "}
            {pickLang(lang, {
              fr: "Mes carrières locales",
              en: "Local Careers",
              es: "Carreras locales",
              pt: "Carreiras locais",
              ru: "Локальные карьеры",
              de: "Lokale Karrieren"
            })}
          </strong>
          <div className="log-list">
            {sortedLocal.length === 0 ? (
              <div className="muted">
                {pickLang(lang, {
                  fr: `Aucune carrière locale enregistrée. Clique sur « Prendre ma retraite » pour archiver ${state.name} (${legacyScore} pts).`,
                  en: `No local careers saved yet. Click "Retire" to archive ${state.name} (${legacyScore} pts).`,
                  es: `Aún no hay carreras locales. Pulsa «Retirarme» para archivar a ${state.name} (${legacyScore} pts).`,
                  pt: `Nenhuma carreira local salva. Clique em «Aposentar» para arquivar ${state.name} (${legacyScore} pts).`,
                  ru: `Локальных карьер пока нет. Нажми «Завершить карьеру», чтобы сохранить ${state.name} (${legacyScore} очк.).`,
                  de: `Noch keine lokalen Karrieren gespeichert. Klicke auf „In Rente gehen“, um ${state.name} (${legacyScore} Pkt.) zu archivieren.`
                })}
              </div>
            ) : sortedLocal.map((r, i) => (
              <div key={r.id} className="row">
                <span>
                  <strong>#{i + 1}</strong> <strong>{r.name}</strong>{" "}
                  <span className="muted" style={{ fontSize: 11.5 }}>
                    • {r.accountUsername ? `@${r.accountUsername}` : `@${pickLang(lang, { fr: "Invité", en: "Guest", es: "Invitado", pt: "Convidado", ru: "Гость", de: "Gast" })}`}
                  </span>{" "}
                  <span className="muted">({r.year} • {r.retiredAt})</span>
                </span>
                <span className="tag tag-gold">
                  {r.legacy_score} pts • {r.majors}M • {Number(r.rating).toFixed(2)} R • +{r.prestigeAwarded} ✨
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {subtab === "shame" && (
        <div>
          <strong style={{ display: "block", marginBottom: 8 }}>
            ☠️{" "}
            {pickLang(lang, {
              fr: "Mur de la Honte",
              en: "Wall of Shame",
              es: "Muro de la Vergüenza",
              pt: "Mural da Vergonha",
              ru: "Стена позора",
              de: "Mauer der Schande"
            })}
          </strong>
          <div className="log-list">
            {shameEntries.length === 0 ? (
              <div className="muted">
                {pickLang(lang, {
                  fr: "Aucune entrée bannie ou à forte suspicion détectée. Carrière propre !",
                  en: "No banned or high-suspicion entries detected. Clean career!",
                  es: "Sin entradas baneadas ni alta sospecha. ¡Carrera limpia!",
                  pt: "Nenhuma entrada banida ou suspeita. Carreira limpa!",
                  ru: "Банов и сильных подозрений нет. Чистая карьера!",
                  de: "Keine gesperrten oder verdächtigen Einträge. Saubere Karriere!"
                })}
              </div>
            ) : shameEntries.map((entry) => (
              <div key={entry.id} className="row">
                <span>
                  <strong>{entry.name}</strong>{" "}
                  <span className="muted" style={{ fontSize: 11.5 }}>• {entry.accountTag}</span>{" "}
                  — <span className="muted">{entry.reason}</span>
                </span>
                <span className="tag tag-ko">{entry.badge} • {entry.suspicion}% AC</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {showSeasonModal && (
        <LazyErrorBoundary lang={lang}>
          <Suspense fallback={null}>
            <SeasonSummaryModal state={state} lang={lang} onClose={() => setShowSeasonModal(false)} />
          </Suspense>
        </LazyErrorBoundary>
      )}
    </div>
  );
}
