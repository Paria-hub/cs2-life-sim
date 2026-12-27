import type { LangCode, PlayerState, SocialPost } from "../types/game";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp } from "./utils";

export type CareerArcKind = NonNullable<PlayerState["activeCareerArc"]>["kind"];
export type CareerArcState = NonNullable<PlayerState["activeCareerArc"]>;

export interface ArcChoiceDef {
  id: string;
  label: Record<LangCode, string>;
  rep?: number;
  fans?: number;
  trust?: number;
  mental?: number;
  form?: number;
  attitude?: number;
  money?: number;
  momentum?: number;
  logText: Record<LangCode, string>;
}

export interface ArcEpisodeDef {
  title: Record<LangCode, string>;
  prompt: (ctx: { player: string; opp: string }) => Record<LangCode, string>;
  choices: readonly [ArcChoiceDef, ArcChoiceDef, ArcChoiceDef];
}

export const CAREER_ARC_DEFS: Readonly<Record<CareerArcKind, { label: Record<LangCode, string>; episodes: readonly [ArcEpisodeDef, ArcEpisodeDef, ArcEpisodeDef] }>> = {
  bench_revenge: {
    label: {
      fr: "Arc : Banc & Match de Revanche",
      en: "Arc: Bench & Revenge Match",
      es: "Arco: Banquillo y Revancha",
      pt: "Arco: Banco e Revanche",
      ru: "Арка: Скамья и Реванш",
      de: "Arc: Bank & Revanche"
    },
    episodes: [
      {
        title: { fr: "Épisode 1/3 — Mis à l'écart", en: "Episode 1/3 — Benched", es: "Episodio 1/3 — En el banquillo", pt: "Episódio 1/3 — No banco", ru: "Эпизод 1/3 — На скамье", de: "Folge 1/3 — Auf der Bank" },
        prompt: ({ opp }) => ({
          fr: `${opp} t'envoie sur le banc. Les insiders s'enflamment sur 𝕏 Pulse.`,
          en: `${opp} puts you on the bench. Insiders light up 𝕏 Pulse.`,
          es: `${opp} te manda al banquillo. Los insiders estallan en 𝕏 Pulse.`,
          pt: `${opp} te coloca no banco. Os insiders agitam o 𝕏 Pulse.`,
          ru: `${opp} сажает тебя на скамью. Инсайдеры шумят в 𝕏 Pulse.`,
          de: `${opp} setzt dich auf die Bank. Insider eskalieren auf 𝕏 Pulse.`
        }),
        choices: [
          { id: "grind", label: { fr: "Silence & grind FPL", en: "Stay quiet & grind FPL", es: "Silencio y grind FPL", pt: "Silêncio e grind FPL", ru: "Тишина и гринд FPL", de: "Ruhig bleiben & FPL grinden" }, form: 4, mental: 3, attitude: 4, momentum: 1, logText: { fr: "Tu restes pro et enchaînes les lobbies FPL.", en: "You stay pro and grind FPL lobbies.", es: "Sigues profesional en FPL.", pt: "Manténs foco no FPL.", ru: "Остаёшься профи и гриндишь FPL.", de: "Du bleibst Profi und grindest FPL." } },
          { id: "stream", label: { fr: "Réagir en live Twitch", en: "Address it live on Twitch", es: "Hablar en Twitch", pt: "Falar na Twitch", ru: "Ответить на стриме", de: "Live auf Twitch reagieren" }, fans: 650, rep: 2, attitude: -3, momentum: 0, logText: { fr: "Ton stream explose avec 650 nouveaux fans.", en: "Your stream blows up (+650 fans).", es: "Tu stream explota (+650 fans).", pt: "Sua live explode (+650 fãs).", ru: "Стрим взрывает чаты (+650 фанатов).", de: "Dein Stream explodiert (+650 Fans)." } },
          { id: "fire", label: { fr: "Tweet piquant", en: "Spicy tweet", es: "Tuit picante", pt: "Tweet ácido", ru: "Жёсткий твит", de: "Bissiger Tweet" }, fans: 1100, rep: 4, trust: -8, attitude: -8, momentum: 2, logText: { fr: "Le drama fait le tour de HLTV !", en: "The drama goes viral on HLTV!", es: "¡El drama se hace viral en HLTV!", pt: "O drama viraliza na HLTV!", ru: "Драма разлетается по HLTV!", de: "Das Drama geht auf HLTV viral!" } }
        ]
      },
      {
        title: { fr: "Épisode 2/3 — Préparation ciblée", en: "Episode 2/3 — Targeted Prep", es: "Episodio 2/3 — Preparación", pt: "Episódio 2/3 — Preparação", ru: "Эпизод 2/3 — Подготовка", de: "Folge 2/3 — Vorbereitung" },
        prompt: ({ opp }) => ({
          fr: `Tu rejoues bientôt contre ${opp}. Comment prépares-tu ce duel ?`,
          en: `You face ${opp} soon. How do you prepare?`,
          es: `Juegas pronto contra ${opp}. ¿Cómo te preparas?`,
          pt: `Você enfrenta ${opp} em breve. Como se prepara?`,
          ru: `Скоро матч против ${opp}. Как готовишься?`,
          de: `Du triffst bald auf ${opp}. Wie bereitest du dich vor?`
        }),
        choices: [
          { id: "demos", label: { fr: "Anti-strat 12h de démos", en: "Anti-strat 12h of demos", es: "Anti-strat con demos", pt: "Anti-strat com demos", ru: "Анти-страт по демкам", de: "12h Demo-Anti-Strat" }, form: 5, mental: 2, momentum: 2, logText: { fr: "Tu connais chaque setup adverse par cœur.", en: "You memorized every enemy setup.", es: "Memorizaste cada setup rival.", pt: "Você decorou cada setup rival.", ru: "Ты выучил каждый сетап врага.", de: "Du kennst jedes Gegner-Setup." } },
          { id: "press", label: { fr: "Interview revancharde", en: "Revenge interview", es: "Entrevista de revancha", pt: "Entrevista de revanche", ru: "Интервью о реванше", de: "Revanche-Interview" }, rep: 4, fans: 500, attitude: -2, momentum: 1, logText: { fr: "La hype autour du match monte en flèche.", en: "Hype for the grudge match skyrockets.", es: "El hype del duelo se dispara.", pt: "O hype do duelo dispara.", ru: "Хайп вокруг матча взлетает.", de: "Der Hype um das Match steigt." } },
          { id: "calm", label: { fr: "Reset mental complet", en: "Full mental reset", es: "Reset mental", pt: "Reset mental", ru: "Полный ресет ментала", de: "Kompletter Mental-Reset" }, mental: 6, trust: 4, attitude: 4, momentum: 1, logText: { fr: "Tu arrives frais et lucide pour le choc.", en: "You enter the grudge match ice-cold.", es: "Llegas frío y lúcido al duelo.", pt: "Você chega gelado ao duelo.", ru: "Ты выходишь абсолютно спокойным.", de: "Du gehst eiskalt ins Match." } }
        ]
      },
      {
        title: { fr: "Épisode 3/3 — Le Match de Revanche", en: "Episode 3/3 — The Revenge Match", es: "Episodio 3/3 — La Revancha", pt: "Episódio 3/3 — A Revanche", ru: "Эпизод 3/3 — Реванш", de: "Folge 3/3 — Die Revanche" },
        prompt: ({ opp }) => ({
          fr: `Match décisif face à ${opp} devant des dizaines de milliers de viewers.`,
          en: `Showtime against ${opp} in front of tens of thousands of viewers.`,
          es: `Duelo decisivo contra ${opp} ante miles de espectadores.`,
          pt: `Duelo decisivo contra ${opp} diante de milhares de fãs.`,
          ru: `Решающий матч против ${opp} перед десятками тысяч зрителей.`,
          de: `Showdown gegen ${opp} vor Zehntausenden Zuschauern.`
        }),
        choices: [
          { id: "carry", label: { fr: "Mode takeover total", en: "Full takeover mode", es: "Modo takeover total", pt: "Modo takeover total", ru: "Полный доминейшн", de: "Full-Takeover-Modus" }, rep: 7, fans: 1200, money: 500, form: 3, momentum: 0, logText: { fr: "Revanche éclatante : HLTV te met à la une !", en: "Statement revenge: HLTV puts you on the front page!", es: "¡Revancha brutal en portada de HLTV!", pt: "Revanche histórica na capa da HLTV!", ru: "Громкий реванш: первая полоса HLTV!", de: "Glanzvolle Revanche auf der HLTV-Startseite!" } },
          { id: "humble", label: { fr: "Poignée de main respectueuse", en: "Classy handshake", es: "Saludo respetuoso", pt: "Aperto de mão respeitoso", ru: "Уважительное рукопожатие", de: "Respektvoller Handschlag" }, rep: 5, fans: 650, trust: 6, attitude: 6, mental: 3, momentum: 0, logText: { fr: "La scène salue ta classe après le match.", en: "The scene praises your class after the match.", es: "La escena elogia tu clase.", pt: "A cena elogia sua postura.", ru: "Сцена хвалит твою выдержку.", de: "Die Szene lobt deinen Stil." } },
          { id: "shush", label: { fr: "Célébrer face au banc", en: "Shush the enemy bench", es: "Celebrar frente al banquillo", pt: "Comemorar pro banco rival", ru: "Отпраздновать перед скамейкой", de: "Vor der Gegner-Bank jubeln" }, rep: 6, fans: 1600, attitude: -5, momentum: 0, logText: { fr: "Un moment iconique déjà partagé partout !", en: "An iconic moment clipped everywhere!", es: "¡Momento icónico viral!", pt: "Momento icônico viral!", ru: "Культовый клип по всему интернету!", de: "Ikonischer Clip überall geteilt!" } }
        ]
      }
    ]
  },
  igl_star_clash: {
    label: {
      fr: "Arc : Tension IGL vs Star",
      en: "Arc: IGL vs Star Clash",
      es: "Arco: Choque IGL vs Estrella",
      pt: "Arco: Tensão IGL vs Estrela",
      ru: "Арка: Конфликт IGL и Звезды",
      de: "Arc: IGL vs Star"
    },
    episodes: [
      {
        title: { fr: "Épisode 1/3 — Désaccord sur le stratbook", en: "Episode 1/3 — Stratbook Clash", es: "Episodio 1/3 — Choque táctico", pt: "Episódio 1/3 — Choque tático", ru: "Эпизод 1/3 — Спор о тактике", de: "Folge 1/3 — Taktik-Streit" },
        prompt: ({ opp }) => ({
          fr: `Chez ${opp}, l'IGL et la star se disputent la liberté sur T-side.`,
          en: `Inside ${opp}, the IGL and star player clash over T-side freedom.`,
          es: `En ${opp}, el IGL y la estrella discuten en lado T.`,
          pt: `Na ${opp}, o IGL e a estrela discutem no lado TR.`,
          ru: `В ${opp} капитан и звезда спорят о свободе за атаку.`,
          de: `Bei ${opp} streiten IGL und Star über T-Side-Freiheit.`
        }),
        choices: [
          { id: "igl", label: { fr: "Soutenir la structure IGL", en: "Back IGL structure", es: "Apoyar al IGL", pt: "Apoiar o IGL", ru: "Поддержать IGL", de: "IGL-Struktur stützen" }, trust: 6, attitude: 4, momentum: 1, logText: { fr: "Le coach apprécie ta discipline.", en: "Coach appreciates your discipline.", es: "El coach valora tu disciplina.", pt: "O coach valoriza sua disciplina.", ru: "Тренер ценит дисциплину.", de: "Coach lobt deine Disziplin." } },
          { id: "star", label: { fr: "Soutenir la liberté du star", en: "Back star freedom", es: "Apoyar a la estrella", pt: "Apoiar a estrela", ru: "Поддержать звезду", de: "Star-Freiheit stützen" }, form: 4, fans: 350, trust: -4, momentum: 0, logText: { fr: "Plus de duels agressifs, mais vestiaire tendu.", en: "More aggressive duels, tense locker room.", es: "Más duelos, vestuario tenso.", pt: "Mais duelos, vestiário tenso.", ru: "Больше дуэлей, но напряжение растёт.", de: "Mehr Duelle, angespannte Kabine." } },
          { id: "mediate", label: { fr: "Médiation équilibrée", en: "Balanced mediation", es: "Mediación equilibrada", pt: "Mediação equilibrada", ru: "Сбалансированное решение", de: "Ausgleichende Vermittlung" }, mental: 3, trust: 4, attitude: 5, momentum: 2, logText: { fr: "Tu apaises le vestiaire comme un vrai leader.", en: "You calm the locker room like a true leader.", es: "Calmas el vestuario como líder.", pt: "Acalma o vestiário como líder.", ru: "Ты успокаиваешь команду как лидер.", de: "Du beruhigst das Team wie ein Leader." } }
        ]
      },
      {
        title: { fr: "Épisode 2/3 — Bootcamp sous pression", en: "Episode 2/3 — Pressure Bootcamp", es: "Episodio 2/3 — Bootcamp tenso", pt: "Episódio 2/3 — Bootcamp tenso", ru: "Эпизод 2/3 — Буткемп под давлением", de: "Folge 2/3 — Druck-Bootcamp" },
        prompt: () => ({
          fr: "Deux défaites en scrim font exploser le vocal.",
          en: "Two rough scrim losses boil over on TeamSpeak.",
          es: "Dos derrotas en scrim encienden el voz.",
          pt: "Duas derrotas em scrim esquentam a call.",
          ru: "Два тяжёлых пракка накаляют войс.",
          de: "Zwei Scrim-Niederlagen eskalieren im Voice."
        }),
        choices: [
          { id: "reset", label: { fr: "Pause + dîner d'équipe", en: "Break + team dinner", es: "Pausa y cena de equipo", pt: "Pausa e jantar do time", ru: "Пауза и командный ужин", de: "Pause + Team-Essen" }, mental: 5, attitude: 5, money: -120, momentum: 2, logText: { fr: "L'atmosphère redevient respirable.", en: "Team vibe resets cleanly.", es: "El ambiente mejora.", pt: "O clima melhora.", ru: "Атмосфера в команде налаживается.", de: "Die Stimmung erholt sich." } },
          { id: "grind", label: { fr: "Revoir les rounds ensemble", en: "Review rounds together", es: "Revisar rondas juntos", pt: "Rever rounds juntos", ru: "Разобрать раунды вместе", de: "Runden gemeinsam reviewen" }, form: 4, trust: 4, momentum: 1, logText: { fr: "Synergie tactique renforcée.", en: "Tactical synergy tightened.", es: "Sinergia táctica reforzada.", pt: "Sinergia tática reforçada.", ru: "Тактическая синергия выросла.", de: "Taktik-Synergie gestärkt." } },
          { id: "call", label: { fr: "Prendre les mid-rounds", en: "Take mid-round calls", es: "Tomar los mid-rounds", pt: "Assumir os mid-rounds", ru: "Взять мидраунд-коллы", de: "Mid-Round-Calls übernehmen" }, rep: 4, trust: 2, attitude: -2, momentum: 1, logText: { fr: "Tu montres que tu peux assumer la pression.", en: "You prove you can shoulder the pressure.", es: "Asumes la presión sin miedo.", pt: "Você assume a pressão.", ru: "Ты берёшь ответственность на себя.", de: "Du übernimmst Verantwortung." } }
        ]
      },
      {
        title: { fr: "Épisode 3/3 — Résolution du conflit", en: "Episode 3/3 — Locker Resolution", es: "Episodio 3/3 — Resolución", pt: "Episódio 3/3 — Resolução", ru: "Эпизод 3/3 — Развязка", de: "Folge 3/3 — Auflösung" },
        prompt: () => ({
          fr: "Le management demande un verdict avant le prochain tournoi.",
          en: "Management asks for the final locker-room verdict.",
          es: "La directiva pide un veredicto final.",
          pt: "A diretoria pede um veredito final.",
          ru: "Менеджмент ждёт финального решения.",
          de: "Das Management verlangt ein klares Urteil."
        }),
        choices: [
          { id: "unite", label: { fr: "Pacte d'équipe unifié", en: "United team pact", es: "Pacto de unidad", pt: "Pacto de união", ru: "Единый пакт команды", de: "Einheits-Pakt" }, trust: 8, mental: 4, attitude: 6, rep: 4, logText: { fr: "Le roster repart soudé pour la saison !", en: "The roster enters the season united!", es: "¡El equipo sale unido!", pt: "O elenco segue unido!", ru: "Состав идёт в сезон единым!", de: "Der Kader startet geeint!" } },
          { id: "perf", label: { fr: "Priorité aux résultats", en: "Results above all", es: "Resultados ante todo", pt: "Resultados acima de tudo", ru: "Главное — результат", de: "Ergebnisse über alles" }, form: 5, rep: 3, trust: -2, logText: { fr: "Moins d'affect, plus d'exigence compétitive.", en: "Less drama, sharper competitive edge.", es: "Más exigencia competitiva.", pt: "Mais cobrança competitiva.", ru: "Жёсткий фокус на результате.", de: "Mehr Fokus auf Leistung." } },
          { id: "media", label: { fr: "Rassurer les fans publiquement", en: "Reassure fans publicly", es: "Tranquilizar a los fans", pt: "Tranquilizar os fãs", ru: "Успокоить фанатов", de: "Fans öffentlich beruhigen" }, fans: 800, rep: 3, attitude: 3, logText: { fr: "Communication maîtrisée : la fanbase adore.", en: "Clean PR — fans love the transparency.", es: "Buena PR con la afición.", pt: "Ótima PR com a torcida.", ru: "Отличный пиар — фанаты довольны.", de: "Saubere PR für die Fans." } }
        ]
      }
    ]
  },
  transfer_saga: {
    label: {
      fr: "Arc : Saga Mercato (3 épisodes)",
      en: "Arc: 3-Part Transfer Saga",
      es: "Arco: Saga de Fichajes",
      pt: "Arco: Saga de Transferência",
      ru: "Арка: Трансферная сага",
      de: "Arc: Transfer-Saga"
    },
    episodes: [
      {
        title: { fr: "Épisode 1/3 — Approche secrète", en: "Episode 1/3 — Secret Approach", es: "Episodio 1/3 — Contacto secreto", pt: "Episódio 1/3 — Contato secreto", ru: "Эпизод 1/3 — Тайный контакт", de: "Folge 1/3 — Geheime Anfrage" },
        prompt: ({ opp }) => ({
          fr: `Un agent sonde ton intérêt pour ${opp}.`,
          en: `An agent quietly checks your interest in ${opp}.`,
          es: `Un agente sondea tu interés por ${opp}.`,
          pt: `Um agente sonda seu interesse na ${opp}.`,
          ru: `Агент осторожно узнаёт о переходе в ${opp}.`,
          de: `Ein Agent fragt diskret wegen ${opp} an.`
        }),
        choices: [
          { id: "listen", label: { fr: "Écouter l'offre discrètement", en: "Listen quietly", es: "Escuchar en silencio", pt: "Ouvir em sigilo", ru: "Выслушать тихо", de: "Diskret anhören" }, rep: 2, momentum: 1, logText: { fr: "Tu gardes toutes tes portes ouvertes.", en: "You keep all doors open.", es: "Mantienes puertas abiertas.", pt: "Mantém portas abertas.", ru: "Ты оставляешь все варианты открытыми.", de: "Alle Türen bleiben offen." } },
          { id: "loyal", label: { fr: "Couper court (loyauté)", en: "Shut it down (loyal)", es: "Rechazar (lealtad)", pt: "Recusar (lealdade)", ru: "Отказать (лояльность)", de: "Ablehnen (Loyalität)" }, trust: 7, attitude: 5, momentum: 0, logText: { fr: "Ton club salue ta loyauté immédiate.", en: "Your org salutes your loyalty.", es: "Tu club celebra tu lealtad.", pt: "Seu clube valoriza sua lealdade.", ru: "Клуб ценит твою верность.", de: "Dein Team schätzt deine Loyalität." } },
          { id: "lever", label: { fr: "Faire fuiter pour négocier", en: "Leak for leverage", es: "Filtrar para negociar", pt: "Vazar para negociar", ru: "Слить ради торга", de: "Leaken für mehr Gehalt" }, fans: 550, trust: -5, attitude: -4, momentum: 2, logText: { fr: "La rumeur secoue déjà les réseaux !", en: "The rumor shakes up social feeds!", es: "¡El rumor sacude las redes!", pt: "O rumor agita as redes!", ru: "Слух уже взрывает соцсети!", de: "Das Gerücht schlägt Wellen!" } }
        ]
      },
      {
        title: { fr: "Épisode 2/3 — Fuite HLTV", en: "Episode 2/3 — HLTV Leak", es: "Episodio 2/3 — Filtración HLTV", pt: "Episódio 2/3 — Vazamento HLTV", ru: "Эпизод 2/3 — Слив на HLTV", de: "Folge 2/3 — HLTV-Leak" },
        prompt: () => ({
          fr: "Un journaliste publie un article sur ton avenir avant le tournoi.",
          en: "A journalist drops a report on your future right before the event.",
          es: "Un periodista filtra tu futuro antes del torneo.",
          pt: "Um jornalista publica sobre seu futuro antes do torneio.",
          ru: "Журналист пишет о твоём будущем прямо перед турниром.",
          de: "Ein Reporter veröffentlicht News zu deiner Zukunft."
        }),
        choices: [
          { id: "deny", label: { fr: "Démentir sobrement", en: "Calm denial", es: "Desmentir con calma", pt: "Desmentir com calma", ru: "Спокойно опровергнуть", de: "Ruhig dementieren" }, mental: 3, trust: 4, attitude: 3, logText: { fr: "Zéro distraction avant les matchs.", en: "Zero distraction before matches.", es: "Cero distracciones.", pt: "Zero distrações.", ru: "Никакого шума перед играми.", de: "Keine Ablenkung." } },
          { id: "tease", label: { fr: "Teaser mystérieux 𝕏", en: "Cryptic 𝕏 teaser", es: "Teaser misterioso en 𝕏", pt: "Teaser misterioso no 𝕏", ru: "Загадочный тизер в 𝕏", de: "Kryptischer 𝕏-Teaser" }, fans: 950, rep: 3, attitude: -2, momentum: 2, logText: { fr: "Les théories fusent sous ton post !", en: "Theories flood your replies!", es: "¡Las teorías inundan tus replies!", pt: "Teorias lotam seus comentários!", ru: "Фанаты строят теории!", de: "Theorien fluten deine Replies!" } },
          { id: "focus", label: { fr: "Répondre sur le serveur", en: "Answer on the server", es: "Responder en el servidor", pt: "Responder no servidor", ru: "Ответить на сервере", de: "Auf dem Server antworten" }, form: 4, rep: 3, momentum: 1, logText: { fr: "Ton rating parle plus fort que les rumeurs.", en: "Your rating speaks louder than rumors.", es: "Tu rating habla por ti.", pt: "Seu rating fala mais alto.", ru: "Рейтинг громче слухов.", de: "Dein Rating spricht für sich." } }
        ]
      },
      {
        title: { fr: "Épisode 3/3 — Verdict final", en: "Episode 3/3 — Final Verdict", es: "Episodio 3/3 — Veredicto final", pt: "Episódio 3/3 — Veredito final", ru: "Эпизод 3/3 — Финальное решение", de: "Folge 3/3 — Endgültige Entscheidung" },
        prompt: () => ({
          fr: "Clôture du mercato : comment s'achève la saga ?",
          en: "Deadline arrives — how does the saga end?",
          es: "Cierra el mercado: ¿cómo termina la saga?",
          pt: "Fecha a janela: como termina a saga?",
          ru: "Дедлайн трансферов — чем закончится сага?",
          de: "Deadline: Wie endet die Saga?"
        }),
        choices: [
          { id: "bonus", label: { fr: "Prime de fidélité négociée", en: "Lock loyalty bonus", es: "Cerrar bono de lealtad", pt: "Garantir bônus de lealdade", ru: "Выбить бонус за верность", de: "Treuebonus sichern" }, money: 900, trust: 6, rep: 2, logText: { fr: "Prime de fidélité encaissée (+$900) !", en: "Loyalty bonus secured (+$900)!", es: "¡Bono de lealtad (+$900)!", pt: "Bônus de lealdade (+$900)!", ru: "Бонус за верность (+$900)!", de: "Treuebonus kassiert (+$900)!" } },
          { id: "brand", label: { fr: "Coup médiatique maîtrisé", en: "Big PR win", es: "Gran jugada de PR", pt: "Grande jogada de PR", ru: "Яркий пиар-ход", de: "Starker PR-Erfolg" }, fans: 1400, rep: 5, logText: { fr: "Ta cote personnelle bondit sur toute la scène.", en: "Your personal brand skyrockets.", es: "Tu marca personal se dispara.", pt: "Sua marca pessoal dispara.", ru: "Личный бренд взлетает.", de: "Deine Marke steigt stark." } },
          { id: "calm", label: { fr: "Page tournée en douceur", en: "Clean slate", es: "Pasar página", pt: "Virar a página", ru: "Спокойно закрыть тему", de: "Sauber abschließen" }, mental: 5, attitude: 6, trust: 4, logText: { fr: "L'esprit libre pour viser les trophées.", en: "Clear mind locked on trophies.", es: "Mente clara para ganar.", pt: "Mente livre para vencer.", ru: "Ясная голова перед турнирами.", de: "Kopf frei für Titel." } }
        ]
      }
    ]
  },
  post_major_press: {
    label: {
      fr: "Arc : Conférence Post-Major",
      en: "Arc: Post-Major Press Tour",
      es: "Arco: Prensa Post-Major",
      pt: "Arco: Coletiva Pós-Major",
      ru: "Арка: Пресс-тур после Мейджора",
      de: "Arc: Post-Major-Presse"
    },
    episodes: [
      {
        title: { fr: "Épisode 1/3 — Question des analystes", en: "Episode 1/3 — Analysts' Question", es: "Episodio 1/3 — Analistas", pt: "Episódio 1/3 — Analistas", ru: "Эпизод 1/3 — Вопрос аналитиков", de: "Folge 1/3 — Analysten-Frage" },
        prompt: () => ({
          fr: "Le desk demande ce qui a fait la différence pendant le Major.",
          en: "The desk asks what made the difference at the Major.",
          es: "El desk pregunta qué marcó la diferencia.",
          pt: "O desk pergunta o que fez a diferença.",
          ru: "Студия спрашивает, что решило исход Мейджора.",
          de: "Das Desk fragt, was den Unterschied machte."
        }),
        choices: [
          { id: "team", label: { fr: "Créditer tout le collectif", en: "Credit the whole team", es: "Acreditar al equipo", pt: "Valorizar o time", ru: "Отдать должное команде", de: "Das Team loben" }, trust: 6, attitude: 5, rep: 3, momentum: 1, logText: { fr: "Réponse parfaite de coéquipier modèle.", en: "Textbook team-first answer.", es: "Respuesta de equipo ejemplar.", pt: "Resposta exemplar.", ru: "Образцовый командный ответ.", de: "Vorbildliche Team-Antwort." } },
          { id: "tact", label: { fr: "Décrypter une strat précise", en: "Break down a key strat", es: "Explicar una strat clave", pt: "Explicar uma strat chave", ru: "Разобрать ключевой раунд", de: "Key-Strat erklären" }, rep: 5, fans: 450, momentum: 1, logText: { fr: "Les coachs et fans saluent ton QI de jeu.", en: "Coaches praise your CS IQ.", es: "Elogian tu IQ de juego.", pt: "Elogiam seu QI de jogo.", ru: "Тренеры хвалят твой игровой ум.", de: "Coaches loben deinen CS-IQ." } },
          { id: "ego", label: { fr: "Claim « c'est mon ère »", en: "Claim 'this is my era'", es: "Declarar 'es mi era'", pt: "Dizer 'é minha era'", ru: "Заявить «это моя эра»", de: "'Das ist meine Ära'" }, fans: 1200, rep: 4, attitude: -5, momentum: 2, logText: { fr: "Gros buzz immédiat dans la communauté !", en: "Massive buzz across the scene!", es: "¡Buzz enorme en la escena!", pt: "Buzz enorme na cena!", ru: "Громкий резонанс в комьюнити!", de: "Riesen-Buzz in der Szene!" } }
        ]
      },
      {
        title: { fr: "Épisode 2/3 — Question piège", en: "Episode 2/3 — Trap Question", es: "Episodio 2/3 — Pregunta trampa", pt: "Episódio 2/3 — Pergunta armadilha", ru: "Эпизод 2/3 — Каверзный вопрос", de: "Folge 2/3 — Fangfrage" },
        prompt: () => ({
          fr: "Un journaliste cite les critiques sur ta constance en playoffs.",
          en: "A reporter presses you on playoff consistency rumors.",
          es: "Un periodista cita críticas sobre playoffs.",
          pt: "Um repórter cita críticas em playoffs.",
          ru: "Журналист напоминает о критике в плей-офф.",
          de: "Ein Reporter fragt nach Playoff-Konstanz."
        }),
        choices: [
          { id: "own", label: { fr: "Assumer & promettre mieux", en: "Own it & promise growth", es: "Asumir y mejorar", pt: "Assumir e evoluir", ru: "Признать и стать сильнее", de: "Ehrlich sein & wachsen" }, mental: 4, rep: 4, attitude: 4, logText: { fr: "Maturité saluée dans la presse.", en: "Maturity praised by the press.", es: "Madurez elogiada.", pt: "Maturidade elogiada.", ru: "Пресса оценила зрелость.", de: "Presse lobt deine Reife." } },
          { id: "clap", label: { fr: "Recadrer sèchement", en: "Sharp clap-back", es: "Respuesta cortante", pt: "Resposta afiada", ru: "Жёстко осадить", de: "Scharf kontern" }, fans: 900, attitude: -4, momentum: 1, logText: { fr: "Le clip tourne déjà partout !", en: "The clap-back clip goes viral!", es: "¡El clip se vuelve viral!", pt: "O clipe viraliza!", ru: "Клип мгновенно вирусится!", de: "Clip geht direkt viral!" } },
          { id: "laugh", label: { fr: "Désamorcer avec humour", en: "Defuse with humor", es: "Desarmar con humor", pt: "Responder com humor", ru: "Отшутиться", de: "Mit Humor nehmen" }, fans: 650, mental: 3, rep: 2, logText: { fr: "La salle éclate de rire.", en: "The press room bursts out laughing.", es: "La sala se ríe.", pt: "A sala ri bastante.", ru: "Зал смеётся.", de: "Der Presseraum lacht." } }
        ]
      },
      {
        title: { fr: "Épisode 3/3 — Closing Statement", en: "Episode 3/3 — Closing Statement", es: "Episodio 3/3 — Cierre", pt: "Episódio 3/3 — Encerramento", ru: "Эпизод 3/3 — Финал", de: "Folge 3/3 — Schlusswort" },
        prompt: () => ({
          fr: "Dernier micro avant de partir célébrer ou repartir au travail.",
          en: "Final mic before leaving the stage.",
          es: "Último micrófono antes de salir.",
          pt: "Último microfone antes de sair.",
          ru: "Последнее слово перед уходом.",
          de: "Letztes Statement vor dem Abgang."
        }),
        choices: [
          { id: "fans", label: { fr: "Remercier la communauté", en: "Thank the community", es: "Agradecer a los fans", pt: "Agradecer à torcida", ru: "Поблагодарить фанатов", de: "Fans danken" }, fans: 1100, attitude: 4, rep: 3, logText: { fr: "Ton post de remerciement explose.", en: "Your thank-you message blows up.", es: "Tu mensaje explota.", pt: "Sua mensagem explode.", ru: "Пост благодарности взлетает.", de: "Dein Dankeschön-Post explodiert." } },
          { id: "next", label: { fr: "Annoncer le prochain objectif", en: "Call out the next trophy", es: "Apuntar al próximo trofeo", pt: "Mirar o próximo troféu", ru: "Назвать следующую цель", de: "Nächsten Titel ankündigen" }, form: 4, rep: 4, fans: 600, logText: { fr: "Tu lances déjà la saison suivante !", en: "Already setting the tone for next season!", es: "¡Marcas el tono de la próxima temporada!", pt: "Já dita o ritmo da próxima temporada!", ru: "Задаёшь тон новому сезону!", de: "Ton für nächste Saison gesetzt!" } },
          { id: "spon", label: { fr: "Glisser un sponsor", en: "Shout out sponsors", es: "Mencionar patrocinadores", pt: "Citar patrocinadores", ru: "Упомянуть спонсоров", de: "Sponsoren erwähnen" }, money: 600, rep: 1, logText: { fr: "Tes partenaires apprécient (+$600 bonus).", en: "Partners love the shoutout (+$600 bonus).", es: "Bonus de patrocinador (+$600).", pt: "Bônus de patrocinador (+$600).", ru: "Бонус от партнёров (+$600).", de: "Partner-Bonus (+$600)." } }
        ]
      }
    ]
  },
  rookie_breakout: {
    label: {
      fr: "Arc : Percée Rookie HLTV",
      en: "Arc: HLTV Rookie Breakout",
      es: "Arco: Explosión Rookie HLTV",
      pt: "Arco: Explosão Rookie HLTV",
      ru: "Арка: Прорыв новичка HLTV",
      de: "Arc: HLTV Rookie-Durchbruch"
    },
    episodes: [
      {
        title: { fr: "Épisode 1/3 — Premier LAN diffusé", en: "Episode 1/3 — First Broadcast LAN", es: "Episodio 1/3 — Primer LAN en vivo", pt: "Episódio 1/3 — Primeiro LAN ao vivo", ru: "Эпизод 1/3 — Первый LAN в эфире", de: "Folge 1/3 — Erstes Stream-LAN" },
        prompt: () => ({
          fr: "Une clippe de ton clutch sur stream officiel fait 200k vues. Les scouts s'affolent.",
          en: "A clip of your clutch on the official broadcast hits 200k views. Scouts are watching.",
          es: "Un clip de tu clutch llega a 200k vistas. Los ojeadores miran.",
          pt: "Um clipe do seu clutch bate 200k views. Os scouts estão de olho.",
          ru: "Клип с твоим клатчем набирает 200k просмотров. Скауты смотрят.",
          de: "Dein Clutch-Clip knackt 200k Aufrufe. Scouts schauen zu."
        }),
        choices: [
          { id: "humble_grind", label: { fr: "Rester focus en aim_botz", en: "Stay humble & grind aim", es: "Humilde y grind aim", pt: "Humilde e focar no aim", ru: "Скромно тренировать аим", de: "Bescheiden weiter trainieren" }, form: 4, mental: 3, attitude: 4, momentum: 1, logText: { fr: "Tu ne prends pas la grosse tête.", en: "You stay grounded and sharp.", es: "Mantienes los pies en la tierra.", pt: "Pés no chão e mira afiada.", ru: "Ты не словил звезду.", de: "Du bleibst bodenständig und fokussiert." } },
          { id: "ama", label: { fr: "Session Q&A avec les fans", en: "Host a fan Q&A", es: "Q&A con fans", pt: "Q&A com fãs", ru: "Q&A для фанатов", de: "Fan-Q&A veranstalten" }, fans: 800, rep: 3, attitude: 2, momentum: 1, logText: { fr: "La communauté s'attache instantanément.", en: "Fans immediately rally behind you.", es: "La afición te apoya al instante.", pt: "A torcida te abraça na hora.", ru: "Комьюнити мгновенно влюбляется.", de: "Die Community steht hinter dir." } },
          { id: "bold", label: { fr: "Promettre le Top 20 HLTV", en: "Promise HLTV Top 20", es: "Prometer Top 20 HLTV", pt: "Prometer Top 20 HLTV", ru: "Пообещать Топ-20 HLTV", de: "HLTV Top 20 versprechen" }, fans: 1200, rep: 5, attitude: -4, momentum: 2, logText: { fr: "Déclaration audacieuse qui met la pression !", en: "Bold claim — all eyes are on you now!", es: "¡Promesa valiente bajo foco!", pt: "Promessa ousada sob pressão!", ru: "Смелое заявление — все ждут результата!", de: "Mutige Ansage unter vollem Druck!" } }
        ]
      },
      {
        title: { fr: "Épisode 2/3 — Coup de mou devant la foule", en: "Episode 2/3 — Stage Nerves", es: "Episodio 2/3 — Nervios en escenario", pt: "Episódio 2/3 — Nervosismo no palco", ru: "Эпизод 2/3 — Нервы на сцене", de: "Folge 2/3 — Bühnen-Nervosität" },
        prompt: () => ({
          fr: "Deux matchs compliqués en scène principale : le doute s'installe.",
          en: "Two shaky stage maps spark rookie-slump chatter.",
          es: "Dos mapas flojos desatan dudas.",
          pt: "Dois mapas difíceis trazem dúvidas.",
          ru: "Две сложные карты на сцене вызывают сомнения.",
          de: "Zwei wacklige Bühnen-Maps wecken Zweifel."
        }),
        choices: [
          { id: "breath", label: { fr: "Séance coach mental", en: "Mental coach reset", es: "Sesión con coach mental", pt: "Sessão com coach mental", ru: "Работа с психологом", de: "Mental-Coach-Session" }, mental: 6, form: 2, momentum: 2, logText: { fr: "Tu retrouves ton rythme naturel.", en: "You rediscover your calm rhythm.", es: "Recuperas tu calma.", pt: "Recupera o seu ritmo.", ru: "Ты возвращаешь уверенность.", de: "Du findest deinen ruhigen Rhythmus." } },
          { id: "aggro", label: { fr: "Jouer plus agressif", en: "Play fearless aggro", es: "Jugar sin miedo", pt: "Jogar sem medo", ru: "Играть агрессивно", de: "Furchtlos aggressiv spielen" }, form: 5, mental: -2, momentum: 1, logText: { fr: "Tu reprends l'ascendant sur les duels.", en: "You seize back opening duels.", es: "Retomas los duelos iniciales.", pt: "Retoma os duelos iniciais.", ru: "Забираешь стартовые дуэли.", de: "Du holst dir die Opening-Duelle." } },
          { id: "mate", label: { fr: "S'appuyer sur l'IGL", en: "Lean on your IGL", es: "Apoyarte en el IGL", pt: "Apoiar-se no IGL", ru: "Опереться на капитана", de: "Auf den IGL stützen" }, trust: 6, attitude: 4, momentum: 1, logText: { fr: "Le collectif te porte hors de la tempête.", en: "Your team carries you through the storm.", es: "El equipo te respalda.", pt: "O time te segura firme.", ru: "Команда помогает пройти спад.", de: "Das Team trägt dich durch das Tief." } }
        ]
      },
      {
        title: { fr: "Épisode 3/3 — Verdict Rookie of the Year", en: "Episode 3/3 — Rookie Verdict", es: "Episodio 3/3 — Veredicto Rookie", pt: "Episódio 3/3 — Veredito Rookie", ru: "Эпизод 3/3 — Итоги новичка", de: "Folge 3/3 — Rookie-Urteil" },
        prompt: () => ({
          fr: "Dernier match décisif pour valider ton statut de révélation.",
          en: "One decider series left to lock in your breakout status.",
          es: "Última serie para confirmar tu irrupción.",
          pt: "Última série para selar sua revelação.",
          ru: "Финальная серия за статус открытия года.",
          de: "Letzte Serie für deinen Durchbruch-Status."
        }),
        choices: [
          { id: "star_turn", label: { fr: "Prendre le rôle de closer", en: "Close it out as MVP", es: "Cerrar como MVP", pt: "Fechar como MVP", ru: "Закрыть как MVP", de: "Als MVP abschließen" }, fans: 1400, rep: 7, money: 700, logText: { fr: "Statut Rookie sensation validé (+$700 bonus) !", en: "Breakout rookie status cemented (+$700)!", es: "¡Rookie sensación confirmado (+$700)!", pt: "Status de revelação garantido (+$700)!", ru: "Статус открытия года подтверждён (+$700)!", de: "Rookie-Durchbruch gesichert (+$700)!" } },
          { id: "team_win", label: { fr: "Sacrifier tes stats pour l'équipe", en: "Play selfless support", es: "Jugar para el equipo", pt: "Jogar pelo coletivo", ru: "Сыграть на команду", de: "Uneigennützig spielen" }, trust: 9, attitude: 7, rep: 4, logText: { fr: "Tous les capitaines veulent jouer avec toi.", en: "Every IGL wants you on their roster.", es: "Todos los IGL te quieren.", pt: "Todo IGL quer você no time.", ru: "Каждый капитан мечтает о тебе.", de: "Jeder IGL will dich im Kader." } },
          { id: "brand_rook", label: { fr: "Publier un mini-docu LAN", en: "Drop a LAN mini-doc", es: "Lanzar mini-docu LAN", pt: "Lançar mini-doc LAN", ru: "Выпустить мини-фильм", de: "LAN-Mini-Doku droppen" }, fans: 1800, rep: 4, logText: { fr: "Ta chaîne décolle grâce aux coulisses !", en: "Your channel spikes off behind-the-scenes hype!", es: "¡Tu canal despega!", pt: "Seu canal dispara!", ru: "Канал взлетает на закулисье LAN!", de: "Dein Kanal explodiert!" } }
        ]
      }
    ]
  },
  visa_crisis: {
    label: {
      fr: "Arc : Crise de Visa avant le LAN",
      en: "Arc: Pre-LAN Visa Crisis",
      es: "Arco: Crisis de Visa",
      pt: "Arco: Crise de Visto",
      ru: "Арка: Визовый кризис",
      de: "Arc: Visa-Krise"
    },
    episodes: [
      {
        title: { fr: "Épisode 1/3 — Passeport bloqué", en: "Episode 1/3 — Embassy Delay", es: "Episodio 1/3 — Retraso en embajada", pt: "Episódio 1/3 — Atraso no consulado", ru: "Эпизод 1/3 — Задержка визы", de: "Folge 1/3 — Konsulat-Verzug" },
        prompt: () => ({
          fr: "Ton visa est bloqué à 5 jours du vol pour l'événement international.",
          en: "Your travel visa stalls 5 days before flying out for the LAN.",
          es: "Tu visa se bloquea a 5 días del vuelo.",
          pt: "Seu visto trava a 5 dias do voo.",
          ru: "Визу задержали за 5 дней до вылета на LAN.",
          de: "Dein Visa hängt 5 Tage vor dem Abflug fest."
        }),
        choices: [
          { id: "rush", label: { fr: "Procédure express ($400)", en: "Pay express rush ($400)", es: "Trámite exprés ($400)", pt: "Taxa expressa ($400)", ru: "Срочное оформление ($400)", de: "Express-Verfahren ($400)" }, money: -400, trust: 5, mental: 3, momentum: 2, logText: { fr: "Dossier prioritaire déposé à l'ambassade.", en: "Priority file fast-tracked at the embassy.", es: "Expediente acelerado.", pt: "Processo acelerado.", ru: "Документы поданы срочно.", de: "Eilantrag beim Konsulat eingereicht." } },
          { id: "org_help", label: { fr: "Demander un avocat à l'org", en: "Ask org legal team", es: "Pedir abogado al club", pt: "Pedir jurídico da org", ru: "Подключить юристов клуба", de: "Org-Anwalt einschalten" }, trust: -2, mental: 2, momentum: 1, logText: { fr: "L'organisation prend le relais administratif.", en: "Org staff takes over the paperwork.", es: "El club gestiona el papeleo.", pt: "A org assume a papelada.", ru: "Клуб берёт документы на себя.", de: "Die Org übernimmt den Papierkram." } },
          { id: "warn_sub", label: { fr: "Préparer un stand-in en secret", en: "Prep a backup stand-in", es: "Preparar stand-in", pt: "Preparar stand-in", ru: "Подготовить стенд-ина", de: "Stand-in bereithalten" }, attitude: 3, trust: 3, momentum: 0, logText: { fr: "Tu secures le plan B pour éviter le forfait.", en: "Backup plan locked to dodge a forfeit.", es: "Plan B asegurado.", pt: "Plano B garantido.", ru: "План Б готов на случай отказа.", de: "Plan B gegen Forfeit gesichert." } }
        ]
      },
      {
        title: { fr: "Épisode 2/3 — Nuit blanche à l'aéroport", en: "Episode 2/3 — Airport Scramble", es: "Episodio 2/3 — Caos en aeropuerto", pt: "Episódio 2/3 — Correria no aeroporto", ru: "Эпизод 2/3 — Ночь в аэропорту", de: "Folge 2/3 — Flughafen-Chaos" },
        prompt: () => ({
          fr: "Le tampon arrive à la dernière seconde : correspondance ultra serrée.",
          en: "The stamp lands at the last minute — brutal connecting flight.",
          es: "El sello llega al límite: escala crítica.",
          pt: "O carimbo sai no limite: conexão crítica.",
          ru: "Виза готова в последний момент — тяжёлая пересадка.",
          de: "Stempel in letzter Sekunde — knapper Anschlussflug."
        }),
        choices: [
          { id: "sleep", label: { fr: "Dormir et récupérer en vol", en: "Rest & hydrate in flight", es: "Dormir en el vuelo", pt: "Descansar no voo", ru: "Отоспаться в полёте", de: "Im Flug ausruhen" }, mental: 5, form: 2, momentum: 1, logText: { fr: "Tu limites le jetlag au maximum.", en: "Jetlag kept tightly under control.", es: "Jetlag controlado.", pt: "Jetlag controlado.", ru: "Джетлаг почти не чувствуется.", de: "Jetlag gut im Griff." } },
          { id: "demo_air", label: { fr: "Revoir les setups sur laptop", en: "Review setups on laptop", es: "Repasar setups en portátil", pt: "Rever setups no notebook", ru: "Разбирать демки в ноутбуке", de: "Setups im Laptop checken" }, form: 4, mental: -2, momentum: 2, logText: { fr: "Plan de jeu clair malgré la fatigue.", en: "Sharp gameplan despite fatigue.", es: "Plan claro pese al cansancio.", pt: "Plano firme mesmo cansado.", ru: "План на игру готов.", de: "Klarer Gameplan trotz Müdigkeit." } },
          { id: "vlog_air", label: { fr: "Filmer un mini-vlog course", en: "Film an airport vlog", es: "Grabar vlog de viaje", pt: "Gravar vlog da corrida", ru: "Снять мини-влог", de: "Flughafen-Vlog drehen" }, fans: 900, rep: 2, momentum: 1, logText: { fr: "Les fans adorent les coulisses de la course !", en: "Fans love the chaotic travel vlog!", es: "¡A los fans les encanta el vlog!", pt: "Fãs amam o vlog da correria!", ru: "Фанаты обожают закулисье перелёта!", de: "Fans feiern den Reise-Vlog!" } }
        ]
      },
      {
        title: { fr: "Épisode 3/3 — Atterrissage juste à temps", en: "Episode 3/3 — Touchdown for Map 1", es: "Episodio 3/3 — Llegada límite", pt: "Episódio 3/3 — Chegada em cima da hora", ru: "Эпизод 3/3 — Прямо на первую карту", de: "Folge 3/3 — Punktlandung für Map 1" },
        prompt: () => ({
          fr: "Tu entres dans l'arène 20 minutes avant le coup d'envoi !",
          en: "You sprint into the arena 20 minutes before veto!",
          es: "¡Entras a la arena 20 minutos antes!",
          pt: "Você entra na arena 20 minutos antes!",
          ru: "Ты вбегаешь на арену за 20 минут до вето!",
          de: "20 Minuten vor dem Veto in der Arena!"
        }),
        choices: [
          { id: "clutch_arr", label: { fr: "Échauffement express & carry", en: "Fast DM warmup & carry", es: "DM rápido y carry", pt: "DM rápido e carry", ru: "Быстрая разминка и кэрри", de: "Schnelles Warmup & Carry" }, form: 5, rep: 6, fans: 950, logText: { fr: "Histoire légendaire racontée sur le desk !", en: "Instant broadcast legend moment!", es: "¡Momento épico en transmisión!", pt: "Momento lendário na transmissão!", ru: "Легендарная история для студии!", de: "Legendärer Broadcast-Moment!" } },
          { id: "thank_org", label: { fr: "Remercier le staff publiquement", en: "Credit the travel staff", es: "Agradecer al staff", pt: "Agradecer ao staff", ru: "Поблагодарить стафф", de: "Staff öffentlich danken" }, trust: 8, attitude: 6, rep: 3, logText: { fr: "Le management n'oubliera pas ton respect.", en: "Management remembers your gratitude.", es: "La directiva valora tu gesto.", pt: "Diretoria valoriza sua gratidão.", ru: "Клуб ценит твою благодарность.", de: "Das Management schätzt deinen Dank." } },
          { id: "laugh_jet", label: { fr: "Plaisanter sur le jetlag", en: "Joke about zero sleep", es: "Bromear con el jetlag", pt: "Brincar com o jetlag", ru: "Пошутить о недосыпе", de: "Über Jetlag scherzen" }, fans: 1250, mental: 4, logText: { fr: "Ton calme sous pression séduit le public.", en: "Your ice-cold humor wins the crowd.", es: "Tu humor conquista al público.", pt: "Seu humor conquista a arena.", ru: "Твоя выдержка покоряет зал.", de: "Dein Humor gewinnt die Crowd." } }
        ]
      }
    ]
  }
};

