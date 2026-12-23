import type { LangCode } from "../types/game";
import { pickLang, type MultiLangPack } from "./uiText";

type Pair = { name: string; desc: string };

const FAMILY_TEXT: Record<string, MultiLangPack<Pair>> = {
  major_heir: {
    fr: { name: "Héritier du Major", desc: "Fils d'un champion Major. +12 Sense, +10 Rep, +8 Mental, +1 200 $." },
    en: { name: "Major Heir", desc: "Child of a Major champion. +12 Sense, +10 Rep, +8 Mental, +$1,200." },
    es: { name: "Heredero de Major", desc: "Hijo de un campeón de Major. +12 Sense, +10 Rep, +8 Mental, +1.200 $." },
    pt: { name: "Herdeiro de Major", desc: "Filho de um campeão de Major. +12 Sense, +10 Rep, +8 Mental, +1.200 $." },
    ru: { name: "Наследник Мейджора", desc: "Сын чемпиона Мейджора. +12 Sense, +10 Rep, +8 Mental, +1 200 $." }
  },
  cybercafe_kid: {
    fr: { name: "Enfant du Cybercafé", desc: "Élevé entre deux écrans CRT 1.6. +10 Aim, +8 Sense, +6 Mental." },
    en: { name: "Cybercafé Kid", desc: "Raised on 1.6 CRT monitors. +10 Aim, +8 Sense, +6 Mental." },
    es: { name: "Niño del Cibercafé", desc: "Criado entre monitores CRT 1.6. +10 Aim, +8 Sense, +6 Mental." },
    pt: { name: "Miúdo da Lan House", desc: "Criado em monitores CRT 1.6. +10 Aim, +8 Sense, +6 Mental." },
    ru: { name: "Дитя комп. клуба", desc: "Вырос за CRT-мониторами 1.6. +10 Aim, +8 Sense, +6 Mental." }
  },
  hltv_sibling: {
    fr: { name: "Fratrie d'une Star HLTV", desc: "Ton grand frère joue en Tier 1. +8 Aim, +8 Rep, +6 Sense, +800 $." },
    en: { name: "HLTV Star Sibling", desc: "Your older sibling plays Tier 1. +8 Aim, +8 Rep, +6 Sense, +$800." },
    es: { name: "Hermano de Estrella HLTV", desc: "Tu hermano mayor juega en Tier 1. +8 Aim, +8 Rep, +6 Sense, +800 $." },
    pt: { name: "Irmão de Estrela HLTV", desc: "O teu irmão joga no Tier 1. +8 Aim, +8 Rep, +6 Sense, +800 $." },
    ru: { name: "Брат звезды HLTV", desc: "Старший брат играет в Tier 1. +8 Aim, +8 Rep, +6 Sense, +800 $." }
  },
  org_family: {
    fr: { name: "Famille Sponsor / Org", desc: "Parents dirigeants d'une org esport. +1 800 $, +10 Rep, +5 Mental." },
    en: { name: "Org / Sponsor Family", desc: "Parents run an esports org. +$1,800, +10 Rep, +5 Mental." },
    es: { name: "Familia Org / Sponsor", desc: "Tus padres dirigen un club. +1.800 $, +10 Rep, +5 Mental." },
    pt: { name: "Família Org / Sponsor", desc: "Pais dirigem uma org. +1.800 $, +10 Rep, +5 Mental." },
    ru: { name: "Семья владельцев клуба", desc: "Родители руководят киберспортивной орг. +1 800 $, +10 Rep, +5 Mental." }
  },
  t1_coach_son: {
    fr: { name: "Fils de Coach Tier 1", desc: "Élevé aux anti-strats. +10 Sense, +6 Mental, +5 Rep." },
    en: { name: "Tier 1 Coach's Kid", desc: "Raised on anti-strats. +10 Sense, +6 Mental, +5 Rep." },
    es: { name: "Hijo de Coach Tier 1", desc: "Criado con anti-strats. +10 Sense, +6 Mental, +5 Rep." },
    pt: { name: "Filho de Coach Tier 1", desc: "Criado com anti-strats. +10 Sense, +6 Mental, +5 Rep." },
    ru: { name: "Сын тренера Tier 1", desc: "Воспитан на анти-стратах. +10 Sense, +6 Mental, +5 Rep." }
  },
  cs16_lineage: {
    fr: { name: "Lignée d'un Ancien CS 1.6", desc: "Héritage pure mécanique old-school. +9 Aim, +7 Sense." },
    en: { name: "CS 1.6 Veteran Lineage", desc: "Pure old-school mechanics heritage. +9 Aim, +7 Sense." },
    es: { name: "Linaje Veterano CS 1.6", desc: "Herencia mecánica old-school. +9 Aim, +7 Sense." },
    pt: { name: "Linhagem Veterano CS 1.6", desc: "Herança mecânica old-school. +9 Aim, +7 Sense." },
    ru: { name: "Династия ветерана 1.6", desc: "Олдскульная механика. +9 Aim, +7 Sense." }
  },
  pro_son: {
    fr: { name: "Fils d'ancien joueur pro", desc: "Mentor légendaire. +8 Sense, +8 Rep, +4 Mental." },
    en: { name: "Former Pro's Kid", desc: "Legendary mentor at home. +8 Sense, +8 Rep, +4 Mental." },
    es: { name: "Hijo de ex-jugador Pro", desc: "Mentor legendario. +8 Sense, +8 Rep, +4 Mental." },
    pt: { name: "Filho de ex-jogador Pro", desc: "Mentor lendário. +8 Sense, +8 Rep, +4 Mental." },
    ru: { name: "Сын бывшего про-игрока", desc: "Легендарный наставник. +8 Sense, +8 Rep, +4 Mental." }
  },
  sport_fam: {
    fr: { name: "Famille Compétitive (Sport)", desc: "Discipline athlétique de haut niveau. +7 Mental, +6 Énergie, +3 Aim." },
    en: { name: "Competitive Sports Family", desc: "High-level athletic discipline. +7 Mental, +6 Energy, +3 Aim." },
    es: { name: "Familia Deportiva", desc: "Disciplina atlética. +7 Mental, +6 Energía, +3 Aim." },
    pt: { name: "Família Competitiva", desc: "Disciplina atlética. +7 Mental, +6 Energia, +3 Aim." },
    ru: { name: "Спортивная семья", desc: "Атлетическая дисциплина. +7 Mental, +6 Энергия, +3 Aim." }
  },
  caster_son: {
    fr: { name: "Fils de Manager / Caster", desc: "Réseau solide sur la scène. +9 Rep, +4 Sense, +400 $." },
    en: { name: "Manager / Caster's Kid", desc: "Strong scene network. +9 Rep, +4 Sense, +$400." },
    es: { name: "Hijo de Manager / Caster", desc: "Red sólida en la escena. +9 Rep, +4 Sense, +400 $." },
    pt: { name: "Filho de Manager / Caster", desc: "Rede sólida no cenário. +9 Rep, +4 Sense, +400 $." },
    ru: { name: "Сын менеджера / кастера", desc: "Связи на сцене. +9 Rep, +4 Sense, +400 $." }
  },
  semipro_son: {
    fr: { name: "Fils de joueur semi-pro", desc: "Éducation esport solide. +5 Aim, +5 Sense." },
    en: { name: "Semi-Pro's Kid", desc: "Solid esports upbringing. +5 Aim, +5 Sense." },
    es: { name: "Hijo de Semi-Pro", desc: "Educación esports sólida. +5 Aim, +5 Sense." },
    pt: { name: "Filho de Semi-Pro", desc: "Educação esports sólida. +5 Aim, +5 Sense." },
    ru: { name: "Сын полу-про игрока", desc: "Хорошая киберспортивная база. +5 Aim, +5 Sense." }
  },
  lvl10_son: {
    fr: { name: "Fils de Faceit Lvl 10 (3k Elo)", desc: "Bonne culture du jeu. +4 Aim, +4 Mental." },
    en: { name: "FACEIT Lvl 10 Parent (3k Elo)", desc: "Strong game fundamentals. +4 Aim, +4 Mental." },
    es: { name: "Hijo de FACEIT Lvl 10 (3k)", desc: "Buena cultura del juego. +4 Aim, +4 Mental." },
    pt: { name: "Filho de FACEIT Lvl 10 (3k)", desc: "Boa base de jogo. +4 Aim, +4 Mental." },
    ru: { name: "Сын игрока 3k Elo", desc: "Хорошее понимание игры. +4 Aim, +4 Mental." }
  },
  gamer_fam: {
    fr: { name: "Famille gamer casual", desc: "Parents compréhensifs. +3 Mental, +2 Rep." },
    en: { name: "Casual Gamer Family", desc: "Supportive parents. +3 Mental, +2 Rep." },
    es: { name: "Familia Gamer Casual", desc: "Padres comprensivos. +3 Mental, +2 Rep." },
    pt: { name: "Família Gamer Casual", desc: "Pais compreensivos. +3 Mental, +2 Rep." },
    ru: { name: "Обычная геймерская семья", desc: "Понимающие родители. +3 Mental, +2 Rep." }
  },
  neutral_fam: {
    fr: { name: "Parents neutres", desc: "Aucun bonus ni malus. Tout reste à prouver." },
    en: { name: "Neutral Parents", desc: "No bonus or penalty. Everything to prove." },
    es: { name: "Padres neutrales", desc: "Sin bonos ni penalizaciones. Todo por demostrar." },
    pt: { name: "Pais neutros", desc: "Sem bónus nem penalizações. Tudo por provar." },
    ru: { name: "Нейтральные родители", desc: "Без бонусов и штрафов. Всё в твоих руках." }
  },
  anti_game: {
    fr: { name: "Famille anti-jeux vidéo", desc: "-3 Mental au départ mais grosse rage de vaincre." },
    en: { name: "Anti-Gaming Family", desc: "-3 starting Mental, but fierce hunger to win (+3 Aim)." },
    es: { name: "Familia anti-videojuegos", desc: "-3 Mental inicial pero gran hambre de victoria (+3 Aim)." },
    pt: { name: "Família anti-videojogos", desc: "-3 Mental inicial mas muita vontade de vencer (+3 Aim)." },
    ru: { name: "Семья против игр", desc: "-3 Mental на старте, но огромная злость (+3 Aim)." }
  }
};

