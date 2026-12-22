import { PRO_STAFF_ACTIONS } from "../../data/extraData";
import { clamp, formatMoney } from "../../engine/utils";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
}

export function ProTeamTab({ state, onUpdate, notify }: Props) {
  const curTier = state.contract?.tier ?? 4;

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h2>Team Pro — Coachs, Kiné &amp; Staff</h2>
        <span className={`tag ${curTier <= 3 ? "tag-ok" : "tag-ko"}`}>{curTier <= 3 ? `Tier ${curTier} débloqué` : "🔒 Contrat requis"}</span>
      </div>
      <div className="grid-auto">
        {PRO_STAFF_ACTIONS.map((a) => {
          const unlocked = curTier <= a.minTier;
          const canAfford = state.money >= a.price;
          return (
            <div key={a.id} className="schedule-box" style={{ opacity: unlocked ? 1 : 0.6 }}>
              <strong>{unlocked ? "" : "🔒 "}{a.name} <span className="tag">T{a.minTier}+</span></strong>
              <div className="muted">{a.desc}</div>
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: 8 }}
                disabled={!unlocked || !canAfford}
                onClick={() => {
                  const fx = a.fx as Partial<{ aim: number; sense: number; mental: number; form: number; energy: number; health: number }>;
                  onUpdate({
                    ...state,
                    money: Math.round((state.money - a.price) * 100) / 100,
                    pracLevel: clamp(state.pracLevel + a.prac),
                    stats: {
                      ...state.stats,
                      aim: clamp(state.stats.aim + (fx.aim ?? 0)),
                      sense: clamp(state.stats.sense + (fx.sense ?? 0)),
                      mental: clamp(state.stats.mental + (fx.mental ?? 0)),
                      form: clamp(state.stats.form + (fx.form ?? 0)),
                      energy: clamp(state.stats.energy + (fx.energy ?? 0)),
                      health: clamp(state.stats.health + (fx.health ?? 0))
                    }
                  }, `🏥 Staff Pro : ${a.name} (-${formatMoney(a.price)})`);
                  notify(`${a.name} effectué !`);
                }}
              >
                {unlocked ? `Utiliser (${formatMoney(a.price)})` : `🔒 Tier ${a.minTier}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
