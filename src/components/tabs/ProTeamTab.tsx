import { useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { PRO_STAFF_ACTIONS } from "../../data/extraData";
import { generateAmateurOpponent, getEseaPromotion } from "../../engine/betrayalEngine";
import { generateMonthlyCoachKpi, getCoachKpiProgress } from "../../engine/coachKpiInsiderEngine";
import { canSignGearSponsor, GEAR_SPONSORS, runHeadCoachPrep, signGearSponsor } from "../../engine/coachGearPodcastEngine";
import { clamp, formatMoney, rand } from "../../engine/utils";
import type { OwnTeamState, PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

export function ProTeamTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [teamName, setTeamName] = useState("Quartier Five");
  const [teamTag, setTeamTag] = useState("Q5");

  const curTier = state.contract?.tier ?? (state.ownTeam && state.ownTeam.tier > 0 ? state.ownTeam.tier : 4);
  const ownTeam = state.ownTeam ?? null;
  const loyalty = state.loyaltyScore ?? 100;
  const addedFriends = (state.friendPool ?? []).filter((f) => f.added);
  const betrayedTeams = state.betrayedTeams ?? [];

  const handleCreateOwnTeam = () => {
    const cleanName = teamName.trim() || "Quartier Five";
    const cleanTag = (teamTag.trim().toUpperCase() || "Q5").slice(0, 4);
    const members = addedFriends.slice(0, 4).map((f) => ({
      id: f.id,
      name: f.name,
      flag: f.flag,
      role: f.role,
      elo: f.elo
    }));
    const fresh: OwnTeamState = {
      name: cleanName,
      tag: cleanTag,
      tier: 0,
      members,
      localLanWins: 0,
      eseaDiv: "Open",
      eseaWins: 0,
      createdAt: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
    };
    onUpdate(
      { ...state, ownTeam: fresh },
      pickLang(lang, {
        fr: `🚀 Équipe créée : [${cleanTag}] ${cleanName} (Mix Amateur — objectif LAN locale → ESEA → T1 !)`,
        en: `🚀 Team created: [${cleanTag}] ${cleanName} (Amateur Mix — road: local LAN → ESEA → T1!)`,
        es: `🚀 Equipo creado: [${cleanTag}] ${cleanName} (Mix Amateur — LAN local → ESEA → T1)`,
        pt: `🚀 Time criado: [${cleanTag}] ${cleanName} (Mix Amador — LAN local → ESEA → T1)`,
        ru: `🚀 Команда создана: [${cleanTag}] ${cleanName} (Микс — LAN → ESEA → T1!)`,
        de: `🚀 Team erstellt: [${cleanTag}] ${cleanName} (Amateur-Mix — LAN → ESEA → T1!)`
      })
    );
    notify(pickLang(lang, {
      fr: `Équipe [${cleanTag}] ${cleanName} créée !`,
      en: `Team [${cleanTag}] ${cleanName} created!`,
      es: `¡Equipo [${cleanTag}] ${cleanName} creado!`,
      pt: `Time [${cleanTag}] ${cleanName} criado!`,
      ru: `Команда [${cleanTag}] ${cleanName} создана!`,
      de: `Team [${cleanTag}] ${cleanName} erstellt!`
    }));
  };

  const handleRecruitFriend = (id: string) => {
    if (!ownTeam || ownTeam.members.length >= 4) return;
    const target = addedFriends.find((f) => f.id === id);
    if (!target || ownTeam.members.some((m) => m.id === id)) return;
    onUpdate(
      {
        ...state,
        ownTeam: {
          ...ownTeam,
          members: [...ownTeam.members, { id: target.id, name: target.name, flag: target.flag, role: target.role, elo: target.elo }]
        }
      },
      pickLang(lang, {
        fr: `👥 ${target.name} rejoint ton équipe ${ownTeam.name} !`,
        en: `👥 ${target.name} joined your team ${ownTeam.name}!`,
        es: `👥 ¡${target.name} se unió a ${ownTeam.name}!`,
        pt: `👥 ${target.name} entrou no seu time ${ownTeam.name}!`,
        ru: `👥 ${target.name} присоединился к ${ownTeam.name}!`,
        de: `👥 ${target.name} trat ${ownTeam.name} bei!`
      })
    );
    notify(pickLang(lang, {
      fr: `${target.name} recruté dans ${ownTeam.name} !`,
      en: `${target.name} signed for ${ownTeam.name}!`,
      es: `¡${target.name} fichado por ${ownTeam.name}!`,
      pt: `${target.name} contratado por ${ownTeam.name}!`,
      ru: `${target.name} подписан в ${ownTeam.name}!`,
      de: `${target.name} bei ${ownTeam.name} verpflichtet!`
    }));
  };

  const handleLocalLan = () => {
    if (!ownTeam) return;
    if (state.ap < 1) { notify(pickLang(lang, { fr: "AP insuffisant (-1 AP requis) !", en: "Not enough AP (1 AP required)!", es: "¡AP insuficiente (1 AP)!", pt: "AP insuficiente (1 AP)!", ru: "Недостаточно AP (1 AP)!", de: "Zu wenig AP (1 AP)!" })); return; }
    if (state.stats.energy < 14) { notify(pickLang(lang, { fr: "Énergie insuffisante (-14 ⚡ requis) !", en: "Not enough energy (14 ⚡ required)!", es: "¡Energía insuficiente (14 ⚡)!", pt: "Energia insuficiente (14 ⚡)!", ru: "Мало энергии (нужно 14 ⚡)!", de: "Zu wenig Energie (14 ⚡ nötig)!" })); return; }
    const opp = generateAmateurOpponent();
    const avgElo = ownTeam.members.length > 0
      ? (state.elo + ownTeam.members.reduce((s, m) => s + m.elo, 0)) / (ownTeam.members.length + 1)
      : state.elo;
    const coachBonus = ownTeam.coach ? 0.08 : 0;
    const winProb = clamp(0.5 + (avgElo - opp.elo) / 900 + coachBonus, 0.3, 0.88);
    const won = Math.random() < winProb;
    const prize = won ? rand(180, 420) : 0;

    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
        money: Math.round((state.money + prize) * 100) / 100,
        totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
        fans: state.fans + (won ? 180 : 40),
        lansPlayed: state.lansPlayed + 1,
        ownTeam: {
          ...ownTeam,
          localLanWins: ownTeam.localLanWins + (won ? 1 : 0)
        },
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - 14),
          mental: clamp(state.stats.mental + (won ? 4 : -2)),
          rep: clamp(state.stats.rep + (won ? 3 : 1))
        }
      },
      won
        ? pickLang(lang, {
            fr: `🏆 ${opp.lanName} (amateurs) : Victoire vs ${opp.name} (+${formatMoney(prize, lang)}, +180 fans) !`,
            en: `🏆 ${opp.lanName} (amateur): Win vs ${opp.name} (+${formatMoney(prize, lang)}, +180 fans)!`,
            es: `🏆 ${opp.lanName} (amateur): Victoria vs ${opp.name} (+${formatMoney(prize, lang)}, +180 fans)!`,
            pt: `🏆 ${opp.lanName} (amador): Vitória vs ${opp.name} (+${formatMoney(prize, lang)}, +180 fans)!`,
            ru: `🏆 ${opp.lanName} (любители): Победа vs ${opp.name} (+${formatMoney(prize, lang)}, +180 фан.)!`,
            de: `🏆 ${opp.lanName} (Amateur): Sieg vs ${opp.name} (+${formatMoney(prize, lang)}, +180 Fans)!`
          })
        : pickLang(lang, {
            fr: `🎮 ${opp.lanName} (amateurs) : Défaite serrée contre ${opp.name} (+40 fans).`,
            en: `🎮 ${opp.lanName} (amateur): Close loss vs ${opp.name} (+40 fans).`,
            es: `🎮 ${opp.lanName} (amateur): Derrota ajustada vs ${opp.name} (+40 fans).`,
            pt: `🎮 ${opp.lanName} (amador): Derrota apertada vs ${opp.name} (+40 fans).`,
            ru: `🎮 ${opp.lanName} (любители): Обидное поражение vs ${opp.name} (+40 фан.).`,
            de: `🎮 ${opp.lanName} (Amateur): Knappe Niederlage vs ${opp.name} (+40 Fans).`
          })
    );
    notify(won
      ? pickLang(lang, { fr: `Victoire à la ${opp.lanName} (+${formatMoney(prize, lang)}) !`, en: `Won ${opp.lanName} (+${formatMoney(prize, lang)})!`, es: `¡Victoria en ${opp.lanName} (+${formatMoney(prize, lang)})!`, pt: `Vitória em ${opp.lanName} (+${formatMoney(prize, lang)})!`, ru: `Победа на ${opp.lanName} (+${formatMoney(prize, lang)})!`, de: `Sieg bei ${opp.lanName} (+${formatMoney(prize, lang)})!` })
      : pickLang(lang, { fr: `Défaite à la ${opp.lanName}.`, en: `Lost at ${opp.lanName}.`, es: `Derrota en ${opp.lanName}.`, pt: `Derrota em ${opp.lanName}.`, ru: `Поражение на ${opp.lanName}.`, de: `Niederlage bei ${opp.lanName}.` }));
  };

  const handleHireCoach = () => {
    if (!ownTeam || ownTeam.coach || ownTeam.localLanWins < 1) return;
    const cost = 350;
    if (state.money < cost) { notify(pickLang(lang, { fr: `Fonds insuffisants (${formatMoney(cost, lang)} requis).`, en: `Insufficient funds (${formatMoney(cost, lang)} required).`, es: `Saldo insuficiente (${formatMoney(cost, lang)}).`, pt: `Saldo insuficiente (${formatMoney(cost, lang)}).`, ru: `Недостаточно средств (${formatMoney(cost, lang)}).`, de: `Zu wenig Geld (${formatMoney(cost, lang)}).` })); return; }
    onUpdate(
      {
        ...state,
        money: Math.round((state.money - cost) * 100) / 100,
        pracLevel: clamp(state.pracLevel + 15),
        ownTeam: {
          ...ownTeam,
          coach: { name: "Coach Matéo", bonus: 15, salary: 120 }
        }
      },
      pickLang(lang, {
        fr: `📋 Coach recruté pour ${ownTeam.name} (+15 PRAC, bonus LAN & ESEA) !`,
        en: `📋 Coach hired for ${ownTeam.name} (+15 PRAC, LAN & ESEA bonus)!`,
        es: `📋 Coach fichado para ${ownTeam.name} (+15 PRAC, bono LAN y ESEA)!`,
        pt: `📋 Coach contratado para ${ownTeam.name} (+15 PRAC, bônus LAN e ESEA)!`,
        ru: `📋 Тренер нанят в ${ownTeam.name} (+15 PRAC, бонус LAN и ESEA)!`,
        de: `📋 Coach für ${ownTeam.name} engagiert (+15 PRAC, LAN- & ESEA-Bonus)!`
      })
    );
    notify(pickLang(lang, { fr: "Coach recruté !", en: "Coach hired!", es: "¡Coach fichado!", pt: "Coach contratado!", ru: "Тренер нанят!", de: "Coach engagiert!" }));
  };

  const handleFoundOrg = () => {
    if (!ownTeam || ownTeam.org || !ownTeam.coach || ownTeam.localLanWins < 2) return;
    const cost = 600;
    if (state.money < cost) { notify(pickLang(lang, { fr: `Fonds insuffisants (${formatMoney(cost, lang)} requis).`, en: `Insufficient funds (${formatMoney(cost, lang)} required).`, es: `Saldo insuficiente (${formatMoney(cost, lang)}).`, pt: `Saldo insuficiente (${formatMoney(cost, lang)}).`, ru: `Недостаточно средств (${formatMoney(cost, lang)}).`, de: `Zu wenig Geld (${formatMoney(cost, lang)}).` })); return; }
    onUpdate(
      {
        ...state,
        money: Math.round((state.money - cost) * 100) / 100,
        ownTeam: {
          ...ownTeam,
          org: { name: `${ownTeam.name} Esports`, treasury: 250, revenueSplit: 0.3, prestige: 10 }
        }
      },
      pickLang(lang, {
        fr: `🏢 Structure officielle créée : ${ownTeam.name} Esports (trésorerie alimentée par les gains ESEA) !`,
        en: `🏢 Official org founded: ${ownTeam.name} Esports (treasury funded by ESEA earnings)!`,
        es: `🏢 Club oficial creado: ${ownTeam.name} Esports!`,
        pt: `🏢 Org oficial criada: ${ownTeam.name} Esports!`,
        ru: `🏢 Клуб основан: ${ownTeam.name} Esports!`,
        de: `🏢 Offizielle Org gegründet: ${ownTeam.name} Esports!`
      })
    );
    notify(pickLang(lang, { fr: `Structure ${ownTeam.name} Esports fondée !`, en: `${ownTeam.name} Esports founded!`, es: `¡${ownTeam.name} Esports fundado!`, pt: `${ownTeam.name} Esports fundada!`, ru: `Клуб ${ownTeam.name} Esports создан!`, de: `${ownTeam.name} Esports gegründet!` }));
  };

  const handlePlayEseaTeamMatch = () => {
    if (!ownTeam || !ownTeam.org) return;
    if (state.ap < 1) { notify(pickLang(lang, { fr: "AP insuffisant (-1 AP requis) !", en: "Not enough AP (1 AP required)!", es: "¡AP insuficiente (1 AP)!", pt: "AP insuficiente (1 AP)!", ru: "Недостаточно AP (1 AP)!", de: "Zu wenig AP (1 AP)!" })); return; }
    if (state.stats.energy < 14) { notify(pickLang(lang, { fr: "Énergie insuffisante (-14 ⚡ requis) !", en: "Not enough energy (14 ⚡ required)!", es: "¡Energía insuficiente (14 ⚡)!", pt: "Energia insuficiente (14 ⚡)!", ru: "Мало энергии (нужно 14 ⚡)!", de: "Zu wenig Energie (14 ⚡ nötig)!" })); return; }
    const winProb = clamp(0.45 + (state.elo - 1200) / 2600 + (ownTeam.coach ? 0.08 : 0), 0.32, 0.85);
    const won = Math.random() < winProb;
    const grossPrize = won ? rand(450, 1200) : 0;
    const orgCut = Math.round(grossPrize * ownTeam.org.revenueSplit);
    const playerCut = grossPrize - orgCut;
    const nextWins = ownTeam.eseaWins + (won ? 1 : 0);
    const promo = getEseaPromotion(ownTeam.eseaDiv, nextWins);
    const promoted = promo.nextDiv !== ownTeam.eseaDiv || promo.nextTier !== ownTeam.tier;

    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
        money: Math.round((state.money + playerCut) * 100) / 100,
        totalEarned: Math.round((state.totalEarned + playerCut) * 100) / 100,
        fans: state.fans + (won ? 320 : 60),
        ownTeam: {
          ...ownTeam,
          eseaWins: nextWins,
          eseaDiv: promo.nextDiv,
          tier: promo.nextTier,
          org: {
            ...ownTeam.org,
            treasury: ownTeam.org.treasury + orgCut,
            prestige: ownTeam.org.prestige + (won ? 6 : 1)
          }
        },
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - 14),
          rep: clamp(state.stats.rep + (won ? 4 : 0))
        }
      },
      won
        ? `${pickLang(lang, {
            fr: `🏆 ESEA ${ownTeam.eseaDiv} : Victoire (+${formatMoney(playerCut, lang)} perso, +${formatMoney(orgCut, lang)} structure)`,
            en: `🏆 ESEA ${ownTeam.eseaDiv}: Win (+${formatMoney(playerCut, lang)} you, +${formatMoney(orgCut, lang)} org)`,
            es: `🏆 ESEA ${ownTeam.eseaDiv}: Victoria (+${formatMoney(playerCut, lang)} tú, +${formatMoney(orgCut, lang)} club)`,
            pt: `🏆 ESEA ${ownTeam.eseaDiv}: Vitória (+${formatMoney(playerCut, lang)} vc, +${formatMoney(orgCut, lang)} org)`,
            ru: `🏆 ESEA ${ownTeam.eseaDiv}: Победа (+${formatMoney(playerCut, lang)} тебе, +${formatMoney(orgCut, lang)} клуб)`,
            de: `🏆 ESEA ${ownTeam.eseaDiv}: Sieg (+${formatMoney(playerCut, lang)} du, +${formatMoney(orgCut, lang)} Org)`
          })}${promoted ? ` — PROMOTION : ${promo.nextDiv}${promo.nextTier > 0 ? ` / Tier ${promo.nextTier}` : ""} !` : ""}`
        : pickLang(lang, {
            fr: `🎮 ESEA ${ownTeam.eseaDiv} : Défaite.`,
            en: `🎮 ESEA ${ownTeam.eseaDiv}: Loss.`,
            es: `🎮 ESEA ${ownTeam.eseaDiv}: Derrota.`,
            pt: `🎮 ESEA ${ownTeam.eseaDiv}: Derrota.`,
            ru: `🎮 ESEA ${ownTeam.eseaDiv}: Поражение.`,
            de: `🎮 ESEA ${ownTeam.eseaDiv}: Niederlage.`
          })
    );
    notify(promoted
      ? `PROMOTION : ESEA ${promo.nextDiv} !`
      : won
        ? pickLang(lang, { fr: `Victoire ESEA (+${formatMoney(playerCut, lang)}) !`, en: `ESEA Win (+${formatMoney(playerCut, lang)})!`, es: `¡Victoria ESEA (+${formatMoney(playerCut, lang)})!`, pt: `Vitória ESEA (+${formatMoney(playerCut, lang)})!`, ru: `Победа ESEA (+${formatMoney(playerCut, lang)})!`, de: `ESEA-Sieg (+${formatMoney(playerCut, lang)})!` })
        : pickLang(lang, { fr: "Défaite ESEA.", en: "ESEA Loss.", es: "Derrota ESEA.", pt: "Derrota ESEA.", ru: "Поражение ESEA.", de: "ESEA-Niederlage." }));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {state.isCoach && (
        <div className="card" style={{ borderColor: "rgba(56,189,248,0.4)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <strong>🧠 {pickLang(lang, { fr: "Head Coach — Préparation Tactique", en: "Head Coach — Tactical Prep", es: "Head Coach — Prep Táctica", pt: "Head Coach — Prep Tática", ru: "Head Coach — Тактика", de: "Head Coach — Taktik" })}</strong>
              <div className="muted" style={{ fontSize: 12 }}>+8% PRAC, +2 Sense, +$140 honoraires (-1 AP)</div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={state.ap < 1}
              onClick={() => {
                const res = runHeadCoachPrep(state);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              🧠 Prep Tactique (-1 AP)
            </button>
          </div>
        </div>
      )}
      {state.contract && (() => {
        const kpi = state.coachKpi;
        const prog = getCoachKpiProgress(state);
        const kpiLabel = kpi
          ? kpi.kind === "rating"
            ? `Rating ≥ ${kpi.target}`
            : kpi.kind === "matches"
              ? `${kpi.target} ${pickLang(lang, { fr: "matchs joués", en: "matches played", es: "partidos jugados", pt: "jogos disputados", ru: "матчей сыграно", de: "Matches gespielt" })}`
              : kpi.kind === "prac"
                ? `${kpi.target}% PRAC`
                : `${kpi.target} ${pickLang(lang, { fr: "victoires", en: "wins", es: "victorias", pt: "vitórias", ru: "побед", de: "Siege" })}`
          : null;
        return (
          <div className="card" style={{ borderColor: prog?.met ? "rgba(52,211,153,0.45)" : "rgba(250,204,21,0.35)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <div>
                <strong>📋 {pickLang(lang, { fr: "KPI Mensuel du Coach", en: "Monthly Coach KPI", es: "KPI Mensual del Coach", pt: "KPI Mensal do Coach", ru: "KPI тренера на месяц", de: "Monats-KPI des Coachs" })}</strong>
                <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                  {kpi && prog ? `${kpiLabel} — ${prog.current} / ${prog.target} • ${pickLang(lang, { fr: "Prime", en: "Bonus", es: "Bono", pt: "Bônus", ru: "Бонус", de: "Bonus" })} +${formatMoney(kpi.rewardCash, lang)}` : pickLang(lang, { fr: "Aucun objectif actif ce mois.", en: "No active KPI this month.", es: "Sin objetivo activo.", pt: "Sem objetivo ativo.", ru: "Нет цели на этот месяц.", de: "Kein aktives KPI." })}
                </div>
              </div>
              {kpi && prog ? (
                <span className={`tag ${prog.met ? "tag-ok" : "tag-gold"}`}>{prog.met ? pickLang(lang, { fr: "✅ Validé", en: "✅ Completed", es: "✅ Completado", pt: "✅ Concluído", ru: "✅ Выполнено", de: "✅ Erfüllt" }) : pickLang(lang, { fr: "⏳ En cours", en: "⏳ In progress", es: "⏳ En curso", pt: "⏳ Em andamento", ru: "⏳ В процессе", de: "⏳ Läuft" })}</span>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    const nextKpi = generateMonthlyCoachKpi(state);
                    if (nextKpi) onUpdate({ ...state, coachKpi: nextKpi }, pickLang(lang, { fr: "📋 Nouvel objectif mensuel reçu du Coach !", en: "📋 New monthly goal received from Coach!", es: "📋 ¡Nuevo objetivo mensual del Coach!", pt: "📋 Nova meta mensal do Coach!", ru: "📋 Новая цель месяца от тренера!", de: "📋 Neues Monatsziel vom Coach erhalten!" }));
                  }}
                >
                  {pickLang(lang, { fr: "Recevoir KPI", en: "Get KPI", es: "Recibir KPI", pt: "Receber KPI", ru: "Получить KPI", de: "KPI erhalten" })}
                </button>
              )}
            </div>
          </div>
        );
      })()}
      {/* Grassroots Indie Team Builder */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0 }}>{tr(lang, "🚀 Mon Équipe — Road to Tier 1")}</h2>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, {
                fr: "Crée ta stack avec tes amis FACEIT/ESEA, gagne des LANs locales (amateurs uniquement), recrute un coach, fonde ta structure et monte ESEA → T3 → T2 → T1.",
                en: "Build your stack with FACEIT/ESEA friends, win local LANs (amateurs only), hire a coach, found your org, and climb ESEA → T3 → T2 → T1.",
                es: "Crea tu stack con amigos de FACEIT/ESEA, gana LANs locales, ficha a un coach, funda tu club y sube ESEA → T3 → T2 → T1.",
                pt: "Cria a tua stack com amigos FACEIT/ESEA, vence LANs locais, contrata um coach, funda a tua org e sobe ESEA → T3 → T2 → T1.",
                ru: "Собери стак с друзьями FACEIT/ESEA, выигрывай локальные LAN, найми тренера, создай организацию и поднимись ESEA → T3 → T2 → T1.",
                de: "Baue deinen Stack mit FACEIT/ESEA-Freunden auf, gewinne lokale LANs, stelle einen Coach ein, gründe deine Org und steige ESEA → T3 → T2 → T1 auf."
              })}
            </div>
          </div>
          <span className={`tag ${loyalty >= 70 ? "tag-ok" : "tag-ko"}`}>{pickLang(lang, { fr: "Loyauté :", en: "Loyalty:", es: "Lealtad:", pt: "Lealdade:", ru: "Лояльность:", de: "Loyalität:" })} {loyalty}/100</span>
        </div>

        {!ownTeam ? (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input className="input" style={{ maxWidth: 220 }} value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder={pickLang(lang, { fr: "Nom de l'équipe", en: "Team name", es: "Nombre del equipo", pt: "Nome da equipa", ru: "Название команды", de: "Teamname" })} />
            <input className="input" style={{ maxWidth: 80 }} value={teamTag} onChange={(e) => setTeamTag(e.target.value.toUpperCase())} placeholder="TAG" maxLength={4} />
            <button className="btn btn-primary" disabled={Boolean(state.contract)} title={state.contract ? pickLang(lang, { fr: "Contrat pro actif", en: "Active pro contract", es: "Contrato pro activo", pt: "Contrato pro ativo", ru: "Активный про-контракт", de: "Aktiver Profi-Vertrag" }) : undefined} onClick={handleCreateOwnTeam}>
              {state.contract ? "🔒 " : ""}{pickLang(lang, { fr: "Créer mon équipe", en: "Create my team", es: "Crear mi equipo", pt: "Criar minha equipa", ru: "Создать команду", de: "Mein Team erstellen" })}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
              <div>
                <strong style={{ fontSize: 16 }}>[{ownTeam.tag}] {ownTeam.name}</strong>
                <div className="muted" style={{ fontSize: 12 }}>
                  {pickLang(lang, { fr: "Statut", en: "Status", es: "Estado", pt: "Status", ru: "Статус", de: "Status" })}: <strong>{ownTeam.tier === 0 ? pickLang(lang, { fr: "Mix Amateur", en: "Amateur Mix", es: "Mix Amateur", pt: "Mix Amador", ru: "Любительский микс", de: "Amateur-Mix" }) : `Tier ${ownTeam.tier}`}</strong> • {pickLang(lang, { fr: "LAN locales gagnées", en: "Local LANs won", es: "LAN locales ganadas", pt: "LANs locais vencidas", ru: "Локальные LAN", de: "Lokale LANs" })}: <strong>{ownTeam.localLanWins}</strong> • ESEA: <strong>{ownTeam.eseaDiv}</strong> ({ownTeam.eseaWins} W)
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {ownTeam.coach && <span className="tag tag-ok">Coach: {ownTeam.coach.name}</span>}
                {ownTeam.org && <span className="tag tag-gold">{pickLang(lang, { fr: "Trésorerie Org", en: "Org Treasury", es: "Caja Club", pt: "Caixa Org", ru: "Казна клуба", de: "Org-Kasse" })}: {formatMoney(ownTeam.org.treasury, lang)}</span>}
              </div>
            </div>

            {/* Roster */}
            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <strong style={{ fontSize: 12 }}>Roster ({ownTeam.members.length + 1}/5)</strong>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                <span className="tag tag-gold">⭐ {state.name} ({pickLang(lang, { fr: "Toi", en: "You", es: "Tú", pt: "Você", ru: "Вы", de: "Du" })})</span>
                {ownTeam.members.map((m) => (
                  <span key={m.id} className="tag">{m.flag} {m.name} ({m.role} • {m.elo})</span>
                ))}
              </div>
              {ownTeam.members.length < 4 && addedFriends.filter((f) => !ownTeam.members.some((m) => m.id === f.id)).length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {addedFriends.filter((f) => !ownTeam.members.some((m) => m.id === f.id)).map((f) => (
                    <button key={f.id} className="btn btn-sm" onClick={() => handleRecruitFriend(f.id)}>
                      + {pickLang(lang, { fr: "Recruter", en: "Sign", es: "Fichar", pt: "Recrutar", ru: "Взять", de: "Holen" })} {f.name} ({f.elo} Elo)
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Progression Steps */}
            <div className="grid-auto">
              <div className="schedule-box" style={{ marginBottom: 0 }}>
                <strong>1. {pickLang(lang, { fr: "LAN Locale / Municipale", en: "Local Community LAN", es: "LAN Local / Municipal", pt: "LAN Local / Municipal", ru: "Локальный LAN", de: "Lokale LAN" })}</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>{pickLang(lang, { fr: "Ouverte à tout public — zéro pro ni semi-pro.", en: "Open to all — zero pros or semi-pros.", es: "Abierta al público — sin pros ni semi-pros.", pt: "Aberta ao público — zero pros ou semi-pros.", ru: "Открытый турнир — без профи.", de: "Offen für alle — keine Profis." })}</div>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={state.ap < 1} onClick={handleLocalLan}>
                  {pickLang(lang, { fr: "Jouer une LAN locale (-1 AP)", en: "Play Local LAN (-1 AP)", es: "Jugar LAN local (-1 AP)", pt: "Jogar LAN local (-1 AP)", ru: "Играть локальный LAN (-1 AP)", de: "Lokale LAN spielen (-1 AP)" })}
                </button>
              </div>
              <div className="schedule-box" style={{ marginBottom: 0, opacity: ownTeam.localLanWins >= 1 || ownTeam.coach ? 1 : 0.65 }}>
                <strong>2. {pickLang(lang, { fr: "Recruter un Coach", en: "Hire a Coach", es: "Fichar un Coach", pt: "Contratar Coach", ru: "Нанять тренера", de: "Coach einstellen" })}</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>{pickLang(lang, { fr: "Requis : 1 LAN locale gagnée • +15 PRAC.", en: "Req.: 1 local LAN won • +15 PRAC.", es: "Req.: 1 LAN local ganada • +15 PRAC.", pt: "Req.: 1 LAN local vencida • +15 PRAC.", ru: "Нужно: 1 LAN • +15 PRAC.", de: "Nötig: 1 LAN-Sieg • +15 PRAC." })}</div>
                <button className="btn btn-sm" style={{ marginTop: 8 }} disabled={!!ownTeam.coach || ownTeam.localLanWins < 1 || state.money < 350} onClick={handleHireCoach}>
                  {ownTeam.coach ? pickLang(lang, { fr: "✓ Coach recruté", en: "✓ Coach hired", es: "✓ Coach fichado", pt: "✓ Coach contratado", ru: "✓ Тренер нанят", de: "✓ Coach engagiert" }) : `${pickLang(lang, { fr: "Recruter", en: "Hire", es: "Fichar", pt: "Contratar", ru: "Нанять", de: "Einstellen" })} (${formatMoney(350, lang)})`}
                </button>
              </div>
              <div className="schedule-box" style={{ marginBottom: 0, opacity: ownTeam.coach && ownTeam.localLanWins >= 2 || ownTeam.org ? 1 : 0.65 }}>
                <strong>3. {pickLang(lang, { fr: "Fonder une Structure", en: "Found an Org", es: "Fundar Club", pt: "Fundar Org", ru: "Основать клуб", de: "Org gründen" })}</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>{pickLang(lang, { fr: "Requis : Coach + 2 LANs locales • Trésorerie ESEA.", en: "Req.: Coach + 2 local LANs • ESEA treasury.", es: "Req.: Coach + 2 LAN locales • Caja ESEA.", pt: "Req.: Coach + 2 LANs locais • Caixa ESEA.", ru: "Нужно: тренер + 2 LAN • казна ESEA.", de: "Nötig: Coach + 2 LANs • ESEA-Kasse." })}</div>
                <button className="btn btn-sm" style={{ marginTop: 8 }} disabled={!!ownTeam.org || !ownTeam.coach || ownTeam.localLanWins < 2 || state.money < 600} onClick={handleFoundOrg}>
                  {ownTeam.org ? pickLang(lang, { fr: "✓ Structure active", en: "✓ Org active", es: "✓ Club activo", pt: "✓ Org ativa", ru: "✓ Клуб активен", de: "✓ Org aktiv" }) : `${pickLang(lang, { fr: "Fonder", en: "Found", es: "Fundar", pt: "Fundar", ru: "Основать", de: "Gründen" })} (${formatMoney(600, lang)})`}
                </button>
              </div>
              <div className="schedule-box" style={{ marginBottom: 0, opacity: ownTeam.org ? 1 : 0.65 }}>
                <strong>4. {pickLang(lang, { fr: `Circuit ESEA (${ownTeam.eseaDiv})`, en: `ESEA Circuit (${ownTeam.eseaDiv})`, es: `Circuito ESEA (${ownTeam.eseaDiv})`, pt: `Circuito ESEA (${ownTeam.eseaDiv})`, ru: `Лига ESEA (${ownTeam.eseaDiv})`, de: `ESEA-Circuit (${ownTeam.eseaDiv})` })}</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>{pickLang(lang, { fr: "Rapporte de l'argent à la structure et monte T3 → T2 → T1.", en: "Earns org treasury and climbs T3 → T2 → T1.", es: "Aporta ingresos al club y sube T3 → T2 → T1.", pt: "Gera caixa para a org e sobe T3 → T2 → T1.", ru: "Приносит доход клубу и ведёт T3 → T2 → T1.", de: "Füllt die Org-Kasse und steigt T3 → T2 → T1 auf." })}</div>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={!ownTeam.org || state.ap < 1} onClick={handlePlayEseaTeamMatch}>
                  {pickLang(lang, { fr: "Match ESEA Équipe (-1 AP)", en: "Team ESEA Match (-1 AP)", es: "Partido ESEA Equipo (-1 AP)", pt: "Jogo ESEA Time (-1 AP)", ru: "Матч команды ESEA (-1 AP)", de: "Team-ESEA-Match (-1 AP)" })}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Betrayed Teams / Nemesis Tracker */}
      {betrayedTeams.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>🔥 {pickLang(lang, { fr: "Équipes trahies (Rivalité Nemesis)", en: "Betrayed Teams (Nemesis Rivalry)", es: "Equipos traicionados (Némesis)", pt: "Times traídos (Nêmesis)", ru: "Преданные команды (Немезида)", de: "Verratene Teams (Nemesis)" })}</h3>
          <div className="grid-auto">
            {betrayedTeams.map((bt) => (
              <div key={bt.name} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--red)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>[{bt.tag}] {bt.name}</strong>
                  <span className="tag tag-ko">Tier {bt.tier} • Rage {bt.rage}%</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                  {pickLang(lang, {
                    fr: `Trahie le ${bt.betrayedAt} — Ils progressent en miroir de ta carrière et jouent avec un buff Rage contre toi.`,
                    en: `Betrayed ${bt.betrayedAt} — They mirror your career climb and play with a Rage buff against you.`,
                    es: `Traicionado el ${bt.betrayedAt} — Progresan en paralelo y juegan con buff de Rabia contra ti.`,
                    pt: `Traído em ${bt.betrayedAt} — Evoluem junto com sua carreira e jogam com buff de Fúria contra você.`,
                    ru: `Преданы ${bt.betrayedAt} — Растут вслед за тобой и играют с баффом Ярости.`,
                    de: `Verraten am ${bt.betrayedAt} — Wachsen mit deiner Karriere und spielen mit Wut-Buff gegen dich.`
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pro Staff */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <h2>{tr(lang, "Team Pro — Coachs, Kiné & Staff")}</h2>
          <span className={`tag ${curTier <= 3 ? "tag-ok" : "tag-ko"}`}>{curTier <= 3 ? `Tier ${curTier}` : pickLang(lang, { fr: "🔒 Contrat requis", en: "🔒 Contract required", es: "🔒 Contrato requerido", pt: "🔒 Contrato obrigatório", ru: "🔒 Нужен контракт", de: "🔒 Vertrag erforderlich" })}</span>
        </div>
        <div className="grid-auto">
          {PRO_STAFF_ACTIONS.map((a) => {
            const unlocked = curTier <= a.minTier;
            const canAfford = state.money >= a.price;
            return (
              <div key={a.id} className="schedule-box" style={{ opacity: unlocked ? 1 : 0.6 }}>
                <strong>{unlocked ? "" : "🔒 "}{tr(lang, a.name)} <span className="tag">T{a.minTier}+</span></strong>
                <div className="muted">{tr(lang, a.desc)}</div>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 8 }}
                  disabled={!unlocked || !canAfford || state.ap <= 0 || state.proStaffMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}`}
                  onClick={() => {
                    const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
                    if (state.ap <= 0) { notify(pickLang(lang, { fr: "Plus d'AP disponible (1 AP requis).", en: "No AP left (1 AP required).", es: "Sin AP (1 AP requerido).", pt: "Sem AP (1 AP necessário).", ru: "Нет AP (нужен 1 AP).", de: "Keine AP (1 AP nötig)." })); return; }
                    if (state.proStaffMonthKey === monthKey) { notify(pickLang(lang, { fr: "Staff Pro déjà utilisé ce mois-ci (1×/mois).", en: "Pro Staff already used this month (1×/mo).", es: "Staff Pro ya usado este mes (1×/mes).", pt: "Staff Pro já usado este mês (1×/mês).", ru: "Персонал уже использован (1×/мес).", de: "Pro-Staff diesen Monat bereits genutzt (1×/Mon.)." })); return; }
                    const fx = a.fx as Partial<{ aim: number; sense: number; mental: number; form: number; energy: number; health: number }>;
                    onUpdate({
                      ...state,
                      ap: state.ap - 1,
                      proStaffMonthKey: monthKey,
                      money: Math.round((state.money - a.price) * 100) / 100,
                      pracLevel: clamp(state.pracLevel + a.prac),
                      stats: {
                        ...state.stats,
                        aim: clamp(state.stats.aim + (fx.aim ?? 0)),
                        sense: clamp(state.stats.sense + (fx.sense ?? 0)),
                        mental: clamp(state.stats.mental + (fx.mental ?? 0)),
                        form: clamp(state.stats.form + (fx.form ?? 0)),
                        energy: clamp(state.stats.energy + (fx.energy ?? 0)),
                        health: clamp(state.stats.health + (fx.health ?? 0))
                      }
                    }, `🏥 Staff Pro: ${tr(lang, a.name)} (-${formatMoney(a.price, lang)}, -1 AP)`);
                    notify(`${tr(lang, a.name)} ✓`);
                  }}
                >
                  {!unlocked ? `🔒 Tier ${a.minTier}` : state.proStaffMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}` ? tr(lang, "⏳ Utilisé ce mois") : `${pickLang(lang, { fr: "Utiliser", en: "Use", es: "Usar", pt: "Usar", ru: "Использовать", de: "Nutzen" })} (${formatMoney(a.price, lang)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* LOT AL — Contrats Équipementiers (Zowie / Logitech / Razer / Wooting) */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <h2>🖱️ {pickLang(lang, { fr: "Sponsors Équipementiers", en: "Gear Sponsors", es: "Patrocinadores Hardware", pt: "Patrocinadores Hardware", ru: "Спонсоры девайсов", de: "Hardware-Sponsoren" })}</h2>
          <span className="tag tag-gold">
            {state.gearSponsor
              ? `✅ ${state.gearSponsor.name}`
              : pickLang(lang, { fr: "Aucun contrat", en: "No contract", es: "Sin contrato", pt: "Sem contrato", ru: "Нет контракта", de: "Kein Vertrag" })}
          </span>
        </div>
        <div className="grid-auto">
          {GEAR_SPONSORS.map((gs) => {
            const active = state.gearSponsor?.id === gs.id;
            const elig = canSignGearSponsor(state, gs);
            return (
              <div key={gs.id} className="schedule-box" style={{ marginBottom: 0, opacity: !active && !elig.ok ? 0.72 : 1 }}>
                <strong>{!active && !elig.ok ? "🔒 " : ""}{gs.name}</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  +${gs.monthlyPay}/{pickLang(lang, { fr: "m", en: "mo", es: "m", pt: "m", ru: "мес", de: "M" })} • Major +${gs.majorBonus} • +{gs.statBonus} {gs.statKey}
                </div>
                <div className="muted" style={{ fontSize: 10.5, marginTop: 2 }}>
                  {elig.ok
                    ? (active
                        ? pickLang(lang, { fr: "✅ Contrat actif", en: "✅ Active deal", es: "✅ Contrato activo", pt: "✅ Contrato ativo", ru: "✅ Активен", de: "✅ Aktiv" })
                        : pickLang(lang, { fr: "✅ Éligible", en: "✅ Eligible", es: "✅ Elegible", pt: "✅ Elegível", ru: "✅ Доступно", de: "✅ Berechtigt" }))
                    : `🔒 ${tr(lang, elig.reason ?? "")}`}
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${active ? "btn-primary" : ""}`}
                  style={{ marginTop: 8 }}
                  disabled={active || !elig.ok}
                  onClick={() => {
                    const res = signGearSponsor(state, gs.id);
                    if (!res.ok) { notify(res.msg); return; }
                    onUpdate(res.next, res.msg);
                    notify(res.msg);
                  }}
                >
                  {active
                    ? pickLang(lang, { fr: "✅ Actif", en: "✅ Active", es: "✅ Activo", pt: "✅ Ativo", ru: "✅ Активен", de: "✅ Aktiv" })
                    : !elig.ok
                      ? pickLang(lang, { fr: "🔒 Verrouillé", en: "🔒 Locked", es: "🔒 Bloqueado", pt: "🔒 Bloqueado", ru: "🔒 Закрыто", de: "🔒 Gesperrt" })
                      : pickLang(lang, { fr: "Signer", en: "Sign", es: "Firmar", pt: "Assinar", ru: "Подписать", de: "Unterschreiben" })}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