const TRAIT_TEXT: Record<string, MultiLangPack<Pair>> = {
  bio_aimbot: {
    fr: { name: "Aimbot Biologique", desc: "Réflexes surhumains. +14 Aim, +5 Sense." },
    en: { name: "Biological Aimbot", desc: "Superhuman reflexes. +14 Aim, +5 Sense." },
    es: { name: "Aimbot Biológico", desc: "Reflejos sobrehumanos. +14 Aim, +5 Sense." },
    pt: { name: "Aimbot Biológico", desc: "Reflexos sobre-humanos. +14 Aim, +5 Sense." },
    ru: { name: "Биологический аимбот", desc: "Сверхчеловеческая реакция. +14 Aim, +5 Sense." }
  },
  gaben_blessing: {
    fr: { name: "Bénédiction de Gaben", desc: "Chance insolente. +1 000 $, +6 Mental, +6 Rep." },
    en: { name: "Gaben's Blessing", desc: "Insane luck. +$1,000, +6 Mental, +6 Rep." },
    es: { name: "Bendición de Gaben", desc: "Suerte absurda. +1.000 $, +6 Mental, +6 Rep." },
    pt: { name: "Bênção do Gaben", desc: "Sorte absurda. +1.000 $, +6 Mental, +6 Rep." },
    ru: { name: "Благословение Гейба", desc: "Безумная удача. +1 000 $, +6 Mental, +6 Rep." }
  },
  server_chosen: {
    fr: { name: "Élu du Serveur", desc: "Tout réussit dans les rounds clés. +8 Aim, +8 Sense, +6 Mental." },
    en: { name: "Server's Chosen", desc: "Everything hits in key rounds. +8 Aim, +8 Sense, +6 Mental." },
    es: { name: "Elegido del Servidor", desc: "Todo entra en rondas clave. +8 Aim, +8 Sense, +6 Mental." },
    pt: { name: "Escolhido do Servidor", desc: "Tudo encaixa nos rounds-chave. +8 Aim, +8 Sense, +6 Mental." },
    ru: { name: "Избранный сервером", desc: "Залетает всё в важных раундах. +8 Aim, +8 Sense, +6 Mental." }
  },
  shadow_brain: {
    fr: { name: "Cerveau de l'Ombre", desc: "Lecture de jeu niveau IGL Major. +12 Sense, +6 Mental." },
    en: { name: "Shadow Mastermind", desc: "Major-winning IGL game reading. +12 Sense, +6 Mental." },
    es: { name: "Cerebro en la Sombra", desc: "Lectura de IGL de Major. +12 Sense, +6 Mental." },
    pt: { name: "Cérebro das Sombras", desc: "Leitura de jogo nível Major. +12 Sense, +6 Mental." },
    ru: { name: "Теневой гений", desc: "Чтение игры уровня IGL Мейджора. +12 Sense, +6 Mental." }
  },
  rich_family: {
    fr: { name: "Famille riche", desc: "+3 500 $ au départ et +300 $/mois." },
    en: { name: "Wealthy Background", desc: "+$3,500 starting cash and +$300/month." },
    es: { name: "Familia adinerada", desc: "+3.500 $ iniciales y +300 $/mes." },
    pt: { name: "Família rica", desc: "+3.500 $ iniciais e +300 $/mês." },
    ru: { name: "Богатая семья", desc: "+3 500 $ на старте и +300 $/мес." }
  },
  awp_demon: {
    fr: { name: "Démon de l'AWP", desc: "Précision chirurgicale. +9 Aim, +4 Mental." },
    en: { name: "AWP Demon", desc: "Surgical precision. +9 Aim, +4 Mental." },
    es: { name: "Demonio del AWP", desc: "Precisión quirúrgica. +9 Aim, +4 Mental." },
    pt: { name: "Demónio da AWP", desc: "Precisão cirúrgica. +9 Aim, +4 Mental." },
    ru: { name: "Демон AWP", desc: "Хирургическая точность. +9 Aim, +4 Mental." }
  },
  lan_beast: {
    fr: { name: "Bête de LAN", desc: "Se transcende devant la foule. +8 Mental, +6 Rep, +3 Aim." },
    en: { name: "LAN Beast", desc: "Thrives in front of a crowd. +8 Mental, +6 Rep, +3 Aim." },
    es: { name: "Bestia de LAN", desc: "Se crece ante el público. +8 Mental, +6 Rep, +3 Aim." },
    pt: { name: "Fera de LAN", desc: "Cresce diante do público. +8 Mental, +6 Rep, +3 Aim." },
    ru: { name: "LAN-зверь", desc: "Расцветает перед толпой. +8 Mental, +6 Rep, +3 Aim." }
  },
  cs16_vet: {
    fr: { name: "Vieux Briscard de 1.6", desc: "Anticipation et calme légendaires. +7 Sense, +7 Mental." },
    en: { name: "1.6 Old Guard", desc: "Legendary anticipation and calm. +7 Sense, +7 Mental." },
    es: { name: "Veterano de 1.6", desc: "Anticipación y calma legendarias. +7 Sense, +7 Mental." },
    pt: { name: "Veterano de 1.6", desc: "Antecipação e calma lendárias. +7 Sense, +7 Mental." },
    ru: { name: "Ветеран 1.6", desc: "Легендарное спокойствие. +7 Sense, +7 Mental." }
  },
  champ_genes: {
    fr: { name: "Génétique de champion", desc: "+6 Aim, +6 Sense, +5 Mental." },
    en: { name: "Champion Genes", desc: "+6 Aim, +6 Sense, +5 Mental." },
    es: { name: "Genética de campeón", desc: "+6 Aim, +6 Sense, +5 Mental." },
    pt: { name: "Genética de campeão", desc: "+6 Aim, +6 Sense, +5 Mental." },
    ru: { name: "Гены чемпиона", desc: "+6 Aim, +6 Sense, +5 Mental." }
  },
  headshot_hunter: {
    fr: { name: "Chasseur de Headshots", desc: "Taux HS absurde. +8 Aim, +2 Rep." },
    en: { name: "Headshot Machine", desc: "Absurd HS%. +8 Aim, +2 Rep." },
    es: { name: "Cazador de Headshots", desc: "HS% absurdo. +8 Aim, +2 Rep." },
    pt: { name: "Caçador de Headshots", desc: "HS% absurdo. +8 Aim, +2 Rep." },
    ru: { name: "Хэдшот-машина", desc: "Безумный % хэдшотов. +8 Aim, +2 Rep." }
  },
  natural_leader: {
    fr: { name: "Leader Naturel", desc: "Cohésion d'équipe boostée. +6 Sense, +5 Mental, +4 Rep." },
    en: { name: "Natural Leader", desc: "Boosted team cohesion. +6 Sense, +5 Mental, +4 Rep." },
    es: { name: "Líder Natural", desc: "Cohesión de equipo mejorada. +6 Sense, +5 Mental, +4 Rep." },
    pt: { name: "Líder Natural", desc: "Coesão de equipa reforçada. +6 Sense, +5 Mental, +4 Rep." },
    ru: { name: "Прирождённый лидер", desc: "Синергия команды. +6 Sense, +5 Mental, +4 Rep." }
  },
  tireless_grinder: {
    fr: { name: "Grindeur Infatigable", desc: "Récupération rapide. +10 Énergie, +4 Mental." },
    en: { name: "Tireless Grinder", desc: "Fast recovery. +10 Energy, +4 Mental." },
    es: { name: "Grinder Incansable", desc: "Recuperación rápida. +10 Energía, +4 Mental." },
    pt: { name: "Grinder Incansável", desc: "Recuperação rápida. +10 Energia, +4 Mental." },
    ru: { name: "Неутомимый гриндер", desc: "Быстрое восстановление. +10 Энергия, +4 Mental." }
  },
  micro_aim: {
    fr: { name: "Aim de Mouche", desc: "Micro-ajustements parfaits. +7 Aim, +2 Sense." },
    en: { name: "Pinpoint Micro-Aim", desc: "Flawless micro-adjustments. +7 Aim, +2 Sense." },
    es: { name: "Micro-Aim Quirúrgico", desc: "Micro-ajustes perfectos. +7 Aim, +2 Sense." },
    pt: { name: "Micro-Aim Cirúrgico", desc: "Micro-ajustes perfeitos. +7 Aim, +2 Sense." },
    ru: { name: "Идеальная доводка", desc: "Точнейшие микрофлики. +7 Aim, +2 Sense." }
  },
  prodigy: {
    fr: { name: "Prodige mécanique", desc: "+7 Aim et progression Aim accélérée." },
    en: { name: "Mechanical Prodigy", desc: "+7 Aim and faster Aim growth." },
    es: { name: "Prodigio mecánico", desc: "+7 Aim y progreso de Aim acelerado." },
    pt: { name: "Prodígio mecânico", desc: "+7 Aim e evolução de Aim acelerada." },
    ru: { name: "Механический вундеркинд", desc: "+7 Aim и ускоренный рост аима." }
  },
  clutch_king: {
    fr: { name: "Roi du clutch", desc: "+6 Mental et +6% en rounds clés." },
    en: { name: "Clutch King", desc: "+6 Mental and +6% in key rounds." },
    es: { name: "Rey del Clutch", desc: "+6 Mental y +6% en rondas clave." },
    pt: { name: "Rei do Clutch", desc: "+6 Mental e +6% em rounds-chave." },
    ru: { name: "Король клатчей", desc: "+6 Mental и +6% в ключевых раундах." }
  },
  lan_ice: {
    fr: { name: "Sang-froid LAN", desc: "+6 Mental, imperturbable devant le public." },
    en: { name: "Ice in Veins", desc: "+6 Mental, unshakeable on stage." },
    es: { name: "Sangre fría en LAN", desc: "+6 Mental, imperturbable en el escenario." },
    pt: { name: "Sangue frio em LAN", desc: "+6 Mental, imperturbável no palco." },
    ru: { name: "Ледяное спокойствие", desc: "+6 Mental, невозмутим на сцене." }
  },
  pistol_demon: {
    fr: { name: "Maître des pistols", desc: "+4 Aim & +3 Sense." },
    en: { name: "Pistol Round Demon", desc: "+4 Aim & +3 Sense." },
    es: { name: "Maestro de pistolas", desc: "+4 Aim & +3 Sense." },
    pt: { name: "Mestre das pistolas", desc: "+4 Aim & +3 Sense." },
    ru: { name: "Мастер пистолеток", desc: "+4 Aim & +3 Sense." }
  },
  brain: {
    fr: { name: "Cerveau tactique", desc: "+6 Game Sense." },
    en: { name: "Tactical Brain", desc: "+6 Game Sense." },
    es: { name: "Cerebro táctico", desc: "+6 Game Sense." },
    pt: { name: "Cérebro tático", desc: "+6 Game Sense." },
    ru: { name: "Тактический ум", desc: "+6 Game Sense." }
  },
  streamer: {
    fr: { name: "Streameur né", desc: "+10 Réputation & collabs boostées." },
    en: { name: "Born Streamer", desc: "+10 Reputation & boosted collabs." },
    es: { name: "Streamer nato", desc: "+10 Reputación y collabs mejoradas." },
    pt: { name: "Streamer nato", desc: "+10 Reputação e collabs melhoradas." },
    ru: { name: "Прирождённый стример", desc: "+10 Репутация и бонус к коллабам." }
  },
  night_owl: {
    fr: { name: "Joueur nocturne", desc: "+3 Aim, mais -6 Énergie initiale." },
    en: { name: "Night Owl", desc: "+3 Aim, but -6 starting Energy." },
    es: { name: "Jugador nocturno", desc: "+3 Aim, pero -6 Energía inicial." },
    pt: { name: "Jogador noturno", desc: "+3 Aim, mas -6 Energia inicial." },
    ru: { name: "Ночной гриндер", desc: "+3 Aim, но -6 стартовой энергии." }
  },
  good_reflex: {
    fr: { name: "Bons réflexes", desc: "+3 Aim & +2 Mental." },
    en: { name: "Sharp Reflexes", desc: "+3 Aim & +2 Mental." },
    es: { name: "Buenos reflejos", desc: "+3 Aim & +2 Mental." },
    pt: { name: "Bons reflexos", desc: "+3 Aim & +2 Mental." },
    ru: { name: "Быстрая реакция", desc: "+3 Aim & +2 Mental." }
  },
  broken_pc: {
    fr: { name: "PC en sueur (60 FPS)", desc: "-4 Aim au départ, mais gros mental (+5)." },
    en: { name: "60 FPS Potato PC", desc: "-4 starting Aim, but iron mental (+5)." },
    es: { name: "PC a 60 FPS", desc: "-4 Aim inicial, pero gran mental (+5)." },
    pt: { name: "PC a 60 FPS", desc: "-4 Aim inicial, mas grande mental (+5)." },
    ru: { name: "Слабый ПК (60 FPS)", desc: "-4 Aim на старте, но крепкая психика (+5)." }
  }
};

