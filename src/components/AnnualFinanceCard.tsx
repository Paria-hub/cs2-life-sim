import { computeAnnualFinanceRecap } from "../engine/r110InsightsEngine";
import { formatMoney } from "../engine/utils";
import { pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";

interface Props {
  state: PlayerState;
  lang: LangCode;
  notify?: (msg: string) => void;
}

export function AnnualFinanceCard({ state, lang, notify }: Props) {
  const recap = computeAnnualFinanceRecap(state, lang);

  const exportCsv = () => {
    try {
      const blob = new Blob([recap.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cs2-finance-${state.year}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify?.(pickLang(lang, {
        fr: `CSV ${state.year} téléchargé.`,
        en: `${state.year} CSV downloaded.`,
        es: `CSV ${state.year} descargado.`,
        pt: `CSV ${state.year} baixado.`,
        ru: `CSV за ${state.year} скачан.`,
        de: `CSV ${state.year} heruntergeladen.`
      }));
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="schedule-box" style={{ marginTop: 12, marginBottom: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
        <strong style={{ fontSize: 12.5 }}>
          📊 {pickLang(lang, {
            fr: `Bilan Financier ${state.year}`,
            en: `${state.year} Financial Recap`,
            es: `Balance Financiero ${state.year}`,
            pt: `Balanço Financeiro ${state.year}`,
            ru: `Финансовый итог ${state.year}`,
            de: `Finanzbilanz ${state.year}`
          })}
        </strong>
        <button type="button" className="btn btn-sm" onClick={exportCsv}>
          ⬇ CSV
        </button>
      </div>
      <div style={{ display: "grid", gap: 4, fontSize: 11.5 }}>
        {recap.rows.map((r) => (
          <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <span className="muted">{r.label}</span>
            <strong style={{ fontFamily: "var(--mono)", color: r.amount < 0 ? "var(--red, #f87171)" : r.amount > 0 ? "var(--green)" : "inherit" }}>
              {r.amount >= 0 ? "+" : ""}{formatMoney(r.amount, lang)}
            </strong>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 4, marginTop: 2 }}>
          <strong>NET</strong>
          <strong style={{ fontFamily: "var(--mono)", color: recap.net >= 0 ? "var(--green)" : "var(--red, #f87171)" }}>
            {recap.net >= 0 ? "+" : ""}{formatMoney(recap.net, lang)}
          </strong>
        </div>
      </div>
    </div>
  );
}
