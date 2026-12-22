import { BLACK_MARKET_ITEMS } from "../../data/extraData";
import { clamp, formatMoney } from "../../engine/utils";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function DarkMarketTab({ state, onUpdate, notify }: Props) {
  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h2>☠️ Marché Noir (Arc fictif risqué)</h2>
        <span className={`tag ${state.suspicion >= 60 ? "tag-ko" : "tag-gold"}`}>Suspicion : {state.suspicion}%</span>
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
                  onUpdate({
                    ...state,
                    money: Math.round((state.money - item.price) * 100) / 100,
                    bmOwned: [...state.bmOwned, item.id],
                    suspicion: nextSusp
                  }, `☠️ Achat clandestin : ${item.name} (suspicion ${nextSusp}%)`);
                  notify(nextSusp >= 100 ? "🚨 Suspicion critique !" : `Suspicion : ${nextSusp}%`);
                }}
              >
                {owned ? "Possédé" : `Acheter (${formatMoney(item.price)})`}
              </button>
            </div>
          );
        })}
      </div>
      <button className="btn btn-sm" disabled={state.bmOwned.length === 0} onClick={() => onUpdate({ ...state, bmOwned: [], suspicion: Math.max(0, state.suspicion - 35) }, "🧹 Tout supprimé — retour legit.")}>
        Tout supprimer (revenir legit)
      </button>
    </div>
  );
}
