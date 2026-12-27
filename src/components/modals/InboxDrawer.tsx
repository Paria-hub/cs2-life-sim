import { useEffect, useState } from "react";
import type { InboxCategory, InboxMessage } from "../../engine/inboxEngine";
import { pickLang } from "../../i18n/uiText";
import type { LangCode } from "../../types/game";

interface Props {
  items: InboxMessage[];
  readIds: Set<string>;
  lang: LangCode;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (tab: NonNullable<InboxMessage["targetTab"]>) => void;
  onClose: () => void;
}

const CAT_BADGE: Record<InboxMessage["category"], string> = {
  mercato: "tag-gold",
  tournaments: "tag-ko",
  analyst: "tag-ok",
  media: ""
};

export function InboxDrawer({ items, readIds, lang, onMarkRead, onMarkAllRead, onNavigate, onClose }: Props) {
  const [cat, setCat] = useState<InboxCategory>("all");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const catLabel = (c: InboxCategory) => {
    switch (c) {
      case "analyst": return pickLang(lang, { fr: "Analyste", en: "Analyst", es: "Analista", pt: "Analista", ru: "Аналитик", de: "Analyst" });
      case "mercato": return pickLang(lang, { fr: "Mercato", en: "Transfers", es: "Mercado", pt: "Mercado", ru: "Трансферы", de: "Transfers" });
      case "tournaments": return pickLang(lang, { fr: "Tournois", en: "Events", es: "Torneos", pt: "Torneios", ru: "Турниры", de: "Turniere" });
      case "media": return pickLang(lang, { fr: "Média", en: "Media", es: "Prensa", pt: "Mídia", ru: "СМИ", de: "Medien" });
      default: return pickLang(lang, { fr: "Tout", en: "All", es: "Todo", pt: "Tudo", ru: "Все", de: "Alle" });
    }
  };

  const visible = cat === "all" ? items : items.filter((i) => i.category === cat);
  const unread = items.filter((i) => !readIds.has(i.id)).length;

  return (
    <div
      className="modal-bg"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={pickLang(lang, {
        fr: "Boîte de réception",
        en: "Inbox",
        es: "Bandeja de entrada",
        pt: "Caixa de entrada",
        ru: "Входящие",
        de: "Posteingang"
      })}
    >
      <div className="card modal-box" style={{ maxWidth: 560, maxHeight: "86vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>
              📬 {pickLang(lang, { fr: "Boîte de réception", en: "Inbox", es: "Bandeja", pt: "Caixa de entrada", ru: "Входящие", de: "Posteingang" })}
            </h2>
            {unread > 0 && <span className="tag tag-gold">{unread}</span>}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {unread > 0 && (
              <button type="button" className="btn btn-sm" onClick={onMarkAllRead}>
                {pickLang(lang, { fr: "Tout lire", en: "Mark all read", es: "Leer todo", pt: "Ler tudo", ru: "Прочитать все", de: "Alle lesen" })}
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              aria-label={pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
          {(["all", "mercato", "tournaments", "analyst", "media"] as InboxCategory[]).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              className={`btn btn-sm ${cat === c ? "btn-primary" : ""}`}
              onClick={() => setCat(c)}
            >
              {catLabel(c)}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="muted" style={{ fontSize: 13 }}>
            {pickLang(lang, {
              fr: "Aucun message dans cette catégorie.",
              en: "No messages in this category.",
              es: "No hay mensajes en esta categoría.",
              pt: "Sem mensagens nesta categoria.",
              ru: "В этой категории нет сообщений.",
              de: "Keine Nachrichten in dieser Kategorie."
            })}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {visible.map((it) => {
              const isRead = readIds.has(it.id);
              return (
                <div
                  key={it.id}
                  className="schedule-box"
                  style={{
                    marginBottom: 0,
                    opacity: isRead ? 0.72 : 1,
                    borderLeft: `3px solid ${it.urgent ? "var(--red)" : isRead ? "var(--border)" : "var(--gold)"}`
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 4 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span className={`tag ${CAT_BADGE[it.category]}`} style={{ fontSize: 9.5 }}>
                        {catLabel(it.category)}
                      </span>
                      <strong style={{ fontSize: 12.5 }}>{it.sender}</strong>
                    </div>
                    {!isRead && (
                      <span className="tag tag-gold" style={{ fontSize: 9.5 }}>
                        {pickLang(lang, { fr: "Nouveau", en: "New", es: "Nuevo", pt: "Novo", ru: "Новое", de: "Neu" })}
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 2 }}>{it.title}</div>
                  <div className="muted" style={{ fontSize: 11.5, marginBottom: 6, overflowWrap: "anywhere" }}>{it.body}</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {it.targetTab && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          onMarkRead(it.id);
                          onClose();
                          onNavigate(it.targetTab!);
                        }}
                      >
                        {pickLang(lang, { fr: "Ouvrir", en: "Open", es: "Abrir", pt: "Abrir", ru: "Открыть", de: "Öffnen" })}
                      </button>
                    )}
                    {!isRead && (
                      <button type="button" className="btn btn-sm" onClick={() => onMarkRead(it.id)}>
                        {pickLang(lang, { fr: "Marquer lu", en: "Mark read", es: "Leído", pt: "Lido", ru: "Прочитано", de: "Gelesen" })}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
