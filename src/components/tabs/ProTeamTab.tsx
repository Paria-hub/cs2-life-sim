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
      `🚀 Équipe créée : [${cleanTag}] ${cleanName} (Mix Amateur — objectif LAN locale → ESEA → T1 !)`
    );
    notify(`Équipe [${cleanTag}] ${cleanName} créée !`);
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
      `👥 ${target.name} rejoint ton équipe ${ownTeam.name} !`
    );
    notify(`${target.name} recruté dans ${ownTeam.name} !`);
  };

  const handleLocalLan = () => {
    if (!ownTeam) return;
    if (state.ap < 1) { notify("AP insuffisant (-1 AP requis) !"); return; }
    if (state.stats.energy < 14) { notify("Énergie insuffisante (-14 ⚡ requis) !"); return; }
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
        ? `🏆 ${opp.lanName} (amateurs) : Victoire vs ${opp.name} (+${formatMoney(prize, lang)}, +180 fans) !`
        : `🎮 ${opp.lanName} (amateurs) : Défaite serrée contre ${opp.name} (+40 fans).`
    );
    notify(won ? `Victoire à la ${opp.lanName} (+${formatMoney(prize, lang)}) !` : `Défaite à la ${opp.lanName}.`);
  };

  const handleHireCoach = () => {
    if (!ownTeam || ownTeam.coach || ownTeam.localLanWins < 1) return;
    const cost = 350;
    if (state.money < cost) { notify("Fonds insuffisants (350 $ requis)."); return; }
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
      `📋 Coach recruté pour ${ownTeam.name} (+15 PRAC, bonus LAN & ESEA) !`
    );
    notify("Coach recruté !");
  };

  const handleFoundOrg = () => {
    if (!ownTeam || ownTeam.org || !ownTeam.coach || ownTeam.localLanWins < 2) return;
    const cost = 600;
    if (state.money < cost) { notify("Fonds insuffisants (600 $ requis)."); return; }
    onUpdate(
      {
        ...state,
        money: Math.round((state.money - cost) * 100) / 100,
        ownTeam: {
          ...ownTeam,
          org: { name: `${ownTeam.name} Esports`, treasury: 250, revenueSplit: 0.3, prestige: 10 }
        }
      },
      `🏢 Structure officielle créée : ${ownTeam.name} Esports (trésorerie alimentée par les gains ESEA) !`
    );
    notify(`Structure ${ownTeam.name} Esports fondée !`);
  };

  const handlePlayEseaTeamMatch = () => {
    if (!ownTeam || !ownTeam.org) return;
    if (state.ap < 1) { notify("AP insuffisant (-1 AP requis) !"); return; }
    if (state.stats.energy < 14) { notify("Énergie insuffisante (-14 ⚡ requis) !"); return; }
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
        ? `🏆 ESEA ${ownTeam.eseaDiv} : Victoire (+${formatMoney(playerCut, lang)} perso, +${formatMoney(orgCut, lang)} structure)${promoted ? ` — PROMOTION : ${promo.nextDiv}${promo.nextTier > 0 ? ` / Tier ${promo.nextTier}` : ""} !` : ""}`
        : `🎮 ESEA ${ownTeam.eseaDiv} : Défaite.`
    );
    notify(promoted ? `PROMOTION : ESEA ${promo.nextDiv} !` : won ? `Victoire ESEA (+${formatMoney(playerCut, lang)}) !` : "Défaite ESEA.");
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
              ? `${kpi.target} matchs joués`
              : kpi.kind === "prac"
                ? `${kpi.target}% PRAC`
                : `${kpi.target} victoires`
          : null;
        return (
          <div className="card" style={{ borderColor: prog?.met ? "rgba(52,211,153,0.45)" : "rgba(250,204,21,0.35)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <div>
                <strong>📋 {pickLang(lang, { fr: "KPI Mensuel du Coach", en: "Monthly Coach KPI", es: "KPI Mensual del Coach", pt: "KPI Mensal do Coach", ru: "KPI тренера на месяц", de: "Monats-KPI des Coachs" })}</strong>
                <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                  {kpi && prog ? `${kpiLabel} — ${prog.current} / ${prog.target} • Prime +$${kpi.rewardCash}` : pickLang(lang, { fr: "Aucun objectif actif ce mois.", en: "No active KPI this month.", es: "Sin objetivo activo.", pt: "Sem objetivo ativo.", ru: "Нет цели на этот месяц.", de: "Kein aktives KPI." })}
                </div>
              </div>
              {kpi && prog ? (
                <span className={`tag ${prog.met ? "tag-ok" : "tag-gold"}`}>{prog.met ? "✅ Validé" : "⏳ En cours"}</span>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    const nextKpi = generateMonthlyCoachKpi(state);
                    if (nextKpi) onUpdate({ ...state, coachKpi: nextKpi }, "📋 Nouvel objectif mensuel reçu du Coach !");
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
            <button className="btn btn-primary" disabled={Boolean(state.contract)} title={state.contract ? "Contrat pro actif" : undefined} onClick={handleCreateOwnTeam}>
              {state.contract ? "🔒 " : ""}{pickLang(lang, { fr: "Créer mon équipe", en: "Create my team", es: "Crear mi equipo", pt: "Criar minha equipa", ru: "Создать команду", de: "Mein Team erstellen" })}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
              <div>
                <strong style={{ fontSize: 16 }}>[{ownTeam.tag}] {ownTeam.name}</strong>
                <div className="muted" style={{ fontSize: 12 }}>
                  Statut : <strong>{ownTeam.tier === 0 ? "Mix Amateur" : `Tier ${ownTeam.tier}`}</strong> • LAN locales gagnées : <strong>{ownTeam.localLanWins}</strong> • ESEA : <strong>{ownTeam.eseaDiv}</strong> ({ownTeam.eseaWins} V)
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {ownTeam.coach && <span className="tag tag-ok">Coach : {ownTeam.coach.name}</span>}
                {ownTeam.org && <span className="tag tag-gold">Trésorerie Org : {formatMoney(ownTeam.org.treasury, lang)}</span>}
              </div>
            </div>

            {/* Roster */}
            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <strong style={{ fontSize: 12 }}>Roster ({ownTeam.members.length + 1}/5)</strong>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                <span className="tag tag-gold">⭐ {state.name} (Toi)</span>
                {ownTeam.members.map((m) => (
                  <span key={m.id} className="tag">{m.flag} {m.name} ({m.role} • {m.elo})</span>
                ))}
              </div>
              {ownTeam.members.length < 4 && addedFriends.filter((f) => !ownTeam.members.some((m) => m.id === f.id)).length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {addedFriends.filter((f) => !ownTeam.members.some((m) => m.id === f.id)).map((f) => (
                    <button key={f.id} className="btn btn-sm" onClick={() => handleRecruitFriend(f.id)}>
                      + Recruter {f.name} ({f.elo} Elo)
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Progression Steps */}
            <div className="grid-auto">
              <div className="schedule-box" style={{ marginBottom: 0 }}>
                <strong>1. LAN Locale / Municipale</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>Ouverte à tout public — zéro pro ni semi-pro.</div>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={state.ap < 1} onClick={handleLocalLan}>
                  Jouer une LAN locale (-1 AP)
                </button>
              </div>
              <div className="schedule-box" style={{ marginBottom: 0, opacity: ownTeam.localLanWins >= 1 || ownTeam.coach ? 1 : 0.65 }}>
                <strong>2. Recruter un Coach</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>Requis : 1 LAN locale gagnée • +15 PRAC.</div>
                <button className="btn btn-sm" style={{ marginTop: 8 }} disabled={!!ownTeam.coach || ownTeam.localLanWins < 1 || state.money < 350} onClick={handleHireCoach}>
                  {ownTeam.coach ? "✓ Coach recruté" : "Recruter (350 $)"}
                </button>
              </div>
              <div className="schedule-box" style={{ marginBottom: 0, opacity: ownTeam.coach && ownTeam.localLanWins >= 2 || ownTeam.org ? 1 : 0.65 }}>
                <strong>3. Fonder une Structure</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>Requis : Coach + 2 LANs locales • Trésorerie ESEA.</div>
                <button className="btn btn-sm" style={{ marginTop: 8 }} disabled={!!ownTeam.org || !ownTeam.coach || ownTeam.localLanWins < 2 || state.money < 600} onClick={handleFoundOrg}>
                  {ownTeam.org ? "✓ Structure active" : "Fonder (600 $)"}
                </button>
              </div>
              <div className="schedule-box" style={{ marginBottom: 0, opacity: ownTeam.org ? 1 : 0.65 }}>
                <strong>4. Circuit ESEA ({ownTeam.eseaDiv})</strong>
                <div className="muted" style={{ fontSize: 11.5 }}>Rapporte de l&apos;argent à la structure et monte T3 → T2 → T1.</div>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={!ownTeam.org || state.ap < 1} onClick={handlePlayEseaTeamMatch}>
                  Match ESEA Équipe (-1 AP)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Betrayed Teams / Nemesis Tracker */}
      {betrayedTeams.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>🔥 Équipes trahies (Rivalité Nemesis)</h3>
          <div className="grid-auto">
            {betrayedTeams.map((bt) => (
              <div key={bt.name} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--red)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>[{bt.tag}] {bt.name}</strong>
                  <span className="tag tag-ko">Tier {bt.tier} • Rage {bt.rage}%</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                  Trahie le {bt.betrayedAt} — Ils progressent en miroir de ta carrière et jouent avec un buff Rage contre toi.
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
                    if (state.ap <= 0) { notify("Plus d'AP disponible (1 AP requis)."); return; }
                    if (state.proStaffMonthKey === monthKey) { notify("Staff Pro déjà utilisé ce mois-ci (1×/mois)."); return; }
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
                    }, `🏥 Staff Pro : ${a.name} (-${formatMoney(a.price, lang)}, -1 AP)`);
                    notify(`${a.name} effectué !`);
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