const ROLE_DESC: Record<string, MultiLangPack<string>> = {
  AWPer: {
    fr: "Sniper star, décisif sur les premiers kills et les holds.",
    en: "Star sniper, decisive on opening picks and angle holds.",
    es: "Francotirador estrella, decisivo en primeros kills y holds.",
    pt: "Sniper estrela, decisivo nos primeiros kills e holds.",
    ru: "Звёздный снайпер, решает на первых фрагах и холдах."
  },
  Entry: {
    fr: "Ouvre les sites en premier. Gros risques, gros highlights.",
    en: "First in on bombsites. High risk, high highlight reels.",
    es: "Abre los sites primero. Alto riesgo, grandes highlights.",
    pt: "Entra primeiro nos sites. Alto risco, grandes highlights.",
    ru: "Заходит на плент первым. Высокий риск, яркие хайлайты."
  },
  IGL: {
    fr: "Cerveau tactique. Calls, anti-strats et leadership.",
    en: "Tactical mastermind. Mid-round calls, anti-strats & leadership.",
    es: "Cerebro táctico. Calls, anti-strats y liderazgo.",
    pt: "Cérebro tático. Calls, anti-strats e liderança.",
    ru: "Тактический мозг. Колы, анти-страты и лидерство."
  },
  Lurker: {
    fr: "Maître du timing et des 1v2 impossibles dans le dos.",
    en: "Master of timings and impossible flanks & 1v2 clutches.",
    es: "Maestro del timing, flanqueos y clutches 1v2.",
    pt: "Mestre do timing, flancos e clutches 1v2.",
    ru: "Мастер таймингов, флангов и клатчей 1v2."
  },
  Support: {
    fr: "Smokes pixel-perfect, flashs pour la team et sang-froid.",
    en: "Pixel-perfect smokes, team flashes and ice-cold composure.",
    es: "Smokes perfectos, flashes de equipo y sangre fría.",
    pt: "Smokes perfeitos, flashes de equipa e sangue frio.",
    ru: "Идеальные смоки, флешки команде и хладнокровие."
  },
  Coach: {
    fr: "Rôle secret débloqué après 1 carrière au Hall of Fame !",
    en: "Secret role unlocked after 1 Hall of Fame career!",
    es: "¡Rol secreto desbloqueado tras 1 carrera en el Hall of Fame!",
    pt: "Função secreta desbloqueada após 1 carreira no Hall of Fame!",
    ru: "Секретная роль после 1 карьеры в Зале славы!"
  }
};

