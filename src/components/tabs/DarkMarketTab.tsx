import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { BLACK_MARKET_ITEMS } from "../../data/extraData";
import { clamp, formatMoney } from "../../engine/utils";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  onBanned?: (banType: "VAC BAN", summary: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

export function DarkMarketTab({ state, onUpdate, onBanned, notify, lang = "fr" }: Props) {
  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h2>{tr(lang, "☠️ Marché Noir (Arc fictif risqué)")}</h2>
        <span className={`tag ${state.suspicion >= 60 ? "tag-ko" : "tag-gold"}`}>{pickLang(lang, { fr: "Suspicion :", en: "Suspicion:", es: "Sospecha:", pt: "Suspeita:", ru: "Подозрение:", de: "Verdacht:" })} {state.suspicion}%</span>
      </div>
      <div className="stat-bar" style={{ marginBottom: 12 }}>
        <div className="stat-fill" style={{ width: `${state.suspicion}%`, background: "var(--red)" }} />
      </div>
      <div className="grid-auto" style={{ marginBottom: 12 }}>
        {BLACK_MARKET_ITEMS.map((item) => {
          const owned = state.bmOwned.includes(item.id);
          return (
            <div key={item.id} className="schedule-box">
              <strong>{item.name}</strong>
              <div className="muted">{item.desc}</div>
              <button
                className="btn btn-danger btn-sm"
                style={{ marginTop: 8 }}
                disabled={owned || state.money < item.price}
                onClick={() => {
                  const nextSusp = clamp(state.suspicion + item.suspicion);
                  const bannedNow = nextSusp >= 100;
                  if (bannedNow && onBanned) {
                    onBanned("VAC BAN", `L'anti-cheat a détecté l'achat clandestin (${item.name}). Fin de carrière définitive.`);
                    return;
                  }
                  onUpdate({
                    ...state,
                    money: Math.round((state.money - item.price) * 100) / 100,
                    bmOwned: [...state.bmOwned, item.id],
                    suspicion: nextSusp,
                    banType: bannedNow ? "VAC BAN" : state.banType,
                    ended: bannedNow ? true : state.ended
                  }, bannedNow ? `⛔ Ban AC immédiat (100% suspicion) après achat de ${item.name} !` : `☠️ Achat clandestin : ${item.name} (suspicion ${nextSusp}%)`);
                  notify(bannedNow ? "🚨 Ban AC immédiat (100% suspicion) !" : `Suspicion : ${nextSusp}%`);
                }}
              >
                {owned ? tr(lang, "Possédé") : `${tr(lang, "Acheter")} (${formatMoney(item.price, lang)})`}
              </button>
            </div>
          );
        })}
      </div>
      <button className="btn btn-sm" disabled={state.bmOwned.length === 0 || state.suspicion >= 100 || state.ended} onClick={() => onUpdate({ ...state, bmOwned: [], suspicion: Math.max(0, state.suspicion - 35) }, "🧹 Tout supprimé — retour legit.")}>
        {pickLang(lang, { fr: "Tout supprimer (revenir legit)", en: "Remove all (go back legit)", es: "Eliminar todo (legit)", pt: "Remover tudo (legit)", ru: "Удалить всё (legit)", de: "Alles entfernen (legit)" })}
      </button>
    </div>
  );
}
