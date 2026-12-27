import { useState } from "react";
import type { LangCode } from "../../../types/game";
import type { MercatoHistoryItem } from "../../../engine/mercatoExports";
import { filterMercatoHistory, type MercatoHistoryFilterId } from "../../../engine/historyFilterEngine";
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
  const pills: Array<{ id: MercatoHistoryFilterId; label: string }> = [
    { id: "all", label: pickLang(lang, { fr: "Tout", en: "All", es: "Todo", pt: "Tudo", ru: "Все", de: "Alle" }) },
    { id: "transfers", label: pickLang(lang, { fr: "Transferts", en: "Transfers", es: "Fichajes", pt: "Transferências", ru: "Трансферы", de: "Transfers" }) },
    { id: "trades", label: pickLang(lang, { fr: "Trades", en: "Trades", es: "Trades", pt: "Trocas", ru: "Трейды", de: "Trades" }) },
    { id: "ai", label: pickLang(lang, { fr: "IA", en: "AI", es: "IA", pt: "IA", ru: "ИИ", de: "KI" }) }
  ];

  return (
    <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 6, minWidth: 0, maxWidth: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        <div className="muted" style={{ fontSize: 11.5 }}>
          {pickLang(lang, {
            fr: "Historique Mercato",
            en: "Mercato History",
            es: "Historial de Mercato",
            pt: "Histórico do Mercato",
            ru: "История меркато",
            de: "Mercato-Verlauf"
          })} ({filtered.length}/{total})
        </div>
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
