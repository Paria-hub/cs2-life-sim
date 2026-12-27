import { useEffect, useMemo, useState } from "react";
import type { LangCode } from "../i18n";
import { pickLang } from "../i18n/uiText";
import { checkHofObjectives, unlockCoachRole } from "../engine/balanceEngine";
import { formatMoney, formatStars, getCareerRating, getPlayerStars } from "../engine/utils";
import type { LogEntry, PlayerState } from "../types/game";

interface EndScreenProps {
  state: PlayerState;
  badge: string;
  summary: string;
  onReplay: () => void;
  lang?: LangCode;
}

interface ReconversionDef {
  id: string;
  title: { fr: string; en: string; es: string; pt: string; ru: string; de: string };
  tag: { fr: string; en: string; es: string; pt: string; ru: string; de: string };
  desc: { fr: string; en: string; es: string; pt: string; ru: string; de: string };
  accent: string;
  epilogue: (state: PlayerState, rating: number, lang: LangCode) => string;
}

const RECONVERSIONS: ReconversionDef[] = [
  {
    id: "coach_t1",
    title: { fr: "Coach principal T1", en: "Tier 1 Head Coach", es: "Coach Principal T1", pt: "Coach Principal T1", ru: "Главный тренер T1", de: "Tier-1-Chefcoach" },
    tag: { fr: "STRATÉGIE", en: "STRATEGY", es: "ESTRATEGIA", pt: "ESTRATÉGIA", ru: "СТРАТЕГИЯ", de: "STRATEGIE" },
    desc: {
      fr: "Prends la tête d'un roster d'élite derrière les joueurs sur la scène des Majors.",
      en: "Lead an elite roster behind the players on the Major stage.",
      es: "Lidera un roster de élite detrás de los jugadores en los Majors.",
      pt: "Lidera um roster de elite atrás dos jogadores nos Majors.",
      ru: "Возглавь топ-состав за спинами игроков на сцене Мейджоров.",
      de: "Führe einen Elite-Kader hinter den Spielern auf der Major-Bühne."
    },
    accent: "var(--accent)",
    epilogue: (s, rating, lang) => pickLang(lang, {
      fr: `Fort de ${s.majorsWon} Major(s) et d'un rating de ${rating.toFixed(2)}, ${s.name} devient un coach respecté en Tier 1.`,
      en: `With ${s.majorsWon} Major(s) and a ${rating.toFixed(2)} rating, ${s.name} becomes a respected Tier 1 coach.`,
      es: `Con ${s.majorsWon} Major(s) y rating ${rating.toFixed(2)}, ${s.name} se convierte en coach respetado de Tier 1.`,
      pt: `Com ${s.majorsWon} Major(s) e rating ${rating.toFixed(2)}, ${s.name} torna-se um coach respeitado no Tier 1.`,
      ru: `Имея ${s.majorsWon} Major и рейтинг ${rating.toFixed(2)}, ${s.name} становится уважаемым тренером Tier 1.`,
      de: `Mit ${s.majorsWon} Major(s) und ${rating.toFixed(2)} Rating wird ${s.name} ein geschätzter Tier-1-Coach.`
    })
  },
  {
    id: "caster_major",
    title: { fr: "Analyste / Caster de Major", en: "Major Analyst / Caster", es: "Analista / Caster de Major", pt: "Analista / Caster de Major", ru: "Аналитик / Кастер Мейджора", de: "Major-Analyst / Caster" },
    tag: { fr: "BROADCAST", en: "BROADCAST", es: "BROADCAST", pt: "BROADCAST", ru: "ЭФИР", de: "BROADCAST" },
    desc: {
      fr: "Rejoins le desk HLTV / BLAST pour décrypter les strats et enflammer les playoffs.",
      en: "Join the HLTV / BLAST desk to break down strats and cast Major playoffs.",
      es: "Únete al desk de HLTV / BLAST para analizar strats y narrar playoffs.",
      pt: "Junta-te ao desk da HLTV / BLAST para analisar strats e narrar playoffs.",
      ru: "Присоединяйся к студии аналитики HLTV / BLAST на плей-офф Мейджоров.",
      de: "Analysiere Strats am HLTV/BLAST-Desk und kommentiere Major-Playoffs."
    },
    accent: "var(--ct)",
    epilogue: (s, _r, lang) => pickLang(lang, {
      fr: `Voix incontournable depuis ${s.year}, ${s.name} analyse les plus grands duels en direct.`,
      en: `An iconic broadcast voice since ${s.year}, ${s.name} breaks down the biggest matches live.`,
      es: `Voz icónica desde ${s.year}, ${s.name} analiza los mayores duelos en directo.`,
      pt: `Voz icónica desde ${s.year}, ${s.name} analisa os maiores duelos ao vivo.`,
      ru: `Культовый голос трансляций с ${s.year} года — ${s.name} разбирает главные матчи в прямом эфире.`,
      de: `Seit ${s.year} eine Kultstimme im Broadcast: ${s.name} analysiert die größten Matches live.`
    })
  },
  {
    id: "streamer_star",
    title: { fr: "Streameur star", en: "Star Streamer", es: "Streamer Estrella", pt: "Streamer Estrela", ru: "Топ-стример", de: "Star-Streamer" },
    tag: { fr: "CRÉATEUR", en: "CREATOR", es: "CREADOR", pt: "CRIADOR", ru: "КОНТЕНТ", de: "CREATOR" },
    desc: {
      fr: "Transforme ta fanbase en empire Twitch & YouTube entre watch-parties et FPL.",
      en: "Turn your fanbase into a Twitch & YouTube empire with watch-parties and FPL.",
      es: "Convierte tu fanbase en un imperio de Twitch y YouTube.",
      pt: "Transforma a tua fanbase num império Twitch e YouTube.",
      ru: "Преврати фанбазу в империю Twitch и YouTube со стримами FPL.",
      de: "Verwandle deine Fanbase in ein Twitch- & YouTube-Imperium."
    },
    accent: "#a78bfa",
    epilogue: (s, _r, lang) => pickLang(lang, {
      fr: `Avec ${s.fans.toLocaleString("fr-FR")} fans et ${s.ytSubs.toLocaleString("fr-FR")} abonnés YT, ${s.name} domine le streaming CS2.`,
      en: `With ${s.fans.toLocaleString("en-US")} fans and ${s.ytSubs.toLocaleString("en-US")} YT subs, ${s.name} dominates CS2 streaming.`,
      es: `Con ${s.fans.toLocaleString("es-ES")} fans y ${s.ytSubs.toLocaleString("es-ES")} subs en YT, ${s.name} domina el streaming de CS2.`,
      pt: `Com ${s.fans.toLocaleString("pt-PT")} fãs e ${s.ytSubs.toLocaleString("pt-PT")} subs no YT, ${s.name} domina o streaming de CS2.`,
      ru: `С аудиторией ${s.fans.toLocaleString("ru-RU")} фанатов ${s.name} становится звездой стриминга CS2.`,
      de: `Mit ${s.fans.toLocaleString("de-DE")} Fans und ${s.ytSubs.toLocaleString("de-DE")} YT-Abos dominiert ${s.name} CS2-Streaming.`
    })
  },
  {
    id: "org_founder",
    title: { fr: "Fondateur d'org esport", en: "Esports Org Founder", es: "Fundador de Club Esports", pt: "Fundador de Org Esports", ru: "Основатель клуба", de: "Esports-Org-Gründer" },
    tag: { fr: "BUSINESS", en: "BUSINESS", es: "NEGOCIOS", pt: "NEGÓCIOS", ru: "БИЗНЕС", de: "BUSINESS" },
    desc: {
      fr: "Investis tes gains en carrière pour bâtir la prochaine grande structure mondiale.",
      en: "Invest your career earnings to build the next world-class esports organization.",
      es: "Invierte tus ganancias para construir el próximo gran club mundial.",
      pt: "Investe os teus ganhos para construir a próxima grande org mundial.",
      ru: "Инвестируй призовые и построй следующую топ-организацию мира.",
      de: "Investiere deine Preisgelder in die nächste Weltklasse-Organisation."
    },
    accent: "var(--green)",
    epilogue: (s, _r, lang) => pickLang(lang, {
      fr: `Avec ${formatMoney(s.totalEarned)} de revenus cumulés, ${s.name} lance son club et signe les futurs prodiges.`,
      en: `Backed by ${formatMoney(s.totalEarned)} in career earnings, ${s.name} launches an org to sign future prodigies.`,
      es: `Con ${formatMoney(s.totalEarned)} ganados, ${s.name} lanza su club para fichar futuras promesas.`,
      pt: `Com ${formatMoney(s.totalEarned)} ganhos, ${s.name} lança a sua org para contratar futuros prodígios.`,
      ru: `С капиталом ${formatMoney(s.totalEarned)} ${s.name} открывает клуб и подписывает молодых талантов.`,
      de: `Mit ${formatMoney(s.totalEarned)} Karriere-Einnahmen gründet ${s.name} ein eigenes Team.`
    })
  }
];

