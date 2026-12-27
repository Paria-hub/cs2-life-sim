import type { ReactNode } from "react";
import { claimAnnualLoyaltyBonus } from "../../../engine/captainAndTryoutEngine";
import { triggerEarlyContractExtension } from "../../../engine/coachRosterMgmtEngine";
import { claimFranchisePlayerClause, getMajorRosterLockStatus } from "../../../engine/grandSlamAndCareerProEngine";
import { negotiateContractExtraClause } from "../../../engine/signatureAndAwardsEngine";
import { getDerbyRivalForTeam } from "../../../engine/standInDerbyPinsEngine";
import { clamp, formatMoney, splitStars } from "../../../engine/utils";
import { pickLang } from "../../../i18n/uiText";
import type { Contract, LangCode, PlayerState } from "../../../types/game";
import { TeamLogo } from "../../TeamLogo";

interface EvalInfo {
  tagClass: string;
  label: string;
  barColor: string;
}

interface Props {
  state: PlayerState;
  contract: Contract | null;
  lang: LangCode;
  careerRating: number;
  chemistry: number;
  attitudeScore: number;
  lockerWarnings: number;
  evalInfo: EvalInfo | null;
  formatDuration: (months: number) => string;
  handleTeamBuilding: () => void;
  handleTradeRequest: () => void;
  applyEngineAction: (res: { ok: boolean; next: PlayerState; msg: string }) => void;
  children?: ReactNode;
}