export function triggerCareerArc(state: PlayerState, kind: CareerArcKind, opponentOrTeam?: string): PlayerState {
  const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  return {
    ...state,
    activeCareerArc: {
      id: `arc-${kind}-${state.year}-${state.month}`,
      kind,
      episode: 1,
      opponentOrTeam: opponentOrTeam ?? state.contract?.teamName ?? "Vitality",
      momentum: 0,
      startedMonthKey: monthKey
    },
    careerArcCooldownMonthKey: monthKey
  };
}

export function maybeRollCareerArc(state: PlayerState, rng: () => number = Math.random): PlayerState {
  if (state.activeCareerArc || state.ended || !state.contract) return state;
  const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.careerArcCooldownMonthKey === monthKey) return state;
  const gate = rng();
  if (gate > 0.22) return state;
  const pool: CareerArcKind[] = [];
  if (state.contract.benched) {
    pool.push("bench_revenge");
  } else {
    pool.push("igl_star_clash", "visa_crisis");
    if (state.month === 6 || state.month === 11) pool.push("transfer_saga", "transfer_saga");
    if (state.age <= 19) pool.push("rookie_breakout", "rookie_breakout");
    if (state.majorsWon > 0) pool.push("post_major_press", "post_major_press");
  }
  const pickIdx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  const kind = pool[pickIdx] ?? "igl_star_clash";
  return triggerCareerArc(state, kind, state.contract.teamName);
}

