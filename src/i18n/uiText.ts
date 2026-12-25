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
  "ESEA League & Ladder Officiel": { en: "ESEA League & Official Ladder", es: "Liga ESEA y Ladder Oficial", pt: "Liga ESEA e Ladder Oficial", ru: "Лига ESEA и официальный ладдер", de: "ESEA-Liga & Offizielle Ladder" },
  "Compétitions & LAN": { en: "Competitions & LANs", es: "Competiciones y LAN", pt: "Competições e LANs", ru: "Турниры и LAN", de: "Turniere & LANs" },
  "Académies & Jeunes Talents": { en: "Academies & Youth Scouting", es: "Academias y Jóvenes Talentos", pt: "Academias e Jovens Talentos", ru: "Академии и Таланты", de: "Akademien & Nachwuchs" },
  "Académies CS": { en: "CS Academies", es: "Academias CS", pt: "Academias CS", ru: "Академии CS", de: "CS-Akademien" },
  "Contrats Pro & Mercato": { en: "Pro Contracts & Transfers", es: "Contratos Pro y Fichajes", pt: "Contratos Pro e Mercado", ru: "Контракты и Трансферы", de: "Pro-Verträge & Transfers" },
  "Contrats & Marché des Transferts": { en: "Contracts & Transfer Market", es: "Contratos y Mercado", pt: "Contratos e Mercado", ru: "Контракты и трансферы", de: "Verträge & Transfermarkt" },
  "Online Cups, LANs Locales & PRAC": { en: "Online Cups, Local LANs & PRAC", es: "Copas Online, LANs y PRAC", pt: "Copas Online, LANs e PRAC", ru: "Онлайн-кубки, LAN и PRAC", de: "Online-Cups, LANs & PRAC" },
  "Team Pro & Staff": { en: "Pro Team & Staff", es: "Equipo Pro y Staff", pt: "Time Pro e Staff", ru: "Про-команда и Стафф", de: "Pro-Team & Staff" },
  "🚀 Mon Équipe — Road to Tier 1": { en: "🚀 My Team — Road to Tier 1", es: "🚀 Mi Equipo — Road to Tier 1", pt: "🚀 Meu Time — Road to Tier 1", ru: "🚀 Моя команда — Путь в Tier 1", de: "🚀 Mein Team — Road to Tier 1" },
  "Team Pro — Coachs, Kiné & Staff": { en: "Pro Team — Coaches, Physio & Staff", es: "Equipo Pro — Coaches y Staff", pt: "Time Pro — Coaches e Staff", ru: "Про-команда — Тренеры и Стафф", de: "Pro-Team — Coaches & Staff" },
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
  "Plus d'AP disponible": { en: "No AP left", es: "Sin AP disponible", pt: "Sem AP disponível", ru: "Нет очков AP", de: "Keine AP mehr" },
  "Jouer 1 match FACEIT / LAN": { en: "Play 1 FACEIT / LAN match", es: "Jugar 1 partido FACEIT / LAN", pt: "Jogar 1 partida FACEIT / LAN", ru: "Сыграть 1 матч FACEIT / LAN", de: "1 FACEIT / LAN Match spielen" },
  "1 session Map Workshop": { en: "1 Map Workshop session", es: "1 sesión Map Workshop", pt: "1 sessão Map Workshop", ru: "1 сессия Map Workshop", de: "1 Map-Workshop-Session" },
  "2 entraînements Aim / Démos": { en: "2 Aim / Demo trainings", es: "2 entrenos Aim / Demos", pt: "2 treinos Aim / Demos", ru: "2 тренировки Aim / Демо", de: "2 Aim / Demo-Trainings" },
  "Hors Major": { en: "No Major", es: "Sin Major", pt: "Sem Major", ru: "Вне Major", de: "Kein Major" },
  "Bosser": { en: "Work", es: "Trabajar", pt: "Trabalhar", ru: "Работа", de: "Arbeiten" },
  "Accès ladder officiel 14 rangs": { en: "Official 14-rank ladder access", es: "Acceso ladder oficial 14 rangos", pt: "Acesso ladder oficial 14 ranks", ru: "Доступ к ладдеру (14 рангов)", de: "Offizielle 14-Rang-Ladder" },
  "Matchs de ligue EU/NA classés": { en: "Ranked EU/NA league matches", es: "Partidos de liga EU/NA", pt: "Partidas de liga EU/NA", ru: "Рейтинговые матчи EU/NA", de: "Gewertete EU/NA-Ligamatches" },
  "Serveurs sub-tick officiels + anti-cheat ESEA": { en: "Official sub-tick servers + ESEA AC", es: "Servidores sub-tick + anti-cheat ESEA", pt: "Servidores sub-tick + anti-cheat ESEA", ru: "Серверы sub-tick + античит ESEA", de: "Sub-Tick-Server + ESEA-Anti-Cheat" },
  "Tout le Pass 1 mois (-17% éco)": { en: "All 1-month Pass perks (-17%)", es: "Todo el Pase 1 mes (-17%)", pt: "Todo o Passe 1 mês (-17%)", ru: "Всё из пропуска 1 мес (-17%)", de: "Alles aus 1-Monat-Pass (-17%)" },
  "Inscription saison complète garantie": { en: "Guaranteed full-season entry", es: "Inscripción de temporada garantizada", pt: "Inscrição garantida na temporada", ru: "Гарантия участия в сезоне", de: "Garantierter Saisonplatz" },
  "Bonus progression Rank G / Rank S": { en: "Boosted Rank G / Rank S progression", es: "Bono progreso Rank G / Rank S", pt: "Bônus progresso Rank G / Rank S", ru: "Бонус прогресса Rank G / S", de: "Rank G / Rank S Fortschrittsbonus" },
  "Souris bureau": { en: "Office Mouse", es: "Ratón oficina", pt: "Mouse escritório", ru: "Офисная мышь", de: "Büromaus" },
  "Tapis publicitaire": { en: "Promo Mousepad", es: "Alfombrilla promo", pt: "Mousepad promo", ru: "Обычный коврик", de: "Werbe-Mauspad" },
  "60Hz Bureau": { en: "60Hz Office", es: "60Hz Oficina", pt: "60Hz Escritório", ru: "60Гц Офис", de: "60Hz Büro" },
  "Chaise cuisine": { en: "Kitchen Chair", es: "Silla cocina", pt: "Cadeira cozinha", ru: "Кухонный стул", de: "Küchenstuhl" },
  "Démo Analyse": { en: "Demo Analysis", es: "Análisis Demo", pt: "Análise Demo", ru: "Разбор демо", de: "Demo-Analyse" },
  "Opening Caisses": { en: "Case Opening", es: "Apertura Cajas", pt: "Abertura Caixas", ru: "Открытие кейсов", de: "Case Opening" },
  "Montage fragmovie & clutches Faceit.": { en: "FACEIT fragmovie & clutch highlights.", es: "Fragmovie y clutches FACEIT.", pt: "Fragmovie e clutches FACEIT.", ru: "Фрагмуви и клатчи FACEIT.", de: "FACEIT-Fragmovie & Clutches." },
  "Décryptage tactique de rounds pros.": { en: "Tactical breakdown of pro rounds.", es: "Análisis táctico de rondas pro.", pt: "Análise tática de rounds pro.", ru: "Тактический разбор про-раундов.", de: "Taktik-Analyse von Pro-Runden." },
  "Pro OU ≥ 1 500 fans OU ≥ 2 000 Elo requis.": { en: "Pro OR ≥ 1,500 fans OR ≥ 2,000 Elo required.", es: "Pro o ≥ 1,500 fans o ≥ 2,000 Elo.", pt: "Pro ou ≥ 1,500 fãs ou ≥ 2,000 Elo.", ru: "Нужен Про ИЛИ ≥ 1 500 фан. ИЛИ ≥ 2 000 Elo.", de: "Pro ODER ≥ 1 500 Fans ODER ≥ 2 000 Elo." },
  "Pro T3+ OU 25k abos YT/Twitch": { en: "Pro T3+ OR 25k YT/Twitch subs", es: "Pro T3+ o 25k subs YT/Twitch", pt: "Pro T3+ ou 25k inscritos YT/Twitch", ru: "Про T3+ ИЛИ 25k подп. YT/Twitch", de: "Pro T3+ ODER 25k YT/Twitch-Abos" },
  "Pro T2+ OU 60k abos YT/Twitch": { en: "Pro T2+ OR 60k YT/Twitch subs", es: "Pro T2+ o 60k subs YT/Twitch", pt: "Pro T2+ ou 60k inscritos YT/Twitch", ru: "Про T2+ ИЛИ 60k подп. YT/Twitch", de: "Pro T2+ ODER 60k YT/Twitch-Abos" },
  "Pro T1 / Top 20 OU 120k abos YT/Twitch": { en: "Pro T1 / Top 20 OR 120k YT/Twitch subs", es: "Pro T1 / Top 20 o 120k subs", pt: "Pro T1 / Top 20 ou 120k inscritos", ru: "Про T1 / Топ-20 ИЛИ 120k подп.", de: "Pro T1 / Top 20 ODER 120k Abos" },
  "Titulaire T1 OU 250k abos YT/Twitch": { en: "T1 Starter OR 250k YT/Twitch subs", es: "Titular T1 o 250k subs", pt: "Titular T1 ou 250k inscritos", ru: "Основа T1 ИЛИ 250k подп.", de: "T1-Starter ODER 250k Abos" }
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
