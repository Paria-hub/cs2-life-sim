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
                    onBanned("VAC BAN", pickLang(lang, {
                      fr: `L'anti-cheat a détecté l'achat clandestin (${item.name}). Fin de carrière définitive.`,
                      en: `Anti-cheat detected the illicit purchase (${item.name}). Career permanently ended.`,
                      es: `El anti-cheat detectó la compra ilegal (${item.name}). Fin de carrera.`,
                      pt: `O anti-cheat detectou a compra ilegal (${item.name}). Fim de carreira.`,
                      ru: `Античит обнаружил запрещённую покупку (${item.name}). Конец карьеры.`,
                      de: `Anti-Cheat erkannte den illegalen Kauf (${item.name}). Karriere beendet.`
                    }));
                    return;
                  }
                  onUpdate({
                    ...state,
                    money: Math.round((state.money - item.price) * 100) / 100,
                    bmOwned: [...state.bmOwned, item.id],
                    suspicion: nextSusp,
                    banType: bannedNow ? "VAC BAN" : state.banType,
                    ended: bannedNow ? true : state.ended
                  }, bannedNow
                    ? pickLang(lang, {
                        fr: `⛔ Ban AC immédiat (100% suspicion) après achat de ${item.name} !`,
                        en: `⛔ Instant AC ban (100% suspicion) after buying ${item.name}!`,
                        es: `⛔ Ban AC inmediato (100% sospecha) tras comprar ${item.name}!`,
                        pt: `⛔ Ban AC imediato (100% suspeita) após comprar ${item.name}!`,
                        ru: `⛔ Мгновенный бан AC (100%) после покупки ${item.name}!`,
                        de: `⛔ Sofortiger AC-Bann (100%) nach Kauf von ${item.name}!`
                      })
                    : pickLang(lang, {
                        fr: `☠️ Achat clandestin : ${item.name} (suspicion ${nextSusp}%)`,
                        en: `☠️ Illicit purchase: ${item.name} (suspicion ${nextSusp}%)`,
                        es: `☠️ Compra ilegal: ${item.name} (sospecha ${nextSusp}%)`,
                        pt: `☠️ Compra ilegal: ${item.name} (suspeita ${nextSusp}%)`,
                        ru: `☠️ Нелегальная покупка: ${item.name} (подозр. ${nextSusp}%)`,
                        de: `☠️ Illegaler Kauf: ${item.name} (Verdacht ${nextSusp}%)`
                      }));
                  notify(bannedNow ? "🚨 VAC / AC BAN (100%)" : `${pickLang(lang, { fr: "Suspicion", en: "Suspicion", es: "Sospecha", pt: "Suspeita", ru: "Подозр.", de: "Verdacht" })}: ${nextSusp}%`);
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
