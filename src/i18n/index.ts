import type { LangCode, TabId } from "../types/game";

const I18N_KEY = "cs2_life_sim_lang";

export interface Translations {
  startBtn: string;
  subtitle: string;
  nextMonth: string;
  spendApFirst: string;
  workFirst: string;
  months: readonly string[];
  tabs: Record<TabId, string>;
  patchNotes: string;
}

const DICT: Record<LangCode, Translations> = {
  fr: {
    startBtn: "Lancer la carrière",
    subtitle: "Architecture React + TypeScript v0.0.1 — 0 wrapper legacy, 100 % typé, sauvegardes V19 compatibles.",
    nextMonth: "⏭ Mois suivant (6 AP)",
    spendApFirst: "Dépense tes AP restants",
    workFirst: "🌅 Fais 1 travail le matin",
    months: ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."],
    tabs: {
      play: "Accueil", faceit: "FACEIT", esea: "ESEA", comps: "LAN / Cups", academy: "Académies",
      contracts: "Contrats", seek: "Seek Team", proteam: "Team Pro", structure: "Structure", hltv: "HLTV",
      youtube: "YT / Twitch", social: "X / Pulse", relations: "Relations", shop: "Setup PC", cases: "Caisses", dark: "Marché Noir", hof: "HoF"
    },
    patchNotes: "Patch Notes"
  },
  en: {
    startBtn: "Start Career",
    subtitle: "React + TypeScript v0.0.1 architecture — zero legacy wrappers, fully typed, V19 saves compatible.",
    nextMonth: "⏭ Next Month (6 AP)",
    spendApFirst: "Spend remaining AP",
    workFirst: "🌅 Do 1 morning job",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    tabs: {
      play: "Home", faceit: "FACEIT", esea: "ESEA", comps: "LAN / Cups", academy: "Academies",
      contracts: "Contracts", seek: "Seek Team", proteam: "Pro Team", structure: "Structure", hltv: "HLTV",
      youtube: "YT / Twitch", social: "X / Pulse", relations: "Contacts", shop: "PC Setup", cases: "Cases", dark: "Black Market", hof: "HoF"
    },
    patchNotes: "Patch Notes"
  },
  es: {
    startBtn: "Iniciar carrera",
    subtitle: "Arquitectura React + TypeScript v0.0.1 — compatible con partidas V19.",
    nextMonth: "⏭ Mes siguiente (6 AP)",
    spendApFirst: "Gasta tus AP restantes",
    workFirst: "🌅 Haz 1 trabajo matinal",
    months: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
    tabs: {
      play: "Inicio", faceit: "FACEIT", esea: "ESEA", comps: "LAN / Copas", academy: "Academias",
      contracts: "Contratos", seek: "Seek Team", proteam: "Equipo Pro", structure: "Estructura", hltv: "HLTV",
      youtube: "YT / Twitch", social: "X / Pulse", relations: "Contactos", shop: "PC Setup", cases: "Cajas", dark: "Mercado Negro", hof: "HoF"
    },
    patchNotes: "Notas"
  },
  pt: {
    startBtn: "Iniciar carreira",
    subtitle: "Arquitetura React + TypeScript v0.0.1 — compatível com saves V19.",
    nextMonth: "⏭ Próximo mês (6 AP)",
    spendApFirst: "Gaste seus AP restantes",
    workFirst: "🌅 Faça 1 trabalho matinal",
    months: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
    tabs: {
      play: "Início", faceit: "FACEIT", esea: "ESEA", comps: "LAN / Copas", academy: "Academias",
      contracts: "Contratos", seek: "Seek Team", proteam: "Time Pro", structure: "Estrutura", hltv: "HLTV",
      youtube: "YT / Twitch", social: "X / Pulse", relations: "Contatos", shop: "PC Setup", cases: "Caixas", dark: "Mercado Negro", hof: "HoF"
    },
    patchNotes: "Patch Notes"
  },
  ru: {
    startBtn: "Начать карьеру",
    subtitle: "Архитектура React + TypeScript v0.0.1 — совместимость с сохранениями V19.",
    nextMonth: "⏭ След. месяц (6 AP)",
    spendApFirst: "Потрать оставшиеся AP",
    workFirst: "🌅 Сделай 1 работу утром",
    months: ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"],
    tabs: {
      play: "Главная", faceit: "FACEIT", esea: "ESEA", comps: "LAN / Турниры", academy: "Академии",
      contracts: "Контракты", seek: "Seek Team", proteam: "Про-команда", structure: "Структура", hltv: "HLTV",
      youtube: "YT / Twitch", social: "X / Pulse", relations: "Контакты", shop: "ПК", cases: "Кейсы", dark: "Тёмный рынок", hof: "HoF"
    },
    patchNotes: "Обновления"
  }
};

export function detectSystemLang(): LangCode {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get("lang") ?? "").slice(0, 2).toLowerCase() as LangCode;
    if (DICT[urlLang]) return urlLang;
    for (const raw of [...(navigator.languages ?? []), navigator.language ?? ""]) {
      const code = raw.slice(0, 2).toLowerCase();
      if (code === "uk" || code === "be") return "ru";
      if (code in DICT) return code as LangCode;
    }
  } catch { /* ignore */ }
  return "en";
}

export function getInitialLang(): LangCode {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get("lang") ?? "").slice(0, 2).toLowerCase() as LangCode;
    if (DICT[urlLang]) {
      persistLang(urlLang);
      return urlLang;
    }
    const saved = localStorage.getItem(I18N_KEY) as LangCode | null;
    if (saved && DICT[saved]) return saved;
  } catch { /* ignore */ }
  return detectSystemLang();
}

export function persistLang(code: LangCode): void {
  try { localStorage.setItem(I18N_KEY, code); } catch { /* ignore */ }
}

export function getTranslations(code: LangCode): Translations {
  return DICT[code] ?? DICT.en;
}
