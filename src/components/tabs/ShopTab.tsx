import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { AnnualFinanceCard } from "../AnnualFinanceCard";
import { INTERNET_TIERS, PC_SLOTS } from "../../data/extraData";
import { clamp, formatMoney } from "../../engine/utils";
import { computeBudgetPreview } from "../../engine/em26InsightsEngine";
import { buyProGear, PRO_GEAR_ITEMS, updateProSettings } from "../../engine/coachLiveAndGearEngine";
import { getTotalGearBonusSummary } from "../../engine/replayAnalysisEngine";
import { launchSignatureDrop } from "../../engine/signatureAndAwardsEngine";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

const PRO_GEAR_I18N: Record<string, { fr: string; en: string; es: string; pt: string; ru: string; de: string }> = {
  mouse_superlight: {
    fr: "Kit Patins Verre + Bungee Pro (8kHz)",
    en: "Glass Skates + Pro Bungee Kit (8kHz)",
    es: "Kit Skates Cristal + Bungee Pro (8kHz)",
    pt: "Kit Skates Vidro + Bungee Pro (8kHz)",
    ru: "Стеклянные глайды + банджи Pro (8кГц)",
    de: "Glass-Skates + Pro-Bungee-Kit (8kHz)"
  },
  pad_artisan: {
    fr: "Grip Tape Pro & Manchette Esport",
    en: "Pro Grip Tape & Esports Arm Sleeve",
    es: "Grip Tape Pro y Manga Esports",
    pt: "Grip Tape Pro e Manga Esports",
    ru: "Грипсы Pro и киберспортивный рукав",
    de: "Pro-Grip-Tape & Esports-Armsleeve"
  },
  mon_360hz: {
    fr: "Calibration Couleur & Low-Blur Lab",
    en: "Color & Low-Blur Lab Calibration",
    es: "Calibración Color y Low-Blur Lab",
    pt: "Calibração de Cor e Low-Blur Lab",
    ru: "Калибровка цвета и Low-Blur Lab",
    de: "Farb- & Low-Blur-Lab-Kalibrierung"
  },
  mon_540hz: {
    fr: "Kit Overdrive & Dock LAN Pro (540Hz)",
    en: "Overdrive Kit & Pro LAN Dock (540Hz)",
    es: "Kit Overdrive y Dock LAN Pro (540Hz)",
    pt: "Kit Overdrive e Dock LAN Pro (540Hz)",
    ru: "Набор Overdrive и LAN-док Pro (540Гц)",
    de: "Overdrive-Kit & Pro-LAN-Dock (540Hz)"
  }
};

const PC_SLOT_LABEL: Record<string, { fr: string; en: string; es: string; pt: string; ru: string; de: string }> = {
  mouse: { fr: "Souris", en: "Mouse", es: "Ratón", pt: "Mouse", ru: "Мышь", de: "Maus" },
  mousepad: { fr: "Tapis de souris", en: "Mousepad", es: "Alfombrilla", pt: "Mousepad", ru: "Коврик", de: "Mauspad" },
  monitor: { fr: "Écran Hz", en: "Monitor Hz", es: "Monitor Hz", pt: "Monitor Hz", ru: "Монитор Гц", de: "Monitor Hz" },
  keyboard: { fr: "Clavier", en: "Keyboard", es: "Teclado", pt: "Teclado", ru: "Клавиатура", de: "Tastatur" },
  chair: { fr: "Chaise / Ergo", en: "Chair / Ergo", es: "Silla / Ergo", pt: "Cadeira / Ergo", ru: "Кресло / Эрго", de: "Stuhl / Ergo" }
};