export const ERA_OPTIONS: ReadonlyArray<{ year: number; label: MultiLangPack<string> }> = [
  { year: 2013, label: { fr: "2013 — L'Aube de CS:GO (NiP / VeryGames)", en: "2013 — Dawn of CS:GO (NiP / VeryGames)", es: "2013 — El Alba de CS:GO (NiP / VeryGames)", pt: "2013 — Aurora do CS:GO (NiP / VeryGames)", ru: "2013 — Заря CS:GO (NiP / VeryGames)" } },
  { year: 2015, label: { fr: "2015 — Âge d'Or (Fnatic / EnVyUs)", en: "2015 — Golden Age (Fnatic / EnVyUs)", es: "2015 — Edad de Oro (Fnatic / EnVyUs)", pt: "2015 — Era de Ouro (Fnatic / EnVyUs)", ru: "2015 — Золотой век (Fnatic / EnVyUs)" } },
  { year: 2017, label: { fr: "2017 — Duel des Titans (SK / FaZe)", en: "2017 — Clash of Titans (SK / FaZe)", es: "2017 — Duelo de Titanes (SK / FaZe)", pt: "2017 — Duelo de Titãs (SK / FaZe)", ru: "2017 — Битва титанов (SK / FaZe)" } },
  { year: 2019, label: { fr: "2019 — Dynastie (Astralis / Liquid)", en: "2019 — Dynasty (Astralis / Liquid)", es: "2019 — Dinastía (Astralis / Liquid)", pt: "2019 — Dinastia (Astralis / Liquid)", ru: "2019 — Династия (Astralis / Liquid)" } },
  { year: 2021, label: { fr: "2021 — Règne de s1mple (NAVI / Gambit)", en: "2021 — Reign of s1mple (NAVI / Gambit)", es: "2021 — Reino de s1mple (NAVI / Gambit)", pt: "2021 — Reino de s1mple (NAVI / Gambit)", ru: "2021 — Эра s1mple (NAVI / Gambit)" } },
  { year: 2023, label: { fr: "2023 — Naissance CS2 (Vitality / FaZe)", en: "2023 — Birth of CS2 (Vitality / FaZe)", es: "2023 — Nacimiento de CS2 (Vitality / FaZe)", pt: "2023 — Nascimento do CS2 (Vitality / FaZe)", ru: "2023 — Рождение CS2 (Vitality / FaZe)" } },
  { year: 2025, label: { fr: "2025 — Back-to-Back (Vitality / Spirit)", en: "2025 — Back-to-Back (Vitality / Spirit)", es: "2025 — Back-to-Back (Vitality / Spirit)", pt: "2025 — Back-to-Back (Vitality / Spirit)", ru: "2025 — Back-to-Back (Vitality / Spirit)" } },
  { year: 2027, label: { fr: "2027 — Nouvelle Ère (Saison en cours)", en: "2027 — New Era (Ongoing Season)", es: "2027 — Nueva Era (Temporada actual)", pt: "2027 — Nova Era (Temporada atual)", ru: "2027 — Новая эра (Текущий сезон)" } }
];

export function getFamilyText(id: string, lang: LangCode, fallback: Pair): Pair {
  const entry = FAMILY_TEXT[id];
  return entry ? pickLang(lang, entry) : fallback;
}

export function getTraitText(id: string, lang: LangCode, fallback: Pair): Pair {
  const entry = TRAIT_TEXT[id];
  return entry ? pickLang(lang, entry) : fallback;
}

export function getRoleDesc(id: string, lang: LangCode, fallback: string): string {
  const entry = ROLE_DESC[id];
  return entry ? pickLang(lang, entry) : fallback;
}
