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
export const PATCH_REVISION = "2026-12-26-r58";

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
    date: "2026-12-25",
    tag: "PRO & MAJOR+",
    summary: {
      fr: "Mise à jour majeure v0.0.1+ : Team Chemistry 2.0, Dialogues & Bench/Kick de Star, Merch Signature, MatchRoom V3 (Clutches/Aces), HLTV Top 20 Détaillé, Autographes & UX Mobile.",
      en: "Major v0.0.1+ update: Team Chemistry 2.0, Critical Dialogues & Star Bench/Kick, Signature Merch, MatchRoom V3 (Clutches/Aces), Detailed HLTV Top 20, Autographs & Mobile UX.",
      es: "Gran actualización v0.0.1+: Team Chemistry 2.0, Diálogos y Bench/Kick de Estrella, Merch Signature, MatchRoom V3 (Clutches/Aces), Top 20 HLTV, Autógrafos y UX Móvil.",
      pt: "Grande atualização v0.0.1+: Team Chemistry 2.0, Diálogos e Bench/Kick de Estrela, Merch Signature, MatchRoom V3 (Clutches/Aces), Top 20 HLTV, Autógrafos e UX Mobile.",
      ru: "Крупное обновление v0.0.1+: Team Chemistry 2.0, Диалоги и Бенч/Кик Звезды, Именной Мерч, MatchRoom V3 (Клатчи/Эйсы), Детальный Top 20 HLTV, Автографы и Мобильный UX.",
      de: "Großes Update v0.0.1+: Team Chemistry 2.0, Kritische Dialoge & Star-Bench/Kick, Signature Merch, MatchRoom V3 (Clutches/Aces), Detailliertes HLTV Top 20, Autogramme & Mobile-UX."
    },
    items: [
      item(
        "new",
        "Team Chemistry 2.0, Dialogues Critiques & Merch Signature : Score de cohésion dynamique (synergie rôles, ancienneté, honeymoon, barrière langue), matrice de vestiaire & Mini-Bootcamp 3j ; Score d'Attitude (0–100) avec dialogues décisifs pouvant mener à une promotion Capitaine (+6%) OU au Bench/Kick même pour le #1 fragger (+ Voie de Rédemption) ; Drops Gear/Maillot Signature, Clauses Prime MVP & Anti-Poach, Appel Stand-in T1 & Grand Slam.",
        "Team Chemistry 2.0, Critical Dialogues & Signature Merch: Dynamic chemistry score (role synergy, tenure, honeymoon, language barrier), locker matrix & 3-day Mini-Bootcamp; Attitude Score (0–100) with branching dialogues leading to Captain promotion (+6%) OR behavioral Bench/Kick even as #1 fragger (+ Redemption path); Signature Merch Drops, MVP Bonus & Anti-Poach clauses, T1 Stand-in & CS Grand Slam.",
        "Team Chemistry 2.0, Diálogos Críticos y Merch Signature: Química dinámica por sinergia de roles, antigüedad y bootcamp; Puntuación de Actitud con diálogos que pueden ascenderte a Capitán o llevarte al Bench/Kick incluso siendo estrella; Merch Signature, Cláusulas MVP/Anti-Poach, Stand-in T1 y Grand Slam.",
        "Team Chemistry 2.0, Diálogos Críticos e Merch Signature: Química dinâmica por sinergia de funções, tempo de elenco e bootcamp; Índice de Atitude com diálogos que promovem a Capitão ou geram Bench/Kick mesmo sendo estrela; Merch Signature, Cláusulas MVP/Anti-Poach, Stand-in T1 e Grand Slam.",
        "Team Chemistry 2.0, Критические Диалоги и Именной Мерч: Динамическая химия состава (роли, стаж, буткемп); Оценка отношения (0–100) с развилками до Капитана или Бенча/Кика даже для топ-фраггера; Именной мерч, MVP/Anti-Poach контракты, Stand-in T1 и Grand Slam.",
        "Team Chemistry 2.0, Kritische Dialoge & Signature Merch: Dynamische Chemie-Matrix (Rollensynergie, Dienstzeit, Mini-Bootcamp); Attitude-Score (0–100) mit verzweigten Dialogen bis Kapitän (+6%) oder Verhaltens-Bench/Kick trotz Top-Rating (+ Redemption); Signature-Drop, MVP-Prämie, Anti-Poach & Stand-in T1."
      ),
      item(
        "new",
        "MatchRoom V3 & Compétition : Détection live de Clutches 1v3/1v4, Aces, Ninja Defuse et Eco Wins héroïques (badges, SFX dédiés, Top 3 Highlights auto & clips viraux 𝕏 Pulse / YouTube) ; bonus/malus Team Chemistry en round ; Derbies Historiques par ère (NiP vs FNATIC, NAVI vs FaZe, Vitality vs Spirit… Fanbase ×2), Pistol Rounds R1/R13/R16, Save AWP & Timeline visuelle.",
        "MatchRoom V3 & Compete: Live detection of 1v3/1v4 Clutches, Aces, Ninja Defuses & heroic Eco Wins (live badges, Arena SFX, auto Top 3 Highlights & viral 𝕏 Pulse / YouTube clips); round-by-round Team Chemistry impact; Era-Adaptive Historical Derbies (NiP vs FNATIC, NAVI vs FaZe, Vitality vs Spirit…), R1/R13/R16 Pistols & Save AWP.",
        "MatchRoom V3 y Competición: Detección en vivo de Clutches 1v3/1v4, Aces, Ninja Defuses y Eco Wins con badges, SFX, Top 3 Highlights automáticos y clips virales; impacto de Team Chemistry en ronda; Derbis Históricos por era (NiP vs FNATIC, NAVI vs FaZe), Pistolas R1/R13 y Save AWP.",
        "MatchRoom V3 e Competição: Detecção ao vivo de Clutches 1v3/1v4, Aces, Ninja Defuses e Eco Wins com badges, SFX, Top 3 Highlights automáticos e clipes virais; impacto da Team Chemistry nos rounds; Clássicos Históricos por era (NiP vs FNATIC, NAVI vs FaZe), Pistols R1/R13 e Save AWP.",
        "MatchRoom V3 и Турниры: Живое определение клатчей 1v3/1v4, эйсов, ниндзя-дефьюзов и эко-раундов (бейджи, SFX, авто Топ-3 хайлайта и виральные посты); влияние Team Chemistry на раунд; Исторические дерби по эпохам (NiP vs FNATIC, NAVI vs FaZe) и пистолетки R1/R13.",
        "MatchRoom V3 & Wettkampf: Live-Erkennung von 1v3/1v4-Clutches, Aces, Ninja Defuses & Eco-Wins (Badges, Arena-SFX, Auto-Highlights & virale Clips); Runden-Einfluss der Team Chemistry; Historische Ära-Derbys (NiP vs FNATIC, NAVI vs FaZe), Pistol-Runden & Save AWP."
      ),
      item(
        "new",
        "HLTV Top 20 Détaillé, Autographes & Souvenirs : Tableau annuel interactif #1–#20 borné à l'ère (pros actifs + Newgens, Rating, MVPs, EVPs, écart vs #1 mondial) ; Stickers Autographes Joueur (Paper/Holo/Gold), Packages Souvenir Playoffs par map Active Duty (CasesTab) & Progression Coin Major (Bronze → Diamant) ; Valve Genuine Pins ($25) & Duel de Poste sans spoiler.",
        "Detailed HLTV Top 20, Autographs & Souvenirs: Interactive era-bounded #1–#20 yearly ranking (Rating, MVPs, EVPs, delta to #1); Player Autograph Stickers (Paper/Holo/Gold), Map-themed Playoffs Souvenir Packages (CasesTab) & Major Coin Progression (Bronze → Diamond); Valve Genuine Pins ($25) & spoiler-free Role Comparator.",
        "Top 20 HLTV Detallado, Autógrafos y Souvenirs: Ranking interactivo anual #1–#20 acotado por era (Rating, MVPs, EVPs, brecha vs #1); Stickers Autógrafo del jugador, Paquetes Souvenir de Playoffs y Progreso de Moneda Major (Bronce → Diamante); Genuine Pins ($25) y Duelo por Rol.",
        "Top 20 HLTV Detalhado, Autógrafos e Souvenirs: Ranking interativo anual #1–#20 por era (Rating, MVPs, EVPs, diferença pro #1); Stickers Autógrafo do jogador, Pacotes Souvenir de Playoffs e Progresso Coin Major (Bronze → Diamante); Genuine Pins ($25) e Duelo por Função.",
        "Детальный Top 20 HLTV, Автографы и Сувениры: Интерактивный рейтинг #1–#20 по эпохам (Rating, MVP, EVP, отрыв от #1); Именные стикеры-автографы, Сувенирные наборы Плей-офф по картам и Прогресс Монеты Мейджора; Пины Valve ($25) и Дуэль по роли.",
        "Detailliertes HLTV Top 20, Autogramme & Souvenirs: Interaktive Ära-Top-20-Liste (Rating, MVPs, EVPs, Abstand zu #1); Spieler-Autogramm-Sticker (Paper/Holo/Gold), Playoffs-Souvenir-Pakete & Major-Coin-Fortschritt (Bronze → Diamant); Genuine Pins ($25) & Rollen-Duell."
      ),
      item(
        "new",
        "UX Mobile, Filtres & Technique : Bandeau rapide mobile 360px–430px sans scroll (Major/Fatigue/Attitude/AP + raccourcis), filtres catégories sur 𝕏 Pulse (compteurs live) & Logs ; migrations v5 F5 sans perte, bundle < 400 Ko, E2E Playwright multi-viewports et verrouillage maintenu sur Difficile / Coach / 5 Défis Carrières.",
        "Mobile UX, Filters & Tech: Zero-scroll mobile status/action strip (360px–430px), live category counters on 𝕏 Pulse & Log filters; lossless v5 F5 migrations, bundle < 400 KB, multi-viewport Playwright E2E and Hard / Coach / 5 Career Challenges kept locked.",
        "UX Móvil, Filtros y Técnica: Barra rápida móvil 360px–430px, filtros con contadores en 𝕏 Pulse y Logs; migración v5 F5 sin pérdida, bundle < 400 KB, E2E Playwright y Difícil / Coach / 5 Desafíos bloqueados.",
        "UX Mobile, Filtros e Técnica: Barra rápida mobile 360px–430px, filtros com contadores no 𝕏 Pulse e Logs; migração v5 F5 sem perdas, bundle < 400 KB, E2E Playwright e Difícil / Coach / 5 Desafios bloqueados.",
        "Мобильный UX, Фильтры и Техника: Компактная панель 360px–430px, фильтры со счётчиками в 𝕏 Pulse и Логах; миграция v5 F5, бандл < 400 КБ, E2E Playwright и временная блокировка Сложного / Тренера / 5 челленджей.",
        "Mobile-UX, Filter & Technik: Kompakte 360px–430px Schnellleiste, Kategorie-Zähler auf 𝕏 Pulse & Log-Filter; verlustfreie v5-F5-Migration, Bundle < 400 KB, Playwright-E2E & Schwer / Coach / 5 Challenges vorerst gesperrt."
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