export function ShopTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const buyDrink = (qty: number, price: number) => {
    if (state.money < price) {
      notify(tr(lang, "Solde insuffisant !"));
      return;
    }
    onUpdate({
      ...state,
      money: Math.round((state.money - price) * 100) / 100,
      drinks: state.drinks + qty
    }, `🥤 +${qty} ${pickLang(lang, { fr: "boisson(s) énergisante(s)", en: "energy drink(s)", es: "bebida(s) energética(s)", pt: "energético(s)", ru: "энергетик(а)", de: "Energy-Drink(s)" })}`);
  };

  const drinkOne = () => {
    if (state.drinks <= 0) return;
    onUpdate({
      ...state,
      drinks: state.drinks - 1,
      stats: { ...state.stats, energy: clamp(state.stats.energy + 20) }
    }, `⚡ ${pickLang(lang, { fr: "Boisson bue (+20 Énergie)", en: "Drink used (+20 Energy)", es: "Bebida tomada (+20 Energía)", pt: "Bebida usada (+20 Energia)", ru: "Напиток выпит (+20 Энергии)", de: "Drink genutzt (+20 Energie)" })}`);
  };

  const nextNet = INTERNET_TIERS[state.internetTier + 1];
  const signatureDrop = state.signatureDrop;
  const currentCfg = state.proConfig ?? { dpi: 400, sens: 2.0, res: "4:3 Stretched" as const, hz: 60 as const, gearOwned: [] };
  const gs = getTotalGearBonusSummary(state);

  const handleSignatureDrop = (kind: "mousepad" | "jersey" | "mouse") => {
    const res = launchSignatureDrop(state, kind, lang);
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
          <div className="muted" style={{ fontSize: 11.5 }}>
            {pickLang(lang, {
              fr: `Config Pro : ${gs.res} • ${gs.hz}Hz • ${gs.edpi} eDPI • ${gs.gearCount} kit(s) tournoi`,
              en: `Pro Config: ${gs.res} • ${gs.hz}Hz • ${gs.edpi} eDPI • ${gs.gearCount} pro kit(s)`,
              es: `Config Pro: ${gs.res} • ${gs.hz}Hz • ${gs.edpi} eDPI • ${gs.gearCount} kit(s) pro`,
              pt: `Config Pro: ${gs.res} • ${gs.hz}Hz • ${gs.edpi} eDPI • ${gs.gearCount} kit(s) pro`,
              ru: `Про-конфиг: ${gs.res} • ${gs.hz}Гц • ${gs.edpi} eDPI • ${gs.gearCount} наб.`,
              de: `Pro-Config: ${gs.res} • ${gs.hz}Hz • ${gs.edpi} eDPI • ${gs.gearCount} Pro-Kit(s)`
            })}
          </div>
        </div>
        <span className="pill" style={{ color: "var(--green)" }}>{formatMoney(state.money, lang)}</span>
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <span>🥤 {pickLang(lang, { fr: "Boissons en stock :", en: "Drinks in stock:", es: "Bebidas en stock:", pt: "Bebidas em stock:", ru: "Напитки в запасе:", de: "Drinks auf Lager:" })} <strong>{state.drinks}</strong></span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button className="btn btn-sm" disabled={state.drinks <= 0} onClick={drinkOne}>{pickLang(lang, { fr: "Boire", en: "Drink", es: "Beber", pt: "Beber", ru: "Выпить", de: "Trinken" })} (+20 ⚡)</button>
          <button className="btn btn-sm" disabled={state.money < 4} onClick={() => buyDrink(1, 4)}>{pickLang(lang, { fr: `1 canette (${formatMoney(4, lang)})`, en: `1 can (${formatMoney(4, lang)})`, es: `1 lata (${formatMoney(4, lang)})`, pt: `1 lata (${formatMoney(4, lang)})`, ru: `1 банка (${formatMoney(4, lang)})`, de: `1 Dose (${formatMoney(4, lang)})` })}</button>
          <button className="btn btn-primary btn-sm" disabled={state.money < 20} onClick={() => buyDrink(6, 20)}>{pickLang(lang, { fr: `Pack 6 (${formatMoney(20, lang)})`, en: `6-Pack (${formatMoney(20, lang)})`, es: `Pack 6 (${formatMoney(20, lang)})`, pt: `Pack 6 (${formatMoney(20, lang)})`, ru: `Набор 6 (${formatMoney(20, lang)})`, de: `6er-Pack (${formatMoney(20, lang)})` })}</button>
        </div>
      </div>

      {(() => {
        const getNetLabel = (tier?: typeof INTERNET_TIERS[number]) =>
          !tier
            ? "ADSL"
            : tier.id === "fiber"
              ? pickLang(lang, { fr: "Fibre Optique (10ms)", en: "Fiber Optic (10ms)", es: "Fibra Óptica (10ms)", pt: "Fibra Óptica (10ms)", ru: "Оптоволокно (10мс)", de: "Glasfaser (10ms)" })
              : tier.id === "fiber10g"
                ? pickLang(lang, { fr: "Fibre 10Gbps (5ms)", en: "10Gbps Fiber (5ms)", es: "Fibra 10Gbps (5ms)", pt: "Fibra 10Gbps (5ms)", ru: "Оптоволокно 10Гбит (5мс)", de: "10Gbit-Glasfaser (5ms)" })
                : tier.name;
        const netLabel = nextNet ? getNetLabel(nextNet) : "";
        return (
          <div className="row" style={{ marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
            <span>🌐 {pickLang(lang, { fr: "Connexion :", en: "Internet:", es: "Conexión:", pt: "Conexão:", ru: "Интернет:", de: "Internet:" })} <strong>{getNetLabel(INTERNET_TIERS[state.internetTier])}</strong></span>
            {nextNet ? (
              <button
                className="btn btn-primary btn-sm"
                disabled={state.money < nextNet.price}
                onClick={() => onUpdate({ ...state, money: Math.round((state.money - nextNet.price) * 100) / 100, internetTier: state.internetTier + 1 }, pickLang(lang, {
                  fr: `🌐 Connexion améliorée : ${netLabel}`,
                  en: `🌐 Upgraded internet: ${netLabel}`,
                  es: `🌐 Conexión mejorada: ${netLabel}`,
                  pt: `🌐 Conexão atualizada: ${netLabel}`,
                  ru: `🌐 Интернет улучшен: ${netLabel}`,
                  de: `🌐 Internet verbessert: ${netLabel}`
                }))}
              >
                {pickLang(lang, {
                  fr: `Passer à ${netLabel} (${formatMoney(nextNet.price, lang)})`,
                  en: `Upgrade to ${netLabel} (${formatMoney(nextNet.price, lang)})`,
                  es: `Mejorar a ${netLabel} (${formatMoney(nextNet.price, lang)})`,
                  pt: `Atualizar para ${netLabel} (${formatMoney(nextNet.price, lang)})`,
                  ru: `Перейти на ${netLabel} (${formatMoney(nextNet.price, lang)})`,
                  de: `Auf ${netLabel} (${formatMoney(nextNet.price, lang)})`
                })}
              </button>
            ) : <span className="tag tag-ok">MAX</span>}
          </div>
        );
      })()}

      {/* Unified Main Hardware Progression (PC_SLOTS) */}
      <h3 style={{ margin: "12px 0 8px" }}>
        🖥️ {pickLang(lang, { fr: "Matériel Principal (PC & Bureau)", en: "Core Hardware Setup (PC & Desk)", es: "Hardware Principal (PC)", pt: "Hardware Principal (PC)", ru: "Основной сетап (ПК)", de: "Haupt-Hardware (PC & Setup)" })}
      </h3>
      <div className="grid-auto">
        {PC_SLOTS.map((slot) => {
          const curIdx = state.pcBuild[slot.slot] ?? 0;
          const cur = slot.tiers[curIdx] ?? slot.tiers[0]!;
          const next = slot.tiers[curIdx + 1];
          const lockedYear = next && next.year > state.year;
          const slotLabel = PC_SLOT_LABEL[slot.slot] ? pickLang(lang, PC_SLOT_LABEL[slot.slot]!) : slot.label;
          return (
            <div key={slot.slot} className="schedule-box">
              <strong>{slotLabel}</strong>
              <div className="muted">{pickLang(lang, { fr: "Actuel :", en: "Current:", es: "Actual:", pt: "Atual:", ru: "Текущее:", de: "Aktuell:" })} {tr(lang, cur.name)}</div>
              {next ? (
                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={lockedYear || state.money < next.price}
                    onClick={() => {
                      const nextPcBuild = { ...state.pcBuild, [slot.slot]: curIdx + 1 };
                      const monHzMap = [60, 144, 240, 360, 540] as const;
                      const nextHz = slot.slot === "monitor"
                        ? (monHzMap[curIdx + 1] ?? currentCfg.hz)
                        : currentCfg.hz;
                      onUpdate({
                        ...state,
                        money: Math.round((state.money - next.price) * 100) / 100,
                        pcBuild: nextPcBuild,
                        proConfig: slot.slot === "monitor" ? { ...currentCfg, hz: nextHz as 60 | 144 | 240 | 360 | 540 } : state.proConfig,
                        stats: {
                          ...state.stats,
                          aim: clamp(state.stats.aim + (next.fx.aim ?? 0)),
                          sense: clamp(state.stats.sense + (next.fx.sense ?? 0)),
                          mental: clamp(state.stats.mental + (next.fx.mental ?? 0)),
                          energy: clamp(state.stats.energy + (next.fx.energy ?? 0))
                        }
                      }, `🖥️ Upgrade ${next.name}`);
                      notify(`${next.name} ${pickLang(lang, { fr: "équipé !", en: "equipped!", es: "¡equipado!", pt: "equipado!", ru: "экипировано!", de: "ausgerüstet!" })}`);
                    }}
                  >
                    {lockedYear ? `${pickLang(lang, { fr: "Dispo", en: "Available", es: "Disp.", pt: "Disp.", ru: "С", de: "Ab" })} ${next.year}` : `${next.name} (${formatMoney(next.price, lang)})`}
                  </button>
                  {!lockedYear && (() => {
                    const prev = computeBudgetPreview(state.money, next.price, lang);
                    return (
                      <span className="muted" style={{ fontSize: 10.5, color: prev.affordable ? "var(--text-secondary)" : "var(--red)" }}>
                        {pickLang(lang, { fr: "Après achat", en: "After buy", es: "Tras compra", pt: "Após compra", ru: "После покупки", de: "Danach" })} {prev.text}
                      </span>
                    );
                  })()}
                </div>
              ) : <span className="tag tag-ok" style={{ display: "inline-block", marginTop: 8 }}>MAX</span>}
            </div>
          );
        })}
      </div>

      {/* Single Unified In-Game Config + Tournament Add-Ons (Zero Duplicate Res Selector or Hardware Names) */}
      <div style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>
            🎛️ {pickLang(lang, { fr: "Réglages In-Game & Kits Tournoi Pro", en: "In-Game Config & Pro Tournament Kits", es: "Ajustes y Kits Torneo Pro", pt: "Config e Kits Torneio Pro", ru: "Настройки и Про-аксессуары", de: "In-Game-Config & Pro-Turnier-Kits" })}
          </h3>
          <span className="tag tag-gold" style={{ maxWidth: "100%", whiteSpace: "normal" }}>
            eDPI {Math.round(currentCfg.dpi * currentCfg.sens)} • {currentCfg.res} • {gs.hz}Hz
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <button
            className={`btn btn-sm ${currentCfg.res === "4:3 Stretched" ? "btn-primary" : ""}`}
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            onClick={() => {
              onUpdate(updateProSettings(state, { res: "4:3 Stretched" }));
              notify(pickLang(lang, { fr: "4:3 Stretched activé (+Aim focus)", en: "4:3 Stretched active (+Aim focus)", es: "4:3 Stretched activo", pt: "4:3 Stretched ativo", ru: "4:3 Stretched включён", de: "4:3 Stretched aktiv" }));
            }}
          >
            4:3 Stretched (+Aim)
          </button>
          <button
            className={`btn btn-sm ${currentCfg.res === "16:9 Native" ? "btn-primary" : ""}`}
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            onClick={() => {
              onUpdate(updateProSettings(state, { res: "16:9 Native" }));
              notify(pickLang(lang, { fr: "16:9 Native activé (+Vision/Sense)", en: "16:9 Native active (+Vision/Sense)", es: "16:9 Native activo", pt: "16:9 Native ativo", ru: "16:9 Native включён", de: "16:9 Native aktiv" }));
            }}
          >
            16:9 Native (+Sense)
          </button>
          <button
            className={`btn btn-sm ${currentCfg.dpi === 400 ? "btn-primary" : ""}`}
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            onClick={() => onUpdate(updateProSettings(state, { dpi: 400, sens: 2.0 }))}
          >
            400 DPI / 2.0
          </button>
          <button
            className={`btn btn-sm ${currentCfg.dpi === 800 ? "btn-primary" : ""}`}
            style={{ whiteSpace: "normal", maxWidth: "100%" }}
            onClick={() => onUpdate(updateProSettings(state, { dpi: 800, sens: 1.05 }))}
          >
            800 DPI / 1.05
          </button>
        </div>
        <div className="grid-auto">
          {PRO_GEAR_ITEMS.map((g) => {
            const owned = currentCfg.gearOwned.includes(g.id);
            const gLabel = PRO_GEAR_I18N[g.id] ? pickLang(lang, PRO_GEAR_I18N[g.id]!) : g.name;
            return (
              <div key={g.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <strong>{gLabel}</strong>
                <div className="muted" style={{ fontSize: 11.5, margin: "4px 0" }}>
                  +{g.aimBonus} Aim{g.hzUpgrade ? ` • ${g.hzUpgrade}Hz` : ""}
                </div>
                <button
                  className="btn btn-sm"
                  style={{ whiteSpace: "normal", maxWidth: "100%" }}
                  disabled={owned || state.money < g.cost}
                  onClick={() => {
                    const res = buyProGear(state, g.id, lang);
                    if (!res.ok) {
                      notify(res.reason ?? pickLang(lang, { fr: "Impossible", en: "Unavailable", es: "No disponible", pt: "Indisponível", ru: "Недоступно", de: "Nicht verfügbar" }));
                      return;
                    }
                    onUpdate(res.next, `🎛️ ${gLabel} (+${g.aimBonus} Aim)`);
                    notify(`${gLabel} ${pickLang(lang, { fr: "équipé !", en: "equipped!", es: "¡equipado!", pt: "equipado!", ru: "экипировано!", de: "ausgerüstet!" })}`);
                  }}
                >
                  {owned
                    ? `✓ ${tr(lang, "Possédé")}`
                    : `${tr(lang, "Acheter")} (${formatMoney(g.cost, lang)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Signature Gear Drop */}
      <div className="schedule-box" style={{ marginTop: 16, marginBottom: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
          <strong style={{ margin: 0 }}>🛍️ {pickLang(lang, { fr: "Drop Gear Signature", en: "Signature Gear Drop", es: "Drop Gear Signature", pt: "Drop Gear Signature", ru: "Именной дроп девайсов", de: "Signature-Gear-Drop" })}</strong>
          {signatureDrop ? (
            <span className="tag tag-gold" style={{ maxWidth: "100%", overflowWrap: "anywhere" }}>
              +{formatMoney(signatureDrop.baseMonthlyPay, lang)}/{pickLang(lang, { fr: "mois", en: "mo", es: "mes", pt: "mês", ru: "мес", de: "M" })}
            </span>
          ) : (
            <span className="tag" style={{ maxWidth: "100%", whiteSpace: "normal" }}>T1/T2 • 15k+ fans</span>
          )}
        </div>
        <div className="muted" style={{ fontSize: 11.5, marginBottom: 8, overflowWrap: "anywhere" }}>
          {pickLang(lang, { fr: "Coût :", en: "Cost:", es: "Coste:", pt: "Custo:", ru: "Цена:", de: "Kosten:" })}{" "}
          <strong>$250 T1 / $800 T2 • 1 AP • 1×/{pickLang(lang, { fr: "an", en: "yr", es: "año", pt: "ano", ru: "год", de: "J" })}</strong>
        </div>
        {signatureDrop ? (
          <div className="muted" style={{ fontSize: 11.5, marginBottom: 8, overflowWrap: "anywhere" }}>
            {pickLang(lang, { fr: "Actif :", en: "Active:", es: "Activo:", pt: "Ativo:", ru: "Активно:", de: "Aktiv:" })} <strong>{signatureDrop.itemName}</strong> • Royalties : <strong>+{formatMoney(signatureDrop.baseMonthlyPay, lang)}/{pickLang(lang, { fr: "mois", en: "mo", es: "mes", pt: "mês", ru: "мес", de: "M" })}</strong>
            {signatureDrop.lastSpikeEvent ? ` • 🔥 ${signatureDrop.lastSpikeEvent}` : ""}
          </div>
        ) : (
          <div className="muted" style={{ fontSize: 11.5, marginBottom: 8 }}>
            {pickLang(lang, {
              fr: "Lance ta gamme Signature officielle (Tapis, Maillot ou Souris) depuis ce shop.",
              en: "Launch your official Signature line (Mousepad, Jersey or Mouse) here.",
              es: "Lanza tu línea Signature oficial (Alfombrilla, Camiseta o Ratón).",
              pt: "Lance sua linha Signature oficial (Mousepad, Camisa ou Mouse).",
              ru: "Запустите официальную именную линейку (коврик, джерси или мышь).",
              de: "Starte deine offizielle Signature-Linie (Mauspad, Trikot oder Maus)."
            })}
          </div>
        )}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(
            [
              { kind: "mousepad", label: pickLang(lang, { fr: "🖱️ Tapis Signature", en: "🖱️ Signature Pad", es: "🖱️ Alfombrilla Sig.", pt: "🖱️ Mousepad Sig.", ru: "🖱️ Именной коврик", de: "🖱️ Sig.-Mauspad" }) },
              { kind: "jersey", label: pickLang(lang, { fr: "👕 Maillot Signature", en: "👕 Signature Jersey", es: "👕 Camiseta Sig.", pt: "👕 Camisa Sig.", ru: "👕 Именное джерси", de: "👕 Sig.-Trikot" }) },
              { kind: "mouse", label: pickLang(lang, { fr: "⚡ Souris Signature", en: "⚡ Signature Mouse", es: "⚡ Ratón Sig.", pt: "⚡ Mouse Sig.", ru: "⚡ Именная мышь", de: "⚡ Sig.-Maus" }) }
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
                {isActive ? `✓ ${item.label}` : blocked && !state.contract ? `🔒 ${item.label}` : item.label}
              </button>
            );
          })}
        </div>
      </div>
      <AnnualFinanceCard state={state} lang={lang} notify={notify} />
    </div>
  );
}
