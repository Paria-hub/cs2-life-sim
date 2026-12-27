import type { LangCode } from "../../../i18n";
import { pickLang } from "../../../i18n/uiText";
import { AGENT_TIERS, BRAND_SPONSORS, hireAgent, signBrandSponsor } from "../../../engine/proCareerEngine";
import { claimAgentAnnualGoal, getAgentAnnualGoal, getAgentMercatoPerks } from "../../../engine/mercatoEngine";
import { respondIncomingOffer } from "../../../engine/mentorsAndCraftEngine";
import { formatMoney } from "../../../engine/utils";
import type { PlayerState } from "../../../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onUpdate: (next: PlayerState, log?: string) => void;
  applyEngineAction: (res: { ok: boolean; next: PlayerState; msg: string }) => void;
  notify: (msg: string) => void;
}

export function ContractsAgentCard({ state, lang, onUpdate, applyEngineAction, notify }: Props) {
  return (
    <>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
          <h3 style={{ margin: 0 }}>
            🤝 {pickLang(lang, {
              fr: "Agent Esport & Sponsors Personnels",
              en: "Esports Agent & Personal Sponsors",
              es: "Agente Esport y Patrocinadores",
              pt: "Agente Esport e Patrocinadores",
              ru: "Киберспортивный агент и спонсоры",
              de: "Esports-Agent & Sponsoren"
            })}
          </h3>
          <span className="tag tag-gold">
            {(() => {
              const curTier = state.agentTier ?? 0;
              const tierLabel =
                curTier === 1
                  ? pickLang(lang, { fr: "Agent Local", en: "Local Agent", es: "Agente Local", pt: "Agente Local", ru: "Локальный агент", de: "Lokaler Agent" })
                  : curTier === 2
                    ? pickLang(lang, { fr: "Agent EU", en: "EU Agent", es: "Agente EU", pt: "Agente EU", ru: "EU-агент", de: "EU-Agent" })
                    : curTier === 3
                      ? pickLang(lang, { fr: "Agence Tier 1", en: "Tier 1 Agency", es: "Agencia Tier 1", pt: "Agência Tier 1", ru: "Агентство Tier 1", de: "Tier-1-Agentur" })
                      : pickLang(lang, { fr: "Sans Agent", en: "No Agent", es: "Sin Agente", pt: "Sem Agente", ru: "Без агента", de: "Ohne Agent" });
              const pk = getAgentMercatoPerks(state.agentTier);
              const aiTag = pickLang(lang, { fr: "IA", en: "AI", es: "IA", pt: "IA", ru: "ИИ", de: "KI" });
              const negTag = pickLang(lang, { fr: "négo", en: "raise", es: "mej.", pt: "aum.", ru: "ЗП", de: "Geh." });
              return pk.salaryBonusPct > 0
                ? `${tierLabel} • +${pk.salaryBonusPct}% ${negTag} / -${Math.round(pk.tradeBlockShield * 100)}% TB / +${Math.round(pk.proposalBoost * 100)}% ${aiTag}`
                : tierLabel;
            })()}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {AGENT_TIERS.map((ag) => {
            const owned = (state.agentTier ?? 0) >= ag.tier;
            const pk = getAgentMercatoPerks(ag.tier);
            const agName =
              ag.tier === 1
                ? pickLang(lang, { fr: "Agent Local", en: "Local Agent", es: "Agente Local", pt: "Agente Local", ru: "Локальный агент", de: "Lokaler Agent" })
                : ag.tier === 2
                  ? pickLang(lang, { fr: "Agent EU", en: "EU Agent", es: "Agente EU", pt: "Agente EU", ru: "EU-агент", de: "EU-Agent" })
                  : pickLang(lang, { fr: "Agence Tier 1", en: "Tier 1 Agency", es: "Agencia Tier 1", pt: "Agência Tier 1", ru: "Агентство Tier 1", de: "Tier-1-Agentur" });
            const commLabel = pickLang(lang, { fr: "comm.", en: "cut", es: "com.", pt: "com.", ru: "ком.", de: "Prov." });
            const negLabel = pickLang(lang, { fr: "négo", en: "raise", es: "mej.", pt: "aum.", ru: "ЗП", de: "Geh." });
            const cannotHire = owned || state.elo < ag.minElo || state.money < ag.signCost;
            return (
              <button
                key={ag.tier}
                className={`btn btn-sm ${owned ? "btn-primary" : ""}`}
                disabled={cannotHire}
                onClick={() => {
                  const res = hireAgent(state, ag.tier);
                  if (!res.ok) { notify(res.reason ?? pickLang(lang, { fr: "Impossible", en: "Unavailable", es: "No disponible", pt: "Indisponível", ru: "Недоступно", de: "Nicht möglich" })); return; }
                  const msg = pickLang(lang, {
                    fr: `🤝 Agent recruté : ${agName} (+${pk.salaryBonusPct}% négo, -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% IA).`,
                    en: `🤝 Agent hired: ${agName} (+${pk.salaryBonusPct}% raise, -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% AI).`,
                    es: `🤝 Agente contratado: ${agName} (+${pk.salaryBonusPct}% mej., -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% IA).`,
                    pt: `🤝 Agente contratado: ${agName} (+${pk.salaryBonusPct}% aum., -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% IA).`,
                    ru: `🤝 Агент нанят: ${agName} (+${pk.salaryBonusPct}% ЗП, -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% ИИ).`,
                    de: `🤝 Agent verpflichtet: ${agName} (+${pk.salaryBonusPct}% Geh., -${Math.round(pk.tradeBlockShield * 100)}% TB, +${Math.round(pk.proposalBoost * 100)}% KI).`
                  });
                  onUpdate(res.next, msg);
                  notify(msg);
                }}
              >
                {owned
                  ? `✓ ${agName} (${ag.cutPct}% ${commLabel} · +${ag.negBonusPct}% ${pickLang(lang, { fr: "cont.", en: "sign", es: "cont.", pt: "cont.", ru: "контр.", de: "Vertr." })} / +${pk.salaryBonusPct}% ${negLabel})`
                  : `${agName} (${ag.cutPct}% ${commLabel} · +${ag.negBonusPct}% ${pickLang(lang, { fr: "cont.", en: "sign", es: "cont.", pt: "cont.", ru: "контр.", de: "Vertr." })} / +${pk.salaryBonusPct}% ${negLabel} · ${formatMoney(ag.signCost, lang)}, ${ag.minElo}+ Elo)`}
              </button>
            );
          })}
        </div>
        {(() => {
          const agGoal = getAgentAnnualGoal(state, lang);
          if (!agGoal.active) return null;
          const goalText =
            agGoal.code === "t3"
              ? pickLang(lang, { fr: "Rating ≥ 1.15 ou 1 Major", en: "Rating ≥ 1.15 or 1 Major", es: "Rating ≥ 1.15 o 1 Major", pt: "Rating ≥ 1.15 ou 1 Major", ru: "Рейтинг ≥ 1.15 или 1 Major", de: "Rating ≥ 1.15 oder 1 Major" })
              : agGoal.code === "t2"
                ? pickLang(lang, { fr: "Elo ≥ 2600 ou 1 S-Tier", en: "Elo ≥ 2600 or 1 S-Tier", es: "Elo ≥ 2600 o 1 S-Tier", pt: "Elo ≥ 2600 ou 1 S-Tier", ru: "Elo ≥ 2600 или 1 S-Tier", de: "Elo ≥ 2600 oder 1 S-Tier" })
                : pickLang(lang, { fr: "Rating ≥ 1.10", en: "Rating ≥ 1.10", es: "Rating ≥ 1.10", pt: "Rating ≥ 1.10", ru: "Рейтинг ≥ 1.10", de: "Rating ≥ 1.10" });
          return (
            <div className="schedule-box" style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 12 }}>
              <span>
                🎯 {pickLang(lang, { fr: "Objectif annuel agent :", en: "Agent annual goal:", es: "Meta anual agente:", pt: "Meta anual agente:", ru: "Цель агента:", de: "Agent-Jahresziel:" })}{" "}
                <strong>{goalText}</strong> (+{formatMoney(agGoal.bonusCash, lang)} / -3% {pickLang(lang, { fr: "comm.", en: "cut", es: "com.", pt: "com.", ru: "ком.", de: "Prov." })})
              </span>
              {agGoal.claimed ? (
                <span className="tag tag-ok">✓ {pickLang(lang, { fr: "Validé", en: "Claimed", es: "Cobrado", pt: "Resgatado", ru: "Получено", de: "Eingelöst" })}</span>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!agGoal.met}
                  onClick={() => applyEngineAction(claimAgentAnnualGoal(state, lang))}
                >
                  🎁 {pickLang(lang, { fr: "Réclamer", en: "Claim", es: "Reclamar", pt: "Resgatar", ru: "Забрать", de: "Abholen" })}
                </button>
              )}
            </div>
          );
        })()}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 8 }}>
          {BRAND_SPONSORS.map((sp) => {
            const active = (state.activeBrandSponsors ?? []).find((a) => a.id === sp.id);
            return (
              <div key={sp.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                  <strong>{sp.name}</strong>
                  <span className={`tag ${sp.isRisky ? "tag-ko" : "tag-ok"}`}>{formatMoney(sp.monthlyCash, lang)}/m</span>
                </div>
                <div className="muted" style={{ fontSize: "0.82rem", margin: "4px 0" }}>
                  Min {sp.minFans.toLocaleString()} fans • {sp.minStreams} {pickLang(lang, { fr: "stream(s)/mois", en: "stream(s)/mo", es: "stream(s)/mes", pt: "stream(s)/mês", ru: "стрим(ов)/мес", de: "Stream(s)/Mon." })} • {sp.months} {pickLang(lang, { fr: "mois", en: "mo", es: "meses", pt: "meses", ru: "мес.", de: "Mon." })}
                </div>
                <button
                  className={`btn btn-sm ${active ? "btn-primary" : ""}`}
                  disabled={Boolean(active) || state.fans < sp.minFans}
                  onClick={() => {
                    const res = signBrandSponsor(state, sp.id);
                    if (!res.ok) { notify(res.reason ?? pickLang(lang, { fr: "Impossible", en: "Unavailable", es: "No disponible", pt: "Indisponível", ru: "Недоступно", de: "Nicht möglich" })); return; }
                    onUpdate(res.next, `💼 ${pickLang(lang, { fr: "Sponsor signé", en: "Sponsor signed", es: "Patrocinio firmado", pt: "Patrocínio assinado", ru: "Спонсор подписан", de: "Sponsor unterschrieben" })}: ${sp.name} (${formatMoney(sp.monthlyCash, lang)}/m).`);
                    notify(`${sp.name}!`);
                  }}
                >
                  {active
                    ? `✓ ${pickLang(lang, { fr: "Actif", en: "Active", es: "Activo", pt: "Ativo", ru: "Активен", de: "Aktiv" })} (${active.monthsLeft}m)`
                    : pickLang(lang, { fr: "Signer Sponsor", en: "Sign Sponsor", es: "Firmar Sponsor", pt: "Assinar Sponsor", ru: "Подписать", de: "Unterschreiben" })}
                </button>
              </div>
            );
          })}
        </div>

        {(state.majorStickers ?? []).length > 0 && (
          <div style={{ marginTop: 12 }}>
            <strong>🏷️ {pickLang(lang, { fr: "Stickers de Major", en: "Major Stickers", es: "Stickers de Major", pt: "Stickers de Major", ru: "Стикеры Major", de: "Major-Sticker" })} ({state.majorStickers?.length})</strong>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {(state.majorStickers ?? []).slice(0, 6).map((st, idx) => (
                <span key={`${st.year}-${idx}`} className="tag tag-gold">
                  {st.rarity} • {st.majorName} ({st.team}) — {formatMoney(st.passiveIncome, lang)}/m ({st.monthsLeft}m)
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {state.incomingOffer && (
        <div className="card" style={{ borderLeft: "3px solid var(--gold)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <strong>📩 {pickLang(lang, { fr: "Offre Entrante", en: "Incoming Offer", es: "Oferta Entrante", pt: "Oferta Recebida", ru: "Входящее предложение", de: "Eingehendes Angebot" })}: {state.incomingOffer.country} {state.incomingOffer.teamName} (Tier {state.incomingOffer.tier})</strong>
              <div className="muted" style={{ fontSize: 12 }}>
                {formatMoney(state.incomingOffer.salary, lang)}/{pickLang(lang, { fr: "mois", en: "mo", es: "mes", pt: "mês", ru: "мес.", de: "Mon." })} • {state.incomingOffer.months} {pickLang(lang, { fr: "mois", en: "mo", es: "meses", pt: "meses", ru: "мес.", de: "Mon." })}
              </div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const res = respondIncomingOffer(state, true);
                  if (res.ok) onUpdate(res.next, `📩 ${state.incomingOffer?.teamName}!`);
                }}
              >
                {pickLang(lang, { fr: "Accepter", en: "Accept", es: "Aceptar", pt: "Aceitar", ru: "Принять", de: "Annehmen" })}
              </button>
              <button
                className="btn btn-sm"
                onClick={() => {
                  const res = respondIncomingOffer(state, false);
                  if (res.ok) onUpdate(res.next, `📩 ${pickLang(lang, { fr: "Offre déclinée.", en: "Offer declined.", es: "Oferta rechazada.", pt: "Oferta recusada.", ru: "Предложение отклонено.", de: "Angebot abgelehnt." })}`);
                }}
              >
                {pickLang(lang, { fr: "Refuser", en: "Decline", es: "Rechazar", pt: "Recusar", ru: "Отклонить", de: "Ablehnen" })}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
