import { useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { INTERNET_TIERS, PC_SLOTS } from "../../data/extraData";
import { clamp, formatMoney } from "../../engine/utils";
import { buyProGear, PRO_GEAR_ITEMS, updateProSettings } from "../../engine/coachLiveAndGearEngine";
import { getTotalGearBonusSummary } from "../../engine/replayAnalysisEngine";
import { launchSignatureDrop } from "../../engine/signatureAndAwardsEngine";
import type { PlayerState } from "../../types/game";

type ResolutionMode = "4:3" | "16:9";

const RES_STORAGE_KEY = "cs2_life_sim_resolution";

function loadResolution(): ResolutionMode {
  try {
    const saved = window.localStorage.getItem(RES_STORAGE_KEY);
    if (saved === "4:3" || saved === "16:9") return saved;
  } catch {
    /* ignore storage error */
  }
  return "4:3";
}

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

export function ShopTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [resolution, setResolution] = useState<ResolutionMode>(() => loadResolution());

  const selectResolution = (next: ResolutionMode) => {
    setResolution(next);
    try {
      window.localStorage.setItem(RES_STORAGE_KEY, next);
    } catch {
      /* ignore storage error */
    }
    notify(next === "4:3" ? "Résolution 4:3 Stretched activée (+Aim focus)" : "Résolution 16:9 Natif activée (+Vision/Sense)");
  };

  const buyDrink = (qty: number, price: number) => {
    if (state.money < price) { notify("Solde insuffisant !"); return; }
    onUpdate({
      ...state,
      money: Math.round((state.money - price) * 100) / 100,
      drinks: state.drinks + qty
    }, `🥤 +${qty} boisson(s) énergisante(s)`);
  };

  const drinkOne = () => {
    if (state.drinks <= 0) return;
    onUpdate({
      ...state,
      drinks: state.drinks - 1,
      stats: { ...state.stats, energy: clamp(state.stats.energy + 20) }
    }, "⚡ Boisson bue (+20 Énergie)");
  };

  const nextNet = INTERNET_TIERS[state.internetTier + 1];
  const signatureDrop = state.signatureDrop;
  const handleSignatureDrop = (kind: "mousepad" | "jersey" | "mouse") => {
    const res = launchSignatureDrop(state, kind);
    if (!res.ok) {
      notify(res.msg);
      return;
    }
    onUpdate(res.next, res.msg);
    notify(res.msg);
  };

  return (
    <div className="card" style={{ minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 6 }}>
        <div>
          <h2 style={{ margin: 0 }}>{tr(lang, "Setup PC, Fibre & Énergie")}</h2>
          {(() => {
            const gs = getTotalGearBonusSummary(state);
            return (
              <div className="muted" style={{ fontSize: 11.5 }}>
                Config Pro : {gs.res} • {gs.hz}Hz • {gs.edpi} eDPI • {gs.gearCount} matos pro
              </div>
            );
          })()}
        </div>
        <span className="pill" style={{ color: "var(--green)" }}>{formatMoney(state.money)}</span>
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <span>🥤 {pickLang(lang, { fr: "Boissons en stock :", en: "Drinks in stock:", es: "Bebidas en stock:", pt: "Bebidas em stock:", ru: "Напитки в запасе:" })} <strong>{state.drinks}</strong></span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button className="btn btn-sm" disabled={state.drinks <= 0} onClick={drinkOne}>{pickLang(lang, { fr: "Boire", en: "Drink", es: "Beber", pt: "Beber", ru: "Выпить" })} (+20 ⚡)</button>
          <button className="btn btn-sm" disabled={state.money < 4} onClick={() => buyDrink(1, 4)}>{pickLang(lang, { fr: "1 canette (4 $)", en: "1 can ($4)", es: "1 lata ($4)", pt: "1 lata ($4)", ru: "1 банка ($4)" })}</button>
          <button className="btn btn-primary btn-sm" disabled={state.money < 20} onClick={() => buyDrink(6, 20)}>{pickLang(lang, { fr: "Pack 6 (20 $)", en: "6-Pack ($20)", es: "Pack 6 ($20)", pt: "Pack 6 ($20)", ru: "Набор 6 ($20)" })}</button>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <span>🌐 Connexion : <strong>{INTERNET_TIERS[state.internetTier]?.name ?? "ADSL"}</strong></span>
        {nextNet ? (
          <button
            className="btn btn-primary btn-sm"
            disabled={state.money < nextNet.price}
            onClick={() => onUpdate({ ...state, money: Math.round((state.money - nextNet.price) * 100) / 100, internetTier: state.internetTier + 1 }, `🌐 Upgrade ${nextNet.name}`)}
          >
            Passer à {nextNet.name} ({nextNet.price} $)
          </button>
        ) : <span className="tag tag-ok">MAX</span>}
      </div>

      <div className="row" style={{ marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <span>
          🖥️ Config In-Game (Résolution) :{" "}
          <strong>{resolution === "4:3" ? "4:3 Stretched (+Aim focus)" : "16:9 Natif (+Vision/Sense)"}</strong>
        </span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            className={`btn btn-sm ${resolution === "4:3" ? "btn-primary" : ""}`}
            onClick={() => selectResolution("4:3")}
          >
            4:3 Stretched (+Aim focus)
          </button>
          <button
            className={`btn btn-sm ${resolution === "16:9" ? "btn-primary" : ""}`}
            onClick={() => selectResolution("16:9")}
          >
            16:9 Natif (+Vision/Sense)
          </button>
        </div>
      </div>

      <div className="grid-auto">
        {PC_SLOTS.map((slot) => {
          const curIdx = state.pcBuild[slot.slot] ?? 0;
          const cur = slot.tiers[curIdx] ?? slot.tiers[0]!;
          const next = slot.tiers[curIdx + 1];
          const lockedYear = next && next.year > state.year;
          return (
            <div key={slot.slot} className="schedule-box">
              <strong>{slot.label}</strong>
              <div className="muted">Actuel : {cur.name}</div>
              {next ? (
                <button
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 8 }}
                  disabled={lockedYear || state.money < next.price}
                  onClick={() => {
                    onUpdate({
                      ...state,
                      money: Math.round((state.money - next.price) * 100) / 100,
                      pcBuild: { ...state.pcBuild, [slot.slot]: curIdx + 1 },
                      stats: {
                        ...state.stats,
                        aim: clamp(state.stats.aim + (next.fx.aim ?? 0)),
                        sense: clamp(state.stats.sense + (next.fx.sense ?? 0)),
                        mental: clamp(state.stats.mental + (next.fx.mental ?? 0)),
                        energy: clamp(state.stats.energy + (next.fx.energy ?? 0))
                      }
                    }, `🖥️ Upgrade ${next.name}`);
                    notify(`${next.name} équipé !`);
                  }}
                >
                  {lockedYear ? `Dispo ${next.year}` : `${next.name} (${next.price} $)`}
                </button>
              ) : <span className="tag tag-ok" style={{ display: "inline-block", marginTop: 8 }}>MAX</span>}
            </div>
          );
        })}
      </div>

      {/* Config & Périphériques Pro */}
      <div style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>🖱️ Config & Périphériques Pro</h3>
          <span className="tag tag-gold" style={{ maxWidth: "100%", whiteSpace: "normal" }}>
            eDPI {Math.round((state.proConfig?.dpi ?? 400) * (state.proConfig?.sens ?? 2.0))} • {state.proConfig?.res ?? "4:3 Stretched"} • {state.proConfig?.hz ?? 144}Hz
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <button className="btn btn-sm" style={{ whiteSpace: "normal", maxWidth: "100%" }} onClick={() => onUpdate(updateProSettings(state, { res: "4:3 Stretched" }))}>4:3 Stretched</button>
          <button className="btn btn-sm" style={{ whiteSpace: "normal", maxWidth: "100%" }} onClick={() => onUpdate(updateProSettings(state, { res: "16:9 Native" }))}>16:9 Native</button>
          <button className="btn btn-sm" style={{ whiteSpace: "normal", maxWidth: "100%" }} onClick={() => onUpdate(updateProSettings(state, { dpi: 400, sens: 2.0 }))}>400 DPI / 2.0</button>
          <button className="btn btn-sm" style={{ whiteSpace: "normal", maxWidth: "100%" }} onClick={() => onUpdate(updateProSettings(state, { dpi: 800, sens: 1.05 }))}>800 DPI / 1.05</button>
        </div>
        <div className="grid-auto">
          {PRO_GEAR_ITEMS.map((g) => {
            const owned = (state.proConfig?.gearOwned ?? []).includes(g.id);
            return (
              <div key={g.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <strong>{g.name}</strong>
                <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>+{g.aimBonus} Aim{g.hzUpgrade ? ` • ${g.hzUpgrade}Hz` : ""}</div>
                <button
                  className="btn btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%" }}
                  disabled={owned || state.money < g.cost}
                  onClick={() => {
                    const res = buyProGear(state, g.id);
                    if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                    onUpdate(res.next, `🖱️ ${g.name} acheté (+${g.aimBonus} Aim) !`);
                    notify(`${g.name} équipé !`);
                  }}
                >
                  {owned ? "✓ Possédé" : `Acheter (${formatMoney(g.cost)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* LOT CZ — Drop Gear Signature */}
      <div className="schedule-box" style={{ marginTop: 16, marginBottom: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
          <strong style={{ margin: 0 }}>🛍️ Drop Gear Signature</strong>
          {signatureDrop ? (
            <span className="tag tag-gold" style={{ maxWidth: "100%", overflowWrap: "anywhere" }}>
              +{formatMoney(signatureDrop.baseMonthlyPay)}/mois
            </span>
          ) : (
            <span className="tag" style={{ maxWidth: "100%", whiteSpace: "normal" }}>T1/T2 • 15k+ fans</span>
          )}
        </div>
        <div className="muted" style={{ fontSize: 11.5, marginBottom: 8, overflowWrap: "anywhere" }}>
          Coût : <strong>$250 T1 / $800 T2 • 1 AP • 1x/an</strong>
        </div>
        {signatureDrop ? (
          <div className="muted" style={{ fontSize: 11.5, marginBottom: 8, overflowWrap: "anywhere" }}>
            Actif : <strong>{signatureDrop.itemName}</strong> • Royalties : <strong>+{formatMoney(signatureDrop.baseMonthlyPay)}/mois</strong>
            {signatureDrop.lastSpikeEvent ? ` • 🔥 ${signatureDrop.lastSpikeEvent}` : ""}
          </div>
        ) : (
          <div className="muted" style={{ fontSize: 11.5, marginBottom: 8 }}>
            Lance ta gamme Signature officielle (Tapis, Maillot ou Souris) depuis ce shop.
          </div>
        )}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(
            [
              { kind: "mousepad", label: "🖱️ Tapis Signature" },
              { kind: "jersey", label: "👕 Maillot Signature" },
              { kind: "mouse", label: "⚡ Souris Signature" }
            ] as const
          ).map((item) => {
            const isActive = signatureDrop?.kind === item.kind;
            const setupCost = state.contract?.tier === 1 ? 250 : 800;
            const blocked =
              isActive ||
              signatureDrop?.launchYear === state.year ||
              state.ap < 1 ||
              state.money < setupCost ||
              !state.contract ||
              state.contract.tier > 2 ||
              state.fans < 15000;
            return (
              <button
                key={item.kind}
                type="button"
                className={`btn btn-sm ${blocked ? "" : "btn-primary"}`}
                style={{ whiteSpace: "normal", maxWidth: "100%" }}
                disabled={blocked}
                onClick={() => handleSignatureDrop(item.kind)}
              >
                {isActive ? `✓ ${item.label} (Actif)` : item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
