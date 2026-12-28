import { useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS, STREAMERS } from "../../data/gameData";
import {
  calcAffinityGain,
  calcDuoSynergyBonus,
  canInteractWithPro,
  getMonthKey,
  getProUnlockHint
} from "../../engine/socialEngine";
import { setSuperDuoPartner } from "../../engine/tacticsAndMediaEngine";
import { canTrainWithMentor, MENTOR_DEFS, trainWithMentor } from "../../engine/mentorsAndCraftEngine";
import { runProVideoCollab } from "../../engine/captainAndTryoutEngine";
import { activateDuoCareerPact, requestDuoPackTransfer } from "../../engine/mercatoEngine";
import { ProPortrait } from "../ProPortrait";
import { resolvePlayerEraState } from "../../data/teamHistory";
import { clamp, formatMoney, getMarketValueByStars, getPlayerStars, splitStars } from "../../engine/utils";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

export function RelationsTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [sub, setSub] = useState<"friends" | "pros" | "influencers">("pros");
  const [duoTargetTeam, setDuoTargetTeam] = useState("");
  const eraT1T2Teams = getEraTeams(state.year).filter((t) => t.tier <= 2);
  const selectedDuoTeam = duoTargetTeam || eraT1T2Teams[0]?.name || "";
  const affinities = state.affinities ?? {};
  const metPros = state.metPros ?? {};
  const friendPool = state.friendPool ?? [];
  const monthKey = getMonthKey(state.year, state.month);
  const duoBonus = calcDuoSynergyBonus(state);

  const interactPro = (proId: string, proName: string, kind: "duo" | "clash") => {
    const check = canInteractWithPro(state, proId);
    if (!check.allowed) {
      if (check.reason === "locked") notify(pickLang(lang, { fr: `${proName} n'a pas encore été rencontré en match/tournoi.`, en: `You haven't met ${proName} in a match/tournament yet.`, es: `Aún no te has encontrado con ${proName}.`, pt: `Você ainda não enfrentou ${proName}.`, ru: `Ты ещё не встречал ${proName} в матче.`, de: `Du bist ${proName} noch nicht im Match begegnet.` }));
      else if (check.reason === "cooldown") notify(pickLang(lang, { fr: `Cooldown actif : 1 interaction par mois avec ${proName}.`, en: `Cooldown active: 1 interaction/mo with ${proName}.`, es: `Cooldown activo: 1 interacción/mes con ${proName}.`, pt: `Cooldown ativo: 1 interação/mês com ${proName}.`, ru: `Кулдаун: 1 контакт/мес с ${proName}.`, de: `Cooldown: 1 Interaktion/Mon. mit ${proName}.` }));
      else if (check.reason === "no_ap") notify(pickLang(lang, { fr: "AP insuffisant (-1 AP requis) !", en: "Not enough AP (1 AP required)!", es: "¡AP insuficiente (1 AP)!", pt: "AP insuficiente (1 AP)!", ru: "Нет AP (1 AP)!", de: "Zu wenig AP (1 AP)!" }));
      else notify(pickLang(lang, { fr: "Énergie insuffisante (-8 ⚡) !", en: "Not enough energy (-8 ⚡)!", es: "¡Energía insuficiente (-8 ⚡)!", pt: "Energia insuficiente (-8 ⚡)!", ru: "Мало энергии (-8 ⚡)!", de: "Zu wenig Energie (-8 ⚡)!" }));
      return;
    }

    const currentAff = affinities[proId] ?? 0;
    const gain = kind === "duo" ? calcAffinityGain(currentAff) : -10;
    const nextAffinities = { ...affinities, [proId]: clamp(currentAff + gain, -100, 100) };
    const prevMet = metPros[proId]!;
    const nextMetPros = {
      ...metPros,
      [proId]: { ...prevMet, lastActionMonthKey: monthKey }
    };

    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
        affinities: nextAffinities,
        metPros: nextMetPros,
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - 8),
          aim: clamp(state.stats.aim + (kind === "duo" ? 1 : 0)),
          mental: clamp(state.stats.mental + (kind === "duo" ? 3 : 0)),
          rep: clamp(state.stats.rep + (kind === "clash" ? 5 : 0)),
          form: clamp(state.stats.form + (kind === "clash" ? 4 : 0))
        }
      },
      kind === "duo"
        ? pickLang(lang, { fr: `🤝 Duo avec ${proName} (+${gain} affinité, -1 AP, -8 ⚡)`, en: `🤝 Duo with ${proName} (+${gain} affinity, -1 AP, -8 ⚡)`, es: `🤝 Dúo con ${proName} (+${gain} afinidad, -1 AP, -8 ⚡)`, pt: `🤝 Duo com ${proName} (+${gain} afinidade, -1 AP, -8 ⚡)`, ru: `🤝 Дуо с ${proName} (+${gain} доверия, -1 AP, -8 ⚡)`, de: `🤝 Duo mit ${proName} (+${gain} Bindung, -1 AP, -8 ⚡)` })
        : pickLang(lang, { fr: `🔥 Clash X avec ${proName} (+5 Rep, +4 Forme, -10 affinité)`, en: `🔥 X Clash with ${proName} (+5 Rep, +4 Form, -10 affinity)`, es: `🔥 Choque X con ${proName} (+5 Rep, +4 Forma, -10 afinidad)`, pt: `🔥 Treta X com ${proName} (+5 Rep, +4 Forma, -10 afinidade)`, ru: `🔥 Конфликт X с ${proName} (+5 реп., +4 форма, -10 доверия)`, de: `🔥 X-Clash mit ${proName} (+5 Rep, +4 Form, -10 Bindung)` })
    );
    notify(kind === "duo"
      ? pickLang(lang, { fr: `Duo avec ${proName} (+${gain} affinité) !`, en: `Duo with ${proName} (+${gain} affinity)!`, es: `¡Dúo con ${proName} (+${gain})!`, pt: `Duo com ${proName} (+${gain})!`, ru: `Дуо с ${proName} (+${gain})!`, de: `Duo mit ${proName} (+${gain})!` })
      : pickLang(lang, { fr: `Clash X viral avec ${proName} !`, en: `Viral X clash with ${proName}!`, es: `¡Choque X viral con ${proName}!`, pt: `Treta X viral com ${proName}!`, ru: `Вирусный конфликт X с ${proName}!`, de: `Viraler X-Clash mit ${proName}!` }));
  };

  const handleAddFriend = (id: string) => {
    const nextPool = friendPool.map((f) => (f.id === id ? { ...f, added: true } : f));
    const target = friendPool.find((f) => f.id === id);
    const pName = target?.name ?? "Player";
    onUpdate({ ...state, friendPool: nextPool }, pickLang(lang, { fr: `👋 ${pName} ajouté à ta liste d'amis.`, en: `👋 ${pName} added to friends.`, es: `👋 ${pName} añadido a amigos.`, pt: `👋 ${pName} adicionado aos amigos.`, ru: `👋 ${pName} добавлен в друзья.`, de: `👋 ${pName} als Freund hinzugefügt.` }));
    notify(pickLang(lang, { fr: `${pName} ajouté en ami !`, en: `${pName} added!`, es: `¡${pName} añadido!`, pt: `${pName} adicionado!`, ru: `${pName} добавлен!`, de: `${pName} hinzugefügt!` }));
  };

  const handleFriendDuo = (id: string) => {
    const target = friendPool.find((f) => f.id === id);
    if (!target || !target.added) return;
    if (target.lastActionMonthKey === monthKey) {
      notify(pickLang(lang, { fr: `Cooldown actif : 1 duo par mois avec ${target.name}.`, en: `Cooldown: 1 duo/mo with ${target.name}.`, es: `Cooldown: 1 dúo/mes con ${target.name}.`, pt: `Cooldown: 1 duo/mês com ${target.name}.`, ru: `Кулдаун: 1 дуо/мес с ${target.name}.`, de: `Cooldown: 1 Duo/Mon. mit ${target.name}.` }));
      return;
    }
    if (state.ap < 1) { notify(pickLang(lang, { fr: "AP insuffisant (-1 AP requis) !", en: "Not enough AP (1 AP required)!", es: "¡AP insuficiente (1 AP)!", pt: "AP insuficiente (1 AP)!", ru: "Нет AP (1 AP)!", de: "Zu wenig AP (1 AP)!" })); return; }
    if (state.stats.energy < 8) { notify(pickLang(lang, { fr: "Énergie insuffisante (-8 ⚡) !", en: "Not enough energy (-8 ⚡)!", es: "¡Energía insuficiente (-8 ⚡)!", pt: "Energia insuficiente (-8 ⚡)!", ru: "Мало энергии (-8 ⚡)!", de: "Zu wenig Energie (-8 ⚡)!" })); return; }
    const gain = calcAffinityGain(target.affinity);
    const nextPool = friendPool.map((f) =>
      f.id === id
        ? { ...f, affinity: clamp(f.affinity + gain, 0, 100), lastActionMonthKey: monthKey }
        : f
    );
    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
        friendPool: nextPool,
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - 8),
          mental: clamp(state.stats.mental + 2)
        }
      },
      pickLang(lang, { fr: `🤝 Duo FACEIT/ESEA avec ${target.name} (+${gain} affinité).`, en: `🤝 FACEIT/ESEA duo with ${target.name} (+${gain} affinity).`, es: `🤝 Dúo FACEIT/ESEA con ${target.name} (+${gain}).`, pt: `🤝 Duo FACEIT/ESEA com ${target.name} (+${gain}).`, ru: `🤝 Дуо FACEIT/ESEA с ${target.name} (+${gain}).`, de: `🤝 FACEIT/ESEA-Duo mit ${target.name} (+${gain}).` })
    );
    notify(`Duo ${target.name} (+${gain}) ✓`);
  };

  const replyRival = (id: string, tone: "humble" | "trash" | "ignore") => {
    const nextDMs = state.rivalDMs.map((d) => (d.id === id ? { ...d, resolved: true } : d));
    const fx = tone === "humble" ? { mental: 4, rep: 3, tilt: -10 } : tone === "trash" ? { rep: 8, tilt: 12 } : { form: 2, tilt: 0 };
    onUpdate({
      ...state,
      rivalDMs: nextDMs,
      tiltLevel: clamp(state.tiltLevel + (fx.tilt ?? 0)),
      stats: {
        ...state.stats,
        mental: clamp(state.stats.mental + (fx.mental ?? 0)),
        rep: clamp(state.stats.rep + (fx.rep ?? 0)),
        form: clamp(state.stats.form + (fx.form ?? 0))
      }
    }, pickLang(lang, { fr: `💬 Réponse au rival (${tone})`, en: `💬 Replied to rival (${tone})`, es: `💬 Respuesta al rival (${tone})`, pt: `💬 Resposta ao rival (${tone})`, ru: `💬 Ответ сопернику (${tone})`, de: `💬 Antwort an Rivalen (${tone})` }));
    notify(`${tone} ✓`);
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>{tr(lang, "Relations & DMs")}</h2>
          <div className="muted" style={{ fontSize: 11.5 }}>
            {pickLang(lang, { fr: "1 interaction/mois • -1 AP / -8 ⚡ • Synergie Duo :", en: "1 interaction/mo • -1 AP / -8 ⚡ • Duo Synergy:", es: "1 interacción/mes • -1 AP / -8 ⚡ • Sinergia Dúo:", pt: "1 interação/mês • -1 AP / -8 ⚡ • Sinergia Duo:", ru: "1 контакт/мес • -1 AP / -8 ⚡ • Синергия Дуо:", de: "1 Interaktion/Mon. • -1 AP / -8 ⚡ • Duo-Synergie:" })}{" "}
            <strong style={{ color: duoBonus > 0 ? "var(--green)" : "var(--muted)" }}>
              {duoBonus > 0 ? `+${duoBonus}% winrate` : "0% (70+)"}
            </strong>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button className={`btn btn-sm ${sub === "friends" ? "btn-primary" : ""}`} onClick={() => setSub("friends")}>
            👥 {pickLang(lang, { fr: "Amis", en: "Friends", es: "Amigos", pt: "Amigos", ru: "Друзья", de: "Freunde" })} ({friendPool.filter((f) => f.added).length + (metPros.duo_fr ? 1 : 0)})
          </button>
          <button className={`btn btn-sm ${sub === "pros" ? "btn-primary" : ""}`} onClick={() => setSub("pros")}>
            🏆 {pickLang(lang, { fr: "Pros & Légendes", en: "Pros & Legends", es: "Pros & Leyendas", pt: "Pros & Lendas", ru: "Про и Легенды", de: "Pros & Legenden" })}
          </button>
          <button className={`btn btn-sm ${sub === "influencers" ? "btn-primary" : ""}`} onClick={() => setSub("influencers")}>
            🎬 {pickLang(lang, { fr: "Influenceurs", en: "Creators", es: "Creadores", pt: "Criadores", ru: "Стримеры", de: "Creator" })}
          </button>
        </div>
      </div>

      {state.duoPartnerId && (
        <div className="schedule-box" style={{ marginBottom: 12, padding: "8px 10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <strong style={{ fontSize: 12.5 }}>🤝 {pickLang(lang, { fr: "Pacte de Carrière Duo", en: "Duo Career Pact", es: "Pacto de Carrera Dúo", pt: "Pacto de Carreira Duo", ru: "Дуо-пакт карьеры", de: "Duo-Karrierepakt" })}</strong>
            {!state.duoPactActive ? (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  const res = activateDuoCareerPact(state, lang);
                  if (!res.ok) { notify(res.msg); return; }
                  onUpdate(res.next, res.msg);
                  notify(res.msg);
                }}
              >
                {pickLang(lang, { fr: "Signer Pacte Duo (+3% MatchRoom)", en: "Sign Duo Pact (+3% MatchRoom)", es: "Firmar Pacto Dúo (+3% MatchRoom)", pt: "Assinar Pacto Duo (+3% MatchRoom)", ru: "Подписать Дуо-пакт (+3% MatchRoom)", de: "Duo-Pakt schließen (+3% MatchRoom)" })}
              </button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <span className="tag tag-ok">{pickLang(lang, { fr: "✅ Pacte Actif (+3%)", en: "✅ Pact Active (+3%)", es: "✅ Pacto Activo (+3%)", pt: "✅ Pacto Ativo (+3%)", ru: "✅ Пакт активен (+3%)", de: "✅ Pakt aktiv (+3%)" })}</span>
                <select
                  className="select"
                  value={selectedDuoTeam}
                  onChange={(e) => setDuoTargetTeam(e.target.value)}
                  aria-label={pickLang(lang, { fr: "Équipe cible transfert groupé", en: "Target team for bundle transfer", es: "Equipo destino traspaso dúo", pt: "Time alvo transferência em dupla", ru: "Клуб для двойного трансфера", de: "Zielteam für Duo-Transfer" })}
                >
                  {eraT1T2Teams.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} (T{t.tier})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={!selectedDuoTeam}
                  onClick={() => {
                    const res = requestDuoPackTransfer(state, selectedDuoTeam, lang);
                    if (!res.ok) { notify(res.msg); return; }
                    onUpdate(res.next, res.msg);
                    notify(res.msg);
                  }}
                >
                  📩 {pickLang(lang, { fr: "Transfert Groupé", en: "Bundle Transfer", es: "Traspaso Dúo", pt: "Transferência Duo", ru: "Двойной трансфер", de: "Duo-Transfer" })}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {state.rivalDMs.filter((d) => !d.resolved).length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <strong style={{ color: "var(--red)" }}>🔥 {pickLang(lang, { fr: "DMs de Rivalité", en: "Rivalry DMs", es: "DMs de Rivalidad", pt: "DMs de Rivalidade", ru: "Сообщения соперников", de: "Rivalitäts-DMs" })}</strong>
          {state.rivalDMs.filter((d) => !d.resolved).map((d) => (
            <div key={d.id} className="schedule-box" style={{ borderLeftColor: "var(--red)", marginTop: 6 }}>
              <strong>
                {d.name} ({d.teamName}){" "}
                {(() => {
                  const sp = splitStars(d.stars);
                  return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                })()}
              </strong>
              <div className="muted" style={{ margin: "4px 0 8px" }}>« {d.text} »</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button className="btn btn-sm" onClick={() => replyRival(d.id, "humble")}>Humble (+Mental, -Tilt)</button>
                <button className="btn btn-danger btn-sm" onClick={() => replyRival(d.id, "trash")}>Trash talk (+8 Rep, +Tilt)</button>
                <button className="btn btn-sm" onClick={() => replyRival(d.id, "ignore")}>{pickLang(lang, { fr: "Ignorer", en: "Ignore", es: "Ignorar", pt: "Ignorar", ru: "Игнор", de: "Ignorieren" })} (+2 {pickLang(lang, { fr: "Forme", en: "Form", es: "Forma", pt: "Forma", ru: "Форма", de: "Form" })})</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {sub === "pros" && (
        <div className="grid-auto">
          {PRO_PLAYERS.filter((p) => isRealHltvPro(p) && state.year >= p.eraStart && state.year <= p.eraEnd).map((p) => {
            const ps = getPlayerStars(p.baseRating, false);
            const eraState = resolvePlayerEraState(p.name, p.team, state.year, (state.startYear ?? state.year) < 2027);
            const met = metPros[p.id];
            const isLocked = !met;
            const onCooldown = met?.lastActionMonthKey === monthKey;
            const disabled = isLocked || onCooldown || state.ap < 1 || state.stats.energy < 8;
            return (
              <div key={p.id} className="schedule-box" style={{ marginBottom: 0, opacity: isLocked ? 0.65 : 1 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ filter: isLocked ? "grayscale(1) brightness(0.45)" : undefined }}>
                    <ProPortrait name={p.name} flag={p.flag} rating={p.baseRating} size={46} teamName={eraState.displayTeam} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                      <strong>{isLocked ? "🔒 " : ""}{p.flag} {p.name}</strong>
                      <span className="tag" style={{ letterSpacing: 1 }} aria-label={`${ps}/5`}>
                        <span style={{ color: "var(--gold)" }}>{"★".repeat(Math.max(1, Math.min(5, Math.round(ps))))}</span>
                        <span style={{ color: "rgba(148,163,184,0.52)" }}>{"☆".repeat(5 - Math.max(1, Math.min(5, Math.round(ps))))}</span>
                      </span>
                    </div>
                    {isLocked ? (
                      <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>
                        {pickLang(lang, { fr: "Non rencontré — ", en: "Not met yet — ", es: "No conocido — ", pt: "Não conhecido — ", ru: "Не знакомы — ", de: "Noch nicht getroffen — " })}
                        {tr(lang, getProUnlockHint(p))}
                      </div>
                    ) : (
                      <>
                        <div className="muted" style={{ fontSize: 11.5 }}>
                          {eraState.displayTeam} • {p.role} • {formatMoney(getMarketValueByStars(ps), lang)} • {pickLang(lang, { fr: "Affinité", en: "Affinity", es: "Afinidad", pt: "Afinidade", ru: "Симпатия", de: "Bindung" })} : <strong>{affinities[p.id] ?? 0}</strong>
                        </div>
                        <div className="muted" style={{ fontSize: 10.5 }}>
                          {pickLang(lang, { fr: "Rencontré via", en: "Met via", es: "Conocido en", pt: "Conhecido em", ru: "Знакомство:", de: "Getroffen via" })} {met.source.toUpperCase()} ({met.metAt})
                        </div>
                      </>
                    )}
                    <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                      {isLocked ? (
                        <span className="tag">🔒 {pickLang(lang, { fr: "Verrouillé", en: "Locked", es: "Bloqueado", pt: "Bloqueado", ru: "Закрыто", de: "Gesperrt" })}</span>
                      ) : (
                        <>
                          {onCooldown ? (
                            <span className="tag tag-gold">⏳ {pickLang(lang, { fr: "Cooldown (mois)", en: "Cooldown (mo)", es: "Espera (mes)", pt: "Espera (mês)", ru: "Кулдаун (мес.)", de: "Abklingzeit (M)" })}</span>
                          ) : (
                            <>
                              <button className="btn btn-sm" disabled={disabled} onClick={() => interactPro(p.id, p.name, "duo")}>
                                🤝 Duo (-1 AP)
                              </button>
                              <button className="btn btn-danger btn-sm" disabled={disabled} onClick={() => interactPro(p.id, p.name, "clash")}>
                                🔥 Clash X (-1 AP)
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={(affinities[p.id] ?? 0) < 25 || onCooldown || state.ap < 1}
                            title={pickLang(lang, { fr: "25+ affinité requise • 1x/mois • -1 AP", en: "25+ affinity required • 1×/mo • -1 AP", es: "25+ afinidad • 1×/mes • -1 AP", pt: "25+ afinidade • 1×/mês • -1 AP", ru: "Нужно 25+ симпатии • 1×/мес. • -1 AP", de: "25+ Bindung nötig • 1×/M • -1 AP" })}
                            onClick={() => {
                              const res = runProVideoCollab(state, p.id, p.name, lang);
                              if (!res.ok) { notify(res.msg); return; }
                              onUpdate(res.next, res.msg);
                              notify(res.msg);
                            }}
                          >
                            🎬 Collab
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {sub === "friends" && (() => {
        const nexoDef = PRO_PLAYERS.find((p) => p.id === "duo_fr");
        const nexoMet = metPros.duo_fr;
        const nexoCooldown = nexoMet?.lastActionMonthKey === monthKey;
        const nexoStars = nexoDef ? getPlayerStars(nexoDef.baseRating, false) : 2;
        if (!nexoMet && friendPool.length === 0) {
          return (
            <div className="muted">
              {pickLang(lang, {
                fr: "Aucun joueur rencontré pour le moment. Joue des matchs FACEIT ou ESEA pour croiser des joueurs à ton Elo et les ajouter en ami !",
                en: "No players met yet. Play FACEIT or ESEA matches to meet players at your Elo and add them as friends!",
                es: "Aún no conoces jugadores. ¡Juega FACEIT o ESEA para conocer gente de tu Elo!",
                pt: "Nenhum jogador encontrado ainda. Jogue FACEIT ou ESEA para fazer amigos!",
                ru: "Пока нет знакомых игроков. Играй FACEIT или ESEA, чтобы добавить друзей!",
                de: "Noch keine Spieler getroffen. Spiele FACEIT oder ESEA, um Freunde zu finden!"
              })}
            </div>
          );
        }
        return (
          <div className="grid-auto">
            {nexoDef && nexoMet && (
              <div key={nexoDef.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <ProPortrait name={nexoDef.name} flag={nexoDef.flag} rating={nexoDef.baseRating} size={46} teamName={nexoDef.team} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                      <strong>{nexoDef.flag} {nexoDef.name}</strong>
                      <span className="tag" style={{ letterSpacing: 1 }} aria-label={`${nexoStars}/5`}>
                        <span style={{ color: "var(--gold)" }}>{"★".repeat(nexoStars)}</span>
                        <span style={{ color: "rgba(148,163,184,0.52)" }}>{"☆".repeat(5 - nexoStars)}</span>
                      </span>
                    </div>
                    <div className="muted" style={{ fontSize: 11.5 }}>
                      {pickLang(lang, { fr: "Ami Faceit", en: "Faceit Friend", es: "Amigo Faceit", pt: "Amigo Faceit", ru: "Друг Faceit", de: "Faceit-Freund" })} • {nexoDef.role} • {pickLang(lang, { fr: "Affinité", en: "Affinity", es: "Afinidad", pt: "Afinidade", ru: "Симпатия", de: "Bindung" })} : <strong>{affinities[nexoDef.id] ?? 0}</strong>
                    </div>
                    <div className="muted" style={{ fontSize: 10.5 }}>
                      {nexoMet.source.toUpperCase()} ({nexoMet.metAt})
                    </div>
                    <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                      {nexoCooldown ? (
                        <span className="tag tag-gold">⏳ {pickLang(lang, { fr: "Cooldown", en: "Cooldown", es: "Espera", pt: "Espera", ru: "Кулдаун", de: "Abklingzeit" })}</span>
                      ) : (
                        <>
                          <button className="btn btn-sm" disabled={state.ap < 1 || state.stats.energy < 8} onClick={() => interactPro(nexoDef.id, nexoDef.name, "duo")}>
                            🤝 Duo (-1 AP)
                          </button>
                          <button className="btn btn-danger btn-sm" disabled={state.ap < 1 || state.stats.energy < 8} onClick={() => interactPro(nexoDef.id, nexoDef.name, "clash")}>
                            🔥 Clash X (-1 AP)
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={(affinities[nexoDef.id] ?? 0) < 25 || nexoCooldown || state.ap < 1}
                        onClick={() => {
                          const res = runProVideoCollab(state, nexoDef.id, nexoDef.name, lang);
                          if (!res.ok) { notify(res.msg); return; }
                          onUpdate(res.next, res.msg);
                          notify(res.msg);
                        }}
                      >
                        🎬 Collab
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {friendPool.map((f) => {
              const onCooldown = f.lastActionMonthKey === monthKey;
              return (
                <div key={f.id} className="schedule-box" style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <strong>{f.flag} {f.name}</strong>
                    <span className="tag">{f.source.toUpperCase()} • {f.elo} Elo</span>
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, marginTop: 3 }}>
                    {f.role} • {pickLang(lang, { fr: "Affinité", en: "Affinity", es: "Afinidad", pt: "Afinidade", ru: "Симпатия", de: "Bindung" })}: <strong>{f.affinity}</strong>/100
                  </div>
                  <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {!f.added ? (
                      <button className="btn btn-primary btn-sm" onClick={() => handleAddFriend(f.id)}>
                        + {pickLang(lang, { fr: "Ajouter en ami", en: "Add friend", es: "Añadir amigo", pt: "Adicionar amigo", ru: "Добавить в друзья", de: "Freund hinzufügen" })}
                      </button>
                    ) : onCooldown ? (
                      <span className="tag tag-gold">⏳ {pickLang(lang, { fr: "Cooldown (mois)", en: "Cooldown (mo)", es: "Espera (mes)", pt: "Espera (mês)", ru: "Кулдаун (мес.)", de: "Abklingzeit (M)" })}</span>
                    ) : (
                      <>
                        <button
                          className="btn btn-sm"
                          disabled={state.ap < 1 || state.stats.energy < 8}
                          onClick={() => handleFriendDuo(f.id)}
                        >
                          🤝 Duo (-1 AP, -8 ⚡)
                        </button>
                        {f.affinity >= 70 && (
                          <button
                            className={`btn btn-sm ${state.duoPartnerId === f.id ? "btn-primary" : ""}`}
                            onClick={() => {
                              const res = setSuperDuoPartner(state, f.id);
                              if (!res.ok) { notify(res.reason ?? "Error"); return; }
                              onUpdate(res.next, pickLang(lang, { fr: `⚡ Super-Duo formé avec ${f.name} (+Rating en match) !`, en: `⚡ Super-Duo formed with ${f.name} (+Rating in match)!`, es: `⚡ ¡Súper-Dúo con ${f.name} (+Rating)!`, pt: `⚡ Super-Duo com ${f.name} (+Rating)!`, ru: `⚡ Супер-дуо с ${f.name} (+Rating)!`, de: `⚡ Super-Duo mit ${f.name} (+Rating)!` }));
                            }}
                          >
                            {state.duoPartnerId === f.id ? "★ Super-Duo" : "⚡ Super-Duo"}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {sub === "influencers" && (
        <div className="grid-auto">
          {STREAMERS.map((s) => (
            <div key={s.id} className="schedule-box pm" style={{ marginBottom: 0 }}>
              <strong>{s.name} ({s.region})</strong>
              <div className="muted">{tr(lang, s.desc)}</div>
            </div>
          ))}
        </div>
      )}

      {/* Mentors & Légendes 1-on-1 */}
      {(() => {
        const mentorElig = canTrainWithMentor(state, lang);
        return (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <strong>🎓 {pickLang(lang, { fr: "Mentors & Légendes 1-on-1", en: "1-on-1 Mentors & Legends", es: "Mentores y Leyendas 1-on-1", pt: "Mentores e Lendas 1-on-1", ru: "Наставники 1-на-1", de: "1-on-1 Mentoren & Legenden" })}</strong>
              {!mentorElig.ok && <span className="tag">🔒 {tr(lang, mentorElig.reason)}</span>}
            </div>
            <div className="grid-auto">
              {MENTOR_DEFS.filter((m) => state.year >= m.minYear).map((m) => {
                const unlocked = (state.mentorPerks ?? []).includes(m.id);
                return (
                  <div key={m.id} className="schedule-box" style={{ marginBottom: 0, opacity: !unlocked && !mentorElig.ok ? 0.68 : 1 }}>
                    <strong>{m.flag} {m.name} — {m.perkName}</strong>
                    <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>+{m.statGain} {m.statKey}</div>
                    <button
                      className="btn btn-sm"
                      disabled={unlocked || !mentorElig.ok || state.ap < 1 || state.money < m.cost}
                      title={!mentorElig.ok ? tr(lang, mentorElig.reason) : undefined}
                      onClick={() => {
                        const res = trainWithMentor(state, m.id, lang);
                        if (!res.ok) { notify(res.reason ?? "Error"); return; }
                        onUpdate(res.next, pickLang(lang, {
                          fr: `🎓 Session 1-on-1 avec ${m.name} (+${m.statGain} ${m.statKey}) !`,
                          en: `🎓 1-on-1 session with ${m.name} (+${m.statGain} ${m.statKey})!`,
                          es: `🎓 Sesión 1-on-1 con ${m.name} (+${m.statGain} ${m.statKey})!`,
                          pt: `🎓 Sessão 1-on-1 com ${m.name} (+${m.statGain} ${m.statKey})!`,
                          ru: `🎓 Сессия 1-на-1 с ${m.name} (+${m.statGain} ${m.statKey})!`,
                          de: `🎓 1-on-1-Session mit ${m.name} (+${m.statGain} ${m.statKey})!`
                        }));
                        notify(pickLang(lang, { fr: `Perk ${m.perkName} débloqué !`, en: `Perk ${m.perkName} unlocked!`, es: `¡Perk ${m.perkName} desbloqueado!`, pt: `Perk ${m.perkName} desbloqueado!`, ru: `Перк ${m.perkName} открыт!`, de: `Perk ${m.perkName} freigeschaltet!` }));
                      }}
                    >
                      {unlocked
                        ? "✓ Perk"
                        : !mentorElig.ok
                          ? `🔒 ${pickLang(lang, { fr: "Verrouillé", en: "Locked", es: "Bloqueado", pt: "Bloqueado", ru: "Закрыто", de: "Gesperrt" })}`
                          : `Session (${formatMoney(m.cost, lang)}, -1 AP)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
