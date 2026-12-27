import { Handshake } from "lucide-react";
import {
  getContractNegCooldownKey,
  getEraMaxMvpBonus,
  getEraMaxSalary,
  MIN_BUYOUT_CLAUSE,
  negotiateContractLever,
  type ContractLeverId
} from "../../../engine/contractNegotiationEngine";
import { formatMoney } from "../../../engine/utils";
import { computeNegotiationScoutHint } from "../../../engine/em26InsightsEngine";
import { pickLang } from "../../../i18n/uiText";
import type { Contract, LangCode, PlayerState } from "../../../types/game";

interface Props {
  state: PlayerState;
  contract: Contract;
  lang: LangCode;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function ContractsNegotiationCard({ state, contract, lang, onUpdate, notify }: Props) {
  if (contract.benched || state.ended || Boolean(state.banType)) return null;
  const usedThisMonth = contract.lastContractNegKey === getContractNegCooldownKey(state.year, state.month);
  const blockedByTrade = Boolean(state.onTradeBlock);
  const orgBroke = typeof state.orgBudget === "number" && Number.isFinite(state.orgBudget) && state.orgBudget <= 0;

  const eraYear = Number.isFinite(state.year) ? state.year : 2024;
  const curSalary = Number.isFinite(contract.salary) && contract.salary > 0 ? Math.round(contract.salary) : 1000;
  const curBonus = Number.isFinite(contract.mvpBonus ?? 0) && (contract.mvpBonus ?? 0) > 0 ? Math.round(contract.mvpBonus ?? 0) : 0;
  const curBuyout = Number.isFinite(contract.buyoutClause ?? 0) && (contract.buyoutClause ?? 0) > 0 ? Math.round(contract.buyoutClause ?? 0) : curSalary * 18;
  const salaryCapped = curSalary >= getEraMaxSalary(contract.tier, eraYear) || orgBroke;
  const bonusCapped = curBonus >= getEraMaxMvpBonus(contract.tier, eraYear);
  const buyoutFloored = curBuyout <= MIN_BUYOUT_CLAUSE;

  const perMonth = pickLang(lang, { fr: "/m", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." });

  const levers: Array<{ id: ContractLeverId; label: string; hint: string; atLimit: boolean }> = [
    {
      id: "max_salary",
      label: pickLang(lang, {
        fr: "💰 Salaire max",
        en: "💰 Max salary",
        es: "💰 Salario máx.",
        pt: "💰 Salário máx.",
        ru: "💰 Макс. ЗП",
        de: "💰 Höchstgehalt"
      }),
      hint: `${formatMoney(curSalary, lang)}${perMonth}`,
      atLimit: salaryCapped
    },
    {
      id: "mvp_bonus",
      label: pickLang(lang, {
        fr: "⭐ Prime MVP",
        en: "⭐ MVP bonus",
        es: "⭐ Bono MVP",
        pt: "⭐ Bônus MVP",
        ru: "⭐ Бонус MVP",
        de: "⭐ MVP-Bonus"
      }),
      hint: formatMoney(curBonus, lang),
      atLimit: bonusCapped
    },
    {
      id: "low_buyout",
      label: pickLang(lang, {
        fr: "🔓 Buyout bas",
        en: "🔓 Lower buyout",
        es: "🔓 Buyout bajo",
        pt: "🔓 Buyout baixo",
        ru: "🔓 Ниже выкуп",
        de: "🔓 Niedriger Buyout"
      }),
      hint: formatMoney(curBuyout, lang),
      atLimit: buyoutFloored
    }
  ];

  const handleLever = (lever: ContractLeverId) => {
    const res = negotiateContractLever(state, lever, lang);
    notify(res.msg);
    if (res.ok) onUpdate(res.next, res.msg);
  };

  return (
    <div
      className="card"
      style={{
        borderLeft: "3px solid var(--gold)",
        minWidth: 0,
        maxWidth: "100%",
        boxSizing: "border-box"
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
        <strong style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5 }}>
          <Handshake size={15} aria-hidden="true" />
          {pickLang(lang, {
            fr: "Négociation de contrat (1×/mois)",
            en: "Contract Negotiation (1×/mo)",
            es: "Negociación de contrato (1×/mes)",
            pt: "Negociação de contrato (1×/mês)",
            ru: "Переговоры по контракту (1×/мес)",
            de: "Vertragsverhandlung (1×/Mon.)"
          })}
        </strong>
        {blockedByTrade ? (
          <span className="tag tag-ko" style={{ fontSize: 10 }}>
            {pickLang(lang, { fr: "Trade Block", en: "Trade Block", es: "Trade Block", pt: "Trade Block", ru: "Трансферный лист", de: "Trade Block" })}
          </span>
        ) : usedThisMonth ? (
          <span className="tag" style={{ fontSize: 10 }}>
            {pickLang(lang, { fr: "Utilisé ce mois", en: "Used this month", es: "Usado este mes", pt: "Usado neste mês", ru: "Использовано", de: "Genutzt" })}
          </span>
        ) : null}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {levers.map((lv) => (
          <button
            key={lv.id}
            type="button"
            className="btn btn-sm"
            disabled={usedThisMonth || blockedByTrade || lv.atLimit}
            title={lv.hint}
            onClick={() => handleLever(lv.id)}
          >
            {lv.label} <span className="muted" style={{ fontSize: 10.5 }}>({lv.hint})</span>
          </button>
        ))}
      </div>
      <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>
        🕵️ {computeNegotiationScoutHint(state, contract, lang).text}
      </div>
    </div>
  );
}
