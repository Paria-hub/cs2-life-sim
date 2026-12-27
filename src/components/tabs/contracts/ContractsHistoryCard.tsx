import { useState } from "react";
import { Download, Filter } from "lucide-react";
import type { LangCode } from "../../../types/game";
import { buildMercatoCsv, type MercatoHistoryItem } from "../../../engine/mercatoExports";
import {
  filterMercatoHistory,
  sumMercatoNetBalance,
  type MercatoHistoryFilterId
} from "../../../engine/historyFilterEngine";
import { formatMoney } from "../../../engine/utils";
import { pickLang } from "../../../i18n/uiText";

interface Props {
  history: ReadonlyArray<MercatoHistoryItem> | undefined;
  lang: LangCode;
}

const MODE_LABELS: Record<MercatoHistoryItem["mode"], Record<LangCode, string>> = {
  buyout: { fr: "Buyout", en: "Buyout", es: "Cláusula", pt: "Multa", ru: "Выкуп", de: "Buyout" },
  sell: { fr: "Vente", en: "Sale", es: "Venta", pt: "Venda", ru: "Продажа", de: "Verkauf" },
  "2team": { fr: "2 Éq.", en: "2-Team", es: "2 Eq.", pt: "2 Times", ru: "2 ком.", de: "2-Team" },
  "3team": { fr: "3 Éq.", en: "3-Team", es: "3 Eq.", pt: "3 Times", ru: "3 ком.", de: "3-Team" },
  counter: { fr: "Contre", en: "Counter", es: "Contra", pt: "Contra", ru: "Контр", de: "Gegenangebot" },
  ai_trade: { fr: "IA", en: "AI", es: "IA", pt: "IA", ru: "ИИ", de: "KI" }
};

export function ContractsHistoryCard({ history, lang }: Props) {
  const [filter, setFilter] = useState<MercatoHistoryFilterId>("all");
  const total = history?.length ?? 0;
  if (total === 0) return null;

  const filtered = filterMercatoHistory(history, filter, 12);
  const filteredNet = sumMercatoNetBalance(filtered);
  const pills: Array<{ id: MercatoHistoryFilterId; label: string }> = [
    { id: "all", label: pickLang(lang, { fr: "Tout", en: "All", es: "Todo", pt: "Tudo", ru: "Все", de: "Alle" }) },
    { id: "transfers", label: pickLang(lang, { fr: "Transferts", en: "Transfers", es: "Fichajes", pt: "Transferências", ru: "Трансферы", de: "Transfers" }) },
    { id: "trades", label: pickLang(lang, { fr: "Trades", en: "Trades", es: "Trades", pt: "Trocas", ru: "Трейды", de: "Trades" }) },
    { id: "ai", label: pickLang(lang, { fr: "IA", en: "AI", es: "IA", pt: "IA", ru: "ИИ", de: "KI" }) }
  ];

  const exportCsv = () => {
    const csv = buildMercatoCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mercato-${filter}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6, minWidth: 0, maxWidth: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
          <span className="muted" style={{ fontSize: 11.5, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Filter size={12} aria-hidden="true" />
            {pickLang(lang, {
              fr: "Historique Mercato",
              en: "Mercato History",
              es: "Historial de Mercato",
              pt: "Histórico do Mercato",
              ru: "История меркато",
              de: "Mercato-Verlauf"
            })} ({filtered.length}/{total})
          </span>
          <span
            className={`tag ${filteredNet > 0 ? "tag-ok" : filteredNet < 0 ? "tag-ko" : ""}`}
            style={{ fontSize: 10, fontFamily: "var(--mono)" }}
            title={pickLang(lang, {
              fr: "Solde net des mouvements affichés",
              en: "Net balance across shown moves",
              es: "Saldo neto de los movimientos mostrados",
              pt: "Saldo líquido dos movimentos exibidos",
              ru: "Чистый баланс показанных сделок",
              de: "Nettosaldo der angezeigten Deals"
            })}
          >
            {pickLang(lang, { fr: "Net", en: "Net", es: "Neto", pt: "Líq.", ru: "Итого", de: "Netto" })}:{" "}
            {filteredNet > 0 ? `+${formatMoney(filteredNet, lang)}` : formatMoney(filteredNet, lang)}
          </span>
        </div>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }} role="group" aria-label={pickLang(lang, {
            fr: "Filtrer l'historique Mercato",
            en: "Filter Mercato history",
            es: "Filtrar historial de Mercato",
            pt: "Filtrar histórico do Mercato",
            ru: "Фильтр истории меркато",
            de: "Mercato-Verlauf filtern"
          })}>
            {pills.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`btn btn-sm ${filter === p.id ? "btn-primary" : ""}`}
                style={{ fontSize: 10.5, padding: "2px 7px" }}
                aria-pressed={filter === p.id}
                onClick={() => setFilter(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-sm"
            disabled={filtered.length === 0}
            onClick={exportCsv}
            style={{ fontSize: 10.5, padding: "2px 7px", display: "inline-flex", alignItems: "center", gap: 4 }}
            title={pickLang(lang, {
              fr: "Exporter les mouvements filtrés en CSV",
              en: "Export filtered moves to CSV",
              es: "Exportar movimientos filtrados a CSV",
              pt: "Exportar movimentos filtrados em CSV",
              ru: "Экспортировать сделки в CSV",
              de: "Gefilterte Deals als CSV exportieren"
            })}
          >
            <Download size={12} aria-hidden="true" />
            CSV
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="muted" style={{ fontSize: 11.5, padding: "4px 2px" }}>
          {pickLang(lang, {
            fr: "Aucun mouvement pour ce filtre.",
            en: "No moves match this filter.",
            es: "Sin movimientos para este filtro.",
            pt: "Nenhum movimento para este filtro.",
            ru: "Нет сделок по этому фильтру.",
            de: "Keine Deals für diesen Filter."
          })}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 220, overflowY: "auto", minWidth: 0 }}>
          {filtered.map((item) => (
            <div
              key={item.id}
              className="schedule-box"
              style={{
                marginBottom: 0,
                padding: "5px 8px",
                fontSize: 11.5,
                overflowWrap: "anywhere",
                boxSizing: "border-box",
                maxWidth: "100%"
              }}
            >
              <span className="muted">[{String(item.month + 1).padStart(2, "0")}/{item.year}]</span>{" "}
              <span className="tag" style={{ fontSize: 9.5, marginRight: 4 }}>
                {MODE_LABELS[item.mode]?.[lang] ?? item.mode}
              </span>
              {item.summary}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