export function advanceCareerArc(
  state: PlayerState,
  choiceIdx: 0 | 1 | 2,
  lang: LangCode = "fr"
): { next: PlayerState; log: string; finished: boolean; blocked?: boolean } {
  const arc = state.activeCareerArc;
  if (!arc) return { next: state, log: "", finished: true };
  const def = CAREER_ARC_DEFS[arc.kind];
  const ep = def.episodes[arc.episode - 1]!;
  const ch = ep.choices[choiceIdx] ?? ep.choices[0];
  if ((ch.money ?? 0) < 0 && state.money < Math.abs(ch.money!)) {
    const need = Math.abs(ch.money!);
    const denied: Record<LangCode, string> = {
      fr: `Fonds insuffisants ($${need} requis).`,
      en: `Insufficient funds ($${need} required).`,
      es: `Fondos insuficientes ($${need} requeridos).`,
      pt: `Fundos insuficientes ($${need} necessários).`,
      ru: `Недостаточно средств (нужно $${need}).`,
      de: `Nicht genug Geld ($${need} benötigt).`
    };
    return { next: state, log: `🔒 ${denied[lang] ?? denied.en}`, finished: false, blocked: true };
  }
  const finished = arc.episode >= 3;
  const nextArc: CareerArcState | null = finished
    ? null
    : {
        ...arc,
        episode: (arc.episode + 1) as 2 | 3,
        momentum: arc.momentum + (ch.momentum ?? 0)
      };

  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const msg = ch.logText[lang] ?? ch.logText.en;
  const post: SocialPost | null = finished || (ch.fans ?? 0) >= 600
    ? {
        id: `arc-post-${arc.id}-e${arc.episode}`,
        author: "HLTV News Desk",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: arc.kind === "transfer_saga" ? "mercato" : "drama",
        date: dateStr,
        text: `📰 ${def.label[lang] ?? def.label.en} (${arc.episode}/3) — ${state.name}: ${msg}`,
        likes: 650 + (ch.fans ?? 0),
        retweets: 140 + Math.round((ch.fans ?? 0) * 0.2)
      }
    : null;

  const next: PlayerState = {
    ...state,
    activeCareerArc: nextArc,
    money: Math.max(0, Math.round((state.money + (ch.money ?? 0)) * 100) / 100),
    fans: Math.max(0, state.fans + (ch.fans ?? 0)),
    attitudeScore: clamp((state.attitudeScore ?? 78) + (ch.attitude ?? 0), 0, 100),
    stats: {
      ...state.stats,
      rep: clamp(state.stats.rep + (ch.rep ?? 0)),
      mental: clamp(state.stats.mental + (ch.mental ?? 0)),
      form: clamp(state.stats.form + (ch.form ?? 0))
    },
    contract: state.contract
      ? { ...state.contract, trust: clamp(state.contract.trust + (ch.trust ?? 0)) }
      : state.contract,
    socialFeed: post ? appendSocialPosts(state.socialFeed, [post]) : state.socialFeed
  };

  return { next, log: `🎬 ${msg}`, finished };
}
