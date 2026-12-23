import type { LangCode } from "../types/game";

export const SUPPORTED_LANGS: readonly LangCode[] = ["fr", "en", "es", "pt", "ru"];

export type MultiLangPack<T = string> = {
  fr: T;
  en: T;
  es: T;
  pt: T;
  ru: T;
};

/**
 * Picks the exact localized value for any of the 5 supported languages (FR/EN/ES/PT/RU).
 */
export function pickLang<T>(lang: LangCode, pack: MultiLangPack<T>): T {
  return pack[lang] ?? pack.en;
}

export const UI_PHRASES: Record<string, Omit<MultiLangPack, "fr">> = {
  // Sidebar & Navigation
  "CARRIÈRE": { en: "CAREER", es: "CARRERA", pt: "CARREIRA", ru: "КАРЬЕРА" },
  "COMPÉTITION": { en: "COMPETE", es: "COMPETICIÓN", pt: "COMPETIÇÃO", ru: "ТУРНИРЫ" },
  "SCÈNE": { en: "SCENE", es: "ESCENA", pt: "CENÁRIO", ru: "СЦЕНА" },
  "MÉDIA & MATOS": { en: "MEDIA & GEAR", es: "MEDIA Y EQUIPO", pt: "MÍDIA E GEAR", ru: "МЕДИА И ПК" },

  // Topbar & Common
  "Actualiser": { en: "Refresh", es: "Actualizar", pt: "Atualizar", ru: "Обновить" },
  "Fermer": { en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть" },
  "Retraite": { en: "Retire", es: "Retirarse", pt: "Aposentar", ru: "Карьера: Финал" },
  "Menu principal": { en: "Main Menu", es: "Menú principal", pt: "Menu principal", ru: "Главное меню" },
  "Chargement du module...": { en: "Loading module...", es: "Cargando módulo...", pt: "Carregando módulo...", ru: "Загрузка модуля..." },

  // Jobs (Minor / Part-Time / Full-Time)
  "Aide devoirs / Baby-sitting": { en: "Tutoring / Babysitting", es: "Clases / Niñero", pt: "Reforço / Babá", ru: "Репетиторство" },
  "Lavage voiture / Voisinage": { en: "Car Wash / Odd Jobs", es: "Lavar autos / Vecindario", pt: "Lava-jato / Bicos", ru: "Мойка авто / Помощь" },
  "Monteur clips TikTok / YT": { en: "TikTok / YT Clip Editor", es: "Editor de clips TikTok/YT", pt: "Editor de clipes TikTok/YT", ru: "Монтаж клипов TikTok/YT" },
  "Coaching Faceit Junior": { en: "Junior FACEIT Coaching", es: "Coach FACEIT Junior", pt: "Coach FACEIT Júnior", ru: "Тренер FACEIT Junior" },
  "Livreur / Fast-food (mi-temps)": { en: "Delivery / Fast-Food (Part-Time)", es: "Reparto / Comida rápida (Parcial)", pt: "Entregador / Fast-food (Meio período)", ru: "Доставка / Фастфуд (полставки)" },
  "Employé polyvalent (mi-temps)": { en: "Retail Clerk (Part-Time)", es: "Dependiente (Parcial)", pt: "Atendente (Meio período)", ru: "Продавец (полставки)" },
  "Monteur / CM Esport (mi-temps)": { en: "Esports Editor / SMM (Part-Time)", es: "Editor / CM Esports (Parcial)", pt: "Editor / Social Media (Meio período)", ru: "SMM / Монтажёр (полставки)" },
  "Coaching Faceit (mi-temps)": { en: "FACEIT Coach (Part-Time)", es: "Coach FACEIT (Parcial)", pt: "Coach FACEIT (Meio período)", ru: "Тренер FACEIT (полставки)" },
  "Caissier / Logistique 35h": { en: "Warehouse / Cashier (35h)", es: "Cajero / Logística 35h", pt: "Caixa / Logística 35h", ru: "Кассир / Логистика 35ч" },
  "Employé bureau / Support 35h": { en: "Office / IT Support (35h)", es: "Oficina / Soporte 35h", pt: "Escritório / Suporte 35h", ru: "Офис / Поддержка 35ч" },
  "Monteur vidéo / Régie 35h": { en: "Video Editor / Studio (35h)", es: "Editor de video 35h", pt: "Editor de vídeo 35h", ru: "Видеомонтажёр 35ч" },
  "Coach / Analyste T3 35h": { en: "T3 Coach / Analyst (35h)", es: "Coach / Analista T3 35h", pt: "Coach / Analista T3 35h", ru: "Тренер / Аналитик T3 35ч" },

  // Tab Main Headings
  "FACEIT — Ladder & Matchmaking": { en: "FACEIT — Ladder & Matchmaking", es: "FACEIT — Ladder y Matchmaking", pt: "FACEIT — Ladder e Matchmaking", ru: "FACEIT — Ладдер и Матчи" },
  "ESEA League & RWS": { en: "ESEA League & RWS", es: "Liga ESEA y RWS", pt: "Liga ESEA e RWS", ru: "Лига ESEA и RWS" },
  "Compétitions & LAN": { en: "Competitions & LANs", es: "Competiciones y LAN", pt: "Competições e LANs", ru: "Турниры и LAN" },
  "Académies & Jeunes Talents": { en: "Academies & Youth Scouting", es: "Academias y Jóvenes Talentos", pt: "Academias e Jovens Talentos", ru: "Академии и Таланты" },
  "Contrats Pro & Mercato": { en: "Pro Contracts & Transfers", es: "Contratos Pro y Fichajes", pt: "Contratos Pro e Mercado", ru: "Контракты и Трансферы" },
  "Team Pro & Staff": { en: "Pro Team & Staff", es: "Equipo Pro y Staff", pt: "Time Pro e Staff", ru: "Про-команда и Стафф" },
  "Structure & Objectifs": { en: "Org Structure & Goals", es: "Estructura y Objetivos", pt: "Estrutura e Objetivos", ru: "Организация и Цели" },
  "Seek Team — Free Agents": { en: "Seek Team — Free Agents", es: "Seek Team — Agentes Libres", pt: "Seek Team — Free Agents", ru: "Поиск команды — Свободные агенты" },
  "YouTube & Twitch": { en: "YouTube & Twitch", es: "YouTube y Twitch", pt: "YouTube e Twitch", ru: "YouTube и Twitch" },
  "𝕏 Pulse Esport": { en: "𝕏 Esports Pulse", es: "𝕏 Pulso Esports", pt: "𝕏 Pulso Esports", ru: "𝕏 Киберспорт Пульс" },
  "Relations & Réseau": { en: "Contacts & Network", es: "Contactos y Red", pt: "Contatos e Rede", ru: "Связи и Друзья" },
  "Setup PC, Fibre & Énergie": { en: "PC Setup, Fiber & Energy", es: "PC Setup, Fibra y Energía", pt: "PC Setup, Fibra e Energia", ru: "ПК, Интернет и Энергия" },
  "Caisses & Skins": { en: "Cases & Skins", es: "Cajas y Skins", pt: "Caixas e Skins", ru: "Кейсы и Скины" },
  "☠️ Marché Noir (Arc fictif risqué)": { en: "☠️ Black Market (High Risk)", es: "☠️ Mercado Negro (Alto Riesgo)", pt: "☠️ Mercado Negro (Alto Risco)", ru: "☠️ Чёрный рынок (Опасно)" },

  // Common Buttons & States
  "Jouer": { en: "Play", es: "Jugar", pt: "Jogar", ru: "Играть" },
  "Acheter": { en: "Buy", es: "Comprar", pt: "Comprar", ru: "Купить" },
  "Ouvrir": { en: "Open", es: "Abrir", pt: "Abrir", ru: "Открыть" },
  "Vendre": { en: "Sell", es: "Vender", pt: "Vender", ru: "Продать" },
  "Accepter": { en: "Accept", es: "Aceptar", pt: "Aceitar", ru: "Принять" },
  "Refuser": { en: "Decline", es: "Rechazar", pt: "Recusar", ru: "Отклонить" },
  "Signer": { en: "Sign", es: "Firmar", pt: "Assinar", ru: "Подписать" },
  "Négocier (+15%)": { en: "Negotiate (+15%)", es: "Negociar (+15%)", pt: "Negociar (+15%)", ru: "Торговаться (+15%)" },
  "Possédé": { en: "Owned", es: "En propiedad", pt: "Adquirido", ru: "Куплено" },
  "Installée": { en: "Installed", es: "Instalada", pt: "Instalada", ru: "Установлено" },
  "Solde insuffisant !": { en: "Insufficient funds!", es: "¡Saldo insuficiente!", pt: "Saldo insuficiente!", ru: "Недостаточно средств!" },
  "Plus d'AP disponible": { en: "No AP left", es: "Sin AP disponible", pt: "Sem AP disponível", ru: "Нет очков AP" }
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
