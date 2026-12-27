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

const INTL_LOCALES: Record<LangCode, string> = {
  fr: "fr-FR",
  en: "en-US",
  es: "es-ES",
  pt: "pt-BR",
  ru: "ru-RU",
  de: "de-DE"
};

export function getIntlLocale(lang: LangCode): string {
  return INTL_LOCALES[lang] ?? "en-US";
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
  "Pro T1 titulaire OU 250k abos YT/Twitch": { en: "Pro T1 starter OR 250k YT/Twitch subs", es: "Titular Pro T1 o 250k subs YT/Twitch", pt: "Titular Pro T1 ou 250k inscritos YT/Twitch", ru: "Основа Про T1 ИЛИ 250k подп. YT/Twitch", de: "Pro-T1-Starter ODER 250k YT/Twitch-Abos" },
  "Pro T1 / Top 20 HLTV OU 120k abos YT/Twitch": { en: "Pro T1 / HLTV Top 20 OR 120k YT/Twitch subs", es: "Pro T1 / Top 20 HLTV o 120k subs", pt: "Pro T1 / Top 20 HLTV ou 120k inscritos", ru: "Про T1 / Топ-20 HLTV ИЛИ 120k подп.", de: "Pro T1 / Top 20 HLTV ODER 120k Abos" },
  "Session Coach T3": { en: "T3 Coach Session", es: "Sesión Coach T3", pt: "Sessão Coach T3", ru: "Сессия тренера T3", de: "T3-Coach-Session" },
  "Session Coach T2": { en: "T2 Coach Session", es: "Sesión Coach T2", pt: "Sessão Coach T2", ru: "Сессия тренера T2", de: "T2-Coach-Session" },
  "Session Coach T1": { en: "T1 Coach Session", es: "Sesión Coach T1", pt: "Sessão Coach T1", ru: "Сессия тренера T1", de: "T1-Coach-Session" },
  "Kiné / Poignet": { en: "Physio / Wrist Care", es: "Fisio / Muñeca", pt: "Fisio / Punho", ru: "Физио / Запястье", de: "Physio / Handgelenk" },
  "Psy sportif (LAN)": { en: "Sports Psych (LAN)", es: "Psicólogo (LAN)", pt: "Psicólogo (LAN)", ru: "Психолог (LAN)", de: "Sportpsychologe (LAN)" },
  "Prépa physique & Nutrition": { en: "Fitness & Nutrition", es: "Físico y Nutrición", pt: "Físico e Nutrição", ru: "Физподготовка и питание", de: "Fitness & Ernährung" },
  "Bootcamp d'équipe": { en: "Team Bootcamp", es: "Bootcamp de equipo", pt: "Bootcamp de time", ru: "Буткемп команды", de: "Team-Bootcamp" },
  "Media Training & PR": { en: "Media Training & PR", es: "Media Training y PR", pt: "Media Training e PR", ru: "Медиа-тренинг и PR", de: "Medientraining & PR" },
  "+35 Énergie, +12 Santé, +6 Mental": { en: "+35 Energy, +12 Health, +6 Mental", es: "+35 Energía, +12 Salud, +6 Mental", pt: "+35 Energia, +12 Saúde, +6 Mental", ru: "+35 Энергии, +12 Здор., +6 Ментал", de: "+35 Energie, +12 Gesundheit, +6 Mental" },
  "+10 Mental, +8 Forme": { en: "+10 Mental, +8 Form", es: "+10 Mental, +8 Forma", pt: "+10 Mental, +8 Forma", ru: "+10 Ментал, +8 Форма", de: "+10 Mental, +8 Form" },
  "Endurance & sommeil. +25 ⚡, +4 Forme": { en: "Stamina & sleep. +25 ⚡, +4 Form", es: "Resistencia y sueño. +25 ⚡, +4 Forma", pt: "Resistência e sono. +25 ⚡, +4 Forma", ru: "Выносливость и сон. +25 ⚡, +4 Форма", de: "Ausdauer & Schlaf. +25 ⚡, +4 Form" },
  "+7 Sense, +5 Mental, +4 Forme": { en: "+7 Sense, +5 Mental, +4 Form", es: "+7 Sense, +5 Mental, +4 Forma", pt: "+7 Sense, +5 Mental, +4 Forma", ru: "+7 Sense, +5 Ментал, +4 Форма", de: "+7 Sense, +5 Mental, +4 Form" },
  "Image pro impeccable. +8 Rep, +5 000 fans": { en: "Sharp pro image. +8 Rep, +5,000 fans", es: "Imagen pro. +8 Rep, +5,000 fans", pt: "Imagem pro. +8 Rep, +5,000 fãs", ru: "Про-имидж. +8 Реп, +5,000 фан.", de: "Starkes Pro-Image. +8 Rep, +5,000 Fans" },
  "Gros buzz viral & réactions chat.": { en: "Viral hype & live chat reactions.", es: "Buzz viral y reacciones del chat.", pt: "Buzz viral e reações do chat.", ru: "Вирусный хайп и реакции чата.", de: "Viraler Hype & Chat-Reaktionen." },
  "Coulisses d'un événement CS2.": { en: "Behind the scenes of a CS2 event.", es: "Detrás de escena de un evento CS2.", pt: "Bastidores de um evento CS2.", ru: "Закулисье турнира CS2.", de: "Hinter den Kulissen eines CS2-Events." },
  "Croise-le en Tournoi T1, LAN ou ≥ 2800 Elo": { en: "Meet in T1 Event, LAN, or ≥ 2800 Elo", es: "Encuéntralo en T1, LAN o ≥ 2800 Elo", pt: "Encontre em T1, LAN ou ≥ 2800 Elo", ru: "Встреть на T1, LAN или ≥ 2800 Elo", de: "In T1-Event, LAN oder ≥ 2800 Elo treffen" },
  "Croise-le en ESEA, Pracc ou ≥ 2300 Elo": { en: "Meet in ESEA, Scrim, or ≥ 2300 Elo", es: "Encuéntralo en ESEA, Pracc o ≥ 2300 Elo", pt: "Encontre em ESEA, Scrim ou ≥ 2300 Elo", ru: "Встреть в ESEA, праках или ≥ 2300 Elo", de: "In ESEA, Scrim oder ≥ 2300 Elo treffen" },
  "Croise-le sur FACEIT (≥ 1800 Elo) ou en LAN": { en: "Meet on FACEIT (≥ 1800 Elo) or LAN", es: "Encuéntralo en FACEIT (≥ 1800 Elo) o LAN", pt: "Encontre na FACEIT (≥ 1800 Elo) ou LAN", ru: "Встреть на FACEIT (≥ 1800 Elo) или LAN", de: "Auf FACEIT (≥ 1800 Elo) oder LAN treffen" },
  "Mois suivant": { en: "Next Month", es: "Mes siguiente", pt: "Próximo mês", ru: "След. месяц", de: "Nächster Monat" },
  "Contrat pro : Libre": { en: "Pro contract: Free", es: "Contrato pro: Libre", pt: "Contrato pro: Livre", ru: "Контракт: Свободен", de: "Pro-Vertrag: Frei" },
  "Verrouillé": { en: "Locked", es: "Bloqueado", pt: "Bloqueado", ru: "Закрыто", de: "Gesperrt" },
  "Débloqué": { en: "Unlocked", es: "Desbloqueado", pt: "Desbloqueado", ru: "Открыто", de: "Freigeschaltet" },
  "🔒 Verrouillé": { en: "🔒 Locked", es: "🔒 Bloqueado", pt: "🔒 Bloqueado", ru: "🔒 Закрыто", de: "🔒 Gesperrt" },
  "🔒 Prérequis incomplets": { en: "🔒 Requirements unmet", es: "🔒 Requisitos incompletos", pt: "🔒 Requisitos incompletos", ru: "🔒 Не все требования", de: "🔒 Anforderungen fehlen" },
  "Code promo trade de skins.": { en: "Skin trading promo code.", es: "Código promo de skins.", pt: "Cupom de troca de skins.", ru: "Промокод на трейд скинов.", de: "Skin-Trading-Promocode." },
  "Lien affiliation marketplace.": { en: "Marketplace affiliate link.", es: "Enlace de afiliado marketplace.", pt: "Link de afiliado marketplace.", ru: "Партнёрская ссылка маркета.", de: "Marketplace-Affiliate-Link." },
  "Partenariat ouverture caisses.": { en: "Case opening partnership.", es: "Patrocinio de cajas.", pt: "Parceria de abertura de caixas.", ru: "Партнёрка открытия кейсов.", de: "Case-Opening-Partnerschaft." },
  "Intégration rapide démo.": { en: "Quick demo integration.", es: "Integración rápida en demo.", pt: "Integração rápida na demo.", ru: "Быстрая интеграция в демо.", de: "Kurze Demo-Integration." },
  "Collab défi 1v1.": { en: "1v1 challenge collab.", es: "Collab reto 1v1.", pt: "Collab desafio 1v1.", ru: "Коллаб-челлендж 1v1.", de: "1v1-Challenge-Collab." },
  "Analyse de démo & react.": { en: "Demo review & react.", es: "Análisis de demo y react.", pt: "Análise de demo e react.", ru: "Разбор демо и реакции.", de: "Demo-Analyse & React." },
  "Défi 1v1 & caisses.": { en: "1v1 duels & cases.", es: "Reto 1v1 y cajas.", pt: "Desafio 1v1 e caixas.", ru: "Дуэли 1v1 и кейсы.", de: "1v1-Duelle & Cases." },
  "Duo Pug NA/EU.": { en: "NA/EU Duo Pug.", es: "Duo Pug NA/EU.", pt: "Duo Pug NA/EU.", ru: "Дуо паб NA/EU.", de: "NA/EU Duo-Pug." },
  "Showmatch Faceit.": { en: "FACEIT showmatch.", es: "Showmatch FACEIT.", pt: "Showmatch FACEIT.", ru: "Шоуматч FACEIT.", de: "FACEIT-Showmatch." },
  "Review inventaire & Pick'Em.": { en: "Inventory review & Pick'Em.", es: "Review de inventario y Pick'Em.", pt: "Review de inventário e Pick'Em.", ru: "Обзор инвентаря и Pick'Em.", de: "Inventar-Review & Pick'Em." },
  "Opening fou Hellcase.": { en: "Crazy Hellcase opening.", es: "Opening loco de Hellcase.", pt: "Opening insano Hellcase.", ru: "Безумный опенинг Hellcase.", de: "Verrücktes Hellcase-Opening." },
  "Pro OU ≥ 1 800 Elo OU ≥ 1 500 fans requis.": { en: "Pro OR ≥ 1,800 Elo OR ≥ 1,500 fans required.", es: "Pro o ≥ 1,800 Elo o ≥ 1,500 fans.", pt: "Pro ou ≥ 1,800 Elo ou ≥ 1,500 fãs.", ru: "Нужен Про ИЛИ ≥ 1 800 Elo ИЛИ ≥ 1 500 фан.", de: "Pro ODER ≥ 1 800 Elo ODER ≥ 1 500 Fans." },
  "Pro OU ≥ 200 subs Twitch OU ≥ 1 500 fans requis.": { en: "Pro OR ≥ 200 Twitch subs OR ≥ 1,500 fans required.", es: "Pro o ≥ 200 subs Twitch o ≥ 1,500 fans.", pt: "Pro ou ≥ 200 insc. Twitch ou ≥ 1,500 fãs.", ru: "Нужен Про ИЛИ ≥ 200 подп. Twitch ИЛИ ≥ 1 500 фан.", de: "Pro ODER ≥ 200 Twitch-Abos ODER ≥ 1 500 Fans." },
  "⏳ Utilisé ce mois": { en: "⏳ Used this month", es: "⏳ Usado este mes", pt: "⏳ Usado este mês", ru: "⏳ Исп. в этом мес.", de: "⏳ Diesen Monat genutzt" }
};

export function getRuPluralForm(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.floor(n));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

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
