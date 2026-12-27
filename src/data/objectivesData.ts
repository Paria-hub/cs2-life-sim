import { formatMoney, getFaceitLvl } from "../engine/utils";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";

export interface CareerObjectiveDef {
  id: string;
  label: string;
  detail: string;
  description: string;
  howTo: string;
  reward: string;
  progressPct: number;
  done: boolean;
  optional?: boolean;
}

export function getCareerObjectives(state: PlayerState, lang: LangCode = "fr"): CareerObjectiveDef[] {
  const lvl = getFaceitLvl(state.elo);
  const isMinor = state.age < 18;
  const top20Done = (state.awardsHistory ?? []).some((a) => a.rank !== null && a.rank <= 20);
  const loc = lang === "fr" ? "fr-FR" : lang === "es" ? "es-ES" : lang === "pt" ? "pt-BR" : lang === "ru" ? "ru-RU" : "en-US";

  return [
    {
      id: "lvl10",
      label: "Faceit Lvl 10",
      detail: `LVL ${lvl} (${state.elo} Elo)`,
      description: pickLang(lang, {
        fr: "Seuil d'élite pour être repéré par les Académies Élite, débloquer les Coachs payants et accéder aux qualifiers sérieux.",
        en: "Elite threshold to get scouted by top Academies, unlock paid Coaches, and enter serious qualifiers.",
        es: "Nivel élite para entrar en Academias top, desbloquear Coaches y jugar clasificatorios serios.",
        pt: "Nível elite para entrar em Academias top, liberar Coaches e jogar qualificatórios sérios.",
        ru: "Элитный порог для академий, платных тренеров и серьёзных квалификаций.",
        de: "Elite-Schwelle für Top-Academies, bezahlte Coaches und ernsthafte Qualifiers."
      }),
      howTo: pickLang(lang, {
        fr: "Enchaîne les victoires FACEIT et monte ton Aim/Sense jusqu'à 2 000 Elo.",
        en: "String together FACEIT wins and train Aim/Sense up to 2,000 Elo.",
        es: "Gana partidos FACEIT y entrena Aim/Sense hasta 2,000 Elo.",
        pt: "Vença partidas FACEIT e treine Aim/Sense até 2.000 Elo.",
        ru: "Побеждай на FACEIT и качай Аим/Чутьё до 2000 Elo.",
        de: "Gewinne FACEIT-Matches und trainiere Aim/Sense bis 2.000 Elo."
      }),
      reward: pickLang(lang, {
        fr: "Coachs & Qualifiers débloqués",
        en: "Coaches & Qualifiers unlocked",
        es: "Coaches y Clasificatorios",
        pt: "Coaches e Qualis liberados",
        ru: "Тренеры и квалификации",
        de: "Coaches & Qualifiers freigeschaltet"
      }),
      progressPct: Math.min(100, Math.round((state.elo / 2000) * 100)),
      done: lvl >= 10
    },
    {
      id: "fiber",
      label: pickLang(lang, { fr: "Fibre Optique", en: "Fiber Internet", es: "Fibra Óptica", pt: "Fibra Óptica", ru: "Оптоволокно", de: "Glasfaser-Internet" }),
      detail: state.internetTier >= 2
        ? pickLang(lang, { fr: "Installée (< 15 ms)", en: "Installed (< 15 ms)", es: "Instalada (< 15 ms)", pt: "Instalada (< 15 ms)", ru: "Установлено (< 15 мс)", de: "Installiert (< 15 ms)" })
        : pickLang(lang, { fr: "Non installée", en: "Not installed", es: "No instalada", pt: "Não instalada", ru: "Не установлено", de: "Nicht installiert" }),
      description: isMinor
        ? pickLang(lang, {
            fr: "En tant que mineur, tu dois convaincre tes parents de passer à la fibre ou de déménager dans une zone éligible pour éliminer les lags.",
            en: "As a minor, convince your parents to upgrade to fiber internet or move to a fiber-ready area to eliminate lag.",
            es: "Como menor, convence a tus padres de instalar fibra o mudarse a una zona con cobertura.",
            pt: "Como menor, convença seus pais a assinar fibra ou mudar para uma área com cobertura.",
            ru: "Пока ты несовершеннолетний, убеди родителей провести оптоволокно или переехать.",
            de: "Als Minderjähriger musst du deine Eltern überzeugen, Glasfaser zu buchen oder umzuziehen, um Lags zu beseitigen."
          })
        : pickLang(lang, {
            fr: "Installe la fibre optique dans ton logement à tes frais pour obtenir un ping stable (< 20 ms) en match online et en scrim.",
            en: "Install fiber internet at your own place for a stable < 20 ms ping in online matches and scrims.",
            es: "Instala fibra óptica en tu casa para tener < 20 ms de ping estable en línea.",
            pt: "Instale fibra óptica na sua casa para ter ping estável (< 20 ms) online.",
            ru: "Проведи оптоволокно в свою квартиру для стабильного пинга < 20 мс.",
            de: "Installiere Glasfaser in deiner Wohnung für stabilen Ping (< 20 ms) in Online-Matches und Scrims."
          }),
      howTo: isMinor
        ? pickLang(lang, {
            fr: "Fais un petit boulot mineur pour participer aux frais ou brille en LAN locale, puis achète la Fibre dans Setup PC.",
            en: "Take a minor side-job to help cover costs or shine at a local LAN, then buy Fiber in PC Setup.",
            es: "Haz un trabajo de menor o destaca en LAN local y compra Fibra en PC Setup.",
            pt: "Faça um bico ou brilhe em LAN local e compre Fibra em PC Setup.",
            ru: "Подработай или покажи себя на локальном LAN, затем купи оптоволокно в ПК.",
            de: "Nimm einen Nebenjob an oder glänze auf einer lokalen LAN und kaufe Glasfaser im PC-Setup."
          })
        : pickLang(lang, {
            fr: "Achète la mise à niveau Fibre Optique dans l'onglet Setup PC.",
            en: "Buy the Fiber upgrade inside the PC Setup tab.",
            es: "Compra la mejora de Fibra en la pestaña PC Setup.",
            pt: "Compre o upgrade de Fibra na aba PC Setup.",
            ru: "Купи улучшение интернета во вкладке ПК.",
            de: "Kaufe das Glasfaser-Upgrade im Tab PC-Setup."
          }),
      reward: pickLang(lang, {
        fr: "Ping stable + bonus Aim online",
        en: "Stable ping + online Aim bonus",
        es: "Ping estable + bono Aim",
        pt: "Ping estável + bônus Aim",
        ru: "Стабильный пинг + бонус Аима",
        de: "Stabiler Ping + Online-Aim-Bonus"
      }),
      progressPct: Math.min(100, Math.round((state.internetTier / 2) * 100)),
      done: state.internetTier >= 2
    },
    {
      id: "fans",
      label: "50k+ Fans",
      detail: `${state.fans.toLocaleString(loc)} / 50,000`,
      description: pickLang(lang, {
        fr: "Une vraie fanbase te rend indispensable pour les structures : meilleurs sponsors, revenus Twitch/YouTube et levier de négo.",
        en: "A real fanbase makes orgs chase you: better sponsors, higher Twitch/YouTube income, and +15% contract leverage.",
        es: "Una gran fanbase atrae patrocinadores, mejora ingresos de Twitch/YT y da +15% al negociar.",
        pt: "Uma grande fanbase traz melhores patrocinadores, renda no Twitch/YT e +15% em contratos.",
        ru: "Большая фанбаза даёт топ-спонсоров, доход с Twitch/YT и +15% к зарплате.",
        de: "Eine echte Fanbase macht dich für Orgs unverzichtbar: bessere Sponsoren, Twitch/YouTube-Umsatz und +15% Gehaltshebel."
      }),
      howTo: pickLang(lang, {
        fr: "Publie des vidéos, streame sur Twitch, réponds sur 𝕏 Pulse et brille en tournoi.",
        en: "Upload videos, stream on Twitch, reply on 𝕏 Pulse, and perform in tournaments.",
        es: "Sube videos, haz streams, responde en 𝕏 Pulse y gana torneos.",
        pt: "Poste vídeos, faça lives, responda no 𝕏 Pulse e brilhe em torneios.",
        ru: "Выпускай видео, стримь на Twitch, отвечай в 𝕏 Пульс и побеждай на турнирах.",
        de: "Lade Videos hoch, streame auf Twitch, antworte auf 𝕏 Pulse und glänze bei Turnieren."
      }),
      reward: pickLang(lang, {
        fr: "Sponsors majeurs & négo +15%",
        en: "Major sponsors & +15% salary leverage",
        es: "Patrocinadores top y +15% salario",
        pt: "Patrocinadores top e +15% salário",
        ru: "Топ-спонсоры и +15% на переговорах",
        de: "Top-Sponsoren & +15% Gehaltshebel"
      }),
      progressPct: Math.min(100, Math.round((state.fans / 50000) * 100)),
      done: state.fans >= 50000
    },
    {
      id: "major",
      label: "Major Winner",
      detail: `${state.majorsWon} Major(s)`,
      description: pickLang(lang, {
        fr: "Le graal absolu de Counter-Strike (Valve / HLTV). Inscrit ton nom dans l'histoire et débloque les royalties de Sticker Major.",
        en: "The ultimate Counter-Strike trophy (Valve / HLTV). Cements your legacy and unlocks Major Sticker royalties.",
        es: "El trofeo supremo de Counter-Strike (Valve / HLTV). Desbloquea regalías de Stickers.",
        pt: "O troféu máximo do Counter-Strike (Valve / HLTV). Libera royalties de Stickers.",
        ru: "Главный трофей Counter-Strike (Valve / HLTV). Открывает роялти со стикеров.",
        de: "Die ultimative Counter-Strike-Trophäe (Valve / HLTV). Verewigt dich und schaltet Major-Sticker-Einnahmen frei."
      }),
      howTo: pickLang(lang, {
        fr: "Atteins le Tier 1, qualifie-toi via RMR/VRS et remporte les playoffs du Major.",
        en: "Reach Tier 1, qualify through RMR/VRS, and win the Major playoffs.",
        es: "Llega a Tier 1, clasifica vía RMR/VRS y gana los playoffs del Major.",
        pt: "Chegue ao Tier 1, classifique no RMR/VRS e vença os playoffs do Major.",
        ru: "Дойди до Tier 1, пройди RMR/VRS и выиграй плей-офф Мейджора.",
        de: "Erreiche Tier 1, qualifiziere dich über RMR/VRS und gewinne die Major-Playoffs."
      }),
      reward: pickLang(lang, {
        fr: "+1 200 Legacy & Sticker Major",
        en: "+1,200 Legacy & Major Sticker",
        es: "+1.200 Legacy y Sticker Major",
        pt: "+1.200 Legacy e Sticker Major",
        ru: "+1200 Legacy и стикер Мейджора",
        de: "+1.200 Legacy & Major-Sticker"
      }),
      progressPct: state.majorsWon >= 1 ? 100 : 0,
      done: state.majorsWon >= 1
    },
    {
      id: "money",
      label: pickLang(lang, { fr: "100k $ gagnés", en: "$100k Earned", es: "$100k Ganados", pt: "$100k Ganhos", ru: "$100k Заработано", de: "$100k verdient" }),
      detail: `${formatMoney(state.totalEarned)} / $100,000`,
      description: pickLang(lang, {
        fr: "Indépendance financière complète : fin des jobs alimentaires, voyages LAN internationaux et meilleur setup pro.",
        en: "Full financial independence: quit day jobs, fund international LAN travel, and afford top-tier pro gear.",
        es: "Independencia financiera: deja trabajos básicos, viaja a LANs y compra equipo pro.",
        pt: "Independência financeira: saia de bicos, viaje para LANs e compre gear pro.",
        ru: "Финансовая свобода: никаких подработок, поездки на LAN и топовый ПК.",
        de: "Volle finanzielle Unabhängigkeit: keine Nebenjobs mehr, internationale LAN-Reisen und Pro-Setup."
      }),
      howTo: pickLang(lang, {
        fr: "Accumule salaires pro, cashprizes LAN/ESEA, sponsors et revenus de contenu.",
        en: "Stack pro salaries, LAN/ESEA prize money, sponsors, and content revenue.",
        es: "Acumula salarios pro, premios LAN/ESEA, patrocinadores y contenido.",
        pt: "Acumule salários pro, prêmios LAN/ESEA, patrocinadores e conteúdo.",
        ru: "Копи зарплату, призовые с LAN/ESEA, спонсорские и доход с контента.",
        de: "Sammle Pro-Gehälter, LAN/ESEA-Preisgelder, Sponsoren und Content-Einnahmen."
      }),
      reward: pickLang(lang, {
        fr: "Autonomie financière complète",
        en: "Full financial independence",
        es: "Autonomía financiera total",
        pt: "Autonomia financeira total",
        ru: "Полная финансовая свобода",
        de: "Volle finanzielle Unabhängigkeit"
      }),
      progressPct: Math.min(100, Math.round((state.totalEarned / 100000) * 100)),
      done: state.totalEarned >= 100000
    },
    {
      id: "top20",
      label: "Top 20 HLTV",
      detail: top20Done
        ? pickLang(lang, { fr: "Classé Top 20", en: "Ranked Top 20", es: "Top 20 Mundial", pt: "Top 20 Mundial", ru: "Топ-20 HLTV", de: "Top 20 gelistet" })
        : pickLang(lang, { fr: "Non classé", en: "Unranked", es: "Sin ranking", pt: "Sem ranking", ru: "Вне рейтинга", de: "Nicht gelistet" }),
      description: pickLang(lang, {
        fr: "Objectif de prestige : figurer dans le classement officiel annuel des 20 meilleurs joueurs du monde.",
        en: "Prestige milestone: make the official yearly HLTV Top 20 Players of the Year list.",
        es: "Hito de prestigio: entrar en el Top 20 anual oficial de jugadores de HLTV.",
        pt: "Marco de prestígio: entrar no Top 20 anual oficial de jogadores da HLTV.",
        ru: "Престижная цель: попасть в ежегодный топ-20 игроков мира по версии HLTV.",
        de: "Prestige-Meilenstein: Schaffe es in die offizielle jährliche HLTV-Top-20-Liste."
      }),
      howTo: pickLang(lang, {
        fr: "Maintiens un rating élevé en Tier 1 / Majors tout au long de l'année.",
        en: "Maintain a high rating in Tier 1 events and Majors throughout the year.",
        es: "Mantén un rating alto en eventos Tier 1 y Majors todo el año.",
        pt: "Mantenha um rating alto em eventos Tier 1 e Majors o ano todo.",
        ru: "Держи высокий рейтинг на Tier-1 турнирах и Мейджорах весь год.",
        de: "Halte das ganze Jahr über ein hohes Rating bei Tier-1-Events und Majors."
      }),
      reward: pickLang(lang, {
        fr: "Statut Superstar HLTV",
        en: "HLTV Superstar status",
        es: "Estatus Superestrella HLTV",
        pt: "Status Superestrela HLTV",
        ru: "Статус суперзвезды HLTV",
        de: "HLTV-Superstar-Status"
      }),
      progressPct: top20Done ? 100 : 0,
      done: top20Done,
      optional: true
    }
  ];
}

export function getCareerArchetype(state: PlayerState): { id: string; label: string; color: string } {
  if (state.banType || state.suspicion >= 90) {
    return { id: "infamous-cheater", label: "Infamous Cheater", color: "var(--red)" };
  }
  if (state.majorsWon >= 2) {
    return { id: "major-legend", label: "Major Legend", color: "var(--gold)" };
  }
  if ((state.betrayedTeams?.length ?? 0) >= 2) {
    return { id: "mercenary", label: "Mercenary", color: "#f97316" };
  }
  if (state.lansPlayed >= 10) {
    return { id: "lan-monster", label: "LAN Monster", color: "#38bdf8" };
  }
  if (state.role === "Lurker") {
    return { id: "lurk-demon", label: "Lurk Demon", color: "#a78bfa" };
  }
  if (state.stats.clutch >= 75) {
    return { id: "clutchmaster", label: "Clutchmaster", color: "var(--green)" };
  }
  return { id: "online-warrior", label: "Online Warrior", color: "var(--text-secondary)" };
}
