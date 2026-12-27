import { Award } from "lucide-react";
import { AGENT_TIERS, BRAND_SPONSORS, signBrandSponsor } from "../../../engine/proCareerEngine";
import {
  getSponsorEraCap,
  getSponsorNegCooldownKey,
  MAX_SPONSOR_MONTHS_LEFT,
  negotiateBrandSponsor,
  type SponsorLeverId
} from "../../../engine/sponsorNegotiationEngine";
import { formatMoney } from "../../../engine/utils";
import { getIntlLocale, pickLang } from "../../../i18n/uiText";
import type { LangCode, PlayerState } from "../../../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function SponsorNegotiationCard({ state, lang, onUpdate, notify }: Props) {
  const active = state.activeBrandSponsors ?? [];
  const usedThisMonth = state.lastSponsorNegKey === getSponsorNegCooldownKey(state.year, state.month);
  const blocked = state.ended || Boolean(state.banType) || (state.hackusations ?? 0) > 0;
  const cashCap = getSponsorEraCap(state.year);
  const perMonth = pickLang(lang, { fr: "/m", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." });
  const agentMult = AGENT_TIERS.find((a) => a.tier === (state.agentTier ?? 0))?.sponsorMult ?? 1;
  const teamRank = state.contract ? state.worldState?.teams[state.contract.teamName]?.rank : undefined;

  const handleSign = (id: string, name: string) => {
    const res = signBrandSponsor(state, id, lang);
    if (!res.ok) {
      notify(res.reason ?? pickLang(lang, { fr: "Sponsor indisponible", en: "Sponsor unavailable", es: "No disponible", pt: "Indisponível", ru: "Недоступно", de: "Nicht verfügbar" }));
      return;
    }
    const msg = pickLang(lang, {
      fr: `🤝 Sponsor marque signé : ${name} !`,
      en: `🤝 Brand sponsor signed: ${name}!`,
      es: `🤝 Patrocinador firmado: ${name}!`,
      pt: `🤝 Patrocinador assinado: ${name}!`,
      ru: `🤝 Контракт со спонсором подписан: ${name}!`,
      de: `🤝 Marken-Sponsor unterzeichnet: ${name}!`
    });
    notify(msg);
    onUpdate(res.next, msg);
  };

  const handleNegotiate = (id: string, lever: SponsorLeverId) => {
    const res = negotiateBrandSponsor(state, id, lever, lang);
    notify(res.msg);
    if (res.ok) onUpdate(res.next, res.msg);
  };

  return (
    <div className="card" style={{ borderLeft: "3px solid var(--accent)", minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
        <div>
          <h3 style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Award size={15} aria-hidden="true" />
            {pickLang(lang, {
              fr: "Sponsors Marques & Négociation (1×/mois)",
              en: "Brand Sponsors & Negotiation (1×/mo)",
              es: "Patrocinadores y Negociación (1×/mes)",
              pt: "Patrocinadores e Negociação (1×/mês)",
              ru: "Бренд-спонсоры и переговоры (1×/мес)",
              de: "Marken-Sponsoren & Verhandlung (1×/Mon.)"
            })}
          </h3>
          <div className="muted" style={{ fontSize: 11.5 }}>
            {active.length}/2 {pickLang(lang, { fr: "actifs", en: "active", es: "activos", pt: "ativos", ru: "актив.", de: "aktiv" })}
          </div>
        </div>
        {usedThisMonth && (
          <span className="tag" style={{ fontSize: 10 }}>
            {pickLang(lang, { fr: "Négocié ce mois", en: "Negotiated this month", es: "Negociado este mes", pt: "Negociado neste mês", ru: "Переговоры были", de: "Diesen Monat genutzt" })}
          </span>
        )}
      </div>

      {active.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
          {active.map((sp) => {
            const safeCash = Number.isFinite(sp.monthlyCash) && sp.monthlyCash > 0 ? sp.monthlyCash : 400;
            const safeMonths = Number.isFinite(sp.monthsLeft) && sp.monthsLeft >= 1 ? sp.monthsLeft : 1;
            const safeStreams = Number.isFinite(sp.minStreams) && sp.minStreams >= 0 ? sp.minStreams : 0;
            return (
              <div key={sp.id} className="schedule-box" style={{ marginBottom: 0, padding: "8px 10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                  <strong style={{ fontSize: 12.5 }}>
                    {sp.name} {sp.isRisky && <span className="tag tag-ko" style={{ fontSize: 9.5 }}>⚠️</span>}
                  </strong>
                  <span className="tag tag-gold" style={{ fontSize: 10, fontFamily: "var(--mono)" }}>
                    {formatMoney(safeCash, lang)}{perMonth} • {safeMonths} {pickLang(lang, { fr: "m", en: "mo", es: safeMonths === 1 ? "mes" : "meses", pt: safeMonths === 1 ? "mês" : "meses", ru: "мес.", de: "Mon." })} • ≥{safeStreams} {pickLang(lang, { fr: "str.", en: "str.", es: "str.", pt: "str.", ru: "стр.", de: "Str." })}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={blocked || usedThisMonth || safeCash >= cashCap}
                    onClick={() => handleNegotiate(sp.id, "raise_pay")}
                  >
                    💰 {pickLang(lang, { fr: "+Mensualité", en: "+Monthly pay", es: "+Pago mensual", pt: "+Mensalidade", ru: "+Выплата", de: "+Monatsgeld" })}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={blocked || usedThisMonth || safeMonths >= MAX_SPONSOR_MONTHS_LEFT}
                    onClick={() => handleNegotiate(sp.id, "extend_term")}
                  >
                    📅 {pickLang(lang, { fr: "+Durée", en: "+Duration", es: "+Duración", pt: "+Duração", ru: "+Срок", de: "+Laufzeit" })}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={blocked || usedThisMonth || safeStreams <= 0}
                    onClick={() => handleNegotiate(sp.id, "reduce_streams")}
                  >
                    🎥 {pickLang(lang, { fr: "-Streams req.", en: "-Min streams", es: "-Streams mín.", pt: "-Streams mín.", ru: "-Мин. стримы", de: "-Min. Streams" })}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {active.length < 2 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {BRAND_SPONSORS.filter((d) => !active.some((a) => a.id === d.id)).map((d) => {
            const fansOk = state.fans >= d.minFans;
            const rankOk = d.minRank === null || (typeof teamRank === "number" && teamRank <= d.minRank);
            const payout = Math.min(6000, Math.round(d.monthlyCash * agentMult));
            const reqLabel = [
              `${d.minFans.toLocaleString(getIntlLocale(lang))} ${pickLang(lang, { fr: "fans", en: "fans", es: "fans", pt: "fãs", ru: "фан.", de: "Fans" })}`,
              d.minRank !== null ? `Top ${d.minRank} HLTV` : "",
              `${d.minStreams} ${pickLang(lang, { fr: "str./m", en: "str./mo", es: "str./mes", pt: "str./mês", ru: "стр./мес", de: "Str./Mon." })}`
            ].filter(Boolean).join(" • ");
            return (
              <button
                key={d.id}
                type="button"
                className="btn btn-sm"
                disabled={blocked || !fansOk || !rankOk}
                title={reqLabel}
                onClick={() => handleSign(d.id, d.name)}
              >
                {!fansOk || !rankOk ? "🔒 " : ""}{d.name} ({formatMoney(payout, lang)}{perMonth})
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
