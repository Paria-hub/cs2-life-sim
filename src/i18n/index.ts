import type { LangCode, TabId } from "../types/game";
export type { LangCode };

const I18N_KEY = "cs2_life_sim_lang";

export interface Translations {
  startBtn: string;
  subtitle: string;
  nextMonth: string;
  spendApFirst: string;
  workFirst: string;
  months: readonly string[];
  tabs: Record<TabId, string>;
  groups: { career: string; compete: string; scene: string; media: string };
  home: {
    dailySchedule: string;
    morning: string;
    afternoon: string;
    evening: string;
    quickActions: string;
    attributesLog: string;
    expenses: string;
    done: string;
    required: string;
    nap: string;
    workout: string;
    demos: string;
    startFaceit: string;
    matches: string;
    yearsOld: string;
    loyalty: string;
    friends: string;
    caffeine: string;
    povPost: string;
    povPosted: string;
    aim: string;
    sense: string;
    mental: string;
    clutch: string;
    energy: string;
    health: string;
    form: string;
    rep: string;
  };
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
    groups: { career: "CARRIÈRE", compete: "COMPÉTITION", scene: "SCÈNE", media: "MÉDIA & MATOS" },
    home: {
      dailySchedule: "Planning quotidien", morning: "01. Matinée — Repos & Travail", afternoon: "02. Après-midi — Entraînement",
      evening: "03. Soirée — Compétition & Stream", quickActions: "Actions rapides & Skip", attributesLog: "Attributs & Journal",
      expenses: "Charges", done: "Validé", required: "Requis", nap: "Sieste", workout: "Sport", demos: "Démos & Map Pool",
      startFaceit: "Lancer Match FACEIT (-1 AP)", matches: "matchs", yearsOld: "ans", loyalty: "Loyauté",
      friends: "Amis FACEIT/ESEA", caffeine: "Caféine", povPost: "Poster POV / Handcam (-1 AP)", povPosted: "✓ POV postée (ce mois)",
      aim: "Aim / Précision", sense: "Game Sense", mental: "Mental", clutch: "Clutch", energy: "Énergie", health: "Santé", form: "Forme", rep: "Réputation"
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
    groups: { career: "CAREER", compete: "COMPETE", scene: "SCENE", media: "MEDIA & GEAR" },
    home: {
      dailySchedule: "Daily Schedule", morning: "01. Morning — Rest & Work", afternoon: "02. Afternoon — Training",
      evening: "03. Evening — Compete & Stream", quickActions: "Quick Actions & Skip", attributesLog: "Attributes & Log",
      expenses: "Expenses", done: "Done", required: "Required", nap: "Nap", workout: "Workout", demos: "Demos & Map Pool",
      startFaceit: "Start FACEIT Match (-1 AP)", matches: "matches", yearsOld: "y/o", loyalty: "Loyalty",
      friends: "FACEIT/ESEA Friends", caffeine: "Caffeine", povPost: "Post POV / Handcam (-1 AP)", povPosted: "✓ POV posted (this month)",
      aim: "Aim / Accuracy", sense: "Game Sense", mental: "Mental", clutch: "Clutch", energy: "Energy", health: "Health", form: "Form", rep: "Reputation"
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
    groups: { career: "CARRERA", compete: "COMPETICIÓN", scene: "ESCENA", media: "MEDIA Y EQUIPO" },
    home: {
      dailySchedule: "Agenda diaria", morning: "01. Mañana — Descanso y Trabajo", afternoon: "02. Tarde — Entrenamiento",
      evening: "03. Noche — Competición y Stream", quickActions: "Acciones rápidas y Skip", attributesLog: "Atributos y Registro",
      expenses: "Gastos", done: "Hecho", required: "Requerido", nap: "Siesta", workout: "Deporte", demos: "Demos y Map Pool",
      startFaceit: "Jugar FACEIT (-1 AP)", matches: "partidos", yearsOld: "años", loyalty: "Lealtad",
      friends: "Amigos FACEIT/ESEA", caffeine: "Cafeína", povPost: "Subir POV / Handcam (-1 AP)", povPosted: "✓ POV subida (este mes)",
      aim: "Puntería / Aim", sense: "Game Sense", mental: "Mental", clutch: "Clutch", energy: "Energía", health: "Salud", form: "Forma", rep: "Reputación"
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
    groups: { career: "CARREIRA", compete: "COMPETIÇÃO", scene: "CENÁRIO", media: "MÍDIA E GEAR" },
    home: {
      dailySchedule: "Agenda diária", morning: "01. Manhã — Descanso e Trabalho", afternoon: "02. Tarde — Treino",
      evening: "03. Noite — Competição e Stream", quickActions: "Ações rápidas e Skip", attributesLog: "Atributos e Diário",
      expenses: "Custos", done: "Feito", required: "Obrigatório", nap: "Cochilo", workout: "Treino físico", demos: "Demos e Map Pool",
      startFaceit: "Jogar FACEIT (-1 AP)", matches: "partidas", yearsOld: "anos", loyalty: "Lealdade",
      friends: "Amigos FACEIT/ESEA", caffeine: "Cafeína", povPost: "Postar POV / Handcam (-1 AP)", povPosted: "✓ POV postada (este mês)",
      aim: "Mira / Aim", sense: "Game Sense", mental: "Mental", clutch: "Clutch", energy: "Energia", health: "Saúde", form: "Forma", rep: "Reputação"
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
    groups: { career: "КАРЬЕРА", compete: "ТУРНИРЫ", scene: "СЦЕНА", media: "МЕДИА И ПК" },
    home: {
      dailySchedule: "Расписание дня", morning: "01. Утро — Отдых и Работа", afternoon: "02. День — Тренировки",
      evening: "03. Вечер — Матчи и Стрим", quickActions: "Быстрые действия", attributesLog: "Атрибуты и Журнал",
      expenses: "Расходы", done: "Готово", required: "Нужно", nap: "Сон", workout: "Спорт", demos: "Демки и Карты",
      startFaceit: "Матч FACEIT (-1 AP)", matches: "матчей", yearsOld: "лет", loyalty: "Лояльность",
      friends: "Друзья FACEIT/ESEA", caffeine: "Кофеин", povPost: "Выложить POV / Handcam (-1 AP)", povPosted: "✓ POV выложена",
      aim: "Аим / Точность", sense: "Игровое чутьё", mental: "Ментал", clutch: "Клатч", energy: "Энергия", health: "Здоровье", form: "Форма", rep: "Репутация"
    },
    patchNotes: "Обновления"
  },
  de: {
    startBtn: "Karriere starten",
    subtitle: "React + TypeScript v0.0.1 — strikt typisiert, V19-Spielstände kompatibel.",
    nextMonth: "⏭ Nächster Monat (6 AP)",
    spendApFirst: "Restliche AP ausgeben",
    workFirst: "🌅 1 Morgenjob erledigen",
    months: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"],
    tabs: {
      play: "Start", faceit: "FACEIT", esea: "ESEA", comps: "LAN / Cups", academy: "Akademien",
      contracts: "Verträge", seek: "Seek Team", proteam: "Pro-Team", structure: "Struktur", hltv: "HLTV",
      youtube: "YT / Twitch", social: "X / Pulse", relations: "Kontakte", shop: "PC-Setup", cases: "Kisten", dark: "Schwarzmarkt", hof: "HoF"
    },
    groups: { career: "KARRIERE", compete: "WETTKAMPF", scene: "SZENE", media: "MEDIEN & GEAR" },
    home: {
      dailySchedule: "Tagesplan", morning: "01. Morgen — Erholung & Arbeit", afternoon: "02. Nachmittag — Training",
      evening: "03. Abend — Wettkampf & Stream", quickActions: "Schnellaktionen & Skip", attributesLog: "Attribute & Protokoll",
      expenses: "Ausgaben", done: "Erledigt", required: "Erforderlich", nap: "Nickerchen", workout: "Sport", demos: "Demos & Map-Pool",
      startFaceit: "FACEIT-Match starten (-1 AP)", matches: "Spiele", yearsOld: "J.", loyalty: "Loyalität",
      friends: "FACEIT/ESEA-Freunde", caffeine: "Koffein", povPost: "POV / Handcam posten (-1 AP)", povPosted: "✓ POV gepostet",
      aim: "Aim / Präzision", sense: "Game Sense", mental: "Mental", clutch: "Clutch", energy: "Energie", health: "Gesundheit", form: "Form", rep: "Ruf"
    },
    patchNotes: "Patch Notes"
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
