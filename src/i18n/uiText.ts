import type { LangCode } from "../types/game";

export const SUPPORTED_LANGS: readonly LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

export type MultiLangPack<T = string> = {
  fr: T;
  en: T;
  es: T;
  pt: T;
  ru: T;
  de?: T;
};

/**
 * Picks the exact localized value for any of the 6 supported languages (FR/EN/ES/PT/RU/DE).
 */
export function pickLang<T>(lang: LangCode, pack: MultiLangPack<T>): T {
  return pack[lang] ?? pack.en;
}

export const UI_PHRASES: Record<string, Omit<MultiLangPack, "fr">> = {
  // Sidebar & Navigation
  "CARRIÈRE": { en: "CAREER", es: "CARRERA", pt: "CARREIRA", ru: "КАРЬЕРА", de: "KARRIERE" },
  "COMPÉTITION": { en: "COMPETE", es: "COMPETICIÓN", pt: "COMPETIÇÃO", ru: "ТУРНИРЫ", de: "WETTKAMPF" },
  "SCÈNE": { en: "SCENE", es: "ESCENA", pt: "CENÁRIO", ru: "СЦЕНА", de: "SZENE" },
  "MÉDIA & MATOS": { en: "MEDIA & GEAR", es: "MEDIA Y EQUIPO", pt: "MÍDIA E GEAR", ru: "МЕДИА И ПК", de: "MEDIEN & GEAR" },

  // Topbar & Common
  "Actualiser": { en: "Refresh", es: "Actualizar", pt: "Atualizar", ru: "Обновить", de: "Aktualisieren" },
  "Fermer": { en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" },
  "Retraite": { en: "Retire", es: "Retirarse", pt: "Aposentar", ru: "Карьера: Финал", de: "Ruhestand" },
  "Menu principal": { en: "Main Menu", es: "Menú principal", pt: "Menu principal", ru: "Главное меню", de: "Hauptmenü" },
  "Chargement du module...": { en: "Loading module...", es: "Cargando módulo...", pt: "Carregando módulo...", ru: "Загрузка модуля...", de: "Modul wird geladen..." },

  // Jobs (Minor / Part-Time / Full-Time)
  "Aide devoirs / Baby-sitting": { en: "Tutoring / Babysitting", es: "Clases / Niñero", pt: "Reforço / Babá", ru: "Репетиторство", de: "Nachhilfe / Babysitting" },
  "Lavage voiture / Voisinage": { en: "Car Wash / Odd Jobs", es: "Lavar autos / Vecindario", pt: "Lava-jato / Bicos", ru: "Мойка авто / Помощь", de: "Autowäsche / Nachbarschaft" },
  "Monteur clips TikTok / YT": { en: "TikTok / YT Clip Editor", es: "Editor de clips TikTok/YT", pt: "Editor de clipes TikTok/YT", ru: "Монтаж клипов TikTok/YT", de: "TikTok / YT Clip-Editor" },
  "Coaching Faceit Junior": { en: "Junior FACEIT Coaching", es: "Coach FACEIT Junior", pt: "Coach FACEIT Júnior", ru: "Тренер FACEIT Junior", de: "Junior FACEIT Coaching" },
  "Livreur / Fast-food (mi-temps)": { en: "Delivery / Fast-Food (Part-Time)", es: "Reparto / Comida rápida (Parcial)", pt: "Entregador / Fast-food (Meio período)", ru: "Доставка / Фастфуд (полставки)", de: "Lieferdienst / Fast-Food (Teilzeit)" },
  "Employé polyvalent (mi-temps)": { en: "Retail Clerk (Part-Time)", es: "Dependiente (Parcial)", pt: "Atendente (Meio período)", ru: "Продавец (полставки)", de: "Aushilfe im Handel (Teilzeit)" },
  "Monteur / CM Esport (mi-temps)": { en: "Esports Editor / SMM (Part-Time)", es: "Editor / CM Esports (Parcial)", pt: "Editor / Social Media (Meio período)", ru: "SMM / Монтажёр (полставки)", de: "Esports-Editor / SMM (Teilzeit)" },
  "Coaching Faceit (mi-temps)": { en: "FACEIT Coach (Part-Time)", es: "Coach FACEIT (Parcial)", pt: "Coach FACEIT (Meio período)", ru: "Тренер FACEIT (полставки)", de: "FACEIT-Coach (Teilzeit)" },
  "Caissier / Logistique 35h": { en: "Warehouse / Cashier (35h)", es: "Cajero / Logística 35h", pt: "Caixa / Logística 35h", ru: "Кассир / Логистика 35ч", de: "Kasse / Logistik (35h)" },
  "Employé bureau / Support 35h": { en: "Office / IT Support (35h)", es: "Oficina / Soporte 35h", pt: "Escritório / Suporte 35h", ru: "Офис / Поддержка 35ч", de: "Büro / IT-Support (35h)" },
  "Monteur vidéo / Régie 35h": { en: "Video Editor / Studio (35h)", es: "Editor de video 35h", pt: "Editor de vídeo 35h", ru: "Видеомонтажёр 35ч", de: "Video-Editor / Regie (35h)" },
  "Coach / Analyste T3 35h": { en: "T3 Coach / Analyst (35h)", es: "Coach / Analista T3 35h", pt: "Coach / Analista T3 35h", ru: "Тренер / Аналитик T3 35ч", de: "T3-Coach / Analyst (35h)" },

  // Tab Main Headings
  "FACEIT — Ladder & Matchmaking": { en: "FACEIT — Ladder & Matchmaking", es: "FACEIT — Ladder y Matchmaking", pt: "FACEIT — Ladder e Matchmaking", ru: "FACEIT — Ладдер и Матчи", de: "FACEIT — Ladder & Matchmaking" },
  "ESEA League & RWS": { en: "ESEA League & RWS", es: "Liga ESEA y RWS", pt: "Liga ESEA e RWS", ru: "Лига ESEA и RWS", de: "ESEA-Liga & RWS" },
  "Compétitions & LAN": { en: "Competitions & LANs", es: "Competiciones y LAN", pt: "Competições e LANs", ru: "Турниры и LAN", de: "Turniere & LANs" },
  "Académies & Jeunes Talents": { en: "Academies & Youth Scouting", es: "Academias y Jóvenes Talentos", pt: "Academias e Jovens Talentos", ru: "Академии и Таланты", de: "Akademien & Nachwuchs" },
  "Contrats Pro & Mercato": { en: "Pro Contracts & Transfers", es: "Contratos Pro y Fichajes", pt: "Contratos Pro e Mercado", ru: "Контракты и Трансферы", de: "Pro-Verträge & Transfers" },
  "Team Pro & Staff": { en: "Pro Team & Staff", es: "Equipo Pro y Staff", pt: "Time Pro e Staff", ru: "Про-команда и Стафф", de: "Pro-Team & Staff" },
  "Structure & Objectifs": { en: "Org Structure & Goals", es: "Estructura y Objetivos", pt: "Estrutura e Objetivos", ru: "Организация и Цели", de: "Struktur & Ziele" },
  "Seek Team — Free Agents": { en: "Seek Team — Free Agents", es: "Seek Team — Agentes Libres", pt: "Seek Team — Free Agents", ru: "Поиск команды — Свободные агенты", de: "Seek Team — Free Agents" },
  "YouTube & Twitch": { en: "YouTube & Twitch", es: "YouTube y Twitch", pt: "YouTube e Twitch", ru: "YouTube и Twitch", de: "YouTube & Twitch" },
  "𝕏 Pulse Esport": { en: "𝕏 Esports Pulse", es: "𝕏 Pulso Esports", pt: "𝕏 Pulso Esports", ru: "𝕏 Киберспорт Пульс", de: "𝕏 Esports Pulse" },
  "Relations & Réseau": { en: "Contacts & Network", es: "Contactos y Red", pt: "Contatos e Rede", ru: "Связи и Друзья", de: "Kontakte & Netzwerk" },
  "Setup PC, Fibre & Énergie": { en: "PC Setup, Fiber & Energy", es: "PC Setup, Fibra y Energía", pt: "PC Setup, Fibra e Energia", ru: "ПК, Интернет и Энергия", de: "PC-Setup, Glasfaser & Energie" },
  "Caisses & Skins": { en: "Cases & Skins", es: "Cajas y Skins", pt: "Caixas e Skins", ru: "Кейсы и Скины", de: "Kisten & Skins" },
  "☠️ Marché Noir (Arc fictif risqué)": { en: "☠️ Black Market (High Risk)", es: "☠️ Mercado Negro (Alto Riesgo)", pt: "☠️ Mercado Negro (Alto Risco)", ru: "☠️ Чёрный рынок (Опасно)", de: "☠️ Schwarzmarkt (Hohes Risiko)" },

  // Common Buttons & States
  "Jouer": { en: "Play", es: "Jugar", pt: "Jogar", ru: "Играть", de: "Spielen" },
  "Acheter": { en: "Buy", es: "Comprar", pt: "Comprar", ru: "Купить", de: "Kaufen" },
  "Ouvrir": { en: "Open", es: "Abrir", pt: "Abrir", ru: "Открыть", de: "Öffnen" },
  "Vendre": { en: "Sell", es: "Vender", pt: "Vender", ru: "Продать", de: "Verkaufen" },
  "Accepter": { en: "Accept", es: "Aceptar", pt: "Aceitar", ru: "Принять", de: "Annehmen" },
  "Refuser": { en: "Decline", es: "Rechazar", pt: "Recusar", ru: "Отклонить", de: "Ablehnen" },
  "Signer": { en: "Sign", es: "Firmar", pt: "Assinar", ru: "Подписать", de: "Unterschreiben" },
  "Négocier (+15%)": { en: "Negotiate (+15%)", es: "Negociar (+15%)", pt: "Negociar (+15%)", ru: "Торговаться (+15%)", de: "Verhandeln (+15%)" },
  "Possédé": { en: "Owned", es: "En propiedad", pt: "Adquirido", ru: "Куплено", de: "Im Besitz" },
  "Installée": { en: "Installed", es: "Instalada", pt: "Instalada", ru: "Установлено", de: "Installiert" },
  "Solde insuffisant !": { en: "Insufficient funds!", es: "¡Saldo insuficiente!", pt: "Saldo insuficiente!", ru: "Недостаточно средств!", de: "Nicht genug Guthaben!" },
  "Plus d'AP disponible": { en: "No AP left", es: "Sin AP disponible", pt: "Sem AP disponível", ru: "Нет очков AP", de: "Keine AP mehr" }
};

/**
 * Translates a known French UI string into the active language (FR/EN/ES/PT/RU).
 * Falls back cleanly to English if a language pack is missing, or the original string.
 */
export function tr(lang: LangCode, frText: string): string {
  if (lang === "fr") return frText;
  const entry = UI_PHRASES[frText];
  if (!entry) return frText;
  return entry[lang] ?? entry.en;
}