export function ContractsHeaderCard({
  state,
  contract,
  lang,
  careerRating,
  chemistry,
  attitudeScore,
  lockerWarnings,
  evalInfo,
  formatDuration,
  handleTeamBuilding,
  handleTradeRequest,
  applyEngineAction,
  children
}: Props) {
  if (!contract) {
    return (
      <div className="card">
        <div className="muted">
          {pickLang(lang, {
            fr: "Tu es actuellement Agent Libre. Choisis une offre ci-dessous pour signer un contrat pro et lancer ta carrière en équipe !",
            en: "You are currently a Free Agent. Pick an offer below to sign a pro contract and start your team career!",
            es: "Actualmente eres Agente Libre. ¡Elige una oferta abajo para firmar tu contrato pro!",
            pt: "Você é um Agente Livre no momento. Escolha uma oferta abaixo para assinar um contrato pro!",
            ru: "Сейчас ты свободный агент. Выбери предложение ниже, чтобы подписать про-контракт!",
            de: "Du bist aktuell Free Agent. Wähle unten ein Angebot, um einen Profi-Vertrag zu unterschreiben!"
          })}
        </div>
      </div>
    );
  }

  const rival = getDerbyRivalForTeam(contract.teamName, state.year);
  const lk = getMajorRosterLockStatus(state.year, state.month);
  const majorsInTeam = Math.max(0, state.majorsWon - contract.majorsAtSign);
  const okMajors = majorsInTeam >= 2;
  const okRating = careerRating >= 1.16;
  const okChem = chemistry >= 70;
  const yearLabel = pickLang(lang, {
    fr: contract.yearsTotal > 1 ? "ans" : "an",
    en: contract.yearsTotal > 1 ? "yrs" : "yr",
    es: contract.yearsTotal > 1 ? "años" : "año",
    pt: contract.yearsTotal > 1 ? "anos" : "ano",
    ru: "г.",
    de: "J."
  });
  const monthUnit = pickLang(lang, {
    fr: "mois",
    en: "mo",
    es: contract.monthsPlayed === 1 ? "mes" : "meses",
    pt: contract.monthsPlayed === 1 ? "mês" : "meses",
    ru: "мес.",
    de: "Mon."
  });
  const perMonth = pickLang(lang, { fr: "/mois", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." });
  const apUnit = "AP";

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <TeamLogo teamName={contract.teamName} size={36} year={state.year} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0 }}>{contract.country} {contract.teamName}</h3>
              <span className="tag">Tier {contract.tier}</span>
              {contract.isTop5 && (
                <span className="tag tag-gold">
                  {pickLang(lang, { fr: "TOP 5 MONDIAL", en: "WORLD TOP 5", es: "TOP 5 MUNDIAL", pt: "TOP 5 MUNDIAL", ru: "ТОП-5 МИРА", de: "WELT-TOP-5" })}
                </span>
              )}
              {state.franchiseTeam === contract.teamName && <span className="tag tag-ok">⭐ FRANCHISE</span>}
              {state.captainRank && (
                <span className="tag tag-gold">
                  🎖️ {pickLang(lang, { fr: "Capitaine", en: "Captain", es: "Capitán", pt: "Capitão", ru: "Капитан", de: "Kapitän" })}
                </span>
              )}
              {contract.mvpBonus && (
                <span className="tag tag-gold">
                  ⭐ {pickLang(lang, { fr: "Prime MVP", en: "MVP Bonus", es: "Bono MVP", pt: "Bônus MVP", ru: "Бонус MVP", de: "MVP-Bonus" })} (+{formatMoney(contract.mvpBonus, lang)})
                </span>
              )}
              {contract.antiPoach && (
                <span className="tag tag-ok">
                  🛡️ {pickLang(lang, { fr: "Clause Anti-Poach", en: "Anti-Poach Clause", es: "Cláusula Anti-Poach", pt: "Cláusula Anti-Poach", ru: "Анти-выкуп", de: "Anti-Poach-Klausel" })}
                </span>
              )}
              {contract.tier === 1 && (state.standInChampionCount ?? 0) > 0 && (
                <span className="tag tag-gold">🦸 {state.standInChampionCount}× Stand-in Champion</span>
              )}
              {contract.benched && (
                <span className="tag tag-ko">
                  {pickLang(lang, { fr: "BANC", en: "BENCH", es: "BANQUILLO", pt: "BANCO", ru: "ЗАПАС", de: "BANK" })}
                </span>
              )}
              {state.benchReason === "behavior" && (
                <span className="tag tag-ko">
                  ⚠️ {pickLang(lang, { fr: "Bench comportemental", en: "Behavioral bench", es: "Banquillo disciplinario", pt: "Banco disciplinar", ru: "Запас (поведение)", de: "Verhaltens-Bank" })}
                </span>
              )}
              {rival && (
                <span className="tag tag-gold">
                  ⚔️ {pickLang(lang, { fr: "Rival Derby", en: "Derby Rival", es: "Rival Derbi", pt: "Rival Dérbi", ru: "Дерби-соперник", de: "Derby-Rivale" })}: {rival}
                </span>
              )}
              {lk.locked && (
                <span
                  className="tag tag-ko"
                  title={pickLang(lang, {
                    fr: `Transfert tardif avant ${lk.upcomingMajorName} = perte slot direct (RMR requis)`,
                    en: `Late transfer before ${lk.upcomingMajorName} forfeits direct invite (RMR required)`,
                    es: `Fichaje tardío antes de ${lk.upcomingMajorName} pierde plaza directa`,
                    pt: `Transferência tardia antes de ${lk.upcomingMajorName} perde vaga direta`,
                    ru: `Поздний трансфер до ${lk.upcomingMajorName} лишает прямого инвайта`,
                    de: `Später Transfer vor ${lk.upcomingMajorName} kostet den Direktplatz`
                  })}
                >
                  ⚠️ Roster Lock ({lk.upcomingMajorName})
                </span>
              )}
            </div>
            <div className="muted" style={{ overflowWrap: "anywhere" }}>
              {pickLang(lang, { fr: "Salaire", en: "Salary", es: "Salario", pt: "Salário", ru: "ЗП", de: "Gehalt" })}:{" "}
              <strong>{formatMoney(contract.salary, lang)}{perMonth}</strong> •{" "}
              {pickLang(lang, { fr: "Restant", en: "Left", es: "Restante", pt: "Restante", ru: "Осталось", de: "Verbleibend" })}:{" "}
              <strong>{formatDuration(contract.monthsLeft)}</strong> ({contract.yearsTotal} {yearLabel}) •{" "}
              {pickLang(lang, { fr: "Joué", en: "Played", es: "Jugado", pt: "Jogado", ru: "Сыграно", de: "Gespielt" })}:{" "}
              <strong>{contract.monthsPlayed} {monthUnit}</strong>
            </div>
          </div>
        </div>
        {evalInfo && (
          <span className={`tag ${evalInfo.tagClass}`} style={{ fontSize: 12 }}>
            {pickLang(lang, { fr: "Coach", en: "Coach", es: "Coach", pt: "Coach", ru: "Тренер", de: "Coach" })}: {evalInfo.label}
          </span>
        )}
      </div>

      {lockerWarnings > 0 && (
        <div className="schedule-box" style={{ borderLeft: "3px solid var(--red)", marginBottom: 12 }}>
          <strong style={{ color: "var(--red)" }}>
            🚨 {pickLang(lang, {
              fr: `Alerte Vestiaire (${lockerWarnings} avertissement${lockerWarnings > 1 ? "s" : ""})`,
              en: `Locker Alert (${lockerWarnings} warning${lockerWarnings > 1 ? "s" : ""})`,
              es: `Alerta Vestuario (${lockerWarnings} aviso${lockerWarnings > 1 ? "s" : ""})`,
              pt: `Alerta Vestiário (${lockerWarnings} aviso${lockerWarnings > 1 ? "s" : ""})`,
              ru: `Тревога в раздевалке (${lockerWarnings} пред.)`,
              de: `Kabinen-Alarm (${lockerWarnings} Warnung${lockerWarnings > 1 ? "en" : ""})`
            })}
          </strong>
          <div className="muted" style={{ marginTop: 2 }}>
            {pickLang(lang, {
              fr: `Attitude actuelle : ${attitudeScore}%. Un nouvel écart peut déclencher un bench ou une rupture.`,
              en: `Current attitude: ${attitudeScore}%. Another slip may trigger a benching or release.`,
              es: `Actitud actual: ${attitudeScore}%. Otro fallo puede causar banquillo o despido.`,
              pt: `Atitude atual: ${attitudeScore}%. Novo deslize pode gerar banco ou dispensa.`,
              ru: `Текущий настрой: ${attitudeScore}%. Новое нарушение грозит запасом или киком.`,
              de: `Aktuelle Einstellung: ${attitudeScore}%. Ein weiterer Vorfall droht mit Bank oder Kick.`
            })}
          </div>
        </div>
      )}

      {evalInfo && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
            <span>{pickLang(lang, { fr: "Confiance GM / Coach", en: "GM / Coach Trust", es: "Confianza GM / Coach", pt: "Confiança GM / Coach", ru: "Доверие GM / тренера", de: "GM-/Coach-Vertrauen" })}</span>
            <strong>{contract.trust}%</strong>
          </div>
          <div
            role="progressbar"
            aria-label={pickLang(lang, { fr: "Confiance GM / Coach", en: "GM / Coach Trust", es: "Confianza GM / Coach", pt: "Confiança GM / Coach", ru: "Доверие GM / тренера", de: "GM-/Coach-Vertrauen" })}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(clamp(contract.trust, 0, 100))}
            style={{ width: "100%", height: 10, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}
          >
            <div
              style={{
                width: `${clamp(contract.trust, 0, 100)}%`,
                height: "100%",
                background: evalInfo.barColor,
                transition: "width 0.25s ease"
              }}
            />
          </div>
        </div>
      )}

      <div className="schedule-box" style={{ marginBottom: 12 }}>
        <strong style={{ display: "block", marginBottom: 8 }}>
          🎯 {pickLang(lang, {
            fr: "Objectifs de saison",
            en: "Season Objectives",
            es: "Objetivos de temporada",
            pt: "Objetivos da temporada",
            ru: "Цели сезона",
            de: "Saisonziele"
          })}
        </strong>
        <div className="grid-auto" style={{ gap: 8 }}>
          <div className="muted">
            {careerRating >= contract.minRating ? "✅" : "⬜"} Rating ≥ <strong>{contract.minRating.toFixed(2)}</strong>{" "}
            <span className="tag">{careerRating.toFixed(2)}</span>
          </div>
          <div className="muted">
            {contract.matchesInTeam >= contract.minMatches ? "✅" : "⬜"}{" "}
            {pickLang(lang, { fr: "Matchs", en: "Matches", es: "Partidos", pt: "Jogos", ru: "Матчи", de: "Matches" })} ≥ <strong>{contract.minMatches}</strong>{" "}
            <span className="tag">{contract.matchesInTeam}/{contract.minMatches}</span>
          </div>
          <div className="muted">
            {state.pracLevel >= contract.minPrac ? "✅" : "⬜"} PRAC ≥ <strong>{contract.minPrac}</strong>{" "}
            <span className="tag">{state.pracLevel}/{contract.minPrac}</span>
          </div>
          <div className="muted">
            {chemistry >= contract.minChemistry ? "✅" : "⬜"}{" "}
            {pickLang(lang, { fr: "Chimie", en: "Chem", es: "Química", pt: "Química", ru: "Химия", de: "Chemie" })} ≥ <strong>{contract.minChemistry}%</strong>{" "}
            <span className="tag">{chemistry}%</span>
          </div>
        </div>
      </div>

      {contract.isTop5 && (
        <div className="schedule-box" style={{ borderLeftColor: "var(--gold, #f59e0b)", marginBottom: 12 }}>
          <strong style={{ display: "block", marginBottom: 6 }}>
            🏆 {pickLang(lang, {
              fr: "Objectif Top 5 Mondial",
              en: "World Top 5 Objective",
              es: "Objetivo Top 5 Mundial",
              pt: "Objetivo Top 5 Mundial",
              ru: "Цель Топ-5 мира",
              de: "Welt-Top-5-Ziel"
            })}
          </strong>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
            <span>
              {okMajors ? "✅" : "⬜"}{" "}
              <strong>{pickLang(lang, { fr: "2 Majors en 2 ans", en: "2 Majors in 2 yrs", es: "2 Majors en 2 años", pt: "2 Majors em 2 anos", ru: "2 Major за 2 г.", de: "2 Majors in 2 J." })}</strong>{" "}
              ({majorsInTeam}/2)
            </span>
            <span>{okRating ? "✅" : "⬜"} Rating ≥ <strong>1.16</strong> ({careerRating.toFixed(2)})</span>
            <span>{okChem ? "✅" : "⬜"} {pickLang(lang, { fr: "Chimie", en: "Chem", es: "Química", pt: "Química", ru: "Химия", de: "Chemie" })} ≥ <strong>70%</strong> ({chemistry}%)</span>
          </div>
        </div>
      )}

      {contract.replaced5Star && (() => {
        const rep = contract.replaced5Star;
        const majorsSince = state.majorsWon - rep.majorsAtSign;
        const mvpsSince = state.mvps - rep.mvpsAtSign;
        const y1Done = majorsSince >= 1 && mvpsSince >= 1;
        const goatDone = majorsSince >= 2 && mvpsSince >= 3 && state.sTierWins >= 4;

        return !y1Done ? (
          <div className="schedule-box" style={{ borderLeftColor: "var(--red, #ef4444)", marginBottom: 12 }}>
            <strong style={{ display: "block", marginBottom: 6 }}>
              🔥 {pickLang(lang, {
                fr: `An 1 obligatoire — Tu remplaces ${rep.name}`,
                en: `Year 1 mandate — Replacing ${rep.name}`,
                es: `Año 1 obligatorio — Sustituyes a ${rep.name}`,
                pt: `Ano 1 obrigatório — Substituindo ${rep.name}`,
                ru: `Год 1 обязателен — замена ${rep.name}`,
                de: `Jahr 1 Pflicht — Nachfolger von ${rep.name}`
              })}{" "}
              ({(() => {
                const sp = splitStars(rep.stars);
                return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
              })()})
            </strong>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
              <span>{majorsSince >= 1 ? "✅" : "⬜"} <strong>1 Major</strong> ({majorsSince}/1)</span>
              <span>{mvpsSince >= 1 ? "✅" : "⬜"} <strong>1 MVP</strong> ({mvpsSince}/1)</span>
            </div>
          </div>
        ) : (
          <div className="schedule-box" style={{ borderLeftColor: "#a855f7", marginBottom: 12 }}>
            <strong style={{ display: "block", marginBottom: 6 }}>
              👑 {pickLang(lang, {
                fr: `Quête « GOAT de la Team » ${goatDone ? "— ACCOMPLIE !" : `(${rep.name})`}`,
                en: `Team GOAT Quest ${goatDone ? "— COMPLETE!" : `(${rep.name})`}`,
                es: `Misión GOAT del equipo ${goatDone ? "— ¡COMPLETADA!" : `(${rep.name})`}`,
                pt: `Missão GOAT do time ${goatDone ? "— CONCLUÍDA!" : `(${rep.name})`}`,
                ru: `Квест GOAT команды ${goatDone ? "— ВЫПОЛНЕН!" : `(${rep.name})`}`,
                de: `Team-GOAT-Quest ${goatDone ? "— ERLEDIGT!" : `(${rep.name})`}`
              })}
            </strong>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
              <span>{majorsSince >= 2 ? "✅" : "⬜"} <strong>2+ Majors</strong> ({majorsSince}/2)</span>
              <span>{mvpsSince >= 3 ? "✅" : "⬜"} <strong>3+ MVPs</strong> ({mvpsSince}/3)</span>
              <span>{state.sTierWins >= 4 ? "✅" : "⬜"} <strong>Grand Slam (4 S-Tier)</strong> ({state.sTierWins}/4)</span>
            </div>
          </div>
        );
      })()}

      {children}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn-primary btn-sm" style={{ whiteSpace: "normal", maxWidth: "100%" }} disabled={state.ap < 1} onClick={handleTeamBuilding}>
          🤝 {pickLang(lang, { fr: "Team building", en: "Team building", es: "Team building", pt: "Team building", ru: "Тимбилдинг", de: "Teambuilding" })} (-1 {apUnit})
        </button>
        <button
          type="button"
          className="btn btn-sm"
          style={{ whiteSpace: "normal", maxWidth: "100%" }}
          disabled={contract.monthsLeft > 6}
          onClick={() => applyEngineAction(triggerEarlyContractExtension(state, lang))}
          title={pickLang(lang, {
            fr: "Prolonger +12 mois (+15% salaire) quand ≤ 6 mois restants",
            en: "Extend +12 mo (+15% salary) with ≤ 6 months left",
            es: "Ampliar +12m (+15% salario) con ≤ 6 meses",
            pt: "Estender +12m (+15% salário) com ≤ 6 meses",
            ru: "Продлить +12м (+15% ЗП) при ≤ 6 мес.",
            de: "+12M (+15% Gehalt) bei ≤ 6 Mon. Rest"
          })}
        >
          ✍️ {pickLang(lang, { fr: "Prolonger +12m (+15%)", en: "Extend +12m (+15%)", es: "Ampliar +12m (+15%)", pt: "Estender +12m (+15%)", ru: "Продлить +12м (+15%)", de: "Verlängern +12M (+15%)" })}
        </button>
        <button
          type="button"
          className="btn btn-sm"
          style={{ whiteSpace: "normal", maxWidth: "100%" }}
          disabled={state.franchiseTeam === contract.teamName}
          title={pickLang(lang, {
            fr: "Nécessite Rating ≥ 1.12, 5+ matchs & Suspicion < 20%",
            en: "Requires Rating ≥ 1.12, 5+ matches & Suspicion < 20%",
            es: "Requiere Rating ≥ 1.12, 5+ partidos y Sospecha < 20%",
            pt: "Requer Rating ≥ 1.12, 5+ jogos e Suspeita < 20%",
            ru: "Нужен Rating ≥ 1.12, 5+ матчей и Подозрение < 20%",
            de: "Benötigt Rating ≥ 1.12, 5+ Matches & Verdacht < 20%"
          })}
          onClick={() => applyEngineAction(claimFranchisePlayerClause(state, lang))}
        >
          {state.franchiseTeam === contract.teamName
            ? `⭐ ${pickLang(lang, { fr: "Franchise Player Actif", en: "Franchise Player Active", es: "Jugador Franquicia Activo", pt: "Franchise Player Ativo", ru: "Франшиза активна", de: "Franchise-Player aktiv" })}`
            : `⭐ ${pickLang(lang, { fr: "Clause Franchise", en: "Franchise Clause", es: "Cláusula Franquicia", pt: "Cláusula Franquia", ru: "Статус франшизы", de: "Franchise-Klausel" })} (+${formatMoney(2500, lang)})`}
        </button>
        <button
          type="button"
          className="btn btn-sm"
          style={{ whiteSpace: "normal", maxWidth: "100%" }}
          disabled={Boolean(contract.mvpBonus) || contract.benched}
          title={pickLang(lang, {
            fr: "Requiert 35+ Rép ou 1.06+ Rating",
            en: "Requires 35+ Rep or 1.06+ Rating",
            es: "Requiere 35+ Rep o 1.06+ Rating",
            pt: "Requer 35+ Rep ou 1.06+ Rating",
            ru: "Нужно 35+ реп. или 1.06+ Rating",
            de: "Benötigt 35+ Rep oder 1.06+ Rating"
          })}
          onClick={() => applyEngineAction(negotiateContractExtraClause(state, "mvp_bonus", lang))}
        >
          {contract.mvpBonus
            ? `✓ ${pickLang(lang, { fr: "Prime MVP", en: "MVP Bonus", es: "Bono MVP", pt: "Bônus MVP", ru: "Бонус MVP", de: "MVP-Bonus" })} (+${formatMoney(contract.mvpBonus, lang)})`
            : `⭐ ${pickLang(lang, { fr: "Clause Prime MVP", en: "MVP Bonus Clause", es: "Cláusula Bono MVP", pt: "Cláusula Bônus MVP", ru: "Бонус MVP", de: "MVP-Bonus-Klausel" })}`}
        </button>
        <button
          type="button"
          className="btn btn-sm"
          style={{ whiteSpace: "normal", maxWidth: "100%" }}
          disabled={Boolean(contract.antiPoach) || contract.benched}
          title={pickLang(lang, {
            fr: "Requiert 35+ Rép ou 1.06+ Rating (+8% salaire & buyout +35%)",
            en: "Requires 35+ Rep or 1.06+ Rating (+8% salary & buyout +35%)",
            es: "Requiere 35+ Rep o 1.06+ Rating (+8% salario y buyout +35%)",
            pt: "Requer 35+ Rep ou 1.06+ Rating (+8% salário e buyout +35%)",
            ru: "Нужно 35+ реп. или 1.06+ Rating (+8% ЗП и выкуп +35%)",
            de: "Benötigt 35+ Rep oder 1.06+ Rating (+8% Gehalt & Buyout +35%)"
          })}
          onClick={() => applyEngineAction(negotiateContractExtraClause(state, "anti_poach", lang))}
        >
          {contract.antiPoach
            ? `✓ ${pickLang(lang, { fr: "Clause Anti-Poach Active", en: "Anti-Poach Active", es: "Anti-Poach Activa", pt: "Anti-Poach Ativa", ru: "Анти-выкуп активен", de: "Anti-Poach aktiv" })}`
            : `🛡️ ${pickLang(lang, { fr: "Clause Anti-Poach", en: "Anti-Poach Clause", es: "Cláusula Anti-Poach", pt: "Cláusula Anti-Poach", ru: "Анти-выкуп", de: "Anti-Poach-Klausel" })}`}
        </button>
        <button
          className="btn btn-danger btn-sm"
          style={{ whiteSpace: "normal", maxWidth: "100%" }}
          disabled={contract.monthsPlayed < 12}
          title={contract.monthsPlayed < 12
            ? pickLang(lang, {
                fr: "Verrouillé pendant l'An 1 (< 12 mois)",
                en: "Locked during Year 1 (< 12 months)",
                es: "Bloqueado durante el Año 1 (< 12 meses)",
                pt: "Bloqueado no Ano 1 (< 12 meses)",
                ru: "Закрыто в 1-й год (< 12 мес.)",
                de: "In Jahr 1 gesperrt (< 12 Monate)"
              })
            : pickLang(lang, {
                fr: "Demander un transfert (-3 Rep)",
                en: "Request a transfer (-3 Rep)",
                es: "Pedir traspaso (-3 Rep)",
                pt: "Pedir transferência (-3 Rep)",
                ru: "Запросить трансфер (-3 Реп.)",
                de: "Transfer anfragen (-3 Rep)"
              })}
          onClick={handleTradeRequest}
        >
          {contract.monthsPlayed < 12
            ? pickLang(lang, {
                fr: `🔒 Transfert verrouillé (${contract.monthsPlayed}/12 mois)`,
                en: `🔒 Transfer locked (${contract.monthsPlayed}/12 mo)`,
                es: `🔒 Traspaso bloqueado (${contract.monthsPlayed}/12m)`,
                pt: `🔒 Troca bloqueada (${contract.monthsPlayed}/12m)`,
                ru: `🔒 Трансфер закрыт (${contract.monthsPlayed}/12м)`,
                de: `🔒 Transfer gesperrt (${contract.monthsPlayed}/12M)`
              })
            : pickLang(lang, { fr: "🔄 Demander un transfert", en: "🔄 Request Trade", es: "🔄 Pedir traspaso", pt: "🔄 Pedir troca", ru: "🔄 Запросить трейд", de: "🔄 Trade anfragen" })}
        </button>
        {contract.monthsPlayed >= 12 && !contract.benched && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            disabled={state.loyaltyBonusYear === state.year}
            onClick={() => applyEngineAction(claimAnnualLoyaltyBonus(state, lang))}
          >
            {state.loyaltyBonusYear === state.year
              ? `✓ ${pickLang(lang, { fr: "Bonus Fidélité perçu", en: "Loyalty Bonus Claimed", es: "Bono Fidelidad cobrado", pt: "Bônus Lealdade recebido", ru: "Бонус лояльности получен", de: "Treuebonus erhalten" })}`
              : `🏅 ${pickLang(lang, { fr: "Bonus Fidélité Annuel", en: "Annual Loyalty Bonus", es: "Bono Fidelidad Anual", pt: "Bônus Lealdade Anual", ru: "Годовой бонус", de: "Jahres-Treuebonus" })}`}
          </button>
        )}
      </div>
    </div>
  );
}