const LOG_ACCENT: Record<LogEntry["kind"], string> = {
  major: "var(--gold)",
  good: "var(--green)",
  bad: "var(--red)",
  leak: "#f97316",
  normal: "var(--border-strong)"
};

export function EndScreen({ state, badge, summary, onReplay, lang = "fr" }: EndScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rating = getCareerRating(state);
  const stars = getPlayerStars(rating);
  const winRate =
    state.matchesPlayed > 0
      ? Math.round((state.wins / state.matchesPlayed) * 100)
      : 0;

  const highlights = useMemo(() => {
    const important = state.logs.filter(
      (l) => l.kind === "major" || l.kind === "good" || l.kind === "bad" || l.kind === "leak"
    );
    const source = important.length >= 3 ? important : state.logs;
    return source.slice(0, 12);
  }, [state.logs]);

  const selectedReconversion =
    RECONVERSIONS.find((r) => r.id === selectedId) ?? null;

  const hofCheck = useMemo(() => checkHofObjectives(state), [state]);
  const isRetired = !state.banType && !badge.toLowerCase().includes("banni");

  useEffect(() => {
    if (isRetired && hofCheck.allDone) {
      unlockCoachRole();
    }
  }, [isRetired, hofCheck.allDone]);

  return (
    <div className="app-shell">
      <div className="card start-wrap" style={{ borderTop: `3px solid ${isRetired ? "var(--gold)" : "var(--red)"}` }}>
        {!isRetired && (
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                position: "relative",
                borderRadius: "var(--radius)",
                overflow: "hidden",
                border: "1px solid rgba(239, 68, 68, 0.45)",
                marginBottom: 12,
                background: "#0b1019"
              }}
            >
              <img
                src={`${import.meta.env.BASE_URL}bg-banned.jpg`}
                alt={state.banType ?? "BANNED"}
                style={{ width: "100%", maxHeight: 280, objectFit: "cover", display: "block", opacity: 0.92 }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(180deg, rgba(11,16,25,0.12) 0%, rgba(11,16,25,0.85) 100%)",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  padding: "12px 16px",
                  gap: 8,
                  flexWrap: "wrap"
                }}
              >
                <strong style={{ color: "#fecaca", fontSize: 16, letterSpacing: "0.04em", textShadow: "0 2px 8px rgba(0,0,0,0.85)" }}>
                  ⛔ {pickLang(lang, { fr: "FIN DE PARTIE — BANNI", en: "GAME OVER — BANNED", es: "FIN DE PARTIDA — BANEADO", pt: "FIM DE JOGO — BANIDO", ru: "ИГРА ОКОНЧЕНА — БАН", de: "SPIELENDE — GEBANNT" })} ({state.banType ?? badge.toUpperCase()})
                </strong>
                <span className="tag tag-ko">{pickLang(lang, { fr: "SANCTION DÉFINITIVE", en: "PERMANENT BAN", es: "SANCIÓN DEFINITIVA", pt: "BANIMENTO DEFINITIVO", ru: "ВЕЧНЫЙ БАН", de: "DAUERHAFTER BANN" })}</span>
              </div>
            </div>
            <div
              className="schedule-box"
              style={{
                marginBottom: 0,
                borderLeftColor: "var(--red)",
                background: "rgba(239, 68, 68, 0.1)",
                borderColor: "rgba(239, 68, 68, 0.4)"
              }}
            >
              <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                {pickLang(lang, {
                  fr: "Ton compte et ta carrière sont définitivement bannis et inscrits au Wall of Shame (Hall of Fame).",
                  en: "Your account and career are permanently banned and archived in the Wall of Shame (Hall of Fame).",
                  es: "Tu cuenta y carrera están baneadas permanentemente en el Muro de la Vergüenza.",
                  pt: "A tua conta e carreira estão banidas permanentemente no Mural da Vergonha.",
                  ru: "Твой аккаунт и карьера навсегда забанены и занесены на Стену позора.",
                  de: "Konto und Karriere sind dauerhaft gebannt und in der Wall of Shame archiviert."
                })}{" "}
                Suspicion : <strong>{state.suspicion}%</strong> • Hackusations : <strong>{state.hackusations ?? 0}%</strong>.
              </div>
            </div>
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12
          }}
        >
          <span className="badge">
            <span className="dot" /> {badge}
          </span>
          <span className="tag" style={{ fontFamily: "var(--mono)" }}>
            {state.year} • {state.age} {pickLang(lang, { fr: "ans", en: "y/o", es: "años", pt: "anos", ru: "лет", de: "J." })} • {state.role}
          </span>
        </div>

        <h1 className="title" style={{ marginBottom: 6 }}>
          {state.originFlag} {state.name}{" "}
          <span style={{ color: "var(--gold)" }}>— {pickLang(lang, { fr: "Fin de carrière", en: "Career End", es: "Fin de carrera", pt: "Fim de carreira", ru: "Конец карьеры", de: "Karriereende" })}</span>
        </h1>
        <p className="muted" style={{ fontSize: 14, marginBottom: 20, color: "var(--text-secondary)" }}>
          {summary}
        </p>

        {/* Career KPIs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 10,
            marginBottom: 22
          }}
        >
          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--accent)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              Elo FACEIT
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.elo}
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--gold)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              {pickLang(lang, { fr: "Rating Carrière", en: "Career Rating", es: "Rating de Carrera", pt: "Rating de Carreira", ru: "Рейтинг карьеры", de: "Karriere-Rating" })}
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {rating.toFixed(2)}{" "}
              <span style={{ fontSize: 12, color: "var(--gold)" }}>{formatStars(stars)}</span>
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--gold)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              Majors / S-Tier
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.majorsWon} / {state.sTierWins}
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--ct)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              MVPs / LANs
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.mvps} / {state.lansPlayed}
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--green)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              {pickLang(lang, { fr: "Matchs (Winrate)", en: "Matches (Winrate)", es: "Partidos (Winrate)", pt: "Jogos (Winrate)", ru: "Матчи (Винрейт)", de: "Matches (Winrate)" })}
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.matchesPlayed} ({winRate}%)
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--green)" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              {pickLang(lang, { fr: "Gains totaux", en: "Total Earned", es: "Ganancias", pt: "Ganhos totais", ru: "Заработано", de: "Gesamteinnahmen" })}
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {formatMoney(state.totalEarned)}
            </div>
          </div>

          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "#a78bfa" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 700 }}>
              {pickLang(lang, { fr: "Communauté", en: "Community", es: "Comunidad", pt: "Comunidade", ru: "Фанаты", de: "Community" })}
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "var(--mono)" }}>
              {state.fans.toLocaleString("fr-FR")} fans
            </div>
          </div>
        </div>

        {/* Post-Career Reconversion */}
        <div style={{ marginBottom: 22 }}>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--accent)",
              marginBottom: 10
            }}
          >
            {pickLang(lang, { fr: "Reconversion post-carrière", en: "Post-Career Path", es: "Carrera Post-Retiro", pt: "Carreira Pós-Reforma", ru: "Путь после карьеры", de: "Karriere nach dem Rücktritt" })}
          </div>
          <div className="grid-2" style={{ gap: 10 }}>
            {RECONVERSIONS.map((rec) => {
              const active = selectedId === rec.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedId(rec.id)}
                  className="schedule-box"
                  style={{
                    marginBottom: 0,
                    textAlign: "left",
                    cursor: "pointer",
                    color: "var(--text)",
                    background: active ? "var(--surface-3)" : "var(--surface-2)",
                    borderColor: active ? rec.accent : "var(--border)",
                    borderLeftColor: rec.accent
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 4
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>{pickLang(lang, rec.title)}</strong>
                    <span className="tag" style={{ color: rec.accent, fontSize: 10 }}>
                      {active ? pickLang(lang, { fr: "✓ CHOISI", en: "✓ CHOSEN", es: "✓ ELEGIDO", pt: "✓ ESCOLHIDO", ru: "✓ ВЫБРАНО", de: "✓ GEWÄHLT" }) : pickLang(lang, rec.tag)}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {pickLang(lang, rec.desc)}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedReconversion && (
            <div
              className="row"
              style={{
                marginTop: 10,
                borderLeft: `3px solid ${selectedReconversion.accent}`,
                background: "var(--surface-2)"
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: selectedReconversion.accent, textTransform: "uppercase", marginBottom: 2 }}>
                  {pickLang(lang, { fr: "Épilogue", en: "Epilogue", es: "Epílogo", pt: "Epílogo", ru: "Эпилог", de: "Epilog" })} — {pickLang(lang, selectedReconversion.title)}
                </div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  {selectedReconversion.epilogue(state, rating, lang)}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* HoF Objectives & Coach Role Unlock */}
        <div className="schedule-box" style={{ marginBottom: 20, borderColor: isRetired && hofCheck.allDone ? "var(--gold)" : undefined }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            <strong style={{ fontSize: 13 }}>
              {isRetired && hofCheck.allDone
                ? `🏆 ${pickLang(lang, { fr: "Hall of Fame complété — Rôle Coach réservé (bientôt disponible)", en: "Hall of Fame Complete — Coach Role Reserved (Coming Soon)", es: "Hall of Fame Completo — Rol Coach Reservado (Próximamente)", pt: "Hall of Fame Completo — Função Coach Reservada (Em Breve)", ru: "Зал славы пройден — роль Тренера зарезервирована (скоро)", de: "Hall of Fame abgeschlossen — Coach-Rolle reserviert (bald)" })}`
                : `🏆 ${pickLang(lang, { fr: "Progression Hall of Fame (Rôle Coach)", en: "Hall of Fame Progress (Coach Role)", es: "Progreso Hall of Fame (Rol Coach)", pt: "Progresso Hall of Fame (Função Coach)", ru: "Прогресс Зала славы (Роль Тренера)", de: "Hall-of-Fame-Fortschritt (Coach-Rolle)" })}`}
            </strong>
            <span className={`tag ${isRetired && hofCheck.allDone ? "tag-gold" : ""}`}>
              {hofCheck.doneCount} / {hofCheck.total}
            </span>
          </div>
          <div className="grid-auto" style={{ marginBottom: 8 }}>
            {hofCheck.objectives.map((obj) => (
              <div key={obj.id} className="row" style={{ padding: "6px 10px" }}>
                <span style={{ fontSize: 12 }}>{obj.done ? "✅" : "⏳"} {obj.label}</span>
                <span className={`tag ${obj.done ? "tag-ok" : ""}`}>{obj.current} / {obj.target}</span>
              </div>
            ))}
          </div>
          <div className="muted" style={{ fontSize: 11.5 }}>
            {isRetired && hofCheck.allDone
              ? pickLang(lang, {
                  fr: "Félicitations ! Ton profil est prêt pour le rôle principal Coach (actuellement verrouillé en pré-alpha, disponible dans une future mise à jour).",
                  en: "Congrats! Your profile qualifies for the Coach role (currently locked in pre-alpha, arriving in a future update).",
                  es: "¡Felicidades! Tu perfil califica para el rol Coach (bloqueado en pre-alfa, próximamente).",
                  pt: "Parabéns! Seu perfil qualifica para a função Coach (bloqueada em pré-alfa, em breve).",
                  ru: "Поздравляем! Профиль готов к роли Тренера (сейчас закрыта в пре-альфе, появится позже).",
                  de: "Glückwunsch! Dein Profil qualifiziert sich für die Coach-Rolle (derzeit gesperrt, bald verfügbar)."
                })
              : pickLang(lang, {
                  fr: "Termine une carrière en retraite en validant 100 % des objectifs HoF pour te préparer au rôle Coach (bientôt disponible).",
                  en: "Retire a career with 100% HoF objectives completed to qualify for the upcoming Coach role.",
                  es: "Retírate con el 100% de objetivos HoF para prepararte para el rol Coach (próximamente).",
                  pt: "Aposente-se com 100% dos objetivos HoF para se preparar para a função Coach (em breve).",
                  ru: "Заверши карьеру со 100% целей Зала славы, чтобы подготовиться к роли Тренера (скоро).",
                  de: "Beende eine Karriere mit 100% HoF-Zielen für die kommende Coach-Rolle."
                })}
          </div>
        </div>

        {/* Career Highlights Log */}
        <div style={{ marginBottom: 22 }}>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--accent)",
              marginBottom: 10
            }}
          >
            {pickLang(lang, { fr: "Moments forts de la carrière", en: "Career Highlights", es: "Momentos clave", pt: "Momentos marcantes", ru: "Главные моменты", de: "Karriere-Highlights" })}
          </div>
          {highlights.length === 0 ? (
            <div className="muted" style={{ fontSize: 13 }}>
              {pickLang(lang, { fr: "Aucun fait marquant enregistré pour cette carrière.", en: "No highlights recorded for this career.", es: "No hay momentos destacados registrados.", pt: "Nenhum destaque registrado.", ru: "Ключевых событий пока нет.", de: "Keine Highlights für diese Karriere." })}
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                maxHeight: 240,
                overflowY: "auto",
                paddingRight: 4
              }}
            >
              {highlights.map((entry, idx) => (
                <div
                  key={`${entry.date}-${idx}`}
                  className="row"
                  style={{
                    borderLeft: `3px solid ${LOG_ACCENT[entry.kind]}`,
                    padding: "8px 12px"
                  }}
                >
                  <span style={{ fontSize: 12.5, color: "var(--text)" }}>{entry.text}</span>
                  <span className="muted" style={{ fontSize: 11, fontFamily: "var(--mono)", whiteSpace: "nowrap", marginLeft: 10 }}>
                    {entry.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" className="btn btn-primary" onClick={onReplay}>
            {pickLang(lang, { fr: "Nouvelle carrière", en: "New career", es: "Nueva carrera", pt: "Nova carreira", ru: "Новая карьера", de: "Neue Karriere" })}
          </button>
        </div>
      </div>
    </div>
  );
}
