import { useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { appendSocialPosts, generateSocialPulse, getEraGoatCandidates, isPressSocialPost } from "../../engine/socialFeedEngine";
import { canRunImageRedemptionPr, runImageRedemptionPr } from "../../engine/hardcoreAndPrEngine";
import { canPublishInsiderLeak, generateInsiderLeakChoices, publishInsiderLeak } from "../../engine/coachKpiInsiderEngine";
import { appearOnPodcast, canAppearOnHltvConfirmed } from "../../engine/coachGearPodcastEngine";
import { getDeadlineDayStatus } from "../../engine/mercatoEngine";
import { clamp } from "../../engine/utils";
import type { PlayerState, SocialPost } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

const ROLE_META: Record<SocialPost["role"], { label: string; color: string }> = {
  insider: { label: "INSIDER", color: "#f59e0b" },
  journalist: { label: "PRESSE", color: "#38bdf8" },
  analyst: { label: "ANALYSTE", color: "#a78bfa" },
  fan: { label: "FAN CLUB", color: "#34d399" },
  hater: { label: "DRAMA", color: "#f87171" },
  org: { label: "OFFICIEL", color: "#facc15" }
};

type FilterId = "all" | "press" | SocialPost["category"];

export function SocialFeedTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [filter, setFilter] = useState<FilterId>("all");
  const [mercatoSubFilter, setMercatoSubFilter] = useState<"all" | "trade" | "loan" | "fa" | "watchlist">("all");
  const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const posts = state.socialFeed && state.socialFeed.length > 0 ? state.socialFeed : generateSocialPulse(state, monthKey);
  const goats = getEraGoatCandidates(state.year);

  const baseVisible =
    filter === "all"
      ? posts
      : filter === "press"
        ? posts.filter(isPressSocialPost)
        : posts.filter((p) => p.category === filter);
  const visible =
    filter !== "mercato" || mercatoSubFilter === "all"
      ? baseVisible
      : baseVisible.filter((p) => {
          const txt = p.text.toLowerCase();
          if (mercatoSubFilter === "trade") {
            return txt.includes("trade") || txt.includes("buyout") || txt.includes("sources") || txt.includes("swap") || txt.includes("mercato") || txt.includes("↔") || txt.includes("⇄") || txt.includes("roster mania");
          }
          if (mercatoSubFilter === "loan") return txt.includes("prêt") || txt.includes("loan") || txt.includes("option d'achat") || txt.includes("option refusée");
          if (mercatoSubFilter === "fa") return txt.includes("agent libre") || txt.includes("fin de contrat");
          return txt.includes("watchlist") || p.author === "Scout Alert";
        });
  const alreadyRefreshed = state.socialRefreshMonthKey === monthKey;

  const refreshFeed = () => {
    if (alreadyRefreshed) {
      notify(pickLang(lang, {
        fr: "Feed déjà actualisé ce mois-ci — reviens le mois prochain.",
        en: "Feed already refreshed this month — come back next month.",
        es: "Feed ya actualizado este mes — vuelve el próximo.",
        pt: "Feed já atualizado neste mês — volte no próximo.",
        ru: "Лента уже обновлена в этом месяце.",
        de: "Feed diesen Monat bereits aktualisiert."
      }));
      return;
    }
    const fresh = generateSocialPulse(state, `${monthKey}-${state.matchesPlayed}`);
    const merged = appendSocialPosts(posts, fresh);
    onUpdate({ ...state, socialFeed: merged, socialRefreshMonthKey: monthKey });
    notify(`𝕏 +${fresh.length} Pulse`);
  };

  const toggleLike = (id: string) => {
    const next = posts.map((p) =>
      p.id === id
        ? { ...p, liked: !p.liked, likes: p.liked ? Math.max(0, p.likes - 1) : p.likes + 1 }
        : p
    );
    onUpdate({ ...state, socialFeed: next });
  };

  const votePoll = (id: string, idx: number) => {
    const target = posts.find((p) => p.id === id);
    if (!target?.poll || target.poll.votedIdx !== undefined) return;
    const next = posts.map((p) => {
      if (p.id !== id || !p.poll) return p;
      const votes = [...p.poll.votes];
      votes[idx] = (votes[idx] ?? 0) + 1;
      return { ...p, poll: { ...p.poll, votes, votedIdx: idx } };
    });
    onUpdate({ ...state, socialFeed: next });
    notify(pickLang(lang, { fr: "Vote enregistré !", en: "Vote recorded!", es: "¡Voto registrado!", pt: "Voto registrado!", ru: "Голос учтён!", de: "Stimme gezählt!" }));
  };

  const replyPost = (id: string, tone: "humble" | "pro" | "trash") => {
    const target = posts.find((p) => p.id === id);
    if (!target || target.replied) return;
    const next = posts.map((p) => (p.id === id ? { ...p, replied: tone } : p));
    const repDelta = tone === "humble" ? 2 : tone === "pro" ? 3 : 5;
    const mentalDelta = tone === "trash" ? -2 : 1;
    const fanDelta = tone === "trash" ? 180 : 90;
    onUpdate(
      {
        ...state,
        socialFeed: next,
        fans: state.fans + fanDelta,
        stats: {
          ...state.stats,
          rep: clamp(state.stats.rep + repDelta),
          mental: clamp(state.stats.mental + mentalDelta)
        }
      },
      pickLang(lang, {
        fr: `𝕏 Réponse (${tone}) à ${target.handle} (+${fanDelta} fans, +${repDelta} Rép)`,
        en: `𝕏 Replied (${tone}) to ${target.handle} (+${fanDelta} fans, +${repDelta} Rep)`,
        es: `𝕏 Respuesta (${tone}) a ${target.handle} (+${fanDelta} fans, +${repDelta} Rep)`,
        pt: `𝕏 Resposta (${tone}) a ${target.handle} (+${fanDelta} fãs, +${repDelta} Rep)`,
        ru: `𝕏 Ответ (${tone}) ${target.handle} (+${fanDelta} фан., +${repDelta} реп.)`,
        de: `𝕏 Antwort (${tone}) an ${target.handle} (+${fanDelta} Fans, +${repDelta} Rep)`
      })
    );
    notify(`+${fanDelta} fans ✓`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0 }}>{tr(lang, "𝕏 Pulse Esport —")} {state.year}</h2>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Débats GOAT de l'ère :", en: "Era GOAT debates:", es: "Debates GOAT de la era:", pt: "Debates GOAT da era:", ru: "Споры о GOAT эпохи:", de: "GOAT-Debatten der Ära:" })} <strong>{goats.slice(0, 3).join(" • ")}</strong>
            </div>
          </div>
          <button className="btn btn-primary btn-sm" disabled={alreadyRefreshed} onClick={refreshFeed}>
            {alreadyRefreshed
              ? pickLang(lang, { fr: "✓ Actualisé ce mois", en: "✓ Refreshed this month", es: "✓ Actualizado este mes", pt: "✓ Atualizado este mês", ru: "✓ Обновлено в этом мес.", de: "✓ Diesen Monat aktualisiert" })
              : pickLang(lang, { fr: "↻ Actualiser le feed", en: "↻ Refresh feed", es: "↻ Actualizar feed", pt: "↻ Atualizar feed", ru: "↻ Обновить ленту", de: "↻ Feed aktualisieren" })}
          </button>
        </div>

        {(() => {
          const insElig = canPublishInsiderLeak(state);
          return (
            <div className="muted" style={{ fontSize: 12, marginTop: 8, marginBottom: 10, padding: "8px 10px", borderRadius: 8, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)", opacity: !insElig.ok ? 0.72 : 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                <strong>📰 {pickLang(lang, { fr: "Mode Insider / Journaliste Esport", en: "Esports Insider Mode", es: "Modo Insider", pt: "Modo Insider", ru: "Режим Инсайдера", de: "Insider-Modus" })}</strong>
                <span className="tag tag-gold">
                  {insElig.ok
                    ? `${pickLang(lang, { fr: "Crédibilité", en: "Credibility", es: "Credibilidad", pt: "Credibilidade", ru: "Доверие", de: "Glaubwürdigkeit" })}: ${state.insiderCredibility ?? 50}%`
                    : `🔒 ${tr(lang, insElig.reason ?? "")}`}
                </span>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {generateInsiderLeakChoices(state).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="btn btn-sm"
                    disabled={!insElig.ok}
                    onClick={() => {
                      const res = publishInsiderLeak(state, ch);
                      if (!res.ok) { notify(res.msg); return; }
                      onUpdate(res.next, res.msg);
                      notify(res.msg);
                    }}
                  >
                    {ch.confidence === "verified"
                      ? pickLang(lang, { fr: "✅ Leak fiable", en: "✅ Verified leak", es: "✅ Leak fiable", pt: "✅ Leak fiável", ru: "✅ Проверенный слух", de: "✅ Verifizierter Leak" })
                      : pickLang(lang, { fr: "🎲 Rumeur risquée", en: "🎲 Risky rumor", es: "🎲 Rumor arriesgado", pt: "🎲 Rumor arriscado", ru: "🎲 Рискованный слух", de: "🎲 Riskantes Gerücht" })} : {ch.targetPlayer} → {ch.targetTeam}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {(() => {
          const podElig = canAppearOnHltvConfirmed(state);
          const podDone = state.podcastMonthKey === monthKey;
          return (
            <div className="muted" style={{ fontSize: 12, marginBottom: 10, padding: "8px 10px", borderRadius: 8, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)", opacity: !podElig.ok ? 0.72 : 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                <strong>🎙️ {pickLang(lang, { fr: "Talk-Show HLTV Confirmed", en: "HLTV Confirmed Podcast", es: "Podcast HLTV Confirmed", pt: "Podcast HLTV Confirmed", ru: "Подкаст HLTV Confirmed", de: "HLTV Confirmed Podcast" })}</strong>
                <span className={`tag ${!podElig.ok ? "" : podDone ? "" : "tag-ok"}`}>
                  {!podElig.ok
                    ? `🔒 ${podElig.reason}`
                    : podDone
                      ? pickLang(lang, { fr: "✓ Passé ce mois", en: "✓ Done this month", es: "✓ Hecho este mes", pt: "✓ Feito este mês", ru: "✓ Уже был", de: "✓ Diesen Monat" })
                      : pickLang(lang, { fr: "Invitation ouverte", en: "Invited", es: "Invitado", pt: "Convidado", ru: "Приглашён", de: "Eingeladen" })}
                </span>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {(["diplomat", "analyst", "trashtalk"] as const).map((stance) => (
                  <button
                    key={stance}
                    type="button"
                    className="btn btn-sm"
                    disabled={podDone || !podElig.ok}
                    onClick={() => {
                      const res = appearOnPodcast(state, stance);
                      if (!res.ok) { notify(res.msg); return; }
                      onUpdate(res.next, res.msg);
                      notify(res.msg);
                    }}
                  >
                    {stance === "diplomat"
                      ? pickLang(lang, { fr: "🤝 Diplomate", en: "🤝 Diplomat", es: "🤝 Diplomático", pt: "🤝 Diplomata", ru: "🤝 Дипломат", de: "🤝 Diplomat" })
                      : stance === "analyst"
                        ? pickLang(lang, { fr: "📊 Analyste", en: "📊 Analyst", es: "📊 Analista", pt: "📊 Analista", ru: "📊 Аналитик", de: "📊 Analyst" })
                        : "🔥 Trash-Talk"}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {(() => {
          const dd = getDeadlineDayStatus(state);
          if (!dd.active) return null;
          return (
            <div className="schedule-box" style={{ marginBottom: 0, borderLeft: "3px solid #ef4444", background: "rgba(239,68,68,0.10)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12 }}>
              <strong>
                {pickLang(lang, {
                  fr: `⏰ DEADLINE DAY — J-${dd.daysLeft} avant le Roster Lock (${dd.majorName ?? "Major"})`,
                  en: `⏰ DEADLINE DAY — D-${dd.daysLeft} until Roster Lock (${dd.majorName ?? "Major"})`,
                  es: `⏰ DEADLINE DAY — D-${dd.daysLeft} antes del Roster Lock (${dd.majorName ?? "Major"})`,
                  pt: `⏰ DEADLINE DAY — D-${dd.daysLeft} antes do Roster Lock (${dd.majorName ?? "Major"})`,
                  ru: `⏰ ДЕДЛАЙН — Д-${dd.daysLeft} до ростер-лока (${dd.majorName ?? "Major"})`,
                  de: `⏰ DEADLINE DAY — T-${dd.daysLeft} bis Roster-Lock (${dd.majorName ?? "Major"})`
                })}
              </strong>
              <span className="tag tag-ko">LIVE</span>
            </div>
          );
        })()}
        <div
          aria-label="Filtres du feed"
          style={{
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
            alignItems: "center",
            width: "100%"
          }}
        >
          {(
            [
              ["all", pickLang(lang, { fr: "Tout", en: "All", es: "Todo", pt: "Tudo", ru: "Все", de: "Alle" })],
              ["press", pickLang(lang, { fr: "Presse", en: "Press", es: "Prensa", pt: "Imprensa", ru: "Пресса", de: "Presse" })],
              ["results", pickLang(lang, { fr: "Matchs & Classicos", en: "Matches & Derbies", es: "Partidos y Clásicos", pt: "Jogos e Clássicos", ru: "Матчи и Дерби", de: "Matches & Klassiker" })],
              ["mercato", "Mercato"],
              ["drama", "Drama & Leaks"],
              ["goat", "GOAT"]
            ] as const
          ).map(([id, label]) => {
            const count =
              id === "all"
                ? posts.length
                : id === "press"
                  ? posts.filter(isPressSocialPost).length
                  : posts.filter((p) => p.category === id).length;
            const isActive = filter === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                className={`btn btn-sm ${isActive ? "btn-primary" : ""}`}
                style={{
                  gap: 6,
                  padding: "5px 9px",
                  fontSize: 12,
                  lineHeight: 1.2,
                  maxWidth: "100%",
                  fontWeight: isActive ? 800 : 600,
                  borderWidth: isActive ? 2 : 1,
                  boxShadow: isActive ? "0 0 0 1px var(--accent)" : undefined
                }}
                onClick={() => setFilter(id)}
              >
                <span>{label}</span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minWidth: 18,
                    padding: "1px 5px",
                    borderRadius: 999,
                    fontFamily: "var(--mono)",
                    fontSize: 10.5,
                    fontWeight: 800,
                    background: isActive ? "rgba(11, 13, 18, 0.22)" : "var(--surface-3)",
                    color: isActive ? "#0b0d12" : "var(--text)"
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        {filter === "mercato" && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            {([
              ["all", pickLang(lang, { fr: "Tous", en: "All", es: "Todos", pt: "Todos", ru: "Все", de: "Alle" })],
              ["trade", pickLang(lang, { fr: "Trades", en: "Trades", es: "Trades", pt: "Trades", ru: "Трейды", de: "Trades" })],
              ["loan", pickLang(lang, { fr: "Prêts", en: "Loans", es: "Préstamos", pt: "Empréstimos", ru: "Аренда", de: "Leihen" })],
              ["fa", pickLang(lang, { fr: "Agents Libres", en: "Free Agents", es: "Agentes Libres", pt: "Agentes Livres", ru: "Свободные", de: "Free Agents" })],
              ["watchlist", pickLang(lang, { fr: "Watchlist", en: "Watchlist", es: "Watchlist", pt: "Watchlist", ru: "Список", de: "Watchlist" })]
            ] as const).map(([subId, subLabel]) => (
              <button
                key={subId}
                type="button"
                className={`btn btn-sm ${mercatoSubFilter === subId ? "btn-primary" : ""}`}
                style={{ fontSize: 11, padding: "3px 8px" }}
                onClick={() => setMercatoSubFilter(subId)}
              >
                {subLabel}
              </button>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {visible.length === 0 ? (
          <div className="card muted">{pickLang(lang, { fr: "Aucun post dans cette catégorie pour le moment.", en: "No posts in this category yet.", es: "Aún no hay posts en esta categoría.", pt: "Ainda não há posts nesta categoria.", ru: "В этой категории пока нет постов.", de: "Noch keine Beiträge in dieser Kategorie." })}</div>
        ) : (
          visible.map((p) => {
            const meta = ROLE_META[p.role];
            const totalVotes = p.poll ? p.poll.votes.reduce((a, b) => a + b, 0) : 0;
            return (
              <div key={p.id} className="card" style={{ padding: "12px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <strong style={{ color: "var(--text)" }}>{p.author}</strong>
                    {p.verified && <span style={{ color: "#38bdf8", fontSize: 12 }} title={pickLang(lang, { fr: "Compte vérifié", en: "Verified account", es: "Cuenta verificada", pt: "Conta verificada", ru: "Подтверждённый аккаунт", de: "Verifiziertes Konto" })}>✔</span>}
                    <span className="muted" style={{ fontSize: 11.5 }}>{p.handle}</span>
                    <span className="tag" style={{ fontSize: 9.5, borderColor: meta.color, color: meta.color }}>{meta.label}</span>
                  </div>
                  <span className="muted" style={{ fontSize: 11, fontFamily: "var(--mono)" }}>{p.date}</span>
                </div>

                <div style={{ fontSize: 13.5, lineHeight: 1.45, marginBottom: 8 }}>{p.text}</div>

                {p.poll && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
                    {p.poll.options.map((opt, idx) => {
                      const votes = p.poll!.votes[idx] ?? 0;
                      const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                      const voted = p.poll!.votedIdx !== undefined;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`btn btn-sm ${p.poll!.votedIdx === idx ? "btn-primary" : ""}`}
                          disabled={voted}
                          onClick={() => votePoll(p.id, idx)}
                          style={{ justifyContent: "space-between" }}
                        >
                          <span>{opt}</span>
                          {voted && <span style={{ fontFamily: "var(--mono)" }}>{pct}%</span>}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <button type="button" className={`btn btn-sm ${p.liked ? "btn-primary" : ""}`} onClick={() => toggleLike(p.id)}>
                      {p.liked ? "♥" : "♡"} {p.likes}
                    </button>
                    <span className="muted" style={{ fontSize: 11.5, fontFamily: "var(--mono)" }}>↻ {p.retweets}</span>
                  </div>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {p.replied ? (
                      <span className="tag tag-ok">{pickLang(lang, { fr: `Répondu (${p.replied})`, en: `Replied (${p.replied})`, es: `Respondido (${p.replied})`, pt: `Respondido (${p.replied})`, ru: `Ответ (${p.replied})`, de: `Antwort (${p.replied})` })}</span>
                    ) : (
                      <>
                        <button type="button" className="btn btn-sm" onClick={() => replyPost(p.id, "humble")}>Humble</button>
                        <button type="button" className="btn btn-sm" onClick={() => replyPost(p.id, "pro")}>Pro</button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => replyPost(p.id, "trash")}>Trash-talk</button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Rédemption d'Image & Conférence de Presse */}
      {(() => {
        const prElig = canRunImageRedemptionPr(state, "press_conf", lang);
        const chElig = canRunImageRedemptionPr(state, "charity_stream", lang);
        return (
          <div className="schedule-box" style={{ marginTop: 12, marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <strong>🎤 {pickLang(lang, { fr: "Conférence de Presse & Rédemption RP", en: "Press Conference & Image PR", es: "Rueda de Prensa", pt: "Coletiva de Imprensa", ru: "Пресс-конференция", de: "Pressekonferenz & PR" })}</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  {!prElig.ok && !chElig.ok
                    ? `🔒 ${prElig.reason}`
                    : pickLang(lang, {
                        fr: "Répare ta réputation, calme les hackusations et gagne des fans (1×/mois).",
                        en: "Repair reputation, cool hackusations and gain fans (1×/month).",
                        es: "Repara tu reputación y gana fans (1×/mes).",
                        pt: "Recupere sua reputação e ganhe fãs (1×/mês).",
                        ru: "Улучши репутацию и снизь подозрения (1×/мес).",
                        de: "Repariere deinen Ruf und gewinne Fans (1×/Monat)."
                      })}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={!prElig.ok}
                  title={!prElig.ok ? prElig.reason : undefined}
                  onClick={() => {
                    const res = runImageRedemptionPr(state, "press_conf", lang);
                    if (!res.ok) { notify(res.reason ?? pickLang(lang, { fr: "Impossible", en: "Unavailable", es: "No disponible", pt: "Indisponível", ru: "Недоступно", de: "Nicht verfügbar" })); return; }
                    const msg = pickLang(lang, {
                      fr: "🎤 Conférence de presse réussie (+3 Rép, -4% Suspicion, +200 Fans) !",
                      en: "🎤 Press conference completed (+3 Rep, -4% Suspicion, +200 Fans)!",
                      es: "🎤 Rueda de prensa completada (+3 Rep, -4% Sospecha, +200 Fans).",
                      pt: "🎤 Coletiva concluída (+3 Rep, -4% Suspeita, +200 Fans).",
                      ru: "🎤 Пресс-конференция завершена (+3 Реп, -4% Подозр., +200 Фан.).",
                      de: "🎤 Pressekonferenz abgeschlossen (+3 Rep, -4% Verdacht, +200 Fans)."
                    });
                    onUpdate(res.next, msg);
                    notify(msg);
                  }}
                >
                  {!prElig.ok ? "🔒 " : "🎤 "}{pickLang(lang, { fr: "Conférence (250 $, -1 AP)", en: "Press Conf ($250, -1 AP)", es: "Prensa ($250, -1 AP)", pt: "Coletiva ($250, -1 AP)", ru: "Пресса ($250, -1 AP)", de: "PK ($250, -1 AP)" })}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${chElig.ok ? "btn-primary" : ""}`}
                  disabled={!chElig.ok}
                  title={!chElig.ok ? chElig.reason : undefined}
                  onClick={() => {
                    const res = runImageRedemptionPr(state, "charity_stream", lang);
                    if (!res.ok) { notify(res.reason ?? pickLang(lang, { fr: "Impossible", en: "Unavailable", es: "No disponible", pt: "Indisponível", ru: "Недоступно", de: "Nicht verfügbar" })); return; }
                    const msg = pickLang(lang, {
                      fr: "💚 Stream Caritatif (+5 Rép, -8% Suspicion, +450 Fans) !",
                      en: "💚 Charity Stream completed (+5 Rep, -8% Suspicion, +450 Fans)!",
                      es: "💚 Stream Benéfico completado (+5 Rep, -8% Sospecha, +450 Fans).",
                      pt: "💚 Live Beneficente concluída (+5 Rep, -8% Suspeita, +450 Fans).",
                      ru: "💚 Благотворительный стрим (+5 Реп, -8% Подозр., +450 Фан.).",
                      de: "💚 Charity-Stream abgeschlossen (+5 Rep, -8% Verdacht, +450 Fans)."
                    });
                    onUpdate(res.next, msg);
                    notify(msg);
                  }}
                >
                  {!chElig.ok ? "🔒 " : "💚 "}{pickLang(lang, { fr: "Stream Caritatif (500 $, -1 AP)", en: "Charity Stream ($500, -1 AP)", es: "Stream Benéfico ($500, -1 AP)", pt: "Live Beneficente ($500, -1 AP)", ru: "Благотворит. ($500, -1 AP)", de: "Charity-Stream ($500, -1 AP)" })}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
