import type { LangCode } from "../types/game";
import { pickLang, type MultiLangPack } from "../i18n/uiText";

export type PatchItemType = "new" | "fix" | "balance" | "ui";

export interface PatchItem {
  type: PatchItemType;
  text: MultiLangPack<string>;
}

export interface PatchNoteEntry {
  version: string;
  date: string;
  tag: string;
  summary: MultiLangPack<string>;
  items: PatchItem[];
}

export const APP_VERSION = "0.0.1";
/** Incremented on every deployed patch while APP_VERSION stays 0.0.1 (drives the yellow update banner). */
export const PATCH_REVISION = "2026-12-27-r125";

const item = (
  type: PatchItemType,
  fr: string,
  en: string,
  es: string,
  pt: string,
  ru: string,
  de?: string
): PatchItem => ({ type, text: { fr, en, es, pt, ru, de } });

export function getPatchSummary(entry: PatchNoteEntry, lang: LangCode): string {
  return pickLang(lang, entry.summary);
}

export function getPatchItemText(it: PatchItem, lang: LangCode): string {
  return pickLang(lang, it.text);
}

export const PATCH_NOTES: PatchNoteEntry[] = [
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "ÉQUILIBRAGE r125",
    summary: {
      fr: "Suite cumulative r91–r125 : plafond de stats indexé sur l'Elo FACEIT (68 à 100) + documentation d'architecture Promptcade.",
      en: "Cumulative r91–r125: FACEIT Elo-based stat cap (68 to 100) + Promptcade architecture docs.",
      es: "Acumulado r91–r125: límite de stats según Elo FACEIT (68 a 100) + docs de arquitectura.",
      pt: "Acumulado r91–r125: limite de stats por Elo FACEIT (68 a 100) + docs de arquitetura.",
      ru: "Сводка r91–r125: лимит характеристик по Elo FACEIT (68–100) + документация архитектуры.",
      de: "Kumulativ r91–r125: Stat-Limit nach FACEIT-Elo (68 bis 100) + Architektur-Docs.",
    },
    items: [
      item("balance",
        "Nouveau verrou Cap Elo sur Aim, Clutch et Game Sense (<1200: 68 • 1200+: 75 • 1500+: 82 • 1800+: 88 • 2001+: 94 • 2500+: 100), sans baisser les anciennes sauvegardes déjà au-dessus.",
        "New Elo Cap lock on Aim, Clutch, and Game Sense (<1200: 68 • 1200+: 75 • 1500+: 82 • 1800+: 88 • 2001+: 94 • 2500+: 100), preserving legacy saves already above cap.",
        "Nuevo límite Elo Cap en Aim, Clutch y Game Sense (68 a 100), sin reducir partidas antiguas.",
        "Novo limite Elo Cap em Aim, Clutch e Game Sense (68 a 100), sem reduzir saves antigos.",
        "Новый лимит Elo Cap для Aim, Clutch и Game Sense (68–100) без понижения старых сохранений.",
        "Neues Elo-Limit für Aim, Clutch und Game Sense (68 bis 100), ohne alte Saves zu senken."
      ),
    ],
  },
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "MINI-JEUX r124",
    summary: {
      fr: "3 nouveaux scénarios CS2 jouables (Clutch Defuse, Counter-Strafe/Peek et Spray Control AK-47) avec vrais garde-fous.",
      en: "3 new playable CS2 scenarios (Clutch Defuse, Counter-Strafe/Peek, and AK-47 Spray Control) with real guardrails.",
      es: "3 nuevos escenarios CS2 jugables (Clutch Defuse, Peek y Spray Control AK-47).",
      pt: "3 novos cenários CS2 jogáveis (Clutch Defuse, Peek e Spray Control AK-47).",
      ru: "3 новых сценария CS2 (Clutch Defuse, Peek и контроль спрея AK-47).",
      de: "3 neue spielbare CS2-Szenarien (Clutch Defuse, Peek und AK-47 Spray Control).",
    },
    items: [
      item("new",
        "3 nouveaux mini-jeux jouables (6 langues, souris + tactile) dans le tiroir Mini-jeux & Workshop : 🛡️ Clutch Defuse (maintiens / lâche quand l'ennemi peek), 👀 Counter-Strafe Peek (faux départ puni) et 🔫 Spray Control AK-47.",
        "3 new playable minigames (6 langs, mouse + touch) inside the Minigames & Workshop drawer: 🛡️ Clutch Defuse (hold / release on enemy peek), 👀 Counter-Strafe Peek (false-start penalty), and 🔫 AK-47 Spray Control.",
        "3 nuevos minijuegos jugables (ratón + táctil): Clutch Defuse, Peek (penaliza salida en falso) y Spray Control AK-47.",
        "3 novos minijogos jogáveis (mouse + toque): Clutch Defuse, Peek (queima punida) e Spray Control AK-47.",
        "3 новые мини-игры (мышь + тач): Clutch Defuse, Peek (штраф за фальстарт) и Spray Control AK-47.",
        "3 neue spielbare Minispiele (Maus + Touch): Clutch Defuse, Peek (Fehlstart-Malus) und AK-47 Spray Control."
      ),
    ],
  },
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "UX & GUARDRAILS r123",
    summary: {
      fr: "Accueil réellement désencombré (tiroirs repliables), hiérarchie 3 zones dans MatchRoom et garde-fous sur Jouer safe / Push agressif.",
      en: "Genuinely decluttered Home (collapsible sections), 3-row MatchRoom hierarchy, and guardrails on Play Safe / Aggressive Push.",
      es: "Inicio despejado (secciones plegables), jerarquía de 3 zonas en MatchRoom y controles en Jugar seguro / Push.",
      pt: "Início limpo (seções recolhíveis), hierarquia de 3 zonas no MatchRoom e travas em Jogar seguro / Push.",
      ru: "Разгруженный главный экран, 3-рядная иерархия MatchRoom и лимиты на Сейв / Агрессивный пуш.",
      de: "Aufgeräumtes Home (Klappbereiche), 3-Zonen-MatchRoom und Schutz für Sicher / Aggressiv.",
    },
    items: [
      item("ui",
        "Accueil désencombré pour les nouveaux joueurs : Mini-jeux & Workshop, Profil 5 axes & Checklist et Objectifs de saison repliés par défaut jusqu'aux premiers matchs.",
        "Decluttered Home for new players: Minigames & Workshop, 5-axis Profile & Checklist, and Season Objectives collapsed by default early on.",
        "Inicio despejado para nuevos jugadores: Minijuegos/Workshop, Perfil/Checklist y Objetivos plegados al inicio.",
        "Início limpo para novos jogadores: Minijogos/Workshop, Perfil/Checklist e Objetivos recolhidos no início.",
        "Разгруженный главный экран: Мини-игры/Workshop, Профиль/Чеклист и Цели сезона свёрнуты в начале карьеры.",
        "Aufgeräumtes Home für Neulinge: Minispiele/Workshop, Profil/Checkliste und Saisonziele anfangs eingeklappt."
      ),
      item("fix",
        "Garde-fous complets MatchRoom : recharge de 1 round après un Push agressif, malus -4% si Jouer safe est spammé 3× de suite, verrou anti-spam 320 ms unifié, compteur Timeout (1/1 / 0/1) et séparation claire Actions / Calls / Outils.",
        "Full MatchRoom guardrails: 1-round cooldown after Aggressive Push, -4% penalty for spamming Play Safe 3× in a row, unified 320ms anti-spam lock, explicit Timeout (1/1 / 0/1), and clear Actions / Calls / Tools separation.",
        "Controles completos en MatchRoom: recarga de 1 ronda tras Push, malus -4% por spam seguro, bloqueo 320 ms unificado, Timeout (1/1 / 0/1) y separación clara.",
        "Travas completas no MatchRoom: recarga de 1 round após Push, penalidade -4% por spam seguro, bloqueio 320 ms, Timeout (1/1 / 0/1) e separação clara.",
        "Полные ограничители MatchRoom: откат 1 раунд после Пуша, штраф -4% за спам Сейва, единый блок 320 мс, Timeout (1/1 / 0/1) и чёткие блоки.",
        "Voller MatchRoom-Schutz: 1 Runde Cooldown nach Push, -4% Malus bei 3× Sicher, 320ms-Sperre, Timeout (1/1 / 0/1) und klare Trennung."
      ),
    ],
  },
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "UX & GUARDRAILS r122",
    summary: {
      fr: "Guide débutant 3 étapes, Accueil/sidebar allégés et garde-fous anti-spam/adaptation dans MatchRoom.",
      en: "3-step onboarding guide, cleaner Home/sidebar hierarchy, and anti-spam/adaptation guardrails in MatchRoom.",
      es: "Guía inicial de 3 pasos, Inicio/barra lateral más claros y controles anti-spam/adaptación en MatchRoom.",
      pt: "Guia inicial de 3 passos, Início/sidebar mais limpos e travas anti-spam/adaptação no MatchRoom.",
      ru: "3-шаговый гид новичка, разгруженный экран и защита от спама/адаптация в MatchRoom.",
      de: "3-Schritte-Guide, aufgeräumteres Home/Sidebar-Layout und Anti-Spam/Adaption in MatchRoom.",
    },
    items: [
      item("new",
        "Guide rapide 3 étapes en haut de l'Accueil (matin → 1er Faceit → mois suivant), masquable et masqué automatiquement après 3 matchs.",
        "3-step Quick Guide card at the top of Home (morning → 1st Faceit → next month), dismissible and auto-hidden after 3 matches.",
        "Guía rápida de 3 pasos arriba del Inicio (mañana → 1er Faceit → siguiente mes), ocultable.",
        "Guia rápido de 3 passos no topo do Início (manhã → 1º Faceit → próximo mês), ocultável.",
        "Быстрый гид из 3 шагов сверху (утро → 1-й Faceit → след. месяц), можно скрыть.",
        "3-Schritte-Kurzguide oben auf Home (Morgen → 1. Faceit → nächster Monat), ausblendbar."
      ),
      item("ui",
        "Accueil & sidebar allégés : Objectifs de saison repliés par défaut pour les nouveaux joueurs (< 3 matchs) et onglets avancés adoucis visuellement au départ.",
        "Calmer Home & sidebar: Season Objectives collapsed by default for new players (< 3 matches) and late-game tabs visually softened at start.",
        "Inicio y barra lateral más limpios: Objetivos de temporada plegados al inicio y pestañas avanzadas suavizadas.",
        "Início e sidebar mais limpos: Objetivos da temporada recolhidos no início e abas avançadas suavizadas.",
        "Чище главный экран и меню: цели сезона свёрнуты для новичков (< 3 матчей), поздние вкладки приглушены.",
        "Ruhigeres Home & Sidebar: Saisonziele für Neulinge eingeklappt (< 3 Matches), späte Tabs dezent dargestellt."
      ),
      item("fix",
        "Garde-fous MatchRoom : verrou anti-double-clic de 320 ms après un tir, pénalité d'adaptation ennemie (-6% / -12%) si tu spammes le même call tactique, et badge de contexte (CT/T • PISTOL/BUY/ECO).",
        "MatchRoom guardrails: 320ms anti-spam lock after shooting, enemy adaptation penalty (-6% / -12%) for repeating the same tactical call, and round context badge (CT/T • PISTOL/BUY/ECO).",
        "Controles en MatchRoom: bloqueo anti-spam de 320 ms tras disparar, penalización por repetir call (-6% / -12%) y etiqueta de contexto.",
        "Travas no MatchRoom: bloqueio anti-spam de 320 ms após atirar, penalidade por repetir call (-6% / -12%) e tag de contexto.",
        "Ограничители MatchRoom: блок 320 мс после выстрела, штраф за повтор колла (-6% / -12%) и бейдж контекста раунда.",
        "MatchRoom-Schutz: 320ms-Sperre nach dem Schuss, Anpassungsmalus (-6% / -12%) bei wiederholtem Call und Rundenkontext-Badge."
      ),
    ],
  },
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "ROSTERS r121",
    summary: {
      fr: "Déduplication complète REAL+EXTRA sur 2020–2026, Liquid 2016/2018, Cloud9/SK 2018 et équipes T3 fictives 2014–2026.",
      en: "Full REAL+EXTRA deduplication for 2020–2026, Liquid 2016/2018, Cloud9/SK 2018, and fictional T3 orgs 2014–2026.",
      es: "Deduplicación completa REAL+EXTRA en 2020–2026, Liquid 2016/2018, Cloud9/SK 2018 y equipos T3 ficticios.",
      pt: "Deduplicação completa REAL+EXTRA em 2020–2026, Liquid 2016/2018, Cloud9/SK 2018 e times T3 fictícios.",
      ru: "Полная дедупликация REAL+EXTRA 2020–2026, Liquid 2016/2018, Cloud9/SK 2018 и вымышленные T3-клубы.",
      de: "Vollständige REAL+EXTRA-Deduplizierung 2020–2026, Liquid 2016/2018, Cloud9/SK 2018 und fiktive T3-Teams.",
    },
    items: [
      item("fix",
        "Corrections historiques REAL+EXTRA : 0 doublon sur 2020–2026 fusionnés (Spinx/ENCE → valde, Gambit 2022, tN1R/HeavyGod Cloud9 → magnojez, RpK/Baguette Force 2020), s1mple Liquid 2016 → koosta, Stewie2K Liquid/Cloud9/SK 2018 → TACO / Golden+kioShiMa / yel+felps+trk+chelo, et T3 fictives nettoyées sur 2014–2026.",
        "Historical REAL+EXTRA fixes: 0 duplicates across merged 2020–2026 (Spinx/ENCE → valde, Gambit 2022, tN1R/HeavyGod Cloud9 → magnojez, RpK/Baguette Force 2020), Liquid 2016 s1mple → koosta, Liquid/Cloud9/SK 2018 Stewie2K → TACO / Golden+kioShiMa / yel+felps+trk+chelo, and fictional T3 rosters cleaned 2014–2026.",
        "Correcciones históricas REAL+EXTRA: 0 duplicados en 2020–2026 fusionado, Liquid 2016/2018, Cloud9/SK 2018 y T3 ficticios 2014–2026 limpios.",
        "Correções históricas REAL+EXTRA: 0 duplicados em 2020–2026 mesclado, Liquid 2016/2018, Cloud9/SK 2018 e T3 fictícios 2014–2026 limpos.",
        "Исторические правки REAL+EXTRA: 0 дублей в объединённых 2020–2026, Liquid 2016/2018, Cloud9/SK 2018 и очищенные T3-клубы 2014–2026.",
        "Historische REAL+EXTRA-Korrekturen: 0 Duplikate in 2020–2026, Liquid 2016/2018, Cloud9/SK 2018 und bereinigte fiktive T3-Teams 2014–2026."
      ),
    ],
  },
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "ROSTERS r120",
    summary: {
      fr: "Déduplication stricte des rosters 2020–2026 (0 doublon inter-équipes hors homonyme NiKo/niko).",
      en: "Strict 2020–2026 roster deduplication (0 cross-team duplicates excl. NiKo/niko homonym).",
      es: "Deduplicación estricta de plantillas 2020–2026 (0 duplicados entre equipos).",
      pt: "Deduplicação estrita de elencos 2020–2026 (0 duplicados entre equipes).",
      ru: "Строгая дедупликация составов 2020–2026 (0 дублей между командами).",
      de: "Strikte Kader-Deduplizierung 2020–2026 (0 teamübergreifende Duplikate).",
    },
    items: [
      item("fix",
        "Rosters 2020–2026 nettoyés : 0 doublon inter-équipes (chelo/MIBR 2022, ICY/Cloud9 2025–2026 et équipes T3 fictives Karmine Corp Acad., Hexagone Esport, Nordic Pulse, Baguette Force) + test Vitest dédié.",
        "Cleaned 2020–2026 rosters: 0 cross-team duplicates (chelo/MIBR 2022, ICY/Cloud9 2025–2026, and fictional T3 orgs Karmine Corp Acad., Hexagone Esport, Nordic Pulse, Baguette Force) + Vitest guard.",
        "Plantillas 2020–2026 limpias: 0 duplicados entre equipos (chelo/MIBR 2022, ICY/Cloud9 2025–2026 y equipos T3 ficticios) + test Vitest.",
        "Elencos 2020–2026 limpos: 0 duplicados entre equipes (chelo/MIBR 2022, ICY/Cloud9 2025–2026 e times T3 fictícios) + teste Vitest.",
        "Составы 2020–2026 очищены: 0 дублей между командами (chelo/MIBR 2022, ICY/Cloud9 2025–2026 и вымышленные T3-клубы) + Vitest-тест.",
        "Kader 2020–2026 bereinigt: 0 teamübergreifende Duplikate (chelo/MIBR 2022, ICY/Cloud9 2025–2026 und fiktive T3-Teams) + Vitest-Test."
      ),
    ],
  },
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "QA SWEEP r119",
    summary: {
      fr: "Passe de nettoyage QA Red Team 3 agents + ré-audit indépendant (E2E navigateur, ères/données et boucles de gameplay).",
      en: "Cleanup pass from the 3-agent QA Red Team sweep + independent re-audit (browser E2E, eras/data, and gameplay loops).",
      es: "Limpieza tras la campaña QA Red Team de 3 agentes + re-auditoría independiente.",
      pt: "Limpeza após a campanha QA Red Team de 3 agentes + reauditoria independente.",
      ru: "Очистка после QA Red Team проверки 3 агентов + независимый ре-аудит.",
      de: "Cleanup nach dem 3-Agenten QA-Red-Team-Sweep + unabhängigem Re-Audit.",
    },
    items: [
      item("fix",
        "Premier lancement & mobile : bannière UPDATE masquée sur une nouvelle session vide, overflow StartScreen/topbar corrigé à 390px, anniversaire clampé selon le mois et espacement du sélecteur de défi corrigé.",
        "First launch & mobile: UPDATE banner hidden on fresh empty sessions, StartScreen/topbar 390px clipping fixed, birthday clamped by month, and challenge selector spacing fixed.",
        "Primer inicio y móvil: banner UPDATE oculto en sesiones nuevas, clipping 390px de StartScreen/topbar corregido, cumpleaños limitado por mes y espaciado del selector de desafío corregido.",
        "Primeiro acesso e mobile: banner UPDATE oculto em sessões novas, corte 390px no StartScreen/topbar corrigido, aniversário limitado por mês e espaçamento do seletor corrigido.",
        "Первый запуск и мобильный вид: баннер UPDATE скрыт при чистом старте, обрезка 390px на StartScreen/topbar исправлена, день рождения ограничен по месяцу и поправлены отступы.",
        "Erststart & Mobil: UPDATE-Banner bei frischem Start ausgeblendet, 390px-Clipping auf StartScreen/Topbar behoben, Geburtstag nach Monat begrenzt und Challenge-Abstand korrigiert."
      ),
      item("fix",
        "Gameplay & économie : déblocage jour 30 quand énergie < 12%, garde énergie sur CompsTab, quotas FPL/Rank S (4/mois) & Démos (1/jour), région ESEA dynamique et rencontres post-match ESEA.",
        "Gameplay & economy: day-30 softlock escape when energy < 12%, energy guards in CompsTab, FPL/Rank S (4/mo) & Demos (1/day) quotas, dynamic ESEA region, and ESEA post-match encounters.",
        "Gameplay y economía: salida del día 30 con energía < 12%, controles de energía en CompsTab, cuotas FPL (4/mes) y Demos (1/día), región ESEA dinámica y encuentros post-partido ESEA.",
        "Gameplay e economia: saída no dia 30 com energia < 12%, travas de energia em CompsTab, cotas FPL (4/mês) e Demos (1/dia), região ESEA dinâmica e encontros pós-jogo ESEA.",
        "Геймплей и экономика: выход с 30-го дня при энергии < 12%, проверки энергии в CompsTab, лимиты FPL (4/мес) и Demos (1/день), динамический регион ESEA и встречи после матчей ESEA.",
        "Gameplay & Wirtschaft: Tag-30-Ausweg bei Energie < 12%, Energie-Checks in CompsTab, FPL- (4/Mon.) & Demo-Limits (1/Tag), dynamische ESEA-Region und ESEA-Begegnungen."
      ),
      item("fix",
        "Données, ères & i18n : doublon zeves/zEVES corrigé (London Conspiracy), minYear mentor appliqué à l'exécution, bannedPros month=0, souvenirs Inferno/Cache corrigés, ratings Top 20 selon l'ère + Scène Pro/hints/FPL/Timeline localisés.",
        "Data, eras & i18n: zeves/zEVES duplicate fixed (London Conspiracy), runtime mentor minYear check, bannedPros month=0 default, Inferno/Cache souvenirs fixed, era-based Top 20 ratings + localized Pro Scene/hints/FPL/Timeline.",
        "Datos, eras e i18n: duplicado zeves/zEVES corregido, minYear de mentor en ejecución, bannedPros month=0, souvenirs Inferno/Cache corregidos, ratings Top 20 por era y textos localizados.",
        "Dados, eras e i18n: duplicado zeves/zEVES corrigido, minYear de mentor em execução, bannedPros month=0, souvenirs Inferno/Cache corrigidos, ratings Top 20 por era e textos localizados.",
        "Данные, эры и i18n: убран дубль zeves/zEVES, проверка minYear наставников, bannedPros month=0, исправлены сувениры Inferno/Cache, рейтинги Топ-20 по эре и локализация.",
        "Daten, Ären & i18n: zeves/zEVES-Duplikat behoben, Mentor-minYear-Prüfung zur Laufzeit, bannedPros month=0, Inferno/Cache-Souvenirs korrigiert, ärenbasierte Top-20-Ratings und Lokalisierung."
      ),
    ],
  },
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "AUDIT FIXES r117",
    summary: {
      fr: "Première vague de correctifs de l'audit complet (ères 2013–2027+, sauvegardes, quotas et cohérence Top 20).",
      en: "First batch of fixes from the full audit (2013–2027+ eras, saves, quotas, and Top 20 consistency).",
      es: "Primera tanda de correcciones de la auditoría completa (eras 2013–2027+, guardados, cuotas y Top 20).",
      pt: "Primeira leva de correções da auditoria completa (eras 2013–2027+, saves, cotas e Top 20).",
      ru: "Первая серия исправлений полного аудита (эры 2013–2027+, сохранения, лимиты и Топ-20).",
      de: "Erste Korrekturrunde aus dem Voll-Audit (Ären 2013–2027+, Saves, Quoten und Top 20).",
    },
    items: [
      item("fix",
        "Cohérence des ères : mentors filtrés par année (minYear), ères s1mple (2014+) / pashaBiceps (≤2019), souvenir Overpass (Master Piece), Pick'Em Coin plafonné à l'Or avant 2019 et joueur live exclu des Top 20 d'années passées.",
        "Era consistency: mentors filtered by year (minYear), s1mple (2014+) / pashaBiceps (≤2019) era bounds, Overpass souvenir (Master Piece), Pick'Em Coin capped at Gold pre-2019, and live player excluded from past-year Top 20.",
        "Coherencia de eras: mentores filtrados por año (minYear), s1mple (2014+) / pashaBiceps (≤2019), souvenir Overpass (Master Piece), Pick'Em Coin limitado a Oro antes de 2019 y jugador excluido de Top 20 pasados.",
        "Coerência de eras: mentores filtrados por ano (minYear), s1mple (2014+) / pashaBiceps (≤2019), souvenir Overpass (Master Piece), Pick'Em Coin limitado a Ouro antes de 2019 e jogador excluído de Top 20 passados.",
        "Согласованность эр: наставники по году (minYear), рамки s1mple (2014+) / pashaBiceps (≤2019), сувенир Overpass (Master Piece), Pick'Em Coin ограничен золотом до 2019 и исключение игрока из прошлых Топ-20.",
        "Ären-Konsistenz: Mentoren nach Jahr (minYear), s1mple (2014+) / pashaBiceps (≤2019), Overpass-Souvenir (Master Piece), Pick'Em Coin bis 2019 auf Gold begrenzt und Live-Spieler aus vergangenen Top 20 ausgeschlossen."
      ),
      item("fix",
        "Sécurité des sauvegardes & quotas : brouillon créateur conservé si annulation d'écrasement, backup protégé si contenu identique, sync cloud stricte (>) et limite mensuelle sur Overgrind (1×/mois) + quota démo (1/jour).",
        "Save safety & quotas: creator draft preserved if overwrite is cancelled, backup untouched on identical save, strict cloud sync (>), monthly Overgrind limit (1×/mo), and daily demo quota (1/day).",
        "Seguridad de guardados y cuotas: borrador conservado si se cancela sobrescritura, backup intacto si es idéntico, sync en la nube estricto (>), Overgrind limitado (1×/mes) y cuota diaria de demo (1/día).",
        "Segurança de saves e cotas: rascunho mantido ao cancelar sobrescrita, backup intacto se idêntico, sync cloud estrito (>), Overgrind limitado (1×/mês) e cota diária de demo (1/dia).",
        "Защита сохранений и лимиты: черновик сохраняется при отмене перезаписи, бэкап не перезаписывается тем же состоянием, строгий синк облака (>), Overgrind 1×/мес и лимит демо 1/день.",
        "Save-Sicherheit & Quoten: Entwurf bleibt bei Abbruch erhalten, Backup bei identischem Stand unverändert, strikter Cloud-Sync (>), Overgrind 1×/Monat und Demo-Limit 1/Tag."
      ),
      item("ui",
        "Barre rapide clarifiée : libellé explicite X/6 AP/mois et état Fin du mois affiché sur le bouton Dormir au jour 30.",
        "Clearer quick strip: explicit X/6 AP/mo label and End of month state on the Sleep button at day 30.",
        "Barra rápida más clara: etiqueta explícita X/6 AP/mes y estado Fin de mes en el botón Dormir el día 30.",
        "Barra rápida mais clara: rótulo explícito X/6 AP/mês e estado Fim do mês no botão Dormir no dia 30.",
        "Понятнее верхняя панель: явная подпись X/6 AP/мес и статус Конец месяца на кнопке сна на 30-й день.",
        "Klarere Schnellleiste: explizites X/6 AP/Mon.-Label und Monatsende-Status am Schlafen-Button ab Tag 30."
      ),
    ],
  },
  {
    version: "0.0.1+",
    date: "2026-12-28",
    tag: "HOTFIX SAVE",
    summary: {
      fr: "Correctif critique v0.0.1+ (r91–r115) : reprise automatique de ta partie après ↻ Actualiser, confirmation obligatoire avant d'écraser un slot occupé et helper restoreBackupFromSlot.",
      en: "Critical hotfix v0.0.1+ (r91–r115): auto-resumes your active career after ↻ Refresh, requires confirmation before overwriting an occupied save slot, and adds restoreBackupFromSlot.",
      es: "Corrección crítica v0.0.1+ (r91–r115): reanudación automática tras ↻ Actualizar, confirmación antes de sobrescribir un slot ocupado y helper restoreBackupFromSlot.",
      pt: "Correção crítica v0.0.1+ (r91–r115): retomada automática após ↻ Atualizar, confirmação antes de sobrescrever slot ocupado e helper restoreBackupFromSlot.",
      ru: "Критическое исправление v0.0.1+ (r91–r115): автовозврат к карьере после ↻ Обновить, подтверждение перед перезаписью слота и restoreBackupFromSlot.",
      de: "Kritischer Hotfix v0.0.1+ (r91–r115): automatisches Fortsetzen nach ↻ Aktualisieren, Bestätigung vor Überschreiben belegter Slots & restoreBackupFromSlot."
    },
    items: [
      item(
        "fix",
        "Protection des sauvegardes (r115) : applyUpdateRefresh sauvegarde le slot actif et le recharge automatiquement après reload ; handleStart demande désormais confirmation avant d'écraser un slot déjà occupé ; ajout de restoreBackupFromSlot dans saveManager.ts.",
        "Save protection (r115): applyUpdateRefresh persists and auto-resumes the active slot on reload; handleStart now prompts before overwriting an occupied slot; added restoreBackupFromSlot in saveManager.ts.",
        "Protección de guardados (r115): auto-reanudación tras actualizar, confirmación de sobrescritura y restoreBackupFromSlot.",
        "Proteção de saves (r115): retomada automática após atualizar, confirmação de sobrescrita e restoreBackupFromSlot.",
        "Защита сохранений (r115): автовозврат после обновления, подтверждение перезаписи и restoreBackupFromSlot.",
        "Speicherschutz (r115): automatisches Fortsetzen nach Update, Überschreib-Bestätigung & restoreBackupFromSlot."
      ),
      item(
        "fix",
        "Repos journalier & rencontres réalistes (r114) : ajout du bouton 🌙 Dormir (+1j) à côté de Faceit et Mois suivant ; socialEngine.ts respecte strictement les seuils Elo affichés (1800/2300/2800 Elo sur FACEIT) sans jamais débloquer un pro dès le 1er match à bas Elo.",
        "Daily rest & realistic encounters (r114): added 🌙 Sleep (+1d) next to Faceit and Next Month; socialEngine.ts strictly enforces displayed Elo thresholds (1800/2300/2800 Elo on FACEIT) with no low-Elo Day-1 bypass.",
        "Descanso diario y encuentros realistas (r114): botón 🌙 Dormir (+1d) y umbrales Elo exactos (1800/2300/2800) en FACEIT.",
        "Descanso diário e encontros realistas (r114): botão 🌙 Dormir (+1d) e limites Elo exatos (1800/2300/2800) na FACEIT.",
        "Дневной отдых и реалистичные встречи (r114): кнопка 🌙 Спать (+1д) и точные пороги Elo (1800/2300/2800) на FACEIT.",
        "Tägliche Pause & realistische Begegnungen (r114): Button 🌙 Schlafen (+1T) und exakte Elo-Grenzen (1800/2300/2800) auf FACEIT."
      ),
      item(
        "fix",
        "HLTV Top 20 réaliste (r113) : buildHltvYearTop20 exige désormais un contrat pro actif (ou ≥ 3 LANs / S-Tier / Major) ET ≥ 5 matchs joués ; bigEvents reflète les vrais événements (LANs + S-Tier + Majors) et le tie-break privilégie MVPs / Big Events / EVPs au lieu de favoriser artificiellement le joueur.",
        "Realistic HLTV Top 20 (r113): buildHltvYearTop20 now requires an active pro contract (or ≥ 3 LANs / S-Tier / Major) AND ≥ 5 matches played; bigEvents counts real events (LANs + S-Tier + Majors) and tie-breaking favors MVPs / Big Events / EVPs instead of artificial player bias.",
        "HLTV Top 20 realista (r113): exige contrato pro (o ≥ 3 LAN/S-Tier/Major) y ≥ 5 partidos; tie-break justo por MVP/BE/EVP.",
        "HLTV Top 20 realista (r113): exige contrato pro (ou ≥ 3 LAN/S-Tier/Major) e ≥ 5 jogos; tie-break justo por MVP/BE/EVP.",
        "Реалистичный HLTV Top 20 (r113): требуется про-контракт (или ≥ 3 LAN/S-Tier/Major) и ≥ 5 матчей; честный тай-брейк по MVP/BE/EVP.",
        "Realistisches HLTV Top 20 (r113): erfordert aktiven Pro-Vertrag (oder ≥ 3 LANs/S-Tier/Major) und ≥ 5 Matches; fairer Tie-Break nach MVP/BE/EVP."
      ),
      item(
        "new",
        "Boucle Promptcade Niveau 4 (r112) : ajout de runMentalCampSink ($2,500, 1×/mois, -20 Tilt, +15 Mental/Énergie, +2 Rep), runOvergrindRiskReward (-25 Énergie, +2 Aim, +1 Sense, +6 Tilt), computeMetaPrestigeSummary (objectifs réclamés + record Elo), parité exacte du bonus Nemesis (+2% match), badge shine sweep RM-safe + son Web Audio sur Réclamer/Overgrind/Camp mental, et création de PROMPTCADE.md.",
        "Promptcade Level 4 loop (r112): added runMentalCampSink ($2,500, 1×/mo, -20 Tilt, +15 Mental/Energy, +2 Rep), runOvergrindRiskReward (-25 Energy, +2 Aim, +1 Sense, +6 Tilt), computeMetaPrestigeSummary (claimed goals + peak Elo), exact Nemesis +2% match bonus parity, RM-safe shine sweep + Web Audio feedback on Claim/Overgrind/Mental Camp, and PROMPTCADE.md.",
        "Pack Promptcade Nivel 4 (r112): Camp mental ($2,500), Overgrind (+2 Aim / -25 Energía), Prestigio méta, bonus Némesis exacto +2%, shine sweep/sonido y PROMPTCADE.md.",
        "Pack Promptcade Nível 4 (r112): Camp mental ($2,500), Overgrind (+2 Aim / -25 Energia), Prestígio meta, bônus Nêmesis exato +2%, shine sweep/som e PROMPTCADE.md.",
        "Пак Promptcade Уровень 4 (r112): Мент. лагерь ($2,500), Оверграйнд (+2 Aim / -25 Энергии), Престиж, точный бонус Немезиса +2%, shine sweep/звук и PROMPTCADE.md.",
        "Promptcade Level-4-Paket (r112): Mental-Camp ($2,500), Overgrind (+2 Aim / -25 Energie), Meta-Prestige, exakter Nemesis-Bonus +2%, Shine-Sweep/Sound & PROMPTCADE.md."
      ),
      item(
        "new",
        "Boucles actives & marge technique (r111 — Road to 0.0.2) : bouton Réclamer sur SeasonObjectivesCard (récompenses réelles fans/Rep persistées en sauvegarde, anti double-claim), bonus +2% face au Nemesis dans matchRoomEngine.ts, tick mensuel Momentum VRS (+100 fans Comeback / -25 fans Inactif), courbe VRS connectée à state.eloHistory, simulation d'équilibre 10 saisons (120 mois) et découpage save-and-auth / insights-engines dans vite.config.ts.",
        "Active loops & technical headroom (r111 — Road to 0.0.2): Claim button on SeasonObjectivesCard (real persistent fans/Rep rewards, double-claim proof), +2% Nemesis bonus in matchRoomEngine.ts, monthly VRS Momentum tick (+100 Comeback / -25 Inactive fans), VRS chart backed by state.eloHistory, 10-season (120-month) balance simulation, and save-and-auth / insights-engines chunks in vite.config.ts.",
        "Bucles activos y margen técnico (r111): botón Cobrar en SeasonObjectivesCard, bono +2% Némesis en MatchRoom, tick mensual VRS (+100/-25 fans), gráfico conectado a state.eloHistory, simulación de 10 temporadas y split de Vite.",
        "Loops ativos e margem técnica (r111): botão Resgatar em SeasonObjectivesCard, bônus +2% Nêmesis na MatchRoom, tick mensal VRS (+100/-25 fãs), gráfico conectado a state.eloHistory, simulação de 10 temporadas e split no Vite.",
        "Активные механики и тех. запас (r111): кнопка Забрать в SeasonObjectivesCard, бонус +2% против Немезиса в MatchRoom, месячный тик VRS (+100/-25 фанатов), график по state.eloHistory, симуляция 10 сезонов и сплит Vite.",
        "Aktive Loops & technischer Puffer (r111): Abholen-Button in SeasonObjectivesCard, +2% Nemesis-Bonus im MatchRoom, monatlicher VRS-Tick (+100/-25 Fans), echter state.eloHistory-Chart, 10-Saisons-Simulation & Vite-Split."
      ),
      item(
        "new",
        "Pack complet r110 (P1–P8) : fix S4 (hints cooling/decaying distincts, toasts Broadcast/Upgrade 6 langues, regex r108), split mercatoEconomyEngine.ts + HltvFantasyAndDeskCard + HltvArchivedBansCard, SeasonObjectivesCard (3 objectifs + Nemesis H2H), Killfeed HS + flash clutch dans MatchReplay2D, courbe SVG Elo/VRS 12 mois (HltvVrsHistoryCard), Bilan financier annuel + export CSV (AnnualFinanceCard) et contraste thème clair RadarChartSvg.",
        "Full r110 pack (P1–P8): S4 fixes (distinct cooling/decaying hints, 6-lang Broadcast/Upgrade toasts, r108 regex), mercatoEconomyEngine.ts + HltvFantasyAndDeskCard + HltvArchivedBansCard split, SeasonObjectivesCard (3 goals + H2H Nemesis), MatchReplay2D HS killfeed & clutch flash, 12-month Elo/VRS SVG chart (HltvVrsHistoryCard), annual finance CSV recap (AnnualFinanceCard) and RadarChartSvg light-theme contrast.",
        "Pack r110 (P1–P8): fixes S4, split mercatoEconomyEngine/HltvTab, Objetivos y Némesis, killfeed HS en Replay 2D, gráfico Elo/VRS 12m, balance financiero CSV y contraste claro Radar.",
        "Pack r110 (P1–P8): fixes S4, split mercatoEconomyEngine/HltvTab, Metas e Nêmesis, killfeed HS no Replay 2D, gráfico Elo/VRS 12m, balanço financeiro CSV e contraste claro Radar.",
        "Пак r110 (P1–P8): фиксы S4, сплит mercatoEconomyEngine/HltvTab, Цели и Немезис, киллфид HS в 2D-реплее, график Elo/VRS 12м, фин. итог CSV и контраст Radar.",
        "r110-Paket (P1–P8): S4-Fixes, mercatoEconomyEngine/HltvTab-Split, Saisonziele & Nemesis, HS-Killfeed im 2D-Replay, 12M-Elo/VRS-Chart, Finanzbilanz CSV & Radar-Kontrast."
      ),
      item(
        "new",
        "Momentum VRS, parité Admin & i18n 6 langues (r109) : ajout de computeVrsMomentum() (Actif/Refroidi/Inactif/Comeback) dans em26InsightsEngine.ts avec badge compact dans CompsTab, alignement des plafonds Admin/Save (skin.value 0.05–50 000, année 2013–2100, trophées 30/100/200), localisation 6 langues des moteurs hardcoreAndPrEngine, marketAndDeskEngine, coachLiveAndGearEngine et highlights/anti-cheat MatchRoom, plus formatMoney sur les boissons ShopTab.",
        "VRS Momentum, Admin parity & 6-lang i18n (r109): added computeVrsMomentum() (Active/Cooling/Inactive/Comeback) in em26InsightsEngine.ts with a compact CompsTab badge, aligned Admin/Save caps (skin.value 0.05–50,000, year 2013–2100, trophies 30/100/200), localized hardcoreAndPrEngine, marketAndDeskEngine, coachLiveAndGearEngine and MatchRoom highlights/anti-cheat across 6 languages, plus formatMoney on ShopTab drinks.",
        "Impulso VRS, paridad Admin e i18n 6 idiomas (r109): computeVrsMomentum() en CompsTab, límites Admin/Save alineados (0.05–50 000, 2013–2100, 30/100/200), hardcoreAndPrEngine/marketAndDeskEngine/coachLiveAndGearEngine/highlights en 6 idiomas y formatMoney en bebidas ShopTab.",
        "Embalo VRS, paridade Admin e i18n 6 idiomas (r109): computeVrsMomentum() em CompsTab, limites Admin/Save alinhados (0.05–50 000, 2013–2100, 30/100/200), hardcoreAndPrEngine/marketAndDeskEngine/coachLiveAndGearEngine/highlights em 6 idiomas e formatMoney em bebidas ShopTab.",
        "VRS-импульс, паритет Admin и i18n 6 языков (r109): computeVrsMomentum() в CompsTab, лимиты Admin/Save (0.05–50 000, 2013–2100, 30/100/200), hardcoreAndPrEngine/marketAndDeskEngine/coachLiveAndGearEngine/хайлайты на 6 языках и formatMoney в ShopTab.",
        "VRS-Momentum, Admin-Parität & 6-Sprachen-i18n (r109): computeVrsMomentum() in CompsTab, Admin/Save-Limits angeglichen (0.05–50.000, 2013–2100, 30/100/200), hardcoreAndPrEngine/marketAndDeskEngine/coachLiveAndGearEngine/Highlights in 6 Sprachen & formatMoney bei ShopTab-Drinks."
      ),
      item(
        "new",
        "Replay tactique 2D & polish i18n (r108) : nouveau composant src/components/match/MatchReplay2D.tsx (<canvas> top-down déterministe sans stockage, sites A/B, C4, smokes, tracers, pause Espace, vitesses 1×/2×/4×, mode mouvement réduit) intégré dans MatchRoom + localisation 6 langues des descriptions Private Coaches (CompsTab) et noms Fibre Optique / 10Gbps (ShopTab).",
        "2D tactical replay & i18n polish (r108): new src/components/match/MatchReplay2D.tsx (deterministic zero-storage top-down <canvas>, A/B sites, C4, smoke, tracers, Space pause, 1×/2×/4× speed, reduced-motion toggle) in MatchRoom + 6-lang localization for Private Coaches (CompsTab) and Fiber Optic / 10Gbps labels (ShopTab).",
        "Replay táctico 2D y pulido i18n (r108): nuevo src/components/match/MatchReplay2D.tsx (<canvas> determinista sin almacenamiento, A/B, C4, humo, tracers, Espacio, 1×/2×/4×, RM) en MatchRoom + Private Coaches y Fibra en 6 idiomas.",
        "Replay tático 2D e polimento i18n (r108): novo src/components/match/MatchReplay2D.tsx (<canvas> determinístico sem armazenamento, A/B, C4, smoke, tracers, Espaço, 1×/2×/4×, RM) na MatchRoom + Private Coaches e Fibra em 6 idiomas.",
        "2D тактический реплей и полировка i18n (r108): новый src/components/match/MatchReplay2D.tsx (детерминированный <canvas> без хранения, A/B, C4, смок, трассеры, Пробел, 1×/2×/4×, RM) в MatchRoom + Private Coaches и Оптоволокно на 6 языках.",
        "2D-Taktik-Replay & i18n-Feinschliff (r108): neue src/components/match/MatchReplay2D.tsx (deterministisches <canvas> ohne Speicherbedarf, A/B, C4, Smoke, Tracer, Leertaste, 1×/2×/4×, RM) im MatchRoom + Private Coaches & Glasfaser in 6 Sprachen."
      ),
      item(
        "new",
        "Boîte de réception unifiée (r107) : nouveau moteur src/engine/inboxEngine.ts et modale lazy src/components/modals/InboxDrawer.tsx accessibles depuis la topbar (pastille de non-lus, filtres Tout/Mercato/Tournois/Analyste/Média, Tout lire persistant en localStorage, navigation directe vers l'onglet concerné) en 6 langues.",
        "Unified Inbox (r107): new src/engine/inboxEngine.ts and lazy src/components/modals/InboxDrawer.tsx accessible from the topbar (unread count badge, All/Transfers/Events/Analyst/Media filters, persistent Mark all read in localStorage, direct tab navigation) in 6 languages.",
        "Bandeja unificada (r107): nuevo motor src/engine/inboxEngine.ts y modal lazy src/components/modals/InboxDrawer.tsx desde la barra superior (contador, filtros, Leer todo persistente y navegación directa) en 6 idiomas.",
        "Caixa de entrada unificada (r107): novo motor src/engine/inboxEngine.ts e modal lazy src/components/modals/InboxDrawer.tsx pela barra superior (contador, filtros, Ler tudo persistente e navegação direta) em 6 idiomas.",
        "Единые Входящие (r107): новый модуль src/engine/inboxEngine.ts и lazy-окно src/components/modals/InboxDrawer.tsx из верхней панели (счётчик, фильтры, Прочитать все в localStorage и переходы) на 6 языках.",
        "Zentraler Posteingang (r107): neue Engine src/engine/inboxEngine.ts & lazy Modal src/components/modals/InboxDrawer.tsx in der Topbar (Zähler, Filter, Alle lesen in localStorage & Direktlinks) in 6 Sprachen."
      ),
      item(
        "new",
        "Broadcast Desk pré-match (r106) : nouveau moteur déterministe src/engine/broadcastDeskEngine.ts et composant src/components/match/BroadcastDeskCard.tsx affichant cotes décimales, % Match/Map, comparaison 3 axes (Physique/Moral/Cohésion) et répliques casters contextuelles (Major/Derby/Rivalité/Favori/Outsider) en 6 langues dans MatchRoom.",
        "Pre-match Broadcast Desk (r106): new deterministic src/engine/broadcastDeskEngine.ts and src/components/match/BroadcastDeskCard.tsx displaying decimal odds, Match/Map win %, 3-axis comparison (Physical/Morale/Cohesion), and contextual caster quotes (Major/Derby/Rivalry/Favorite/Underdog) in 6 languages inside MatchRoom.",
        "Broadcast Desk previo (r106): nuevo motor determinista src/engine/broadcastDeskEngine.ts y src/components/match/BroadcastDeskCard.tsx con cuotas decimales, % Partido/Mapa, comparativa de 3 ejes y citas de casters (Major/Derbi/Rivalidad/Favorito/Tapado) en 6 idiomas.",
        "Broadcast Desk pré-jogo (r106): novo motor determinista src/engine/broadcastDeskEngine.ts e src/components/match/BroadcastDeskCard.tsx com odds decimais, % Partida/Mapa, comparativo de 3 eixos e falas de casters (Major/Clássico/Rivalidade/Favorito/Azarão) em 6 idiomas.",
        "Broadcast Desk перед матчем (r106): новый детерминированный модуль src/engine/broadcastDeskEngine.ts и src/components/match/BroadcastDeskCard.tsx с коэффициентами, % на матч/карту, 3 шкалами и репликами кастеров на 6 языках.",
        "Pre-Match Broadcast Desk (r106): neue deterministische Engine src/engine/broadcastDeskEngine.ts & src/components/match/BroadcastDeskCard.tsx mit Dezimalquoten, Match-/Map-%, 3-Achsen-Vergleich & kontextbezogenen Caster-Zitaten in 6 Sprachen."
      ),
      item(
        "new",
        "Pack UX Esports Manager 2026 (r105) : nouveau moteur src/engine/em26InsightsEngine.ts, RadarChartSvg.tsx (SVG pur 0 kB sur Accueil & HltvDetailModals), PreMonthChecklistCard.tsx (alertes cliquables effectif < 5/5, roster lock, décisions en attente, AP restants, moral), aperçu budget après achat dans ShopTab, indice Scout/Agent dans ContractsNegotiationCard et jauge Dynastie (Majors/3) dans CompsTab.",
        "Esports Manager 2026 UX pack (r105): new src/engine/em26InsightsEngine.ts, pure SVG RadarChartSvg.tsx (0 kB lib on Home & HltvDetailModals), PreMonthChecklistCard.tsx (clickable roster < 5/5, lock, pending decisions, AP left & morale alerts), after-buy budget preview in ShopTab, Scout/Agent hint in ContractsNegotiationCard, and Dynasty tracker (Majors/3) in CompsTab.",
        "Pack UX Esports Manager 2026 (r105): nuevo motor src/engine/em26InsightsEngine.ts, RadarChartSvg.tsx (SVG puro en Inicio y HltvDetailModals), PreMonthChecklistCard.tsx (alertas clicables de plantilla < 5/5, lock, decisiones pendientes, AP y moral), vista previa de saldo en ShopTab, pista Scout/Agente en ContractsNegotiationCard y barra Dinastía (Majors/3) en CompsTab.",
        "Pacote UX Esports Manager 2026 (r105): novo motor src/engine/em26InsightsEngine.ts, RadarChartSvg.tsx (SVG puro no Início e HltvDetailModals), PreMonthChecklistCard.tsx (alertas clicáveis elenco < 5/5, lock, decisões pendentes, AP e moral), prévia de saldo em ShopTab, dica Scout/Agente em ContractsNegotiationCard e barra Dinastia (Majors/3) em CompsTab.",
        "UX-пакет Esports Manager 2026 (r105): новый модуль src/engine/em26InsightsEngine.ts, RadarChartSvg.tsx (чистый SVG на Главной и в HltvDetailModals), PreMonthChecklistCard.tsx (кликабельные проверки состава < 5/5, лока, решений, AP и морали), превью остатка в ShopTab, подсказка Скаута/Агента в ContractsNegotiationCard и шкала Династии (Major/3) в CompsTab.",
        "Esports-Manager-2026-UX-Paket (r105): neue Engine src/engine/em26InsightsEngine.ts, RadarChartSvg.tsx (reines SVG auf Start & HltvDetailModals), PreMonthChecklistCard.tsx (klickbare Prüfungen Kader < 5/5, Lock, Entscheidungen, AP & Moral), Budget-Vorschau in ShopTab, Scout-/Agenten-Hinweis in ContractsNegotiationCard & Dynastie-Balken (Majors/3) in CompsTab."
      ),
      item(
        "new",
        "Panel Admin 2.0 (r104) : nouveau moteur src/engine/adminPanelEngine.ts + 4 onglets (Spins & Skins, Ressources & Stats, Carrière, Serveur & QA) en 6 langues, ajout/définition de spins/jetons Souvenir (0–999), free spins garantis (aléatoire/rouge/or), créateur de skins exacts (presets iconiques, rareté, wear/float, StatTrak™, valeur, équipement direct, suppression/vidage), sliders stats 0–100, setters Cash/Org/Elo/Fans/Âge/Date/Major/MVP/Captain, et bouton « Ouvrir Admin Panel » dans AuthModal pour les comptes is_admin.",
        "Admin Panel 2.0 (r104): new src/engine/adminPanelEngine.ts + 4 localized tabs (Spins & Skins, Resources & Stats, Career, Server & QA), custom Souvenir spins/tokens (0–999), guaranteed free spins (random/red/gold), exact custom skin builder (iconic presets, rarity, wear/float, StatTrak™, value, direct equip, remove/clear), 0–100 stat sliders, Cash/Org/Elo/Fans/Age/Date/Major/MVP/Captain setters, and direct 'Open Admin Panel' button inside AuthModal for is_admin accounts.",
        "Panel Admin 2.0 (r104): nuevo motor src/engine/adminPanelEngine.ts + 4 pestañas en 6 idiomas (Spins y Skins, Recursos y Stats, Carrera, Servidor y QA), spins/fichas Souvenir (0–999), spins gratis garantizados (aleatorio/rojo/oro), creador de skins exactos (presets, rareza, desgaste/float, StatTrak™, valor, equipamiento directo, borrar/vaciar), sliders 0–100, ajustes de carrera y botón directo en AuthModal para is_admin.",
        "Painel Admin 2.0 (r104): novo motor src/engine/adminPanelEngine.ts + 4 abas em 6 idiomas (Spins e Skins, Recursos e Stats, Carreira, Servidor e QA), spins/tokens Souvenir (0–999), spins grátis garantidos (aleatório/vermelho/ouro), criador de skins exatas (presets, raridade, desgaste/float, StatTrak™, valor, equipamento direto, remover/limpar), sliders 0–100, ajustes de carreira e botão direto em AuthModal para is_admin.",
        "Админ-панель 2.0 (r104): новый модуль src/engine/adminPanelEngine.ts + 4 вкладки на 6 языках (Спины и Скины, Ресурсы и Статы, Карьера, Сервер и QA), спины/жетоны Souvenir (0–999), бесплатные гарант-спины (случ./красный/золото), конструктор скинов (пресеты, редкость, износ/float, StatTrak™, цена, экипировка, удаление/очистка), слайдеры 0–100 и кнопка в AuthModal для is_admin.",
        "Admin-Panel 2.0 (r104): neue Engine src/engine/adminPanelEngine.ts + 4 Tabs in 6 Sprachen (Spins & Skins, Ressourcen & Stats, Karriere, Server & QA), Souvenir-Spins/Tokens (0–999), garantierte Gratis-Spins (Zufall/Rot/Gold), exakter Skin-Builder (Vorlagen, Seltenheit, Wear/Float, StatTrak™, Wert, Direkt-Ausrüstung, Löschen/Leeren), 0–100-Regler & Direktbutton in AuthModal für is_admin."
      ),
      item(
        "new",
        "Localisation complète des 10 moteurs Mercato & Carrière (r103) : traduction FR/EN/ES/PT/RU/DE + formatMoney(lang) dans mercatoEngine (externalisé dans src/i18n/mercatoEngineText.ts, 1 919 l.), mercatoTradesEngine, mercatoLoansEngine, mercatoAiEngine, mercatoFeedEngine, captainAndTryoutEngine, signatureAndAwardsEngine, mentorsAndCraftEngine, orgOwnerEngine et regionalAndNewgenEngine + câblage des 60 appels UI, toast/log Pick'Em, posts CLIP VIRAL/highlight dans App.tsx et badge Match/Anti-Tilt dans ContractsChemistryCard.",
        "Complete 6-language localization of 10 Mercato & Career engines (r103): localized FR/EN/ES/PT/RU/DE + formatMoney(lang) across mercatoEngine (externalized to src/i18n/mercatoEngineText.ts, 1,875 lines), mercatoTradesEngine, mercatoLoansEngine, mercatoAiEngine, mercatoFeedEngine, captainAndTryoutEngine, signatureAndAwardsEngine, mentorsAndCraftEngine, orgOwnerEngine, and regionalAndNewgenEngine + 60 UI callers wired, Pick'Em toast/log, CLIP VIRAL/highlight posts in App.tsx, and Match/Anti-Tilt badge in ContractsChemistryCard.",
        "Localización completa de 10 motores de Mercado y Carrera (r103): FR/EN/ES/PT/RU/DE + formatMoney(lang) en mercatoEngine (extraído a src/i18n/mercatoEngineText.ts, 1.875 l.), mercatoTradesEngine, mercatoLoansEngine, mercatoAiEngine, mercatoFeedEngine, captainAndTryoutEngine, signatureAndAwardsEngine, mentorsAndCraftEngine, orgOwnerEngine y regionalAndNewgenEngine + 60 llamadas UI conectadas, aviso Pick'Em, CLIP VIRAL/highlight en App.tsx y badge Match/Anti-Tilt.",
        "Localização completa de 10 motores de Mercado e Carreira (r103): FR/EN/ES/PT/RU/DE + formatMoney(lang) em mercatoEngine (extraído para src/i18n/mercatoEngineText.ts, 1.875 l.), mercatoTradesEngine, mercatoLoansEngine, mercatoAiEngine, mercatoFeedEngine, captainAndTryoutEngine, signatureAndAwardsEngine, mentorsAndCraftEngine, orgOwnerEngine e regionalAndNewgenEngine + 60 chamadas UI ligadas, aviso Pick'Em, CLIP VIRAL/highlight em App.tsx e badge Match/Anti-Tilt.",
        "Полная локализация 10 движков меркато и карьеры (r103): FR/EN/ES/PT/RU/DE + formatMoney(lang) в mercatoEngine (вынесен в src/i18n/mercatoEngineText.ts, 1 875 стр.), mercatoTradesEngine, mercatoLoansEngine, mercatoAiEngine, mercatoFeedEngine, captainAndTryoutEngine, signatureAndAwardsEngine, mentorsAndCraftEngine, orgOwnerEngine и regionalAndNewgenEngine + 60 вызовов UI, тост Pick'Em, CLIP VIRAL/хайлайт в App.tsx и значок Match/Anti-Tilt.",
        "Vollständige Lokalisierung von 10 Mercato- & Karriere-Engines (r103): FR/EN/ES/PT/RU/DE + formatMoney(lang) in mercatoEngine (ausgelagert nach src/i18n/mercatoEngineText.ts, 1.875 Z.), mercatoTradesEngine, mercatoLoansEngine, mercatoAiEngine, mercatoFeedEngine, captainAndTryoutEngine, signatureAndAwardsEngine, mentorsAndCraftEngine, orgOwnerEngine & regionalAndNewgenEngine + 60 UI-Aufrufe, Pick'Em-Toast, CLIP VIRAL/Highlight in App.tsx & Match-/Anti-Tilt-Badge."
      ),
      item(
        "new",
        "Localisation moteur 6 langues & extraction HltvDetailModals (r102) : traduction FR/EN/ES/PT/RU/DE de 10 modules moteur (coachRosterMgmtEngine, academyScholarshipEngine, overwatchAndUpgradesEngine, merchAndFanClubEngine, mentalCoachEngine, replayAnalysisEngine, charityAndPortfolioEngine, grandSlamAndCareerProEngine, chemistryAndAttitudeEngine, standInDerbyPinsEngine) + câblage de lang sur tous les appels UI et logs mensuels, extraction de HltvDetailModals.tsx (526 l., HltvTab.tsx ramené de 1 994 à 1 549 l. avec badges/aria-label 6 langues), et durcissement des gardes Vitest r100/r101 + nouvelle suite r102Features.test.ts.",
        "6-language engine localization & HltvDetailModals split (r102): localized 10 engine modules across FR/EN/ES/PT/RU/DE (coachRosterMgmtEngine, academyScholarshipEngine, overwatchAndUpgradesEngine, merchAndFanClubEngine, mentalCoachEngine, replayAnalysisEngine, charityAndPortfolioEngine, grandSlamAndCareerProEngine, chemistryAndAttitudeEngine, standInDerbyPinsEngine) + wired lang across all UI callers and monthly ticks, extracted HltvDetailModals.tsx (526 lines, HltvTab.tsx down from 1,994 to 1,549 lines with 6-lang badges/aria-labels), and hardened r100/r101 Vitest guards plus new r102Features.test.ts.",
        "Localización de 10 motores en 6 idiomas y extracción de HltvDetailModals (r102): traducidos 10 módulos en FR/EN/ES/PT/RU/DE (coachRosterMgmtEngine, academyScholarshipEngine, overwatchAndUpgradesEngine, merchAndFanClubEngine, mentalCoachEngine, replayAnalysisEngine, charityAndPortfolioEngine, grandSlamAndCareerProEngine, chemistryAndAttitudeEngine, standInDerbyPinsEngine) con lang conectado en toda la UI y ciclos mensuales, HltvDetailModals.tsx extraído (526 l., HltvTab.tsx baja de 1.994 a 1.549 l.), guardias Vitest r100/r101 reforzadas y r102Features.test.ts.",
        "Localização de 10 motores em 6 idiomas e extração de HltvDetailModals (r102): traduzidos 10 módulos em FR/EN/ES/PT/RU/DE (coachRosterMgmtEngine, academyScholarshipEngine, overwatchAndUpgradesEngine, merchAndFanClubEngine, mentalCoachEngine, replayAnalysisEngine, charityAndPortfolioEngine, grandSlamAndCareerProEngine, chemistryAndAttitudeEngine, standInDerbyPinsEngine) com lang ligado em toda a UI e ticks mensais, HltvDetailModals.tsx extraído (526 l., HltvTab.tsx cai de 1.994 para 1.549 l.), guardas Vitest r100/r101 reforçadas e r102Features.test.ts.",
        "Локализация 10 движков на 6 языков и вынос HltvDetailModals (r102): переведены 10 модулей на FR/EN/ES/PT/RU/DE (coachRosterMgmtEngine, academyScholarshipEngine, overwatchAndUpgradesEngine, merchAndFanClubEngine, mentalCoachEngine, replayAnalysisEngine, charityAndPortfolioEngine, grandSlamAndCareerProEngine, chemistryAndAttitudeEngine, standInDerbyPinsEngine) с передачей lang во все вызовы UI и ежемесячные тики, вынесен HltvDetailModals.tsx (526 стр., HltvTab.tsx снижен с 1 994 до 1 549 стр.), усилены r100/r101 и добавлен r102Features.test.ts.",
        "6-Sprachen-Lokalisierung von 10 Engines & HltvDetailModals-Auslagerung (r102): 10 Module in FR/EN/ES/PT/RU/DE lokalisiert (coachRosterMgmtEngine, academyScholarshipEngine, overwatchAndUpgradesEngine, merchAndFanClubEngine, mentalCoachEngine, replayAnalysisEngine, charityAndPortfolioEngine, grandSlamAndCareerProEngine, chemistryAndAttitudeEngine, standInDerbyPinsEngine) inkl. lang-Verdrahtung in UI & Monats-Ticks, HltvDetailModals.tsx ausgelagert (526 Z., HltvTab.tsx von 1.994 auf 1.549 Z.), gehärtete r100/r101-Guards & neue r102Features.test.ts."
      ),
      item(
        "new",
        "Grand ménage 6 langues définitif (r101) : traduction intégrale FR/EN/ES/PT/RU/DE sur les 25 derniers fichiers composants (StructureTab, AcademyTab, ContractsTab, CompsTab, ProTeamTab, HltvTab, CasesTab, RelationsTab, EseaTab, FaceitTab, AdminModal, PickemModal, SocialFeedTab, YoutubeTab, DarkMarketTab, HofTab, ContractsMapPoolCard, ErrorBoundary) + les 4 affichages de highlights dans MatchRoom + App.tsx:873 (stickers Major), parseur formatMoney(lang) durci (plancher 53 fichiers), et nouvelle garde Vitest permanente anti-FR hors pickLang/tr().",
        "Definitive 6-language UI sweep (r101): localized all remaining 25 component files across FR/EN/ES/PT/RU/DE (StructureTab, AcademyTab, ContractsTab, CompsTab, ProTeamTab, HltvTab, CasesTab, RelationsTab, EseaTab, FaceitTab, AdminModal, PickemModal, SocialFeedTab, YoutubeTab, DarkMarketTab, HofTab, ContractsMapPoolCard, ErrorBoundary) plus all 4 MatchRoom highlight displays and App.tsx:873 (Major stickers), hardened the formatMoney(lang) parser (53-file floor), and added a permanent Vitest guard blocking hardcoded FR outside pickLang/tr().",
        "Limpieza total en 6 idiomas (r101): traducidos los últimos 25 componentes en FR/EN/ES/PT/RU/DE (StructureTab, AcademyTab, ContractsTab, CompsTab, ProTeamTab, HltvTab, CasesTab, RelationsTab, EseaTab, FaceitTab, AdminModal, PickemModal, SocialFeedTab, YoutubeTab, DarkMarketTab, HofTab, ContractsMapPoolCard, ErrorBoundary), los 4 highlights de MatchRoom y App.tsx:873, parser formatMoney(lang) reforzado (53 archivos) y guardia Vitest anti-FR permanente.",
        "Limpeza total em 6 idiomas (r101): traduzidos os últimos 25 componentes em FR/EN/ES/PT/RU/DE (StructureTab, AcademyTab, ContractsTab, CompsTab, ProTeamTab, HltvTab, CasesTab, RelationsTab, EseaTab, FaceitTab, AdminModal, PickemModal, SocialFeedTab, YoutubeTab, DarkMarketTab, HofTab, ContractsMapPoolCard, ErrorBoundary), os 4 highlights de MatchRoom e App.tsx:873, parser formatMoney(lang) reforçado (53 arquivos) e guarda Vitest anti-FR permanente.",
        "Полная зачистка 6 языков (r101): переведены все оставшиеся 25 компонентов на FR/EN/ES/PT/RU/DE (StructureTab, AcademyTab, ContractsTab, CompsTab, ProTeamTab, HltvTab, CasesTab, RelationsTab, EseaTab, FaceitTab, AdminModal, PickemModal, SocialFeedTab, YoutubeTab, DarkMarketTab, HofTab, ContractsMapPoolCard, ErrorBoundary), все 4 хайлайта в MatchRoom и App.tsx:873, усилен парсер formatMoney(lang) (53 файла) и добавлена постоянная защита Vitest от FR.",
        "Endgültige 6-Sprachen-Bereinigung (r101): alle letzten 25 Komponenten in FR/EN/ES/PT/RU/DE übersetzt (StructureTab, AcademyTab, ContractsTab, CompsTab, ProTeamTab, HltvTab, CasesTab, RelationsTab, EseaTab, FaceitTab, AdminModal, PickemModal, SocialFeedTab, YoutubeTab, DarkMarketTab, HofTab, ContractsMapPoolCard, ErrorBoundary), alle 4 MatchRoom-Highlights & App.tsx:873 lokalisiert, formatMoney(lang)-Parser gehärtet (53 Dateien) und dauerhafter Anti-FR-Vitest-Guard ergänzt."
      ),
      item(
        "new",
        "Cap r100 — ContractsHeaderCard 6 langues, sweep complet formatMoney(lang), Highlight Match Room, E2E r100 & split mercatoTradesEngine : extraction de ContractsHeaderCard (FR/EN/ES/PT/RU/DE + progressbar confiance GM/Coach), passage à formatMoney(..., lang) sur les 11 derniers fichiers composants (zéro appel sans lang garanti par Vitest), pastille Highlight dans MatchRoomBreakdownCard (icône Award), nouveau test Playwright r100-flows (4 scènes AwardsModal EN, SeasonSummaryModal 12m/All, Sponsor minRank + cooldown), extraction de mercatoTradesEngine.ts (659 l., mercatoEngine < 2 000 l.), et correction de la note role=group en 6 langues.",
        "r100 Milestone — 6-language ContractsHeaderCard, full formatMoney(lang) sweep, Match Room Highlight badge, r100 E2E & mercatoTradesEngine split: extracted ContractsHeaderCard (FR/EN/ES/PT/RU/DE + GM/Coach trust progressbar), adopted formatMoney(..., lang) across the final 11 component files (0 missing-lang calls enforced by Vitest), added Highlight badge in MatchRoomBreakdownCard (Award icon), added Playwright r100-flows spec (4-scene EN AwardsModal, SeasonSummaryModal 12m/All, Sponsor minRank + cooldown), split out mercatoTradesEngine.ts (659 lines, mercatoEngine < 2,000 lines), and synced role=group across all 6 languages.",
        "Hito r100 — ContractsHeaderCard en 6 idiomas, sweep total formatMoney(lang), Highlight Match Room, E2E r100 y división mercatoTradesEngine: extraído ContractsHeaderCard (FR/EN/ES/PT/RU/DE + progressbar confianza GM/Coach), formatMoney(..., lang) en los últimos 11 componentes (0 llamadas sin lang), insignia Highlight en MatchRoomBreakdownCard, nuevo E2E r100-flows (4 escenas AwardsModal EN, SeasonSummaryModal 12m/All, Sponsor minRank + cooldown), mercatoTradesEngine.ts (659 l., mercatoEngine < 2.000 l.) y role=group en los 6 idiomas.",
        "Marco r100 — ContractsHeaderCard em 6 idiomas, sweep total formatMoney(lang), Highlight Match Room, E2E r100 e divisão mercatoTradesEngine: extraído ContractsHeaderCard (FR/EN/ES/PT/RU/DE + progressbar confiança GM/Coach), formatMoney(..., lang) nos últimos 11 componentes (0 chamadas sem lang), badge Highlight em MatchRoomBreakdownCard, novo E2E r100-flows (4 cenas AwardsModal EN, SeasonSummaryModal 12m/All, Sponsor minRank + cooldown), mercatoTradesEngine.ts (659 l., mercatoEngine < 2.000 l.) e role=group nos 6 idiomas.",
        "Рубеж r100 — ContractsHeaderCard на 6 языках, полный sweep formatMoney(lang), Highlight в Match Room, E2E r100 и вынос mercatoTradesEngine: вынесен ContractsHeaderCard (FR/EN/ES/PT/RU/DE + progressbar доверия), formatMoney(..., lang) во всех оставшихся 11 компонентах (0 пропусков), значок Highlight в MatchRoomBreakdownCard, E2E r100-flows (4 сцены AwardsModal EN, SeasonSummaryModal 12m/All, Sponsor minRank + cooldown), mercatoTradesEngine.ts (659 стр., mercatoEngine < 2000 стр.) и role=group на 6 языках.",
        "Meilenstein r100 — ContractsHeaderCard in 6 Sprachen, voller formatMoney(lang)-Sweep, Match-Room-Highlight, E2E r100 & mercatoTradesEngine: ContractsHeaderCard ausgelagert (FR/EN/ES/PT/RU/DE + GM-/Coach-Progressbar), formatMoney(..., lang) in allen letzten 11 Komponenten (0 fehlende lang), Highlight-Badge in MatchRoomBreakdownCard, neuer E2E r100-flows (4 AwardsModal-Szenen EN, SeasonSummaryModal 12m/All, Sponsor minRank + Cooldown), mercatoTradesEngine.ts (659 Z., mercatoEngine < 2.000 Z.) und role=group in allen 6 Sprachen."
      ),
      item(
        "new",
        "Chimie d'équipe 2.0, Gala HLTV Awards, narratif Capitaine 6 langues, filtre 12m/Tout du graphique Elo & split mercatoAiEngine : extraction de ContractsChemistryCard (FR/EN/ES/PT/RU/DE + progressbar), traduction complète des 4 scènes d'AwardsModal, des posts/DM/dialogues de crise de captainAndTryoutEngine et de tous les formatMoney de StructureTab, pluriel ES/PT dans SponsorNegotiationCard, filtre 12m/Tout + badge Δ Elo dans CareerChartSvg (role=group + title), et extraction de mercatoAiEngine.ts (262 l. au total, ~229 l. déplacées de mercatoEngine.ts).",
        "6-language Team Chemistry 2.0, HLTV Awards Gala, Captain narratives, Elo chart 12m/All filter & mercatoAiEngine split: extracted ContractsChemistryCard (FR/EN/ES/PT/RU/DE + progressbar), localized all 4 AwardsModal gala scenes, captainAndTryoutEngine crisis dialogues/posts/DMs, and all StructureTab formatMoney calls, fixed ES/PT plurals in SponsorNegotiationCard, added 12m/All range filter + Δ Elo badge to CareerChartSvg (role=group + title), and split out mercatoAiEngine.ts (262 lines total).",
        "Química 2.0, Gala HLTV Awards, narrativa Capitán en 6 idiomas, filtro 12m/Todo en gráfico Elo y división mercatoAiEngine: extraído ContractsChemistryCard (FR/EN/ES/PT/RU/DE + progressbar), traducidas las 4 escenas de AwardsModal, los posts/DM/diálogos de captainAndTryoutEngine y formatMoney en StructureTab, plural ES/PT en SponsorNegotiationCard, filtro 12m/Todo + Δ Elo en CareerChartSvg (role=group + title) y extraído mercatoAiEngine.ts (262 l.).",
        "Química 2.0, Gala HLTV Awards, narrativa Capitão em 6 idiomas, filtro 12m/Tudo no gráfico Elo e divisão mercatoAiEngine: extraído ContractsChemistryCard (FR/EN/ES/PT/RU/DE + progressbar), traduzidas as 4 cenas de AwardsModal, posts/DM/diálogos de captainAndTryoutEngine e formatMoney em StructureTab, plural ES/PT em SponsorNegotiationCard, filtro 12m/Tudo + Δ Elo em CareerChartSvg (role=group + title) e extraído mercatoAiEngine.ts (262 l.).",
        "Химия команды 2.0, Гала HLTV Awards, тексты капитана на 6 языках, фильтр 12м/Все на графике Elo и вынос mercatoAiEngine: вынесен ContractsChemistryCard (FR/EN/ES/PT/RU/DE + progressbar), переведены 4 сцены AwardsModal, диалоги/посты/DM в captainAndTryoutEngine и все formatMoney в StructureTab, исправлено мн. число ES/PT в SponsorNegotiationCard, добавлены 12м/Все и Δ Elo в CareerChartSvg (role=group + title) и вынесен mercatoAiEngine.ts (262 стр.).",
        "Teamchemie 2.0, HLTV-Awards-Gala, Kapitäns-Story in 6 Sprachen, Elo-Diagramm 12M/Alle & mercatoAiEngine-Auslagerung: ContractsChemistryCard ausgelagert (FR/EN/ES/PT/RU/DE + progressbar), alle 4 AwardsModal-Szenen, captainAndTryoutEngine-Dialoge/Posts/DMs sowie alle StructureTab-formatMoney-Aufrufe übersetzt, ES/PT-Plural in SponsorNegotiationCard korrigiert, 12M/Alle + Δ Elo in CareerChartSvg (role=group + title) ergänzt und mercatoAiEngine.ts (262 Z.) ausgelagert."
      ),
      item(
        "new",
        "Bureau du Capitaine 6 langues, Derby/Rivalité & Breakdown post-match, Sponsors Marques négociables & split mercatoLoansEngine : extraction de ContractsCaptainCard (FR/EN/ES/PT/RU/DE), bannière Derby/Rivalité dans MatchRoomBriefingCard (+ H2H masqué en FACEIT-Mix), MatchRoomBreakdownCard en barres CSS (Rating CT/T, duels d'ouverture, calls tactiques), signature + négociation 3 leviers des Brand Sponsors (1×/mois, plafonnée par ère et persistée), extraction de mercatoLoansEngine.ts (629 l. extraites de mercatoEngine.ts), et correctifs S4 r97 (TOI dans AwardsModal/EseaTab, handleDeleteSlot 6 langues, formatMoney(lang) dans ShopTab/StartScreen/ContractsTab, garde-fous NaN sur accept/counter).",
        "6-language Captain's Desk, Derby/Rivalry & Post-Match Breakdown, negotiable Brand Sponsors & mercatoLoansEngine split: extracted ContractsCaptainCard (FR/EN/ES/PT/RU/DE), Derby/Rivalry banner in MatchRoomBriefingCard (+ H2H hidden in FACEIT Mix), pure CSS MatchRoomBreakdownCard (CT/T rating, opening duels, tactical calls), sign + 3-lever Brand Sponsor negotiation (1×/mo, era-capped and persisted), mercatoLoansEngine.ts split (629 lines extracted from mercatoEngine.ts), and r97 S4 fixes (YOU badges in AwardsModal/EseaTab, 6-lang handleDeleteSlot, formatMoney(lang) in ShopTab/StartScreen/ContractsTab, NaN sanitization on accept/counter).",
        "Oficina del Capitán en 6 idiomas, Derbi/Rivalidad y Breakdown postpartido, Patrocinadores negociables y división mercatoLoansEngine: extraído ContractsCaptainCard (FR/EN/ES/PT/RU/DE), banner Derbi/Rivalidad en MatchRoomBriefingCard (+ H2H oculto en Mix FACEIT), MatchRoomBreakdownCard en barras CSS, firma y negociación 3 palancas de Brand Sponsors (1×/mes, límite por era persistido), mercatoLoansEngine.ts extraído (629 l.) y ajustes S4 r97 (TÚ en AwardsModal/EseaTab, handleDeleteSlot 6 idiomas, formatMoney(lang) en ShopTab/StartScreen/ContractsTab).",
        "Escritório do Capitão em 6 idiomas, Dérbi/Rivalidade e Breakdown pós-jogo, Patrocinadores negociáveis e divisão mercatoLoansEngine: extraído ContractsCaptainCard (FR/EN/ES/PT/RU/DE), banner Dérbi/Rivalidade em MatchRoomBriefingCard (+ H2H oculto no Mix FACEIT), MatchRoomBreakdownCard em barras CSS, assinatura e negociação 3 alavancas de Brand Sponsors (1×/mês, limite por era persistido), mercatoLoansEngine.ts extraído (629 l.) e ajustes S4 r97 (VC em AwardsModal/EseaTab, handleDeleteSlot 6 idiomas, formatMoney(lang) em ShopTab/StartScreen/ContractsTab).",
        "Кабинет капитана на 6 языках, Дерби/Соперничество и разбор после матча, переговоры со спонсорами и вынос mercatoLoansEngine: вынесен ContractsCaptainCard (FR/EN/ES/PT/RU/DE), баннер дерби/соперничества в MatchRoomBriefingCard (+ H2H скрыт в FACEIT-миксе), CSS-карточка MatchRoomBreakdownCard, подпись и 3 рычага бренд-спонсоров (1×/мес, лимиты эпохи в сейве), вынесен mercatoLoansEngine.ts (629 стр.) и правки S4 r97 (ВЫ в AwardsModal/EseaTab, handleDeleteSlot на 6 языках, formatMoney(lang) в ShopTab/StartScreen/ContractsTab).",
        "Kapitäns-Büro in 6 Sprachen, Derby/Rivalität & Post-Match-Analyse, verhandelbare Marken-Sponsoren & mercatoLoansEngine-Auslagerung: ContractsCaptainCard ausgelagert (FR/EN/ES/PT/RU/DE), Derby-/Rivalitäts-Banner in MatchRoomBriefingCard (+ H2H im FACEIT-Mix ausgeblendet), reine CSS-MatchRoomBreakdownCard, Abschluss & 3-Hebel-Verhandlung für Marken-Sponsoren (1×/Mon., ära-limitiert & gespeichert), mercatoLoansEngine.ts ausgelagert (629 Z.) und r97-S4-Fixes (DU-Badges in AwardsModal/EseaTab, 6-Sprachen-handleDeleteSlot, formatMoney(lang) in ShopTab/StartScreen/ContractsTab)."
      ),
      item(
        "new",
        "Briefing avant-match (Match Room), Négociation de contrat 3 leviers (1×/mois, scalée par ère/tier), extraction HLTV Top 20 & cleanup locales Intl : carte repliable Veto Intel (biais CT/T, H2H d'équipe exact, reco keep/ban par map), leviers salaire max / prime MVP / buyout bas avec garde-fous d'ère/Trade Block/budget org persistés en sauvegarde, extraction HltvTop20Card (badge TOI traduit en 6 langues + fil mercato HLTV), et passage à getIntlLocale dans formatMoney, AcademyTab, EndScreen, YoutubeTab, ContractsMercatoCard, AdminModal, Stream exclusif et Grand Slam (FR/EN/ES/PT/RU/DE).",
        "Pre-match Briefing (Match Room), era-scaled 3-lever Contract Negotiation (1×/mo), HLTV Top 20 extraction & Intl locale cleanup: collapsible Veto Intel card (CT/T bias, exact team H2H, keep/ban map recommendations), max salary / MVP bonus / lower buyout levers with era/Trade Block/org budget guards persisted in saves, extracted HltvTop20Card (localized YOU badge in 6 languages + HLTV mercato feed), and getIntlLocale adopted across formatMoney, AcademyTab, EndScreen, YoutubeTab, ContractsMercatoCard, AdminModal, Exclusive Stream deals, and Grand Slam messages (FR/EN/ES/PT/RU/DE).",
        "Informe previo (Match Room), Negociación de contrato con 3 palancas (1×/mes, escalada por era/tier), extracción HLTV Top 20 y limpieza Intl: tarjeta desplegable Veto Intel (sesgo CT/T, H2H exacto por equipo, reco keep/ban), palancas salario máx. / bono MVP / buyout bajo con límites de era/Trade Block/presupuesto persistidos, HltvTop20Card extraído (etiqueta TÚ en 6 idiomas + feed mercato) y getIntlLocale en formatMoney, AcademyTab, EndScreen, YoutubeTab, ContractsMercatoCard, AdminModal, Stream exclusivo y Grand Slam (FR/EN/ES/PT/RU/DE).",
        "Briefing pré-jogo (Match Room), Negociação de contrato com 3 alavancas (1×/mês, escalada por era/tier), extração HLTV Top 20 e limpeza Intl: card recolhível Veto Intel (viés CT/T, H2H exato por time, reco keep/ban), alavancas salário máx. / bônus MVP / buyout baixo com limites de era/Trade Block/orçamento persistidos, HltvTop20Card extraído (badge VC em 6 idiomas + feed mercato) e getIntlLocale em formatMoney, AcademyTab, EndScreen, YoutubeTab, ContractsMercatoCard, AdminModal, Stream exclusivo e Grand Slam (FR/EN/ES/PT/RU/DE).",
        "Брифинг перед матчем (Match Room), Переговоры по контракту с 3 рычагами (1×/мес, по эпохе/тиру), модуль HLTV Top 20 и зачистка Intl: сворачиваемая карточка Veto Intel (перекос CT/T, точный H2H команд, советы keep/ban), рычаги макс. ЗП / бонус MVP / ниже выкуп с лимитами эпохи/Trade Block/бюджета клуба, вынесен HltvTop20Card (значок ВЫ на 6 языках + лента меркато) и getIntlLocale в formatMoney, AcademyTab, EndScreen, YoutubeTab, ContractsMercatoCard, AdminModal, эксклюзивном стриме и Grand Slam (FR/EN/ES/PT/RU/DE).",
        "Match-Briefing (Match Room), ära-skalierte 3-Hebel-Vertragsverhandlung (1×/Mon.), HLTV-Top-20-Modul & Intl-Bereinigung: klappbare Veto-Intel-Karte (CT/T-Tendenz, exaktes Team-H2H, keep/ban-Empfehlungen), Hebel Höchstgehalt / MVP-Bonus / niedriger Buyout mit Ära-/Trade-Block-/Budget-Grenzen, HltvTop20Card ausgelagert (DU-Badge in 6 Sprachen + Mercato-Feed) und getIntlLocale in formatMoney, AcademyTab, EndScreen, YoutubeTab, ContractsMercatoCard, AdminModal, Exklusiv-Stream und Grand Slam (FR/EN/ES/PT/RU/DE)."
      ),
      item(
        "fix",
        "Formatage numérique natif (getIntlLocale) et toasts médias 6 langues : suppression des derniers toLocaleString(\"fr-FR\" / \"en-US\") dans StartScreen, YoutubeTab et ContractsTab, et traduction des notifications/logs YouTube, Twitch, Sponsors et Collabs en FR/EN/ES/PT/RU/DE.",
        "Native Intl number formatting (getIntlLocale) and 6-language media toasts: removed leftover toLocaleString(\"fr-FR\" / \"en-US\") calls in StartScreen, YoutubeTab, and ContractsTab, and localized YouTube, Twitch, Sponsor, and Collab notifications/logs across FR/EN/ES/PT/RU/DE.",
        "Formato numérico nativo (getIntlLocale) y avisos de medios en 6 idiomas: eliminados los últimos toLocaleString(\"fr-FR\" / \"en-US\") en StartScreen, YoutubeTab y ContractsTab, y traducidos avisos/logs de YouTube, Twitch, patrocinios y collabs en FR/EN/ES/PT/RU/DE.",
        "Formatação numérica nativa (getIntlLocale) e avisos de mídia em 6 idiomas: removidos os últimos toLocaleString(\"fr-FR\" / \"en-US\") em StartScreen, YoutubeTab e ContractsTab, e traduzidos avisos/logs de YouTube, Twitch, patrocínios e collabs em FR/EN/ES/PT/RU/DE.",
        "Нативное форматирование чисел (getIntlLocale) и уведомления медиа на 6 языках: убраны оставшиеся toLocaleString(\"fr-FR\" / \"en-US\") в StartScreen, YoutubeTab и ContractsTab, переведены уведомления YouTube, Twitch, спонсоров и коллабов на FR/EN/ES/PT/RU/DE.",
        "Natives Intl-Zahlenformat (getIntlLocale) & 6-Sprachen-Medienmeldungen: letzte toLocaleString(\"fr-FR\" / \"en-US\")-Aufrufe in StartScreen, YoutubeTab und ContractsTab entfernt sowie YouTube-, Twitch-, Sponsor- und Collab-Meldungen in FR/EN/ES/PT/RU/DE übersetzt."
      ),
      item(
        "fix",
        "Modale Patch Notes remise dans le bon ordre (nouveautés vraiment en haut : r95, r94, r93, r92…) et résumé v0.0.1+ actualisé dans les 6 langues.",
        "Fixed Patch Notes modal ordering (newest truly first: r95, r94, r93, r92…) and updated the v0.0.1+ summary across all 6 languages.",
        "Corregido el orden del modal de Patch Notes (novedades arriba: r95, r94, r93, r92…) y actualizado el resumen v0.0.1+ en los 6 idiomas.",
        "Ordem do modal Patch Notes corrigida (novidades no topo: r95, r94, r93, r92…) e resumo v0.0.1+ atualizado nos 6 idiomas.",
        "Исправлен порядок в окне Patch Notes (свежие записи сверху: r95, r94, r93, r92…) и обновлено описание v0.0.1+ на 6 языках.",
        "Reihenfolge im Patch-Notes-Modal korrigiert (Neueste oben: r95, r94, r93, r92…) und v0.0.1+-Zusammenfassung in allen 6 Sprachen aktualisiert."
      ),
      item(
        "new",
        "Fin du balayage 6 langues (0 isFr / lang === \"fr\" dans tous les écrans), extraction modulaire HLTV, CI Node 24 & E2E Mercato/CSV : suppression des dernières bascules FR/EN dans HltvTab, YoutubeTab (formatage numérique natif des 6 locales), StartScreen et EseaTab ; extraction de HltvDefunctMuseumCard et HltvCalendarModal ; mise à jour des GitHub Actions vers checkout/setup-node v7, configure-pages v6 et upload/deploy-pages v5 (fin du warning Node 20 déprécié) ; et nouveau test E2E couvrant ContractsMercatoCard, filtres/solde net et export CSV réel.",
        "Complete 6-Language UI Sweep (zero isFr / lang === \"fr\" across screens), HLTV Modular Split, Node 24 CI Actions & Mercato/CSV E2E: removed remaining FR/EN toggles in HltvTab, YoutubeTab (native locale number formatting for all 6 langs), StartScreen, and EseaTab; extracted HltvDefunctMuseumCard and HltvCalendarModal; upgraded GitHub Actions to checkout/setup-node v7, configure-pages v6, and upload/deploy-pages v5 (eliminating Node 20 deprecation warnings); and added a real Playwright E2E spec for ContractsMercatoCard, filtered net balance, and CSV download.",
        "Limpieza completa de 6 idiomas (0 isFr / lang === \"fr\" en pantallas), división modular HLTV, CI Node 24 y E2E Mercato/CSV: eliminados los últimos atajos FR/EN en HltvTab, YoutubeTab (formato numérico nativo en 6 idiomas), StartScreen y EseaTab; extraídos HltvDefunctMuseumCard y HltvCalendarModal; actualizadas GitHub Actions a v7/v6/v5 (sin aviso Node 20) y nuevo E2E de ContractsMercatoCard, saldo neto y descarga CSV real.",
        "Limpeza completa de 6 idiomas (0 isFr / lang === \"fr\" nas telas), divisão modular HLTV, CI Node 24 e E2E Mercato/CSV: removidos os últimos atalhos FR/EN em HltvTab, YoutubeTab (formatação numérica nativa nos 6 idiomas), StartScreen e EseaTab; extraídos HltvDefunctMuseumCard e HltvCalendarModal; GitHub Actions atualizadas para v7/v6/v5 (sem aviso Node 20) e novo E2E de ContractsMercatoCard, saldo líquido e download CSV real.",
        "Полная зачистка 6 языков (0 isFr / lang === \"fr\" во всех экранах), модули HLTV, CI Node 24 и E2E Меркато/CSV: убраны оставшиеся FR/EN переключатели в HltvTab, YoutubeTab (нативные локали чисел для 6 языков), StartScreen и EseaTab; вынесены HltvDefunctMuseumCard и HltvCalendarModal; GitHub Actions обновлены до v7/v6/v5 (без предупреждения Node 20) и добавлен E2E тест ContractsMercatoCard, чистого баланса и загрузки CSV.",
        "Vollständige 6-Sprachen-Bereinigung (0 isFr / lang === \"fr\" in allen Screens), HLTV-Module, Node-24-CI & Mercato/CSV-E2E: letzte FR/EN-Schalter in HltvTab, YoutubeTab (native Zahlenformate in 6 Sprachen), StartScreen und EseaTab entfernt; HltvDefunctMuseumCard und HltvCalendarModal ausgelagert; GitHub Actions auf v7/v6/v5 aktualisiert (ohne Node-20-Warnung) und neuer E2E-Test für ContractsMercatoCard, Nettosaldo und echten CSV-Download."
      ),
      item(
        "new",
        "Bureau Mercato 6 langues, Solde net & CSV, Suivi Calls Tactiques, Icônes Lucide & Finition mobile : extraction de ContractsMercatoCard (-290 l. dans ContractsTab), solde net filtré + export CSV direct dans l'historique Mercato, compteur d'efficacité des calls tactiques CT/T en Match Room (✓ lus / ✕ contrés), icônes vectorielles Lucide (ISC, créditées dans CREDITS.md), règle anti-zoom 16px étendue aux tablettes (<= 768px), fin des derniers textes FR/binaires S4 dans App/MatchRoom/HoF et nouveau test Playwright E2E dédié.",
        "6-Language Mercato Desk, Filtered Net Recap & CSV, Tactical Call Tracker, Lucide Icons & Tablet Polish: extracted ContractsMercatoCard (-290 lines from ContractsTab), filtered net balance badge + direct CSV export in Mercato History, live CT/T tactical call efficiency badge in Match Room (✓ reads / ✕ countered), tree-shaken Lucide vector icons (ISC, credited in CREDITS.md), 16px anti-zoom rule extended to tablets (<= 768px), remaining S4 FR/binary strings cleaned up in App/MatchRoom/HoF and a dedicated Playwright E2E spec.",
        "Oficina Mercato 6 idiomas, Saldo neto y CSV, Eficacia táctica, Iconos Lucide y Pulido tablet: extracción de ContractsMercatoCard (-290 líneas), saldo neto filtrado + exportación CSV directa en el historial Mercato, contador de llamadas tácticas CT/T en Match Room, iconos vectoriales Lucide (ISC), regla anti-zoom 16px hasta 768px, limpieza de textos S4 en App/MatchRoom/HoF y nuevo spec Playwright E2E.",
        "Escritório Mercato 6 idiomas, Saldo líquido e CSV, Eficácia tática, Ícones Lucide e Polimento tablet: extração de ContractsMercatoCard (-290 linhas), saldo líquido filtrado + exportação CSV direta no histórico Mercato, contador de calls táticas CT/T na Match Room, ícones vetoriais Lucide (ISC), regra anti-zoom 16px até 768px, limpeza de textos S4 em App/MatchRoom/HoF e novo spec Playwright E2E.",
        "Офис меркато на 6 языках, Чистый баланс и CSV, Статистика коллов, Иконки Lucide и Планшеты: вынесен ContractsMercatoCard (-290 строк), чистый баланс + экспорт CSV в истории меркато, счётчик эффективности коллов CT/T в Match Room, векторные иконки Lucide (ISC), правило 16px без зума до 768px, дочистка строк S4 в App/MatchRoom/HoF и новый Playwright E2E тест.",
        "6-Sprachen-Mercato-Büro, Nettosaldo & CSV, Taktik-Call-Bilanz, Lucide-Icons & Tablet-Feinschliff: ContractsMercatoCard ausgelagert (-290 Zeilen), gefilterter Nettosaldo + direkter CSV-Export im Mercato-Verlauf, Live-Bilanz für CT/T-Taktik-Calls im Match Room, Lucide-Vektoricons (ISC, in CREDITS.md), 16px-Anti-Zoom-Regel bis 768px, verbleibende S4-Texte in App/MatchRoom/HoF bereinigt sowie eigener Playwright-E2E-Test."
      ),
      item(
        "new",
        "Kit Utilitaire Match Room, Filtres Interactifs (Frise & Mercato) & Finition 6 Langues : sélection d'utilitaires en buy phase (Smoke, Flash, Molotov, Kit désamorçage réservé CT, verrouillés en pistol round ou sans budget, déduction réelle & SFX Web Audio), frise chronologique filtrable (Tout / Titres / Transferts + recherche équipe/année), historique Mercato filtrable (Tout / Transferts / Trades / IA, jusqu'à 12 entrées) et suppression des derniers raccourcis binaires FR/EN (isFr) dans Match Room, Hall of Fame et filtres/notifications App (FR, EN, ES, PT, RU, DE).",
        "Match Room Utility Kit, Interactive Filters (Timeline & Mercato) & 6-Language Polish: buy-phase utility selector (Smoke, Flash, Molotov, CT-only Defuse Kit, gated off pistol rounds and insufficient cash, real cost deduction & Web Audio cues), filterable Career Timeline (All / Titles / Transfers + team/year search), filterable Mercato History (All / Transfers / Trades / AI, up to 12 items) and removal of remaining binary FR/EN (isFr) shortcuts in Match Room, Hall of Fame and App log filters/toasts (FR, EN, ES, PT, RU, DE).",
        "Kit de Utilidad Match Room, Filtros Interactivos (Línea Temporal y Mercato) y Pulido 6 Idiomas: selector de utilidades en fase de compra (Humo, Flash, Molotov, Kit desactivación solo CT, bloqueados en pistol round o sin saldo, descuento real y SFX Web Audio), línea temporal filtrable (Todo / Títulos / Fichajes + búsqueda), historial Mercato filtrable (Todo / Fichajes / Trades / IA, hasta 12 entradas) y eliminación de atajos binarios FR/EN (isFr) en Match Room, Hall of Fame y filtros/avisos App (FR, EN, ES, PT, RU, DE).",
        "Kit de Utilitários Match Room, Filtros Interativos (Linha do Tempo e Mercato) e Polimento 6 Idiomas: seletor de utilitários na fase de compra (Smoke, Flash, Molotov, Kit desarme só CT, bloqueados em pistol round ou sem caixa, desconto real e SFX Web Audio), linha do tempo filtrável (Tudo / Títulos / Transferências + busca), histórico Mercato filtrável (Tudo / Transferências / Trocas / IA, até 12 entradas) e remoção de atalhos binários FR/EN (isFr) na Match Room, Hall of Fame e filtros/avisos App (FR, EN, ES, PT, RU, DE).",
        "Набор гранат Match Room, интерактивные фильтры (Хронология и Меркато) и 6 языков: выбор утилит на закупе (Смок, Флеш, Молотов, Набор сапёра только за CT, блокировка в пистолетках и без денег, реальное списание и звуки Web Audio), фильтруемая хронология карьеры (Все / Титулы / Трансферы + поиск), фильтруемая история меркато (Все / Трансферы / Трейды / ИИ, до 12 записей) и удаление оставшихся бинарных FR/EN (isFr) проверок в Match Room, Зале славы и фильтрах/уведомлениях App (FR, EN, ES, PT, RU, DE).",
        "Match-Room-Utility-Kit, interaktive Filter (Zeitachse & Mercato) & 6-Sprachen-Feinschliff: Utility-Auswahl in der Kaufphase (Smoke, Flash, Molotow, CT-exklusives Entschärfungskit, gesperrt in Pistol-Rounds oder ohne Budget, echter Abzug & Web-Audio-Cues), filterbare Karriere-Zeitachse (Alle / Titel / Transfers + Team-/Jahressuche), filterbarer Mercato-Verlauf (Alle / Transfers / Trades / KI, bis zu 12 Einträge) und Entfernung der letzten binären FR/EN-(isFr)-Shortcuts in Match Room, Hall of Fame sowie App-Logfiltern/-Meldungen (FR, EN, ES, PT, RU, DE)."
      ),
      item(
        "new",
        "Perf, Bilan de Saison Visuel, Match Room Momentum/SFX, 2 Nouveaux Arcs & Promptcade : lazy-loading massif (-27% sur le bundle principal, HoF conservé hors-ligne), modale Bilan de Saison interactive (double courbe Elo/Rating avec Peak & meilleur/pire match), barre d'économie comparée + jauge Momentum / série de rounds (🔥 ×N) + badge texte/icône (never color alone) + sons Web Audio variés (headshot/smoke/flash/streak/clutch, ±6% pitch) & haptique mobile, 2 nouveaux arcs narratifs de 3 épisodes (Percée Rookie & Crise de Visa — 6 arcs / 18 épisodes), traduction allemande 100% complète (6 langues natives dans le sélecteur), modularisation (mercatoExports, mercatoFeedEngine, mercatoRosterGuard, ContractsAgentCard, ContractsMapPoolCard, ContractsBottomCards, AppUpdateOverlays, CriticalDialogueModal) et suite de tests scindée.",
        "Performance, Visual Season Summary, Match Room Momentum/SFX, 2 New Arcs & Promptcade Polish: aggressive lazy-loading (-27% main bundle, HoF kept offline-ready), interactive Season Summary modal (dual Elo/Rating curve with peak marker & best/worst match), ally-vs-enemy economy comparison bar + live Momentum / win streak badge (🔥 ×N) + non-color-only round status + pitch-varied Web Audio cues (headshot/smoke/flash/streak/clutch, ±6%) & mobile haptics, 2 new 3-part narrative arcs (Rookie Breakout & Visa Crisis — 6 arcs / 18 episodes), 100% German translations (native language labels), module splits and split regression test suite.",
        "Rendimiento, Resumen de Temporada Visual, Momentum/SFX Match Room, 2 Nuevos Arcos y Pulido Promptcade: lazy-loading (-27% bundle principal, HoF offline), modal interactivo de Resumen (curva doble Elo/Rating y mejor/peor partido), barra de economía comparada + racha en vivo (🔥 ×N) + sonidos Web Audio con variación ±6% y háptica móvil, 2 nuevos arcos de 3 episodios (Explosión Rookie y Crisis de Visa) y traducciones DE completas.",
        "Desempenho, Resumo de Temporada Visual, Momentum/SFX Match Room, 2 Novos Arcos e Polimento Promptcade: lazy-loading (-27% bundle principal, HoF offline), modal interativo de Resumo (curva dupla Elo/Rating e melhor/pior jogo), barra de economia comparada + sequência ao vivo (🔥 ×N) + sons Web Audio com variação ±6% e háptica móvel, 2 novos arcos de 3 episódios (Explosão Rookie e Crise de Visto) e traduções DE completas.",
        "Производительность, Визуальные итоги сезона, Моментум/SFX в Match Room, 2 новые арки и полировка Promptcade: lazy-loading (-27% главного бандла, HoF доступен оффлайн), интерактивные итоги сезона (график Elo/Рейтинга и лучший/худший матч), шкала экономики + серия побед (🔥 ×N) + Web Audio звуки (headshot/smoke/flash/streak/clutch, ±6%) и виброотклик, 2 новые арки по 3 эпизода (Прорыв новичка и Визовый кризис) и полный перевод DE.",
        "Performance, visuelle Saisonbilanz, Match-Room-Momentum/SFX, 2 neue Arcs & Promptcade-Feinschliff: Lazy-Loading (-27% Hauptbundle, HoF offline-fähig), interaktives Saisonbilanz-Modal (Elo-/Rating-Kurve inkl. Peak & bestem/schlechtestem Match), Eco-Vergleichsbalken + Live-Siegesserie (🔥 ×N) + Web-Audio-Cues (headshot/smoke/flash/streak/clutch, ±6%) & Haptik, 2 neue 3-teilige Arcs (Rookie-Durchbruch & Visa-Krise) sowie vollständige DE-Übersetzung."
      ),
      item(
        "new",
        "Match Room 2.0, Arcs Narratifs (3 épisodes) & Mini-jeux Map Pool : choix d'arme & Drop équipier en buy phase (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Drop Rifle), lecture live de l'éco adverse (Full Buy / Force / Eco) et mini killfeed round par round ; 4 arcs narratifs multi-épisodes (Banc & Revanche, Tension IGL/Star, Saga Mercato, Conférence Post-Major) ; 3 mini-jeux interactifs d'entraînement (Aim Reflex, Test Réaction AWP, Smoke Lineup) pour booster le Map Pool ciblé ; Hall of Fame mondial connecté, buffer 40 matchs, scénarios Match Room complets en 6 langues et finitions DE/EndScreen.",
        "Match Room 2.0, 3-Part Career Arcs & Map Pool Minigames: buy-phase loadout & teammate drop (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Drop Rifle), live enemy economy read (Full Buy / Force / Eco) and round-by-round killfeed; 4 multi-step narrative arcs (Bench & Revenge, IGL/Star Clash, Transfer Saga, Post-Major Press); 3 interactive training minigames (Aim Reflex, AWP Reaction Test, Smoke Lineup) boosting targeted Map Pool mastery; connected Global Hall of Fame submission, 40-match buffer, full 6-language Match Room scenarios and DE/EndScreen polish.",
        "Match Room 2.0, Arcos Narrativos (3 episodios) y Minijuegos Map Pool: elección de arma y Drop (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Drop Rifle), lectura de eco rival (Full Buy / Force / Eco) y killfeed ronda a ronda; 4 arcos narrativos de 3 episodios; 3 minijuegos interactivos (Aim, Reacción, Humos) para mejorar tu Map Pool; envío al Hall of Fame global, buffer de 40 partidos y escenarios en 6 idiomas.",
        "Match Room 2.0, Arcos Narrativos (3 episódios) e Minijogos Map Pool: escolha de arma e Drop (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Drop Rifle), leitura de eco rival (Full Buy / Force / Eco) e killfeed round a round; 4 arcos narrativos de 3 episódios; 3 minijogos interativos (Aim, Reação, Smokes) para evoluir o Map Pool; envio ao Hall of Fame global, buffer de 40 partidas e cenários em 6 idiomas.",
        "Match Room 2.0, Сюжетные арки (3 эпизода) и Мини-игры мап-пула: выбор оружия и дроп тиммейту (AK/M4, AWP, MP9/MAC-10, Deagle, Эко, Дроп винтовки), чтение экономики соперника (Фулл-бай / Форс / Эко) и киллфид по раундам; 4 сюжетные арки; 3 интерактивные мини-игры (Аим, Реакция, Смоки) для прокачки карт; отправка в глобальный Зал славы, буфер 40 матчей и сценарии на 6 языках.",
        "Match Room 2.0, Karriere-Arcs (3 Folgen) & Map-Pool-Minispiele: Waffenwahl & Team-Drop (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Rifle-Drop), Gegner-Eco-Read (Full Buy / Force / Eco) & Runden-Killfeed; 4 dreiteilige Story-Arcs (Bank & Revanche, IGL/Star, Transfer-Saga, Post-Major-Presse); 3 interaktive Trainings-Minispiele (Aim, Reaktion, Smokes) für deinen Map-Pool; globale Hall-of-Fame-Einreichung, 40-Match-Puffer & Szenarien in 6 Sprachen."
      ),
      item(
        "new",
        "Bonus 5-Stack FACEIT réel, vraie séparation FACEIT / ESEA & finitions MatchRoom : jouer en 5-Stack avec 4 amis donne maintenant vraiment +3 Elo en victoire (-2 en défaite), et les libellés Solo/Duo/5-Stack reflètent les vrais gains ; vos matchs de ligue et Playoffs ESEA ne polluent plus votre série, alerte anti-tilt, profil CT/T ni l'historique FACEIT (les Playoffs ESEA ne touchent plus votre Elo FACEIT) ; badge CAP 5000 avec le vrai total plafonné, coût en énergie affiché sur chaque bouton ESEA (-16⚡ MatchRoom / -12⚡ Ligue / -6⚡ Sim), plancher Elo cohérent à 100, et fin de match + interview traduites dans les 6 langues.",
        "Real FACEIT 5-Stack bonus, clean FACEIT / ESEA split & MatchRoom polish: queuing 5-Stack with 4 friends now truly grants +3 Elo on wins (-2 on losses), and Solo/Duo/5-Stack labels match real rewards; ESEA league and Playoff matches no longer affect your FACEIT streak, tilt warning, CT/T profile, or Recent FACEIT list (and ESEA Playoffs no longer move FACEIT Elo); CAP 5000 badge shows the true capped total, energy costs appear on every ESEA button (-16⚡ MatchRoom / -12⚡ League / -6⚡ Sim), consistent 100 Elo floor, and post-match banner + interview translated across all 6 languages.",
        "Bonus 5-Stack FACEIT real, separación FACEIT / ESEA y mejoras en MatchRoom: jugar en 5-Stack con 4 amigos ahora da realmente +3 Elo al ganar (-2 al perder) y las etiquetas coinciden; los partidos y Playoffs de ESEA ya no afectan tu racha, alerta tilt, perfil CT/T ni historial FACEIT; aviso CAP 5000 con el total real, coste de energía visible en ESEA (-16⚡ / -12⚡ / -6⚡), piso Elo 100 y entrevista/resultado en 6 idiomas.",
        "Bônus 5-Stack FACEIT real, separação FACEIT / ESEA e melhorias na MatchRoom: jogar em 5-Stack com 4 amigos agora dá realmente +3 Elo na vitória (-2 na derrota) e os rótulos batem com o jogo; partidas e Playoffs da ESEA não afetam mais sua sequência, alerta de tilt, perfil CT/T nem histórico FACEIT; aviso CAP 5000 com o total real, custo de energia visível na ESEA (-16⚡ / -12⚡ / -6⚡), piso Elo 100 e entrevista/resultado em 6 idiomas.",
        "Настоящий бонус 5-Stack FACEIT, разделение FACEIT / ESEA и полировка MatchRoom: игра в 5-Stack с 4 друзьями теперь реально даёт +3 Elo за победу (-2 за поражение), а описания режимов честные; матчи и плей-офф ESEA больше не влияют на серию, тильт, статистику CT/T и историю FACEIT; значок CAP 5000 показывает реальный итог, указана цена по энергии в ESEA (-16⚡ / -12⚡ / -6⚡), единый минимум 100 Elo и экран итогов с интервью на 6 языках.",
        "Echter FACEIT 5-Stack-Bonus, saubere Trennung FACEIT / ESEA & MatchRoom-Feinschliff: 5-Stack mit 4 Freunden gibt jetzt wirklich +3 Elo bei Sieg (-2 bei Niederlage) mit ehrlichen Modus-Infos; ESEA-Liga- und Playoff-Matches beeinflussen weder FACEIT-Serie, Tilt-Warnung, CT/T-Profil noch den FACEIT-Verlauf; CAP-5000-Hinweis zeigt den echten Gesamtwert, Energiekosten stehen auf allen ESEA-Buttons (-16⚡ / -12⚡ / -6⚡), einheitliches Elo-Minimum 100 sowie Ergebnis & Interview in 6 Sprachen."
      ),
      item(
        "new",
        "MatchRoom V4 (Scoreboard Live 5v5, Appels Tactiques CT↔T), Détail Elo FACEIT & Playoffs ESEA Top 4 : scoreboard 5v5 round par round (K/D/A, ADR, HS%, Duels d'ouverture, Clutches, MVP & notes séparées CT vs T) avec bouton compact 📊 Scoreboard et persistance F5 complète ; playbook tactique symétrique selon le side (5 T / 5 CT, verrou Double AWP sur pistol/éco) avec lecture adverse révélée (LU ! / CONTRÉ, 6 langues) ; vrai détail Elo FACEIT appliqué au match (Base ± Série ± MVP), badge série/slump, alerte anti-tilt & profil CT vs T sans double-compte ; bracket Playoffs ESEA Top 4 (Demi-Finale + Finale 1 map jouables en MatchRoom ou simulables, autre demi-finale simulée, médaille Division Champion, prime d'ère & promotion unique garantie).",
        "MatchRoom V4 (Live 5v5 Scoreboard, CT↔T Tactical Playbook), FACEIT Elo Breakdown & ESEA Top 4 Playoffs: round-by-round 5v5 scoreboard (K/D/A, ADR, HS%, Opening Duels, Clutches, MVP & split CT vs T ratings) with collapsible 📊 Scoreboard and full F5 persistence; balanced side-specific tactical calls (5 T / 5 CT, Double AWP gated off pistol/low-cash) with revealed AI counter-calls (READ! / COUNTERED, 6 langs); real FACEIT Elo breakdown applied to actual match delta (Base ± Streak ± MVP), streak/slump badges, anti-tilt warning & de-duplicated CT vs T profile; ESEA Top 4 Playoffs bracket (single-map Semi + Final in MatchRoom or sim, simulated opposite semi, Division Champion trophy, era-scaled prize & one-shot promotion).",
        "MatchRoom V4 (Marcador 5v5, Playbook CT↔T), Detalle Elo FACEIT y Playoffs ESEA Top 4: marcador 5v5 ronda a ronda (K/D/A, ADR, HS%, OP, Clutches, MVP y ratings CT vs T) con F5, playbook simétrico 5T/5CT con lectura IA revelada (6 idiomas), desglose Elo real aplicado al partido (Base ± Racha ± MVP) con alerta anti-tilt y Playoffs ESEA Top 4 (Semi y Final en 1 mapa).",
        "MatchRoom V4 (Placar 5v5, Playbook CT↔T), Detalhe Elo FACEIT e Playoffs ESEA Top 4: placar 5v5 round a round (K/D/A, ADR, HS%, OP, Clutches, MVP e ratings CT vs T) com F5, playbook simétrico 5T/5CT com leitura IA revelada (6 idiomas), detalhe Elo real aplicado à partida (Base ± Série ± MVP) com alerta anti-tilt e Playoffs ESEA Top 4 (Semi e Final em 1 mapa).",
        "MatchRoom V4 (Живая таблица 5v5, тактики CT↔T), Детали Elo FACEIT и Плей-офф ESEA Топ-4: таблица 5v5 по раундам (K/D/A, ADR, HS%, OP, клатчи, MVP и рейтинг CT vs T) с сохранением F5, сбалансированный плейбук 5T/5CT с ответом ИИ (6 языков), реальный расчёт Elo (База ± Серия ± MVP) с защитой от тильта и плей-офф ESEA Топ-4 (Полуфинал и Финал).",
        "MatchRoom V4 (Live-5v5-Scoreboard, CT↔T-Playbook), FACEIT-Elo-Aufschlüsselung & ESEA Top-4-Playoffs: Runden-Scoreboard 5v5 (K/D/A, ADR, HS%, OP, Clutches, MVP & CT-vs-T-Rating) mit F5, symmetrisches Playbook 5T/5CT mit aufgedecktem KI-Konter (6 Sprachen), echte Elo-Aufschlüsselung (Basis ± Serie ± MVP) inkl. Tilt-Warnung & ESEA Top-4-Playoffs (Halbfinale & Finale)."
      ),
      item(
        "ui",
        "Finitions UX Skins & Calendrier HLTV : sélecteur de skin cible (16px anti-zoom iOS, raretés localisées & nom/rareté du sticker visibles), confirmation 2 clics protégée contre le double-tap (350ms, auto-désarmement 4s, alerte si un skin équipé part dans le Trade-Up) et reset réel de invRarity / stickerTargetId (CasesTab) ; fermeture Escape réinitialisant l'année du calendrier HLTV, bloc Événements 6 langues (MàJ/UPD, mois localisés, année affichée si différente), BLAST Pro Series ajusté à 2017+ et pluriels russes exacts (Autographes & Trade-Up) ; labels amis traduits en 6 langues (RelationsTab).",
        "Skins UX & HLTV Calendar Polish: target skin selector (16px iOS zoom-safe, localized rarities & visible sticker name/rarity), double-tap-safe 2-click confirmations (350ms arm delay, 4s auto-disarm, equipped warning in Trade-Up) and hard reset of invRarity / stickerTargetId (CasesTab); Escape resets HLTV calendar year, 6-lang Events card (UPD badge, localized months, event year when cross-year), BLAST Pro Series shifted to 2017+ and exact Russian plurals (Autographs & Trade-Up); 6-lang friend card labels (RelationsTab).",
        "Pulido UX Skins y Calendario HLTV: selector de skin (16px anti-zoom iOS, rarezas traducidas y sticker visible), confirmación 2 clics (350ms, auto-desarme 4s, aviso + equipado) y reset real de invRarity/stickerTargetId; Escape reinicia el año del calendario HLTV, bloque Eventos 6 idiomas (ACT/meses/año), BLAST Pro Series desde 2017 y etiquetas de amigos en 6 idiomas.",
        "Polimento UX Skins e Calendário HLTV: seletor de skin (16px anti-zoom iOS, raridades traduzidas e sticker visível), confirmação 2 cliques (350ms, auto-desarme 4s, aviso + equipado) e reset real de invRarity/stickerTargetId; Escape reinicia o ano do calendário HLTV, bloco Eventos 6 idiomas (ATZ/meses/ano), BLAST Pro Series a partir de 2017 e rótulos de amigos em 6 idiomas.",
        "Полировка UX скинов и календаря HLTV: выбор скина (16px без зума iOS, перевод редкостей и видимый стикер), подтверждение 2 клика (350ms, авто-сброс 4s, + надет.) и сброс invRarity/stickerTargetId; Escape сбрасывает год календаря HLTV, блок событий 6 языков (ОБН/месяцы/год), BLAST Pro Series с 2017, точные склонения RU и карточки друзей.",
        "Skins-UX & HLTV-Kalender-Feinschliff: Ziel-Skin-Auswahl (16px iOS-sicher, übersetzte Seltenheiten & sichtbarer Sticker), 2-Klick-Bestätigung (350ms, 4s-Auto-Disarm, + ausger.) & invRarity/stickerTargetId-Reset; Escape setzt HLTV-Kalenderjahr zurück, 6-Sprachen-Events (AKT/Monate/Jahr), BLAST Pro Series ab 2017 & 6-Sprachen-Freundeslabels."
      ),
      item(
        "new",
        "Finitions Cosmétiques, Tournois HLTV Historiques 2013–2027+, MR15/MR12, Compteur Prochain Major & Filtres Inventaire Skins : correction grammaire Académie (Accueil, 6 langues), retrait du mot technique « Supabase » des titres HoF, tournois HLTV alignés par ère (DreamHack Winter / SLTV / ESL One Cologne / BLAST Pro Series / IEM Katowice / IEM Kraków 2026+) et scores simulés/paris MR15 (<= 2023) vs MR12 (2024+), badge compte à rebours du prochain Major ouvrant le calendrier de la bonne année (modale localisée), traduction 6 langues des descriptions sponsors/streamers (YT/Twitch & Relations), Watch Party, Mentors, boutons staff Pro Team & badges/infobulles HLTV ; filtres rareté auto-réinitialisables, tri par valeur, meilleur drop au prix marché Steam et boutons mobiles adaptés (CasesTab).",
        "Cosmetic Polish, Historical 2013–2027+ HLTV Events, MR15/MR12, Next Major Countdown & Skin Inventory Filters: fixed minor Academy grammar on Home (6 langs), removed internal 'Supabase' wording from HoF headers, aligned HLTV tournaments accurately across eras (2013–2027+ including IEM Kraków 2026+) and MR15 (<= 2023) vs MR12 (2024+) sim/bet scores, added clickable Next Major countdown pill opening the matching calendar year (localized modal), translated remaining CS2 sponsor/streamer descriptions (YT/Twitch & Relations), Watch Party, Mentors, Pro Team staff buttons & HLTV badges/tooltips (6 langs); auto-resetting rarity filters, value sorting, Steam-indexed best-drop pill & mobile-wrapped buttons in CasesTab.",
        "Pulido Cosmético, Torneos HLTV 2013–2027+, MR15/MR12, Contador Próximo Major y Filtros de Skins: gramática Academia corregida (6 idiomas), retiro de 'Supabase' en HoF, torneos HLTV por era (incluido IEM Kraków 2026+) y MR15/MR12 en simulaciones/apuestas, contador del próximo Major con calendario del año exacto, traducciones de sponsors/streamers/Watch Party/Mentores/Pro Team/HLTV y filtros auto-reset + orden por valor + mejor drop Steam en CasesTab.",
        "Polimento Cosmético, Torneios HLTV 2013–2027+, MR15/MR12, Contador Próximo Major e Filtros de Skins: gramática Academia corrigida (6 idiomas), remoção de 'Supabase' no HoF, torneios HLTV por era (incluindo IEM Kraków 2026+) e MR15/MR12 em simulações/apostas, contador do próximo Major com calendário do ano exato, traduções de patrocinadores/streamers/Watch Party/Mentores/Pro Team/HLTV e filtros auto-reset + ordem por valor + melhor drop Steam no CasesTab.",
        "Косметика, исторические турниры HLTV 2013–2027+, MR15/MR12, таймер Мейджора и фильтры скинов: исправлен текст Академии (6 языков), убрано 'Supabase' из заголовков HoF, турниры HLTV по эпохам (включая IEM Kraków 2026+) и MR15/MR12 в симуляции/ставках, таймер следующего Мейджора открывает календарь нужного года, перевод спонсоров/стримеров/Watch Party/наставников/стаффа/HLTV и фильтры редкости со сбросом + сортировка по цене + лучший дроп в CasesTab.",
        "Kosmetik, Historische HLTV-Turniere 2013–2027+, MR15/MR12, Major-Countdown & Skin-Filter: Akademie-Text auf Start (6 Sprachen), 'Supabase' aus HoF-Titeln entfernt, HLTV-Turniere nach Ära (inkl. IEM Kraków 2026+) & MR15/MR12-Scores, Major-Countdown öffnet passendes Kalenderjahr (lokalisiert), Übersetzungen für Sponsoren/Streamer/Watch Party/Mentoren/Staff/HLTV sowie selbst-zurücksetzende Seltenheitsfilter, Wert-Sortierung & Steam-Best-Drop im Skin-Inventar."
      ),
      item(
        "fix",
        "Finition Anglais Secondaire & Micro-Hygiène : traduction 6 langues des derniers verrous Gear Sponsors (Razer / Wooting), actions/descriptions du staff Pro Team, descriptions Case Opening / Vlog LAN, labels Sponsors/Collabs YT/Twitch, indices de rencontre Contacts, Duel de Poste / Pins / Highlights / Top 20 HLTV, description Tryouts Pro & bouton Mois suivant ; alignement du fallback local hz à 60 (ShopTab, saveManager, coachLiveAndGearEngine) et dédoublonnage des 5 adversaires mock de matchRoomEngine (Vexen, Kolden, TaroJP, JarekPL, SantiAR).",
        "Secondary English Polish & Micro-Hygiene: 6-language translations for remaining Gear Sponsor locks (Razer / Wooting), Pro Team staff names/descriptions, Case Opening / LAN Vlog descriptions, YT/Twitch Sponsor/Collab labels, Contacts unlock hints, HLTV Role Duel / Pins / Highlights / Top 20, Pro Tryouts description & Next Month button; aligned hz fallback to 60 (ShopTab, saveManager, coachLiveAndGearEngine) and deduplicated all 5 matchRoomEngine mock opponents (Vexen, Kolden, TaroJP, JarekPL, SantiAR).",
        "Pulido Inglés Secundario y Micro-Higiene: traducción de bloqueos Razer/Wooting, staff Pro Team, Case Opening/Vlog LAN, Sponsors/Collabs, pistas de Contactos, HLTV Duelo/Pins/Top 20, Tryouts y Mes siguiente; fallback hz 60 (ShopTab, saveManager, coachLiveAndGearEngine) y rivales únicos en matchRoomEngine.",
        "Polimento Inglês Secundário e Micro-Higiene: tradução de travas Razer/Wooting, staff Pro Team, Case Opening/Vlog LAN, Sponsors/Collabs, dicas de Contatos, HLTV Duelo/Pins/Top 20, Tryouts e Próximo mês; fallback hz 60 (ShopTab, saveManager, coachLiveAndGearEngine) e rivais únicos no matchRoomEngine.",
        "Полировка английского и микро-гигиена: перевод замков Razer/Wooting, стаффа Pro Team, описаний Case Opening/Vlog LAN, Sponsors/Collabs, подсказок Контактов, HLTV Дуэль/Пины/Топ-20, Tryouts и След. месяц; fallback hz 60 (ShopTab, saveManager, coachLiveAndGearEngine) и уникальные соперники в matchRoomEngine.",
        "Sekundär-Englisch-Feinschliff & Mikro-Hygiene: Übersetzungen für Razer/Wooting-Sperren, Pro-Team-Staff, Case Opening/LAN-Vlog, Sponsoren/Collabs, Kontakt-Hinweise, HLTV Rollen-Duell/Pins/Top 20, Tryouts & Nächster Monat; hz-Fallback 60 (ShopTab, saveManager, coachLiveAndGearEngine) und eindeutige matchRoomEngine-Gegner."
      ),
      item(
        "fix",
        "Finitions Vrai Joueur CS2, Traduction EN Complète, Refonte ShopTab & Cohérence VRS / Map Pool : exclusion des Académies de la qualification Major VRS 32 (avec remplacement par des équipes non-académiques réelles) ; unification du Map Pool Active Duty sur ContractsTab et CasesTab Souvenirs (ajout Cache / Radiation Hazard, Train, Vertigo, Cobblestone) ; refonte ShopTab (sélecteur 4:3/16:9 unique relié à la sauvegarde & séparation claire Matériel PC vs Kits Tournoi Pro) ; alignement timeline karrigan (FaZe Clan iconique / Falcons 2026–2027) ; dédoublonnage pseudos FACEIT vs Seek Team ; verrouillage transferts région & coupes AMATEUR pour T1, seuil All-Star harmonisé (2100+ Elo ou 1 Major) ; étoiles ☆ grises lisibles partout ; sweep EN sur les 16 onglets & toasts PR 6 langues.",
        "True CS2 Player Polish, Full EN Sweep, ShopTab Dedup & VRS / Map Pool Alignment: excluded Academy rosters from VRS 32 Major qualification (backfilled with authentic contenders); unified Active Duty Map Pool across ContractsTab and CasesTab Souvenirs (added Cache / Radiation Hazard, Train, Vertigo, Cobblestone); streamlined ShopTab (single save-backed 4:3/16:9 selector & clear PC Hardware vs Pro Tournament Kits split); aligned karrigan timeline (iconic FaZe Clan / 2026–2027 Falcons); deduplicated FACEIT vs Seek Team handles; locked region transfers & T1 AMATEUR cups, aligned All-Star gate (2100+ Elo or 1 Major); legible ☆ empty stars everywhere; EN i18n sweep across all 16 tabs & 6-lang PR toasts.",
        "Pulido CS2, Traducción EN, ShopTab y Coherencia VRS/Map Pool: academias excluidas del VRS 32 del Major; Map Pool unificado en Contracts y Cases Souvenirs (Cache / Radiation Hazard); ShopTab sin duplicados (selector 4:3/16:9 único); timeline karrigan alineada; nombres FACEIT vs Seek únicos; bloqueos región/T1 y All-Star (2100+ Elo); estrellas ☆ legibles e i18n EN en las 16 pestañas.",
        "Polimento CS2, Tradução EN, ShopTab e Coerência VRS/Map Pool: academias excluídas do VRS 32 do Major; Map Pool unificado em Contracts e Cases Souvenirs (Cache / Radiation Hazard); ShopTab sem duplicatas (seletor 4:3/16:9 único); timeline karrigan alinhada; nomes FACEIT vs Seek únicos; travas região/T1 e All-Star (2100+ Elo); estrelas ☆ legíveis e i18n EN nas 16 abas.",
        "Полировка CS2, полный перевод EN, ShopTab и VRS/Мап-пул: академии исключены из VRS 32 Мейджора; единый мап-пул в Contracts и Cases Souvenirs (Cache / Radiation Hazard); ShopTab без дублей (единый 4:3/16:9); таймлайн karrigan выровнен; уникальные ники FACEIT и Seek Team; замки регионов/T1 и All-Star (2100+ Elo); читаемые ☆ и перевод EN на 16 вкладках.",
        "CS2-Feinschliff, EN-Übersetzung, ShopTab-Überholung & VRS/Map-Pool: Akademien aus VRS-32-Major-Quali entfernt; Active-Duty-Map-Pool in Contracts & Cases Souvenirs vereinheitlicht (Cache / Radiation Hazard); ShopTab ohne Duplikate (einzelner 4:3/16:9-Schalter); karrigan-Timeline korrigiert; eindeutige FACEIT/Seek-Namen; Region/T1-Sperren & All-Star (2100+ Elo); lesbare ☆-Sterne & EN-Sweep über 16 Tabs."
      ),
      item(
        "fix",
        "Grand Ménage Réalisme Jour 1 & Règle Stricte 5/5 : Fil Mercato HLTV branché sur les vrais transferts/prêts (zéro faux OFFICIEL/BENCH ni doublon, s1mple aligné NAVI, scores MR12 réels) ; Nexo déplacé dans Amis (retiré des Pros/Légendes/HLTV/Mercato) + étoiles lisibles ; Scout Jeunes Prodiges strict 15–19 ans (hors stars T1, équipes live, NEWGEN 2027+) ; Gear Sponsors réalistes (Pro OU 25k–250k abos) ; Seek Team limité à +250 Elo max (6 langues) ; verrous Jour 1 sur HLTV Confirmed, Mode Insider (zéro leak vers son propre club), PR, Caritatif, Mentors 1-on-1, Watch Party, Twitch/Kick, Stratbook, Open Qualifier RMR, Media Day, Gaming House, Desk HLTV & Analyse Anti-Cheat CS2 ; boutons Agents/Sponsors lisibles ; règle stricte 5/5 (vente/kick/prêt/bench, blocage 4/5 + Stand-in/Academy/Agent Libre) ; ESEA sub-tick 6 langues & bannière OT pistol.",
        "Day-1 Realism Overhaul & Strict 5/5 Rule: HLTV Transfer Feed backed by real moves/loans (zero fake OFFICIAL/BENCH or duplicates, s1mple synced to NAVI, authentic MR12 scores); Nexo moved strictly to Friends (removed from Pros/Legends/HLTV/Mercato) with legible stars; Youth Prodigies Scout restricted to ages 15–19 (excludes T1 starters, live teams, 2027+ NEWGEN); realistic Gear Sponsors (Pro OR 25k–250k subs); Seek Team capped at +250 Elo (6 langs); Day-1 locks on HLTV Confirmed, Insider Mode (no same-club leaks), PR, Charity, Mentors 1-on-1, Watch Party, Twitch/Kick, Stratbook, Open Qualifier RMR, Media Day, Gaming House, HLTV Desk & CS2 Anti-Cheat Demo Review; readable Agent/Sponsor buttons; strict 5/5 roster parity (sell/kick/loan/bench, 4/5 match lock + Stand-in/Academy/Free Agent); sub-tick ESEA 6-lang & pistol OT banner.",
        "Gran Limpieza de Realismo Día 1 y Regla 5/5: Feed Mercato HLTV conectado a fichajes reales (sin falsos OFICIAL/BENCH ni duplicados, MR12 real); Nexo solo en Amigos; Scout 15–19 años (sin estrellas T1); Gear Sponsors realistas (Pro o 25k–250k subs); Seek Team +250 Elo máx (6 idiomas); bloqueos Día 1 en prensa, Insider, PR, Mentores, Watch Party, RMR, Media Day y Anti-Cheat CS2; regla 5/5 estricta y ESEA sub-tick en 6 idiomas.",
        "Grande Limpeza de Realismo Dia 1 e Regra 5/5: Feed Mercato HLTV ligado a negócios reais (sem falsos OFICIAL/BENCH nem duplicatas, MR12 real); Nexo apenas em Amigos; Scout 15–19 anos (sem estrelas T1); Gear Sponsors realistas (Pro ou 25k–250k inscritos); Seek Team +250 Elo máx (6 idiomas); travas Dia 1 em mídia, Insider, PR, Mentores, Watch Party, RMR, Media Day e Anti-Cheat CS2; regra 5/5 estrita e ESEA sub-tick em 6 idiomas.",
        "Масштабный фикс реализма Дня 1 и правило 5/5: лента HLTV связана с реальными сделками/арендами (без фейков и дублей, MR12); Nexo только в Друзьях; скаутинг строго 15–19 лет (без звёзд T1); Gear Sponsors (Про ИЛИ 25k–250k подп.); Seek Team до +250 Elo (6 языков); замки Дня 1 на медиа, инсайдерах, PR, наставниках, Watch Party, RMR, Media Day и разборе демо CS2; строгое правило 5/5 и ESEA sub-tick на 6 языках.",
        "Tag-1-Realismus-Überholung & strikte 5/5-Regel: HLTV-Transferfeed basiert auf echten Deals/Leihen (keine Fake-OFFIZIELL/BENCH oder Duplikate, echtes MR12); Nexo nur in Freunde; Jugend-Scout strikt 15–19 J. (ohne T1-Stars); realistische Gear-Sponsoren (Pro ODER 25k–250k Abos); Seek Team max +250 Elo (6 Sprachen); Tag-1-Sperren auf Medien, Insider, PR, Mentoren, Watch Party, RMR, Media Day & CS2-Demo-Review; strikte 5/5-Regel & ESEA Sub-Tick in 6 Sprachen."
      ),
      item(
        "new",
        "MatchRoom ESEA, Historique des 2 Mi-Temps & Prolongations OT MR3 : Lance tes matchs de saison ESEA dans la vraie MatchRoom (veto, Knife Round 50/50, pistol R1/R13, mi-temps CT ↔ T) avec mise à jour directe du classement ESEA ; affichage startSide → endSide et score mi-temps (HT) dans MatchRoom et la Timeline FaceitTab ; vraies prolongations OT MR3 dès 12–12 (budget $10,000, changement de side toutes les 3 manches) ; infobulle Save AWP en 6 langues.",
        "ESEA MatchRoom, Halftime Side History & MR3 Overtime: Play ESEA season matches inside the full MatchRoom (veto, 50/50 Knife Round, R1/R13 pistols, CT ↔ T halftime swap) updating league standings directly; startSide → endSide and HT score shown in MatchRoom & FaceitTab Timeline; real MR3 Overtime from 12–12 ($10,000 budget, swap every 3 rounds); 6-lang Save AWP tooltip.",
        "MatchRoom ESEA, Historial de Mitades y Prórroga OT MR3: Juega la liga ESEA en la MatchRoom real (veto, Knife Round 50/50, descanso CT ↔ T) actualizando la tabla; startSide → endSide y HT en MatchRoom/FaceitTab; prórroga real OT MR3 desde 12–12 ($10,000); tooltip Save AWP en 6 idiomas.",
        "MatchRoom ESEA, Histórico de Tempos e Prorrogação OT MR3: Jogue a liga ESEA na MatchRoom real (veto, Knife Round 50/50, intervalo CT ↔ T) atualizando a tabela; startSide → endSide e HT em MatchRoom/FaceitTab; OT MR3 real a partir de 12–12 ($10,000); dica Save AWP em 6 idiomas.",
        "MatchRoom для ESEA, История половин и Овертайм OT MR3: Играйте матчи сезона ESEA в настоящей MatchRoom (вето, ножевой раунд 50/50, смена CT ↔ T) с обновлением таблицы; startSide → endSide и HT в MatchRoom/FaceitTab; настоящий OT MR3 с 12–12 ($10,000); подсказка Save AWP на 6 языках.",
        "ESEA-MatchRoom, Halbzeit-Verlauf & MR3-Verlängerung: Spiele ESEA-Saisonmatches in der echten MatchRoom (Veto, 50/50-Messerrunde, Halbzeit CT ↔ T) mit Tabellen-Update; startSide → endSide & HT in MatchRoom/FaceitTab; echte MR3-OT ab 12–12 ($10,000); Save-AWP-Tooltip in 6 Sprachen."
      ),
      item(
        "new",
        "Vrai Knife Round 50/50, Mi-Temps CT↔T, Copier Verdict & SW v2 (Cap 100 Tests) : Le Knife Round FACEIT/MatchRoom peut désormais être gagné (tu choisis CT/T) ou perdu (l'adversaire choisit le meilleur side) ; bascule automatique CT ↔ T à la mi-temps (MR12 R13 / MR15 R16) avec reset économie $800 / série défaites et inversion du bonus de map ; bouton 📋 Copier Verdict dans HoF ; cache PWA v2 propre ; libellé Moves harmonisé avec infobulle.",
        "Real 50/50 Knife Round, Halftime CT↔T Side Swap, Copy Verdict & SW v2 (100-Test Milestone): FACEIT/MatchRoom Knife Round can now be won (pick CT/T) or lost (opponent takes the best side); automatic CT ↔ T halftime swap (MR12 R13 / MR15 R16) resetting economy to $800 / loss streak and inverting map bias; 📋 Copy Verdict button in HoF; clean PWA cache v2; harmonized Moves label with tooltip.",
        "Knife Round 50/50 Real, Cambio CT↔T al Descanso, Copiar Veredicto y SW v2: Knife Round ahora se gana o pierde; cambio automático CT ↔ T al descanso (MR12/MR15) con reset de economía y tendencia; botón 📋 Copiar Veredicto en HoF; caché PWA v2.",
        "Knife Round 50/50 Real, Troca CT↔T no Intervalo, Copiar Veredito e SW v2: Knife Round pode ser vencido ou perdido; troca automática CT ↔ T no intervalo (MR12/MR15) com reset econômico e viés do mapa; botão 📋 Copiar Veredito no HoF; cache PWA v2.",
        "Настоящий ножевой раунд 50/50, Смена сторон CT↔T, Копирование вердикта и SW v2: Ножевой раунд можно выиграть или проиграть; автосмена CT ↔ T в перерыве (MR12/MR15) со сбросом экономики $800 и бонуса карты; кнопка 📋 Копировать в HoF; кэш PWA v2.",
        "Echte 50/50-Messerrunde, Halbzeit CT↔T, Urteil kopieren & SW v2: Messerrunde kann nun gewonnen oder verloren werden; automatischer Seitenwechsel CT ↔ T zur Halbzeit (MR12/MR15) mit $800-Reset & Map-Bias; Button 📋 Urteil kopieren im HoF; PWA-Cache v2."
      ),
      item(
        "new",
        "Verdict Face-à-Face JSON, Snapshot Carrière & Typage Strict : Le comparateur JSON affiche désormais le score global (ex. Toi 4 – 3 Rival), les deltas (+200, -0.08) et des couleurs vert/rouge ; nouvelle mini-carte 📅 Carrière · ${year} (winrate, rating, salaire/cap, Majors/S-Tier séparés & mouvements de l'année) dans HoF et Structure ; validation stricte des types primitifs à l'import JSON + retrait BiDi complet + Math.floor strict (zéro -0) ; HofTab conservé dans le bundle principal pour résilience PWA hors-ligne 100 %.",
        "JSON Face-to-Face Verdict, Career Snapshot & Strict Types: The JSON comparator now displays the overall score (e.g. You 4 – 3 Rival), numeric deltas (+200, -0.08) and win/loss coloring; new 📅 Career · ${year} card (winrate, rating, salary/cap, separate Majors/S-Tier & moves this year) in HoF and Structure; strict primitive type validation, full BiDi stripping & Math.floor parity on JSON import (no -0); HofTab kept in main bundle for 100% offline PWA resilience.",
        "Veredicto JSON Cara a Cara, Resumen Carrera y Tipos Estrictos: El comparador JSON muestra el marcador global, deltas y colores verde/rojo; nueva tarjeta 📅 Carrera · ${year} en HoF y Structure (Majors/S-Tier separados); validación estricta de tipos y Math.floor en import JSON; HofTab incluido para soporte PWA offline 100%.",
        "Veredito JSON Frente a Frente, Resumo Carreira e Tipos Estritos: O comparador JSON mostra placar geral, deltas e cores verde/vermelho; novo cartão 📅 Carreira · ${year} no HoF e Structure (Majors/S-Tier separados); validação estrita de tipos e Math.floor no import JSON; HofTab incluído para resiliência PWA offline 100%.",
        "Счёт сравнения JSON, Сводка карьеры и строгие типы: Сравнение JSON теперь показывает общий счёт, разницу (дельты) и зелёную/красную подсветку; новая карточка 📅 Карьера · ${year} в HoF и Structure (Majors и S-Tier раздельно); строгая проверка типов и Math.floor при импорте JSON; HofTab остаётся в основном бандле для 100% офлайн-PWA.",
        "JSON-Vergleichsscore, Karriere-Snapshot & strikte Typen: Der JSON-Vergleich zeigt jetzt Gesamtscore, Deltas & Grün/Rot-Färbung; neue Karte 📅 Karriere · ${year} in HoF & Structure (Majors/S-Tier getrennt); strikte Typprüfung & Math.floor beim JSON-Import; HofTab bleibt im Hauptbundle für 100% Offline-PWA-Stabilität."
      ),
      item(
        "new",
        "Filtre Presse 𝕏 Pulse, Série de Leadership Capitaine & Comparateur JSON : Nouveau filtre Presse dans 𝕏 Pulse (conférences @HLTVPress, Nemesis & HLTV) ; compteur cumulatif d'objectifs capitaine avec badge 🎖️ Leader Exemplaire à 3 réussites (+10% bonus budget org) ; nouveau bouton 📤 Comparer JSON dans HoF pour importer en sécurité un export et comparer deux carrières face à face ; révocation différée 1s sur l'export .md.",
        "𝕏 Pulse Press Filter, Captain Leadership Streak & JSON Career Comparator: New Press chip in 𝕏 Pulse (@HLTVPress pressers, Nemesis & HLTV news); cumulative captain goals counter unlocking 🎖️ Exemplary Leader at 3 (+10% org budget bonus); new 📤 Compare JSON button in HoF to safely import an export and compare two careers side-by-side; deferred 1s URL revoke on .md export.",
        "Filtro Prensa 𝕏 Pulse, Racha de Liderazgo y Comparador JSON: Nueva pestaña Prensa en 𝕏 Pulse; contador acumulativo de objetivos capitán con insignia 🎖️ Líder Ejemplar a los 3 (+10% bono org); nuevo botón 📤 Comparar JSON en HoF para comparar dos carreras con validación estricta.",
        "Filtro Imprensa 𝕏 Pulse, Série de Liderança e Comparador JSON: Novo filtro Imprensa no 𝕏 Pulse; contador de objetivos capitão liberando 🎖️ Líder Exemplar aos 3 (+10% bônus org); novo botão 📤 Comparar JSON no HoF com validação estrita.",
        "Фильтр Пресса в 𝕏 Pulse, Серия лидерства капитана и Сравнение JSON: Новый фильтр Пресса в 𝕏 Pulse; счётчик целей капитана с бейджем 🎖️ Лидер на 3 целях (+10% бонус бюджета); новая кнопка 📤 Сравнить JSON в HoF с безопасной проверкой.",
        "𝕏 Pulse Presse-Filter, Kapitäns-Führungsserie & JSON-Vergleich: Neuer Presse-Filter in 𝕏 Pulse; kumulativer Kapitänsziel-Zähler mit 🎖️ Vorbild-Leader ab 3 (+10% Vereinsbonus); neuer Button 📤 JSON vergleichen im HoF mit strenger Prüfung."
      ),
      item(
        "new",
        "Conférence de Presse Pré-Match, Objectif Mensuel Capitaine & Export JSON Carrière : Choisis ta posture avant le match (Respectueux / Confiant / Trash-talk, 1×/match) pour ajuster hype, fans, mental et générer un post 𝕏 Pulse ; le Capitaine peut activer 1 objectif mensuel de roster (Chimie ≥ 75%, Rating ≥ 1.12 ou 3 matchs joués) pour +6 Trust et un bonus budget org ; nouveau bouton 📥 Export JSON dans HoF (identité, palmarès, seed & records éco) ; traduction russe Рейтинг ≥ 1.10.",
        "Pre-Match Press Conference, Captain Monthly Roster Goal & Career JSON Export: Pick your stance pre-match (Respectful / Confident / Trash-talk, 1×/match) to shift rep, fans, mental and generate an 𝕏 Pulse post; Captains can activate 1 monthly roster goal (Chem ≥ 75%, Rating ≥ 1.12, or 3 matches) for +6 Trust & era-scaled org budget bonus; new 📥 Export JSON button in HoF (identity, trophies, seed & economy records); RU translation Рейтинг ≥ 1.10.",
        "Rueda de Prensa Previa, Objetivo Mensual Capitán y Exportación JSON: Elige postura pre-partido (Respetuoso / Confiado / Trash-talk, 1×/partido) con post 𝕏 Pulse; Capitán puede activar 1 objetivo mensual (Química ≥ 75%, Rating ≥ 1.12 o 3 partidos) por +6 Trust y bono org; nuevo botón 📥 Exportar JSON en HoF; i18n ruso Рейтинг ≥ 1.10.",
        "Coletiva Pré-Jogo, Objetivo Mensal Capitão e Exportação JSON: Escolha postura pré-jogo (Respeitoso / Confiante / Trash-talk, 1×/jogo) com post 𝕏 Pulse; Capitão ativa 1 objetivo mensal (Química ≥ 75%, Rating ≥ 1.12 ou 3 jogos) por +6 Trust e bônus org; novo botão 📥 Exportar JSON no HoF; i18n russo Рейтинг ≥ 1.10.",
        "Пресс-конференция перед матчем, Цель капитана на месяц и Экспорт JSON: Выбери тон перед матчем (Уважительно / Уверенно / Трэш-ток, 1×/матч) с постом в 𝕏 Pulse; Капитан выбирает 1 цель состава в месяц (Химия ≥ 75%, Рейтинг ≥ 1.12 или 3 матча) за +6 Trust и бонус бюджета; новая кнопка 📥 Экспорт JSON в HoF; перевод Рейтинг ≥ 1.10.",
        "Pre-Match-Pressekonferenz, Kapitäns-Monatsziel & JSON-Export: Wähle deine Haltung vor dem Match (Respektvoll / Selbstbewusst / Trash-Talk, 1×/Match) mit 𝕏 Pulse Post; Kapitän aktiviert 1 Monatsziel (Chemie ≥ 75%, Rating ≥ 1.12 oder 3 Spiele) für +6 Trust & Vereinsbonus; neuer 📥 JSON-Export im HoF; russ. Übersetzung Рейтинг ≥ 1.10."
      ),
      item(
        "new",
        "Mercato FM / NBA 2K (Buyout, Besoins IA & Trades à 2/3 Équipes) : Chaque pro de chaque ère a un contrat (12–36m), potentiel, âge de déclin et buyout réaliste. L'IA détecte les besoins de toutes les écuries, fait ses propres trades autonomes IA↔IA en arrière-plan (breaking news 𝕏 Pulse), et peut t'inviter dans un deal à 2 ou 3 équipes (Accepter / Contre-offrir / Refuser). Héritage strict des contrats et auto-complétion 5/5.",
        "FM / NBA 2K Mercato (Buyouts, AI Needs & 2/3-Team Trades): Every era pro has a dynamic contract (12–36m), potential, decline age & buyout. AI tracks team needs across all orgs, executes autonomous AI↔AI swaps in the background (𝕏 Pulse breaking news), and invites you into 2- or 3-team proposals (Accept / Counter / Decline) with strict contract inheritance & 5/5 auto-fill.",
        "Mercato FM / NBA 2K (Buyout, Necesidades IA y Trades 2/3 Equipos): Cada pro tiene contrato (12–36m), potencial, declive y buyout realistas. La IA negocia entre sí en segundo plano y te invita a trades de 2 o 3 equipos con herencia estricta de contrato.",
        "Mercato FM / NBA 2K (Buyout, Necessidades IA e Trades 2/3 Equipes): Cada pro tem contrato (12–36m), potencial, declínio e buyout realistas. A IA negocia entre si em segundo plano e convida você para trades de 2 ou 3 times com herança de contrato.",
        "Меркато FM / NBA 2K (Выкуп, Потребности ИИ и Трейды 2/3 Команд): У каждого про свой контракт (12–36м), потенциал, возраст спада и выкуп. ИИ торгуется сам в фоне и зовёт вас в сделки на 2–3 команды с наследованием контракта.",
        "FM / NBA 2K Mercato (Buyouts, KI-Bedarf & 2-/3-Team-Trades): Jeder Profi hat Vertrag (12–36M), Potenzial, Verfallsalter & Buyout. KI handelt autonom im Hintergrund und lädt dich zu 2- oder 3-Team-Deals mit Vertragsübernahme ein."
      ),
      item(
        "new",
        "Pacte de Carrière Duo & Export Bilan Markdown (.md) : Transforme ton Duo (70+ affinité) en Pacte de Carrière (+3% synergie MatchRoom + demande de transfert groupé vers T1/T2) ; nouveau bouton Télécharger Bilan .md dans HoF à côté de la Carte HLTV PNG V2 et du Résumé Discord/𝕏.",
        "Duo Career Pact & Markdown Career Export (.md): Upgrade your Duo (70+ affinity) into a Career Pact (+3% MatchRoom synergy + group transfer request to T1/T2); new Download .md Report button in HoF next to PNG Card V2 & Discord/𝕏 Summary.",
        "Pacto de Carrera Dúo y Exportación .md: Convierte a tu Dúo (70+ afinidad) en Pacto de Carrera (+3% MatchRoom + traspaso conjunto); nuevo botón Descargar .md en HoF.",
        "Pacto de Carreira Duo e Exportação .md: Transforme seu Duo (70+ afinidade) em Pacto de Carreira (+3% MatchRoom + transferência conjunta); novo botão Baixar .md no HoF.",
        "Пакт Карьеры Дуо и Экспорт .md: Превратите дуо (70+ дружбы) в Пакт (+3% MatchRoom + совместный трансфер); новая кнопка Скачать .md в Зале славы.",
        "Duo-Karrierepakt & Markdown-Export (.md): Stärke dein Duo (70+ Affinität) zum Karrierepakt (+3% MatchRoom + Gruppentransfer); neuer .md-Download im HoF."
      ),
      item(
        "new",
        "Pouvoir du Capitaine, Major BO3 V2, Rivalités Nemesis & Veto Intelligent : Kick/Trade/Coach trimestriel, backlash star & crise GM ; Map Veto + Pause Tactique (1×/Major) + Cérémonie Trophée/MVP ; bandeau ⚔️ RIVALITÉ ACTIVE (+2 Rép / +400 Fans & taunt 𝕏 Pulse) ; winrate personnel affiché en Veto MatchRoom & Major Bracket.",
        "Captain Power, Major BO3 V2, Nemesis Rivalries & Smart Veto: Quarterly kick/trade/coach, star backlash & GM crisis; Map Veto + Tactical Timeout (1×/Major) + Trophy/MVP Ceremony; ⚔️ ACTIVE RIVALRY banner (+2 Rep / +400 Fans & 𝕏 Pulse taunt); personal map winrate shown in MatchRoom & Major Bracket Veto.",
        "Poder del Capitán, Major BO3 V2, Rivalidades Némesis y Veto Inteligente: Kick/Trade/Coach trimestral, crisis GM, Pause Táctica (1×/Major), Ceremonia MVP, banner ⚔️ RIVALIDAD ACTIVA y winrate personal en Veto.",
        "Poder do Capitão, Major BO3 V2, Rivalidades Nêmesis e Veto Inteligente: Kick/Trade/Coach trimestral, crise GM, Pausa Tática (1×/Major), Cerimônia MVP, banner ⚔️ RIVALIDADE ATIVA e winrate pessoal no Veto.",
        "Власть Капитана, Major BO3 V2, Немезиды и Умное Вето: Кик/трейд/тренер, кризис GM, таймаут (1×/Major), церемония MVP, баннер ⚔️ СОПЕРНИЧЕСТВО и винрейт карт в Veto.",
        "Kapitänsmacht, Major BO3 V2, Nemesis-Rivalitäten & Smart-Veto: Quartals-Kick/Trade/Coach, GM-Krise, Timeout (1×/Major), MVP-Zeremonie, ⚔️ RIVALITÄT-Banner & Map-Winrate im Veto."
      ),
      item(
        "new",
        "Enchères IA en Deadline Day, Objectif Annuel d'Agent, Records Économiques HoF & i18n Mercato Complet : Lors d'un buyout star (≥ 1.15 R) en DEADLINE DAY, un rival IA peut surenchérir (+8%/+15% : Matcher / Surenchérir / Laisser filer) ; défi annuel d'agent offrant prime + -3% de commission sur la prolongation ; compteurs dotations org, sell-on encaissés et deals Deadline Day dans HoF ; traduction 6 langues des derniers libellés mercato.",
        "Deadline Day AI Bidding Wars, Annual Agent Goal, HoF Economy Records & Complete Mercato i18n: Buying a star (≥ 1.15 R) on DEADLINE DAY can trigger an AI rival bidding war (+8%/+15%: Match / Overpay / Walk away); annual agent goal granting cash bonus + -3% extension cut; org prizes, sell-on earned & Deadline Day deal counters in HoF; full 6-language mercato labels.",
        "Pujas IA en Deadline Day, Meta Anual de Agente, Récords HoF e i18n Mercato Completo: Fichar una estrella (≥ 1.15 R) en DEADLINE DAY puede abrir puja IA (+8%/+15%); meta anual de agente con bono + -3% comisión; contadores de premios, sell-on cobrados y deals Deadline en HoF; i18n 6 idiomas completo.",
        "Leilões IA no Deadline Day, Meta Anual de Agente, Recordes HoF e i18n Mercato Completo: Comprar estrela (≥ 1.15 R) no DEADLINE DAY pode gerar leilão IA (+8%/+15%); meta anual com bônus + -3% comissão; contadores de prêmios, sell-on ganhos e deals Deadline no HoF; i18n 6 idiomas completo.",
        "Торги ИИ в Deadline Day, Годовая цель агента, Рекорды HoF и полный i18n: Покупка звезды (≥ 1.15 R) в DEADLINE DAY может вызвать торги ИИ (+8%/+15%); годовая цель агента с бонусом и скидкой -3% к комиссии; счётчики призовых, sell-on и сделок дедлайна в HoF.",
        "Deadline-Day-Bietergefechte, Agent-Jahresziel, HoF-Rekorde & Volle Mercato-i18n: Stars (≥ 1.15 R) am DEADLINE DAY können KI-Bietergefechte (+8%/+15%) auslösen; Agent-Jahresziel mit Bonus & -3% Provision; Zähler für Preisgelder, Sell-on-Erlöse & Deadline-Deals im HoF."
      ),
      item(
        "new",
        "Agents Esport (Unifiés), Sell-on Négociable à la Vente, Bandeau Deadline Day & i18n Mercato 6 Langues : Ton agent existant (Agent Local 5%, Agent EU 10%, Agence Tier 1 15%) booste désormais tes négos salariales, protège contre le Trade Block et attire plus d'offres IA ; négocie la clause sell-on (10%/15%/25%) sur tes ventes d'options de prêt ; bandeau live ⏰ DEADLINE DAY avant chaque Roster Lock (𝕏 Pulse + Contrats) ; labels mercato traduits en 6 langues.",
        "Esports Agents (Unified), Negotiable Sale Sell-On, Deadline Day Banner & Full 6-Language Mercato i18n: Your existing agent (Local 5%, EU 10%, Tier 1 Agency 15%) now boosts salary raises, shields against Trade Block, and draws more AI offers; negotiate 10%/15%/25% sell-on tiers on loan buy-option sales; live ⏰ DEADLINE DAY banner before Roster Locks (𝕏 Pulse + Contracts); full 6-language mercato labels.",
        "Agentes Esport (Unificados), Sell-on Negociable en Ventas, Banner Deadline Day e i18n Mercato 6 Idiomas: Tu agente existente (5%/10%/15%) mejora salarios, escudo Trade Block y ofertas IA; negocia sell-on 10%/15%/25% en ventas de préstamo; banner en vivo ⏰ DEADLINE DAY y etiquetas en 6 idiomas.",
        "Agentes Esport (Unificados), Sell-on Negociável nas Vendas, Banner Deadline Day e i18n Mercato 6 Idiomas: Seu agente existente (5%/10%/15%) dá bônus salarial, escudo Trade Block e ofertas IA; negocie sell-on 10%/15%/25% em vendas de empréstimo; banner ao vivo ⏰ DEADLINE DAY e textos em 6 idiomas.",
        "Киберспортивные агенты (Единая система), Торг sell-on при продаже, Баннер Deadline Day и i18n 6 языков: Твой агент (5%/10%/15%) теперь усиливает переговоры о ЗП, защищает от Trade Block и привлекает офферы ИИ; выбирай sell-on 10%/15%/25% при продаже из аренды; живой баннер ⏰ DEADLINE DAY и полный перевод меркато.",
        "Esports-Agenten (Vereinheitlicht), Verhandelbare Verkaufs-Sell-On, Deadline-Day-Banner & 6-Sprachen-Mercato: Dein bestehender Agent (5%/10%/15%) steigert Gehaltsverhandlungen, Trade-Block-Schutz & KI-Angebote; verhandle 10%/15%/25% Sell-On bei Kaufoptions-Verkäufen; Live-Banner ⏰ DEADLINE DAY & vollständige Übersetzung."
      ),
      item(
        "new",
        "Cure d'Allègement Bundle (< 340 KiB), Clauses sell-on Négociables (10/15/25%), Finitions Plafond 50M & Export Mercato CSV : Découpage propre des modales/patch notes/données UI hors du chunk principal ; palier sell-on négociable (10%, 15%, 25%) sur resale_clause avec rabais/salaire gradués ; messages crédit réel & silence (+0 $) au plafond 50M ; export CSV sécurisé de l'historique mercato dans Structure.",
        "Bundle Slimming (< 340 KiB), Negotiable Sell-On Tiers (10/15/25%), 50M Cap Polish & Mercato CSV Export: Cleanly split modals/patch notes/UI data out of the main bundle; negotiable 10% / 15% / 25% sell-on clause tiers on resale_clause; exact credited cap messages & quiet (+0 $) settlement at 50M; formula-safe transfer ledger CSV export in Structure.",
        "Bundle Ligero (< 340 KiB), Cláusulas sell-on Negociables (10/15/25%), Límite 50M Pulido y Exportación CSV Mercato: Separación limpia de modales/patch notes/datos UI; niveles sell-on 10%/15%/25% en resale_clause; mensajes exactos y silencio (+0 $) en 50M; exportación CSV segura en Structure.",
        "Bundle Leve (< 340 KiB), Cláusulas sell-on Negociáveis (10/15/25%), Limite 50M Polido e Exportação CSV Mercato: Separação limpa de modais/patch notes/dados UI; níveis sell-on 10%/15%/25% em resale_clause; mensagens exatas e silêncio (+0 $) em 50M; exportação CSV segura em Structure.",
        "Облегчение бандла (< 340 KiB), Гибкие клаузулы sell-on (10/15/25%), Фикс лимита 50M и Экспорт CSV: Вынос модалок/патчноутов/UI-данных из основного чанка; уровни клаузулы 10%/15%/25%; точные суммы и тишина (+0 $) на капе 50M; безопасный CSV-экспорт трансферов в Structure.",
        "Bundle-Diät (< 340 KiB), Verhandelbare Sell-On-Stufen (10/15/25%), 50M-Cap-Feinschliff & CSV-Export: Saubere Auslagerung von Modalen/Patchnotes/UI-Daten; 10%/15%/25%-Sell-On-Stufen bei resale_clause; exakte Beträge & Stille (+0 $) bei 50M; sicherer Transfer-CSV-Export in Structure."
      ),
      item(
        "new",
        "Record Salarial, Clauses sell-on Bidirectionnelles (15%), Contexte d'Ère & Touche Escape HLTV : Ton vrai record salarial historique et plus gros buyout sont tracés dans HoF ; les clauses sell-on 15% sont visibles dans Structure et te rapportent automatiquement 15% quand l'IA revend un de tes anciens joueurs ; multiplicateur économique d'ère + total dotations org affichés ; fermeture des modales HLTV au clavier (Escape).",
        "Peak Salary, Two-Way Sell-On Clauses (15%), Era Economy Context & HLTV Escape Key: True career peak salary and biggest buyout tracked in HoF; active 15% sell-on clauses displayed in Structure and automatically pay you 15% when AI resells a former player; era salary multiplier & total org prize money shown; Escape key closes HLTV modals.",
        "Récord Salarial, Cláusulas sell-on Bidireccionales (15%), Contexto de Era y Tecla Escape HLTV: Récord salarial y mayor buyout en HoF; cláusulas 15% visibles en Structure que cobran automáticamente cuando la IA revende a un exjugador; multiplicador de era y premios org; tecla Escape en modales HLTV.",
        "Recorde Salarial, Cláusulas sell-on Bidirecionais (15%), Contexto de Era e Tecla Escape HLTV: Recorde salarial e maior buyout no HoF; cláusulas 15% visíveis em Structure pagam automaticamente quando a IA revende um ex-jogador; multiplicador de era e prêmios org; tecla Escape nos modais HLTV.",
        "Пик ЗП, Двусторонние клаузулы sell-on (15%), Контекст эры и Escape в HLTV: Рекорд зарплаты и выкупа в HoF; активные 15% клаузулы в Structure автоматически приносят бонус при перепродаже бывшего игрока ИИ; множитель эры и призовые клуба; закрытие модалок HLTV по Escape.",
        "Rekordgehalt, Zweiseitige Sell-On-Klauseln (15%), Ära-Kontext & HLTV Escape-Taste: Echtes Karriere-Rekordgehalt und größter Buyout im HoF; aktive 15%-Klauseln in Structure zahlen automatisch bei KI-Weiterverkauf; Ära-Multiplikator & Vereins-Preisgelder; Escape schließt HLTV-Modale."
      ),
      item(
        "new",
        "Clause de Revente Active (15%), Dotations Majors 2013–2019 Exacts, Inflation Persistée & Bilan Économique HoF : Les achats en resale_clause reversent automatiquement 15% de la future revente / option au club vendeur ; Majors historiques (Katowice 2014, Cologne 2015, MLG Columbus…) crédités au vrai tarif Major ; flag eraInflationShownYears anti-doublon ; carte « Parcours Économique & Ères » (badge Économe / Galactique / Mercenaire) dans HoF.",
        "Active Sell-On Clauses (15%), Exact 2013–2019 Major Prizes, Persistent Inflation Flag & HoF Economic Journey: Purchases via resale_clause automatically pay 15% of future resale / loan buy option back to the seller; historical Majors (Katowice 2014, Cologne 2015, MLG Columbus…) receive exact Major org prize money; persistent eraInflationShownYears flag; Economic & Era Journey card (Frugal / Galactico / Mercenary badge) in HoF.",
        "Cláusula de Reventa Activa (15%), Premios Majors 2013–2019, Inflación Persistente y Balance HoF: Las compras resale_clause pagan 15% al club vendedor en futuras ventas; Majors históricos con premio exacto; flag eraInflationShownYears; tarjeta «Recorrido Económico y Eras» en HoF.",
        "Cláusula de Revenda Ativa (15%), Prêmios Majors 2013–2019, Inflação Persistente e Resumo HoF: Compras resale_clause pagam 15% ao clube vendedor em vendas futuras; Majors históricos com prêmio exato; flag eraInflationShownYears; card «Percurso Econômico e Eras» no HoF.",
        "Активный % перепродажи (15%), Призовые Majors 2013–2019, Флаг инфляции и Итоги HoF: Сделки resale_clause автоматически отчисляют 15% бывшему клубу при продаже; исторические Majors получают точные призовые; флаг eraInflationShownYears; карточка «Экономика и Эры» в HoF.",
        "Aktive Weiterverkaufsklausel (15%), Exakte Major-Preisgelder 2013–2019, Inflations-Flag & HoF-Bilanz: Käufe per resale_clause zahlen 15% bei Weiterverkauf an den Verkäufer; historische Majors mit echtem Preisgeld; Flag eraInflationShownYears; Karte «Wirtschafts- & Ära-Bilanz» im HoF."
      )
    ]
  },
  {
    version: "0.0.1",
    date: "2026-12-24",
    tag: "PRE-ALPHA TS",
    summary: {
      fr: "CS2 Life Sim — simulation de carrière esport CS:GO → CS2 (2013–2027+) en React 18 + TypeScript strict.",
      en: "CS2 Life Sim — CS:GO → CS2 esports career simulator (2013–2027+) built in React 18 + strict TypeScript.",
      es: "CS2 Life Sim — simulador de carrera esports CS:GO → CS2 (2013–2027+) en React 18 + TypeScript estricto.",
      pt: "CS2 Life Sim — simulador de carreira esports CS:GO → CS2 (2013–2027+) em React 18 + TypeScript estrito.",
      ru: "CS2 Life Sim — симулятор киберспортивной карьеры CS:GO → CS2 (2013–2027+) на React 18 + TypeScript."
    },
    items: [
      item(
        "new",
        "Perf, Bilan de Saison Visuel, Match Room Momentum/SFX, 2 Nouveaux Arcs & Promptcade : lazy-loading massif (-27% sur le bundle principal, HoF conservé hors-ligne), modale Bilan de Saison interactive (double courbe Elo/Rating avec Peak & meilleur/pire match), barre d'économie comparée + jauge Momentum / série de rounds (🔥 ×N) + badge texte/icône (never color alone) + sons Web Audio variés (headshot/smoke/flash/streak/clutch, ±6% pitch) & haptique mobile, 2 nouveaux arcs narratifs de 3 épisodes (Percée Rookie & Crise de Visa — 6 arcs / 18 épisodes), traduction allemande 100% complète (6 langues natives dans le sélecteur), modularisation (mercatoExports, mercatoFeedEngine, mercatoRosterGuard, ContractsAgentCard, ContractsMapPoolCard, ContractsBottomCards, AppUpdateOverlays, CriticalDialogueModal) et suite de tests scindée.",
        "Performance, Visual Season Summary, Match Room Momentum/SFX, 2 New Arcs & Promptcade Polish: aggressive lazy-loading (-27% main bundle, HoF kept offline-ready), interactive Season Summary modal (dual Elo/Rating curve with peak marker & best/worst match), ally-vs-enemy economy comparison bar + live Momentum / win streak badge (🔥 ×N) + non-color-only round status + pitch-varied Web Audio cues (headshot/smoke/flash/streak/clutch, ±6%) & mobile haptics, 2 new 3-part narrative arcs (Rookie Breakout & Visa Crisis — 6 arcs / 18 episodes), 100% German translations (native language labels), module splits and split regression test suite.",
        "Rendimiento, Resumen de Temporada Visual, Momentum/SFX Match Room, 2 Nuevos Arcos y Pulido Promptcade: lazy-loading (-27% bundle principal, HoF offline), modal interactivo de Resumen (curva doble Elo/Rating y mejor/peor partido), barra de economía comparada + racha en vivo (🔥 ×N) + sonidos Web Audio con variación ±6% y háptica móvil, 2 nuevos arcos de 3 episodios (Explosión Rookie y Crisis de Visa) y traducciones DE completas.",
        "Desempenho, Resumo de Temporada Visual, Momentum/SFX Match Room, 2 Novos Arcos e Polimento Promptcade: lazy-loading (-27% bundle principal, HoF offline), modal interativo de Resumo (curva dupla Elo/Rating e melhor/pior jogo), barra de economia comparada + sequência ao vivo (🔥 ×N) + sons Web Audio com variação ±6% e háptica móvel, 2 novos arcos de 3 episódios (Explosão Rookie e Crise de Visto) e traduções DE completas.",
        "Производительность, Визуальные итоги сезона, Моментум/SFX в Match Room, 2 новые арки и полировка Promptcade: lazy-loading (-27% главного бандла, HoF доступен оффлайн), интерактивные итоги сезона (график Elo/Рейтинга и лучший/худший матч), шкала экономики + серия побед (🔥 ×N) + Web Audio звуки (headshot/smoke/flash/streak/clutch, ±6%) и виброотклик, 2 новые арки по 3 эпизода (Прорыв новичка и Визовый кризис) и полный перевод DE.",
        "Performance, visuelle Saisonbilanz, Match-Room-Momentum/SFX, 2 neue Arcs & Promptcade-Feinschliff: Lazy-Loading (-27% Hauptbundle, HoF offline-fähig), interaktives Saisonbilanz-Modal (Elo-/Rating-Kurve inkl. Peak & bestem/schlechtestem Match), Eco-Vergleichsbalken + Live-Siegesserie (🔥 ×N) + Web-Audio-Cues (headshot/smoke/flash/streak/clutch, ±6%) & Haptik, 2 neue 3-teilige Arcs (Rookie-Durchbruch & Visa-Krise) sowie vollständige DE-Übersetzung."
      ),
      item(
        "new",
        "Match Room 2.0, Arcs Narratifs (3 épisodes) & Mini-jeux Map Pool : choix d'arme & Drop équipier en buy phase (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Drop Rifle), lecture live de l'éco adverse (Full Buy / Force / Eco) et mini killfeed round par round ; 4 arcs narratifs multi-épisodes (Banc & Revanche, Tension IGL/Star, Saga Mercato, Conférence Post-Major) ; 3 mini-jeux interactifs d'entraînement (Aim Reflex, Test Réaction AWP, Smoke Lineup) pour booster le Map Pool ciblé ; Hall of Fame mondial connecté, buffer 40 matchs, scénarios Match Room complets en 6 langues et finitions DE/EndScreen.",
        "Match Room 2.0, 3-Part Career Arcs & Map Pool Minigames: buy-phase loadout & teammate drop (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Drop Rifle), live enemy economy read (Full Buy / Force / Eco) and round-by-round killfeed; 4 multi-step narrative arcs (Bench & Revenge, IGL/Star Clash, Transfer Saga, Post-Major Press); 3 interactive training minigames (Aim Reflex, AWP Reaction Test, Smoke Lineup) boosting targeted Map Pool mastery; connected Global Hall of Fame submission, 40-match buffer, full 6-language Match Room scenarios and DE/EndScreen polish.",
        "Match Room 2.0, Arcos Narrativos (3 episodios) y Minijuegos Map Pool: elección de arma y Drop (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Drop Rifle), lectura de eco rival (Full Buy / Force / Eco) y killfeed ronda a ronda; 4 arcos narrativos de 3 episodios; 3 minijuegos interactivos (Aim, Reacción, Humos) para mejorar tu Map Pool; envío al Hall of Fame global, buffer de 40 partidos y escenarios en 6 idiomas.",
        "Match Room 2.0, Arcos Narrativos (3 episódios) e Minijogos Map Pool: escolha de arma e Drop (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Drop Rifle), leitura de eco rival (Full Buy / Force / Eco) e killfeed round a round; 4 arcos narrativos de 3 episódios; 3 minijogos interativos (Aim, Reação, Smokes) para evoluir o Map Pool; envio ao Hall of Fame global, buffer de 40 partidas e cenários em 6 idiomas.",
        "Match Room 2.0, Сюжетные арки (3 эпизода) и Мини-игры мап-пула: выбор оружия и дроп тиммейту (AK/M4, AWP, MP9/MAC-10, Deagle, Эко, Дроп винтовки), чтение экономики соперника (Фулл-бай / Форс / Эко) и киллфид по раундам; 4 сюжетные арки; 3 интерактивные мини-игры (Аим, Реакция, Смоки) для прокачки карт; отправка в глобальный Зал славы, буфер 40 матчей и сценарии на 6 языках.",
        "Match Room 2.0, Karriere-Arcs (3 Folgen) & Map-Pool-Minispiele: Waffenwahl & Team-Drop (AK/M4, AWP, MP9/MAC-10, Deagle, Eco, Rifle-Drop), Gegner-Eco-Read (Full Buy / Force / Eco) & Runden-Killfeed; 4 dreiteilige Story-Arcs (Bank & Revanche, IGL/Star, Transfer-Saga, Post-Major-Presse); 3 interaktive Trainings-Minispiele (Aim, Reaktion, Smokes) für deinen Map-Pool; globale Hall-of-Fame-Einreichung, 40-Match-Puffer & Szenarien in 6 Sprachen."
      ),
      item(
        "new",
        "Architecture modulaire Vite + React 18 + TypeScript strict avec ErrorBoundary, accessibilité, PWA installable, code-splitting propre (0 warning Vite) et 50+ tests Vitest.",
        "Modular Vite + React 18 + strict TypeScript architecture with ErrorBoundary, accessibility, installable PWA, clean code-splitting (0 Vite warnings) and 50+ Vitest tests.",
        "Arquitectura modular Vite + React 18 + TypeScript estricto con ErrorBoundary, accesibilidad, PWA instalable, code-splitting limpio y 50+ tests Vitest.",
        "Arquitetura modular Vite + React 18 + TypeScript estrito com ErrorBoundary, acessibilidade, PWA instalável, code-splitting limpo e 50+ testes Vitest.",
        "Модульная архитектура Vite + React 18 + TypeScript с ErrorBoundary, PWA, чистым code-splitting и 50+ тестами Vitest."
      ),
      item(
        "new",
        "Écran d'accueil & Créateur : saison par défaut 2027+, podium Top 3 HLTV avec transition crossfade, 10 spins famille, 5 spins traits indépendants, rareté SECRET, Prestige, rerolls explicites (Origine / Trait 1 / Trait 2), anniversaire complet et table % Drop.",
        "Start Screen & Creator: default 2027+ season, HLTV Top 3 podium with crossfade, 10 family spins, 5 independent trait spins, SECRET rarity, Prestige, explicit rerolls (Origin / Trait 1 / Trait 2), full birthday & Drop Rates table.",
        "Pantalla de inicio y Creador: temporada 2027+, podio Top 3 HLTV con crossfade, 10 giros de origen, 5 de rasgos, rareza SECRET, Prestigio y tabla de probabilidades.",
        "Ecrã inicial e Criador: temporada 2027+, pódio Top 3 HLTV com crossfade, 10 giros de origem, 5 de traços, raridade SECRET, Prestígio e tabela de probabilidades.",
        "Стартовый экран и Создатель: сезон 2027+, подиум Top 3 HLTV, 10 спинов семьи, 5 спинов черт, редкость SECRET, Престиж и таблица шансов."
      ),
      item(
        "new",
        "Déblocage du rôle principal Coach (Retraite + 100 % objectifs Hall of Fame) avec verrou propre Bientôt disponible en attente du gameplay Coach dédié.",
        "Coach main role unlock (Retirement + 100% Hall of Fame objectives) with a clean Coming Soon lock while dedicated Coach gameplay is in development.",
        "Desbloqueo del rol principal Coach (Retiro + 100% objetivos Hall of Fame) con bloqueo Próximamente mientras se desarrolla su gameplay.",
        "Desbloqueio da função principal Coach (Reforma + 100% objetivos Hall of Fame) com bloqueio Em breve.",
        "Разблокировка роли Тренера (Завершение карьеры + 100% целей Зала славы) с замком «Скоро»."
      ),
      item(
        "new",
        "Comptes joueurs (Supabase Auth : inscription, connexion, déconnexion) & Admin Panel sécurisé par RBAC (is_admin côté serveur RLS + RPC admin_reset_stats, ?admin=1 désactivé en production, pseudo affiché sans l'email brut).",
        "Player accounts (Supabase Auth: sign up, sign in, sign out) & RBAC-secured Admin Panel (server-side is_admin RLS + admin_reset_stats RPC, ?admin=1 disabled in production, username shown without raw email).",
        "Cuentas de jugador (Supabase Auth) y Panel Admin seguro con RBAC (is_admin en servidor RLS + RPC admin_reset_stats, sin exponer el email).",
        "Contas de jogador (Supabase Auth) e Painel Admin seguro com RBAC (is_admin no servidor RLS + RPC admin_reset_stats, sem expor o email).",
        "Аккаунты игроков (Supabase Auth) и Админ-панель с RBAC (серверная проверка is_admin RLS + RPC, без показа email)."
      ),
      item(
        "new",
        "Couverture 100 % vrais rosters HLTV (480/480 = 15 années 2013–2027 × 32 équipes) vérifiée par QA Gate Vitest bloquant : zéro modale vide (EnVyUs 2015 corrigé), zéro faux filler.",
        "100% authentic HLTV rosters coverage (480/480 = 15 years 2013–2027 × 32 teams) verified by a blocking Vitest QA Gate: zero empty modals, zero fake fillers.",
        "100% rosters reales HLTV (480/480 = 15 años 2013–2027 × 32 equipos) verificados por QA Gate Vitest: cero modales vacíos.",
        "100% rosters reais HLTV (480/480 = 15 anos 2013–2027 × 32 equipas) verificados por QA Gate Vitest: zero modais vazios.",
        "100% реальные составы HLTV (480/480 = 15 лет 2013–2027 × 32 команды), проверенные Vitest QA Gate."
      ),
      item(
        "new",
        "107 logos d'équipes en Pixel Art 32×32 par ère (87 organisations adaptatives selon l'année) + sprites Pixel Art 16×16 maison + portraits pros Pixel Art 16×16 & maillots officiels unifiés.",
        "107 era-adaptive 32×32 Pixel Art team logos (87 organizations evolving by year) + custom 16×16 Pixel Art trophy sprites + 16×16 pro portraits & unified official jerseys.",
        "107 logos de equipos en Pixel Art 32×32 por era (87 clubes) + trofeos Pixel Art 16×16 + retratos pro y camisetas oficiales.",
        "107 logos de equipas em Pixel Art 32×32 por era (87 clubes) + troféus Pixel Art 16×16 + retratos pro e camisolas oficiais.",
        "107 пиксельных логотипов 32×32 по эпохам (87 клубов) + трофеи 16×16 + портреты про-игроков."
      ),
      item(
        "new",
        "Vitrine HLTV Pixel Art 16×16 (Major, Big Event LAN, MVP, Top 20, Panel Award, Grand Slam lingot d'or 3D) pour 100 % des joueurs PRO_PLAYERS et trophées d'équipe par ère.",
        "16×16 Pixel Art HLTV Trophy Showcase (Major, Big Event LAN, MVP, Top 20, Panel Award, 3D Gold Grand Slam) for 100% of PRO_PLAYERS and era team trophies.",
        "Vitrina de trofeos HLTV Pixel Art 16×16 (Major, Big Event, MVP, Top 20, Grand Slam) para el 100% de PRO_PLAYERS y equipos.",
        "Vitrine de troféus HLTV Pixel Art 16×16 (Major, Big Event, MVP, Top 20, Grand Slam) para 100% dos PRO_PLAYERS e equipas.",
        "Витрина трофеев HLTV 16×16 (Major, Big Event, MVP, Top 20, Grand Slam) для всех про-игроков и команд."
      ),
      item(
        "new",
        "Simulation mondiale HLTV vivante (Persistent World State) : points officiels 0–1 000 pts, decay mensuel, upset multiplier, règle 3/5 core retention, deltas ▲/▼, forme W/L et Butterfly Effect synchronisé.",
        "Living HLTV World Simulation (Persistent World State): official 0–1,000 pts, monthly decay, upset multiplier, 3/5 core retention rule, ▲/▼ deltas, W/L form & synced Butterfly Effect.",
        "Simulación mundial HLTV viva: puntos 0–1.000, decay mensual, upsets, regla 3/5 core, deltas ▲/▼, racha W/L y Efecto Mariposa.",
        "Simulação mundial HLTV viva: pontos 0–1.000, decay mensal, upsets, regra 3/5 core, deltas ▲/▼, forma W/L e Efeito Borboleta.",
        "Живая симуляция мира HLTV: очки 0–1 000, ежемесячный спад, апсеты, правило ядра 3/5 и Эффект бабочки."
      ),
      item(
        "new",
        "Paris intégrés directement dans les matchs à venir (Team A vs Team B) avec logos pixel art, rangs, cotes live HLTV, choix de mise (50–500 $), plafond bankroll, quotas mensuels et règle d'intégrité ESIC / 322.",
        "Integrated match betting (Team A vs Team B) with pixel art logos, live HLTV odds, stake selector ($50–$500), bankroll caps, monthly quotas & ESIC / 322 integrity rule.",
        "Apuestas integradas en próximos partidos (Equipo A vs B) con cuotas HLTV en vivo, límites de bankroll y regla ESIC / 322.",
        "Apostas integradas nos próximos jogos (Equipa A vs B) com odds HLTV ao vivo, limites de banca e regra ESIC / 322.",
        "Ставки на матчи (Команда A vs B) с живыми коэффициентами HLTV, лимитами банкролла и правилом ESIC / 322."
      ),
      item(
        "new",
        "Nouvel onglet Structure (trésorerie orgLedger, propositions du Coach Accepter/Refuser par Tier/ère, objectifs Amateur → T1) & vraies LANs locales par pays (Pixel LAN Colmar, Gamers Assembly, Copenhagen Games, DreamHack BYOC…) dans CompsTab.",
        "New Structure tab (orgLedger treasury, Coach tournament proposals Accept/Decline by Tier/era, Amateur → T1 goals) & authentic local LANs by country (Pixel LAN Colmar, Gamers Assembly, Copenhagen Games, DreamHack BYOC…) in CompsTab.",
        "Nueva pestaña Estructura (tesorería, propuestas del Coach, objetivos Amateur → T1) y LANs locales reales por país en Torneos.",
        "Nova aba Estrutura (tesouraria, propostas do Coach, objetivos Amador → T1) e LANs locais reais por país em Torneios.",
        "Новая вкладка Структура (казна, предложения тренера, цели от любителя до T1) и реальные локальные LAN-турниры."
      ),
      item(
        "new",
        "Match Room 5v5 : 9 maps (dont Vertigo), Veto Lobby King, Knife Round (!stay/!switch), Serveur/IP, Timeout, mini-jeu de timing et interview post-match.",
        "5v5 Match Room: 9 maps (incl. Vertigo), Veto Lobby King, Knife Round (!stay/!switch), Server/IP, Timeout, timing mini-game & post-match interview.",
        "Match Room 5v5: 9 mapas, Veto Lobby King, Knife Round (!stay/!switch), Servidor/IP, Timeout, minijuego de timing y entrevista.",
        "Match Room 5v5: 9 mapas, Veto Lobby King, Knife Round (!stay/!switch), Servidor/IP, Timeout, minijogo de timing e entrevista.",
        "Матч-рум 5v5: 9 карт, Veto Lobby King, ножевой раунд (!stay/!switch), таймаут, мини-игра и интервью."
      ),
      item(
        "new",
        "Pick'Em Major officiel façon Valve (Classic 16 GSL ≤ 2017, RMR 24 Swiss 2018–2024, VRS 32 / 3 Stages 2025+) branché sur worldState live, Playoffs BO3 et vraies pièces Pick'Em SVG par époque.",
        "Official Valve-style Major Pick'Em (Classic 16 GSL ≤ 2017, RMR 24 Swiss 2018–2024, VRS 32 / 3 Stages 2025+) powered by live worldState, BO3 Playoffs & era SVG Pick'Em coins.",
        "Pick'Em Major oficial estilo Valve (GSL 16, RMR 24 Swiss, VRS 32 / 3 Fases) conectado al worldState en vivo y medallas SVG.",
        "Pick'Em Major oficial estilo Valve (GSL 16, RMR 24 Swiss, VRS 32 / 3 Fases) ligado ao worldState ao vivo e medalhas SVG.",
        "Официальный Major Pick'Em в стиле Valve (GSL 16, RMR 24 Swiss, VRS 32 / 3 стадии) с живым рейтингом и монетами SVG."
      ),
      item(
        "new",
        "Gala annuel HLTV Awards non skippable (4 scènes mini-cinématiques) : Team of the Year, Panel Awards officiels (Anchor ≤ 2025 / Support ≥ 2026), Top 20 (#20 → #1) et bilan de saison.",
        "Annual unskippable HLTV Awards Gala (4 cinematic scenes): Team of the Year, official Panel Awards (Anchor ≤ 2025 / Support ≥ 2026), Top 20 (#20 → #1) & season recap.",
        "Gala anual HLTV Awards (4 escenas): Equipo del Año, Panel Awards (Anchor ≤ 2025 / Support ≥ 2026), Top 20 y resumen de temporada.",
        "Gala anual HLTV Awards (4 cenas): Equipa do Ano, Panel Awards (Anchor ≤ 2025 / Support ≥ 2026), Top 20 e resumo da época.",
        "Ежегодная церемония HLTV Awards (4 сцены): Команда года, Panel Awards, Топ-20 (#20 → #1) и итоги сезона."
      ),
      item(
        "new",
        "Académies par époque (14–17 ans : United21, EPL, CCT, WePlay Academy League), Mon Équipe Grassroots, Trahison & Rivalité Nemesis (Mirror Progression AI & buff Rage), négociation salariale (+15%) et Map Pool personnel.",
        "Era-adapted Academies (14–17 y/o: United21, EPL, CCT, WePlay Academy League), Grassroots Own Team, Betrayal & Nemesis Rivalry (Mirror AI & Rage buff), salary negotiation (+15%) & personal Map Pool.",
        "Academias por era (14–17 años), Mi Equipo Grassroots, Traición y Rivalidad Némesis, negociación salarial (+15%) y Map Pool.",
        "Academias por era (14–17 anos), Minha Equipa Grassroots, Traição e Rivalidade Némesis, negociação salarial (+15%) e Map Pool.",
        "Академии по эпохам (14–17 лет), своя команда с нуля, предательство и соперничество Немезида, переговоры о зарплате (+15%)."
      ),
      item(
        "new",
        "Registre historique des pros & coachs bannis (KQLY, Sf, emilio, iBUYPOWER, forsaken, Jamppi, Coach Bug ESIC) et Musée des Équipes Disparues (VeryGames, Titan, LDLC, EnVyUs, Luminosity, SK Gaming, HellRaisers).",
        "Historical register of banned pros & coaches (KQLY, Sf, emilio, iBUYPOWER, forsaken, Jamppi, ESIC Coach Bug) & Museum of Defunct Orgs (VeryGames, Titan, LDLC, EnVyUs, Luminosity, SK Gaming, HellRaisers).",
        "Registro histórico de pros y coaches baneados y Museo de Equipos Desaparecidos (VeryGames, Titan, LDLC, EnVyUs, SK Gaming).",
        "Registo histórico de pros e coaches banidos e Museu de Equipas Extintas (VeryGames, Titan, LDLC, EnVyUs, SK Gaming).",
        "Исторический реестр забаненных про и тренеров + Музей исчезнувших команд (VeryGames, Titan, LDLC, EnVyUs, SK Gaming)."
      ),
      item(
        "new",
        "Widget EVENTS & Calendrier HLTV dynamique (2013 → 2027+) avec compte à rebours en jours et modale Event calendar complète.",
        "Dynamic EVENTS widget & HLTV Calendar (2013 → 2027+) with day countdown and full Event Calendar modal.",
        "Widget EVENTS y Calendario HLTV dinámico (2013 → 2027+) con cuenta atrás y modal completo.",
        "Widget EVENTS e Calendário HLTV dinâmico (2013 → 2027+) com contagem regressiva e modal completo.",
        "Виджет EVENTS и динамический календарь HLTV (2013 → 2027+) с обратным отсчётом дней."
      ),
      item(
        "new",
        "Caisses & Skins filtrées par ère (2013 Weapon Case → 2024 Kilowatt), Hellcase, Souvenir (Dragon Lore 0.05%) et Trade-Up vérifié EV < prix (Monte Carlo 10 000 tirages).",
        "Era-filtered Cases & Skins (2013 Weapon Case → 2024 Kilowatt), Hellcase, Souvenir (0.05% Dragon Lore) & EV-capped Trade-Up (10,000-roll Monte Carlo verified).",
        "Cajas y Skins filtradas por era, Hellcase, Souvenir (Dragon Lore 0.05%) y Trade-Up verificado por Monte Carlo.",
        "Caixas e Skins filtradas por era, Hellcase, Souvenir (Dragon Lore 0.05%) e Trade-Up verificado por Monte Carlo.",
        "Кейсы и скины по эпохам (2013–2024), Hellcase, Souvenir (Dragon Lore 0.05%) и Trade-Up с честным EV."
      ),
      item(
        "balance",
        "Déclin d'âge irréversible (30–33 ans progressif, 34+ gros déclin) : plafonds de stats décroissants (Aim / Clutch / Forme / Énergie) impossibles à remonter à l'entraînement, forçant une vraie retraite.",
        "Irreversible age decline (30–33 gradual, 34+ steep): decreasing stat ceilings (Aim / Clutch / Form / Energy) that training cannot bypass, forcing real retirement.",
        "Declive por edad irreversible (30–33 gradual, 34+ fuerte): topes decrecientes de stats que obligan al retiro.",
        "Declínio por idade irreversível (30–33 gradual, 34+ forte): tetos decrescentes de stats que forçam a reforma.",
        "Необратимый возрастной спад (30–33 плавный, 34+ резкий): потолки характеристик снижаются и ведут к завершению карьеры."
      ),
      item(
        "balance",
        "Économie & anti-spam : charges mensuelles de vie, jobs à mi-temps bloqués sous contrat pro T2/T1, quotas YouTube/Twitch (2 vidéos & 2 lives/mois), sponsors relevés, Faceit Premium 1×/mois, Relations anti-spam et tendinite/burnout.",
        "Economy & anti-spam: monthly living costs, part-time jobs locked under T2/T1 pro contracts, YouTube/Twitch quotas (2 videos & 2 streams/mo), higher sponsor thresholds, Faceit Premium 1×/mo, Relations cooldowns & burnout.",
        "Economía y anti-spam: gastos mensuales, cuotas YouTube/Twitch (2 videos y 2 directos/mes), sponsors ajustados y burnout.",
        "Economia e anti-spam: despesas mensais, cotas YouTube/Twitch (2 vídeos e 2 lives/mês), patrocinadores ajustados e burnout.",
        "Экономика и анти-спам: ежемесячные расходы, лимиты YouTube/Twitch (2 видео и 2 стрима/мес), баланс спонсоров и выгорание."
      ),
      item(
        "fix",
        "Équipes réelles de l'ère dans HLTV & Mercato (filtre ère actif par défaut ; ex. en 2015 : NiKo → MOUZ, apEX → EnVyUs, FalleN → Luminosity, zéro Falcons / Vitality / Spirit / FURIA).",
        "Authentic era teams in HLTV & Transfers (era filter active by default; e.g. in 2015: NiKo → MOUZ, apEX → EnVyUs, FalleN → Luminosity, zero future orgs).",
        "Equipos reales de cada era en HLTV y Mercado (ej. en 2015: NiKo → MOUZ, apEX → EnVyUs, cero equipos futuros).",
        "Equipas reais de cada era no HLTV e Mercado (ex. em 2015: NiKo → MOUZ, apEX → EnVyUs, zero equipas futuras).",
        "Реальные команды эпохи в HLTV и трансферах (например, в 2015: NiKo → MOUZ, apEX → EnVyUs, без будущих клубов)."
      ),
      item(
        "fix",
        "Sauvegardes 4 slots avec rollback atomique, persistance complète après F5 (Matchs Pro, paris, propositions du coach, orgLedger, médailles Pick'Em, Awards, ESEA) et télémétrie propre (bloquée en dev/localhost/webdriver).",
        "4-slot saves with atomic rollback, full F5 persistence (Pro Matches, bets, Coach proposals, orgLedger, Pick'Em coins, Awards, ESEA) & clean telemetry (blocked on dev/localhost/webdriver).",
        "Guardado de 4 ranuras con rollback atómico, persistencia total tras F5 y telemetría limpia.",
        "Gravação de 4 slots com rollback atómico, persistência total após F5 e telemetria limpa.",
        "4 слота сохранений с атомарным откатом, полная сохранность после F5 и чистая телеметрия."
      ),
      item(
        "fix",
        "Anti-exploit Créateur : Origine, Trait 1, Trait 2 et compteurs de rerolls persistés dans localStorage (rafraîchir F5 ne reroll plus gratuitement ; réinitialisé uniquement au lancement d'une nouvelle carrière).",
        "Creator anti-exploit: Origin, Trait 1, Trait 2 & reroll counters persisted in localStorage (refreshing F5 no longer grants free rerolls; reset only when starting a career).",
        "Anti-exploit del Creador: Origen, Rasgos y giros guardados en localStorage (F5 ya no regala rerolls).",
        "Anti-exploit do Criador: Origem, Traços e giros guardados em localStorage (F5 já não dá rerolls grátis).",
        "Анти-эксплойт Создателя: происхождение, черты и рероллы сохраняются в localStorage (F5 больше не сбрасывает их бесплатно)."
      ),
      item(
        "new",
        "Compteur temps réel de joueurs en ligne (ping_online_presence Supabase, heartbeat 30s, dédupliqué par appareil) + bannière jaune permanente UPDATE v0.0.1 avec bouton Actualiser.",
        "Real-time online players counter (Supabase ping_online_presence, 30s heartbeat, deduplicated per device) + permanent yellow UPDATE v0.0.1 banner with Refresh button.",
        "Contador en tiempo real de jugadores en línea (Supabase, heartbeat 30s) + banner amarillo permanente UPDATE v0.0.1.",
        "Contador em tempo real de jogadores online (Supabase, heartbeat 30s) + banner amarelo permanente UPDATE v0.0.1.",
        "Счётчик игроков онлайн в реальном времени (Supabase, каждые 30с) + жёлтый баннер UPDATE v0.0.1."
      ),
      item(
        "ui",
        "Interface HLTV/FACEIT sobre (Mode Nuit / Jour), barre Loyauté, KPI trophées Pixel Art, langue auto FR/EN/ES/PT/RU et disclaimer fan-game non officiel.",
        "Clean HLTV/FACEIT UI (Dark / Light mode), Loyalty bar, Pixel Art trophy KPIs, auto FR/EN/ES/PT/RU language & unofficial fan-game disclaimer.",
        "Interfaz HLTV/FACEIT limpia (Modo Oscuro / Claro), barra de Lealtad, KPIs Pixel Art y aviso fan-game.",
        "Interface HLTV/FACEIT limpa (Modo Escuro / Claro), barra de Lealdade, KPIs Pixel Art e aviso fan-game.",
        "Чистый интерфейс HLTV/FACEIT (тёмная/светлая тема), шкала лояльности, трофеи и дисклеймер фан-игры."
      ),
      item(
        "ui",
        "Nouveau visuel d'arène d'accueil (hero-arena.jpg) : 6 silhouettes rétro-éclairées or derrière le trophée (5 joueurs avec casque + 1 coach en costume) et tribunes remplies de fans.",
        "New StartScreen arena visual (hero-arena.jpg): 6 gold-backlit silhouettes behind the trophy (5 players + 1 suited coach) & packed arena crowd.",
        "Nueva imagen de arena (hero-arena.jpg): 6 siluetas iluminadas detrás del trofeo (5 jugadores + 1 coach) y gradas llenas.",
        "Nova imagem de arena (hero-arena.jpg): 6 silhuetas iluminadas atrás do troféu (5 jogadores + 1 coach) e bancadas cheias.",
        "Новый арт арены (hero-arena.jpg): 6 силуэтов за трофеем (5 игроков + 1 тренер) и полные трибуны фанатов."
      ),
      item(
        "ui",
        "Nouveau fond plein écran Arena Panorama (bg-arena.jpg) & titres des 8 ères harmonisés façon documentaire HLTV (2013 → 2027).",
        "New fullscreen Arena Panorama backdrop (bg-arena.jpg) & 8 HLTV documentary-style era titles (2013 → 2027).",
        "Nuevo fondo panorámico Arena (bg-arena.jpg) y 8 títulos de eras estilo documental HLTV (2013 → 2027).",
        "Novo fundo panorâmico Arena (bg-arena.jpg) e 8 títulos de eras estilo documentário HLTV (2013 → 2027).",
        "Новый панорамный фон арены (bg-arena.jpg) и 8 документальных названий эпох HLTV (2013 → 2027)."
      ),
      item(
        "new",
        "Métiers adaptés à l'âge (< 18 ans : jobs mineur + Académie conseillée ; ≥ 18 ans : choix Part-Time / Full-Time 35h avec alerte fatigue). Travail alimentaire désactivé dès la signature en Tier 3+.",
        "Age-gated jobs (< 18 y/o: minor jobs + Academy tip; ≥ 18 y/o: Part-Time / Full-Time 35h choice with fatigue warning). Side jobs disabled once signed to Tier 3+.",
        "Trabajos por edad (< 18: empleos menores + Academia; ≥ 18: Part-Time / Full-Time 35h). Desactivados al firmar en Tier 3+.",
        "Empregos por idade (< 18: empregos menores + Academia; ≥ 18: Part-Time / Full-Time 35h). Desativados ao assinar em Tier 3+.",
        "Работа по возрасту (< 18: подработки + Академия; ≥ 18: Part-Time / Full-Time 35ч). Отключается при контракте Tier 3+."
      ),
      item(
        "balance",
        "Mode Difficile verrouillé (Bientôt disponible) + bonus d'apprentissage jeune Aim (14–17 ans).",
        "Hard difficulty locked (Coming Soon) + youth Aim learning bonus (14–17 y/o).",
        "Dificultad Difícil bloqueada (Próximamente) + bono de aprendizaje Aim juvenil (14–17 años).",
        "Dificuldade Difícil bloqueada (Em breve) + bónus de aprendizagem Aim juvenil (14–17 anos).",
        "Сложный режим закрыт (Скоро) + бонус к прокачке Aim для юниоров (14–17 лет)."
      ),
      item(
        "ui",
        "Fonds d'écran dynamiques par catégorie (Carrière, Compétition, Scène, Média & Matos) avec crossfade GPU doux, léger zoom Ken Burns et glassmorphism.",
        "Category-based contextual backdrops (Career, Compete, Scene, Media & Gear) with smooth GPU crossfade, subtle Ken Burns zoom & glassmorphism.",
        "Fondos dinámicos por categoría (Carrera, Competición, Escena, Medios) con crossfade GPU y glassmorphism.",
        "Fundos dinâmicos por categoria (Carreira, Competição, Cenário, Mídia) com crossfade GPU e glassmorphism.",
        "Динамические фоны по категориям (Карьера, Турниры, Сцена, Медиа) с плавным переходом и glassmorphism."
      ),
      item(
        "fix",
        "Correctifs QA Red-Team (P0/P1/P2) : retraite atomique unique, validation/clamping strict des sauvegardes localStorage, plafonds d'âge globaux, Staff Pro 1×/mois, Trade-Up 10 skins, Marché Noir ban à 100%, quota Démos 1×/j et Escape sur modales.",
        "QA Red-Team fixes (P0/P1/P2): atomic single retirement, strict localStorage validation/clamping, global age caps, Pro Staff 1×/mo, 10-skin Trade-Up, 100% Black Market ban, 1×/day Demo quota & Escape to close modals.",
        "Correcciones QA Red-Team (P0/P1/P2): retiro atómico, validación localStorage, topes de edad, Trade-Up 10 skins y Escape en modales.",
        "Correções QA Red-Team (P0/P1/P2): reforma atómica, validação localStorage, tetos de idade, Trade-Up 10 skins e Escape em modais.",
        "Исправления QA Red-Team (P0/P1/P2): атомарный уход, строгая валидация localStorage, лимиты возраста и закрытие по Escape."
      ),
      item(
        "new",
        "Système d'intégrité complet & Toggle Cheat (Pré-Match / Mid-Match dans MatchRoom, visible uniquement si équipement Marché Noir possédé) : risque Online 1.0× / ESEA 1.35× / LAN 2.2×, ban live instantané, Hackusations, POV/Handcam et écran FIN DE PARTIE — BANNI.",
        "Full Integrity System & Cheat Toggle (Pre-Match / Mid-Match in MatchRoom, visible only if Black Market gear owned): Online 1.0× / ESEA 1.35× / LAN 2.2× risk, instant live ban, Hackusations, POV/Handcam & GAME OVER — BANNED screen.",
        "Sistema de integridad y Toggle Cheat (solo si tienes equipo del Mercado Negro): riesgo LAN 2.2×, baneo en vivo, Hackusations y POV/Handcam.",
        "Sistema de integridade e Toggle Cheat (apenas com equipamento do Mercado Negro): risco LAN 2.2×, banimento ao vivo, Hackusations e POV/Handcam.",
        "Система честности и Toggle Cheat (только с предметами Чёрного рынка): риск LAN 2.2×, мгновенный бан, Hackusations и POV/Handcam."
      ),
      item(
        "new",
        "Nouvel onglet 𝕏 Pulse Esport (procédural, adapté à chaque ère 2013–2027+) : rumeurs mercato, HLTV Awards, débats GOAT sans spoiler, drama, sondages et réponses (Humble / Pro / Trash-talk).",
        "New 𝕏 Pulse Esports tab (procedural, adapted to each 2013–2027+ era): transfer rumors, HLTV Awards, spoiler-free GOAT debates, drama, polls & replies.",
        "Nueva pestaña 𝕏 Pulse Esports (procedural por era): rumores de fichajes, HLTV Awards, debates GOAT, drama y encuestas.",
        "Nova aba 𝕏 Pulse Esports (procedural por era): rumores de mercado, HLTV Awards, debates GOAT, drama e sondagens.",
        "Новая вкладка 𝕏 Pulse Esports (по эпохам 2013–2027+): слухи трансферов, HLTV Awards, споры о GOAT и опросы."
      ),
      item(
        "new",
        "Hero Spotlight dynamique Butterfly Effect (StartScreen) : les 3 équipes affichées et le podium #1/#2/#3 reflètent le worldState live même si le joueur est encore Amateur.",
        "Dynamic Butterfly Effect Hero Spotlight (StartScreen): the 3 featured teams & #1/#2/#3 podium reflect live worldState even while the player is still Amateur.",
        "Hero Spotlight dinámico Efecto Mariposa (StartScreen): los 3 equipos y el podio reflejan el worldState en vivo incluso siendo Amateur.",
        "Hero Spotlight dinâmico Efeito Borboleta (StartScreen): as 3 equipas e o pódio refletem o worldState ao vivo mesmo como Amador.",
        "Динамический Hero Spotlight с Эффектом бабочки: команды и подиум отражают живой рейтинг даже в статусе любителя."
      ),
      item(
        "new",
        "Mur de la Honte permanent (recordBannedCareerInShame) : toute carrière bannie définitivement reste archivée dans le Hall of Fame local même après suppression du slot.",
        "Permanent Wall of Shame (recordBannedCareerInShame): permanently banned careers remain archived in the local Hall of Fame even if the save slot is deleted.",
        "Muro de la Vergüenza permanente: las carreras baneadas permanecen en el Hall of Fame local incluso tras borrar la ranura.",
        "Mural da Vergonha permanente: carreiras banidas permanecem no Hall of Fame local mesmo após apagar o slot.",
        "Постоянная Стена позора: забаненные карьеры остаются в локальном Зале славы даже после удаления слота."
      ),
      item(
        "new",
        "Pack Master Spec : Objectifs de carrière narratifs (Fibre Optique dynamique mineur/majeur), blocage strict des pseudos pro & leetspeak, double identité Pseudo • @Compte, Map Pool Active Duty exact 2013–2027+ (dont retour de Cache mi-2026), règles MR15/MR12 et 48 scénarios Rôle × Map.",
        "Master Spec Pack: narrative Career Objectives (age-dynamic Fiber Internet), strict pro nickname & leetspeak block, dual Nickname • @Account identity, exact 2013–2027+ Active Duty Map Pool (incl. mid-2026 Cache return), MR15/MR12 rules & 48 Role × Map scenarios.",
        "Pack Master Spec: Objetivos narrativos (Fibra dinámica), bloqueo de apodos pro, Map Pool exacto (regreso de Cache 2026), MR15/MR12 y 48 escenarios.",
        "Pack Master Spec: Objetivos narrativos (Fibra dinâmica), bloqueio de nicks pro, Map Pool exato (retorno da Cache 2026), MR15/MR12 e 48 cenários.",
        "Пак Master Spec: сюжетные цели карьеры, запрет ников про-игроков, точный маппул (возврат Cache в 2026), MR15/MR12 и 48 сценариев."
      ),
      item(
        "fix",
        "Correctifs QA Red-Team r20 : application complète des deltas des scénarios tactiques, account_username dans le Top 100 Supabase, translittération cyrillique sur nicknameGuard et quickSim aligné MR15/MR12.",
        "QA Red-Team r20 fixes: full tactical scenario deltas applied, account_username in Supabase Top 100 query, Cyrillic homoglyph transliteration in nicknameGuard & MR15/MR12-aligned quickSim.",
        "Correcciones QA Red-Team r20: deltas de escenarios aplicados, account_username en Top 100 Supabase y transliteración cirílica.",
        "Correções QA Red-Team r20: deltas de cenários aplicados, account_username no Top 100 Supabase e transliteração cirílica.",
        "Исправления QA Red-Team r20: дельты тактических сценариев, account_username в Топ-100 Supabase и проверка кириллицы в никах."
      ),
      item(
        "fix",
        "Localisation intégrale 5 langues (FR / EN / ES / PT / RU) : dictionnaires uiText.ts & creatorText.ts, StartScreen (avec note jaune nationalité), EndScreen, DropsModal, Patch Notes 100% traduits, Objectifs, Accueil, MatchRoom, HLTV, et les 16 onglets + QA Gate Vitest i18n.",
        "Full 5-language localization (FR / EN / ES / PT / RU): uiText.ts & creatorText.ts dictionaries, StartScreen (with yellow nationality hint), EndScreen, DropsModal, 100% translated Patch Notes, Objectives, Dashboard, MatchRoom, HLTV & all 16 tabs + Vitest i18n QA Gate.",
        "Localización integral en 5 idiomas (FR / EN / ES / PT / RU): StartScreen (con aviso amarillo de nacionalidad), EndScreen, DropsModal, Patch Notes 100% traducidos, Objetivos, Inicio, MatchRoom, HLTV y las 16 pestañas + QA Gate Vitest.",
        "Localização integral em 5 idiomas (FR / EN / ES / PT / RU): StartScreen (com aviso amarelo de nacionalidade), EndScreen, DropsModal, Patch Notes 100% traduzidos, Objetivos, Início, MatchRoom, HLTV e as 16 abas + QA Gate Vitest.",
        "Полная локализация на 5 языков (FR / EN / ES / PT / RU): StartScreen (с жёлтой подсказкой национальности), EndScreen, DropsModal, 100% переведённые Patch Notes, Цели, Главная, MatchRoom, HLTV и все 16 вкладок + QA Gate Vitest."
      )
    ]
  }
];
