import { Building2 } from "lucide-react";
import { getEraTeams } from "../../../data/gameData";
import {
  buildProMarketProfile,
  computeTeamMercatoNeeds,
  ensureOrgBudget,
  execute3TeamTrade,
  executeBuyoutOr2TeamTrade,
  findCompatibleThirdTeam,
  type BuyoutDealType
} from "../../../engine/mercatoEngine";
import { formatMoney } from "../../../engine/utils";
import { pickLang } from "../../../i18n/uiText";
import type { Contract, LangCode, PlayerState } from "../../../types/game";
import { ContractsHistoryCard } from "./ContractsHistoryCard";

interface Props {
  state: PlayerState;
  contract: Contract;
  lang: LangCode;
  mercatoTarget: string;
  setMercatoTarget: (v: string) => void;
  mercatoSellIds: string[];
  setMercatoSellIds: React.Dispatch<React.SetStateAction<string[]>>;
  mercatoCashOffer: number;
  setMercatoCashOffer: (v: number) => void;
  mercatoDealType: BuyoutDealType;
  setMercatoDealType: (v: BuyoutDealType) => void;
  mercatoSellOnPct: 10 | 15 | 25;
  setMercatoSellOnPct: (v: 10 | 15 | 25) => void;
  mercatoThirdTeam: string;
  setMercatoThirdTeam: (v: string) => void;
  showThirdTeam: boolean;
  setShowThirdTeam: (v: boolean) => void;
  applyEngineAction: (res: { ok: boolean; next: PlayerState; msg: string }) => void;
  notify: (msg: string) => void;
}

export function ContractsMercatoCard({
  state,
  contract,
  lang,
  mercatoTarget,
  setMercatoTarget,
  mercatoSellIds,
  setMercatoSellIds,
  mercatoCashOffer,
  setMercatoCashOffer,
  mercatoDealType,
  setMercatoDealType,
  mercatoSellOnPct,
  setMercatoSellOnPct,
  mercatoThirdTeam,
  setMercatoThirdTeam,
  showThirdTeam,
  setShowThirdTeam,
  applyEngineAction,
  notify
}: Props) {
  const market = buildProMarketProfile(state);
  const orgBudget = ensureOrgBudget(state);
  const targets = Object.values(market)
    .filter((p) => p.teamName !== contract.teamName && p.teamName !== "Agent Libre")
    .sort((a, b) => b.buyout - a.buyout);
  const selectedTarget = targets.find((p) => p.name === mercatoTarget) ?? targets[0] ?? null;
  const activeSellIds = mercatoSellIds.filter((id) =>
    contract.teammates.some((m) => m.id === id)
  );
  const sellerNeeds = selectedTarget
    ? computeTeamMercatoNeeds(state, selectedTarget.teamName, market)
    : null;
  const thirdTeamOptions = getEraTeams(state.year).filter(
    (t) => t.name !== contract.teamName && t.name !== selectedTarget?.teamName
  );
  const validThirdTeam = thirdTeamOptions.some((t) => t.name === mercatoThirdTeam) ? mercatoThirdTeam : "";
  const trendLabel =
    selectedTarget?.formTrend === "rising"
      ? `📈 ${pickLang(lang, { fr: "en hausse", en: "rising", es: "al alza", pt: "em alta", ru: "рост", de: "steigend" })}`
      : selectedTarget?.formTrend === "declining"
        ? `📉 ${pickLang(lang, { fr: "en baisse", en: "declining", es: "a la baja", pt: "em baixa", ru: "спад", de: "fallend" })}`
        : `➖ ${pickLang(lang, { fr: "prime", en: "prime", es: "prime", pt: "auge", ru: "пик", de: "Prime" })}`;

  return (
    <div
      className="card"
      style={{
        borderLeft: "3px solid var(--accent, #38bdf8)",
        minWidth: 0,
        maxWidth: "100%",
        boxSizing: "border-box"
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        <h3 style={{ margin: 0, fontSize: 15, overflowWrap: "anywhere", display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Building2 size={16} aria-hidden="true" />
          {pickLang(lang, {
            fr: "Mercato FM / NBA 2K (Buyout, 2 & 3 Équipes)",
            en: "FM / NBA 2K Mercato (Buyout, 2 & 3 Teams)",
            es: "Mercato FM / NBA 2K (Buyout, 2 y 3 Equipos)",
            pt: "Mercato FM / NBA 2K (Buyout, 2 e 3 Times)",
            ru: "Меркато FM / NBA 2K (Выкуп, 2 и 3 команды)",
            de: "FM / NBA 2K Mercato (Buyout, 2 & 3 Teams)"
          })}
        </h3>
        <span className="tag tag-ok" style={{ maxWidth: "100%", boxSizing: "border-box" }}>
          {pickLang(lang, {
            fr: "Trésorerie Org",
            en: "Org Treasury",
            es: "Tesorería Org",
            pt: "Caixa da Org",
            ru: "Бюджет орги",
            de: "Org-Kasse"
          })}{" "}
          : {formatMoney(orgBudget, lang)}
        </span>
      </div>

      {selectedTarget ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <label className="muted" style={{ fontSize: 11.5 }}>
              {pickLang(lang, {
                fr: "Joueur cible",
                en: "Target player",
                es: "Jugador objetivo",
                pt: "Jogador alvo",
                ru: "Целевой игрок",
                de: "Zielspieler"
              })}
            </label>
            <select
              className="select"
              value={selectedTarget.name}
              onChange={(e) => setMercatoTarget(e.target.value)}
              style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", padding: "6px 8px", borderRadius: 6 }}
            >
              {targets.map((p) => (
                <option key={`${p.name}-${p.teamName}`} value={p.name}>
                  {`${p.name} (${p.teamName} · ${p.role} · ${p.stars}★ · ${p.contractMonthsLeft}m · Pot ${p.potential.toFixed(2)} · Buyout ${formatMoney(p.buyout, lang)})`}
                </option>
              ))}
            </select>
          </div>

          {sellerNeeds && (
            <div className="schedule-box" style={{ marginBottom: 0, padding: "8px 10px", boxSizing: "border-box", maxWidth: "100%" }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 12 }}>
                <span style={{ overflowWrap: "anywhere" }}>
                  {pickLang(lang, { fr: "Besoins", en: "Needs", es: "Necesidades", pt: "Necessidades", ru: "Потребности", de: "Bedarf" })}{" "}
                  <strong>{selectedTarget.teamName}</strong> :{" "}
                  <strong>{sellerNeeds.neededRoles.join(" / ") || "—"}</strong>
                </span>
                <span className="tag">{trendLabel}</span>
                <span className="muted">
                  {pickLang(lang, {
                    fr: `Déclin : ${selectedTarget.declineAge} ans`,
                    en: `Decline: ${selectedTarget.declineAge} y/o`,
                    es: `Declive: ${selectedTarget.declineAge} años`,
                    pt: `Declínio: ${selectedTarget.declineAge} anos`,
                    ru: `Спад: ${selectedTarget.declineAge} лет`,
                    de: `Verfall: ${selectedTarget.declineAge} J.`
                  })}
                </span>
              </div>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
            <div className="muted" style={{ fontSize: 11.5 }}>
              {pickLang(lang, {
                fr: `Inclure 1 ou 2 coéquipiers dans le package (${activeSellIds.length}/2)`,
                en: `Include 1 or 2 teammates in package (${activeSellIds.length}/2)`,
                es: `Incluir 1 o 2 compañeros en el paquete (${activeSellIds.length}/2)`,
                pt: `Incluir 1 ou 2 companheiros no pacote (${activeSellIds.length}/2)`,
                ru: `Включить 1–2 тиммейтов в пакет (${activeSellIds.length}/2)`,
                de: `1 oder 2 Mitspieler ins Paket aufnehmen (${activeSellIds.length}/2)`
              })}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", maxWidth: "100%", boxSizing: "border-box" }}>
              {contract.teammates.map((mate) => {
                const checked = activeSellIds.includes(mate.id);
                const disabled = !checked && activeSellIds.length >= 2;
                return (
                  <label
                    key={mate.id}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "5px 8px",
                      borderRadius: 6,
                      border: "1px solid rgba(255,255,255,0.14)",
                      fontSize: 12,
                      cursor: disabled ? "not-allowed" : "pointer",
                      opacity: disabled ? 0.55 : 1,
                      maxWidth: "100%",
                      boxSizing: "border-box"
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => {
                        setMercatoSellIds((prev) => {
                          const cleaned = prev.filter((id) =>
                            contract.teammates.some((m) => m.id === id)
                          );
                          if (cleaned.includes(mate.id)) return cleaned.filter((id) => id !== mate.id);
                          if (cleaned.length >= 2) return cleaned;
                          return [...cleaned, mate.id];
                        });
                      }}
                    />
                    <span style={{ overflowWrap: "anywhere" }}>
                      {mate.flag} {mate.name} ({mate.role} · {mate.rating.toFixed(2)} R)
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end", maxWidth: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 140, flex: "1 1 160px", maxWidth: "100%", boxSizing: "border-box" }}>
              <label className="muted" style={{ fontSize: 11.5 }}>
                {pickLang(lang, { fr: "Cash offert ($)", en: "Cash offer ($)", es: "Oferta en efectivo ($)", pt: "Oferta em dinheiro ($)", ru: "Доплата ($)", de: "Barangebot ($)" })}
              </label>
              <input
                className="input"
                type="number"
                min={0}
                step={10000}
                value={mercatoCashOffer}
                onChange={(e) => setMercatoCashOffer(Math.max(0, Number(e.target.value) || 0))}
                style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", padding: "6px 8px", borderRadius: 6 }}
              />
            </div>
            <div style={{ flex: "1 1 170px", minWidth: 0 }}>
              <label className="muted" style={{ fontSize: 11.5 }}>
                {pickLang(lang, { fr: "Type de deal", en: "Deal type", es: "Tipo de trato", pt: "Tipo de acordo", ru: "Тип сделки", de: "Deal-Typ" })}
              </label>
              <select
                className="select"
                aria-label={pickLang(lang, { fr: "Type de deal", en: "Deal type", es: "Tipo de trato", pt: "Tipo de acordo", ru: "Тип сделки", de: "Deal-Typ" })}
                value={mercatoDealType}
                onChange={(e) => setMercatoDealType(e.target.value as BuyoutDealType)}
                style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", padding: "6px 8px" }}
              >
                <option value="full">{pickLang(lang, { fr: "Buyout sec (100% cash)", en: "Full buyout (100% cash)", es: "Buyout total (100%)", pt: "Buyout total (100%)", ru: "Полный выкуп (100%)", de: "Voll-Buyout (100%)" })}</option>
                <option value="installment">{pickLang(lang, { fr: "Échelonné (-15% cash, +5% sal.)", en: "Installments (-15% cash, +5% sal.)", es: "A plazos (-15%, +5% sal.)", pt: "Parcelado (-15%, +5% sal.)", ru: "Рассрочка (-15%, +5% ЗП)", de: "Raten (-15%, +5% Geh.)" })}</option>
                <option value="resale_clause">{pickLang(lang, { fr: "Clause revente (-16/-20/-25% cash)", en: "Sell-on clause (-16/-20/-25% cash)", es: "Cláusula reventa (-16/-20/-25%)", pt: "Cláusula revenda (-16/-20/-25%)", ru: "Клаузула перепродажи (-16/-20/-25%)", de: "Weiterverkauf (-16/-20/-25%)" })}</option>
              </select>
            </div>
            {mercatoDealType === "resale_clause" && (
              <div style={{ flex: "1 1 175px", minWidth: 165, maxWidth: "100%" }}>
                <label className="muted" style={{ fontSize: 11.5 }}>
                  {pickLang(lang, { fr: "Sell-on %", en: "Sell-on %", es: "Sell-on %", pt: "Sell-on %", ru: "Клаузула %", de: "Sell-on %" })}
                </label>
                <select
                  className="select"
                  aria-label={pickLang(lang, { fr: "Sell-on %", en: "Sell-on %", es: "Sell-on %", pt: "Sell-on %", ru: "Клаузула %", de: "Sell-on %" })}
                  value={mercatoSellOnPct}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setMercatoSellOnPct(v === 10 || v === 25 ? v : 15);
                  }}
                  style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", padding: "6px 8px" }}
                >
                  <option value={10}>{`10% (-16% / +7% ${pickLang(lang, { fr: "sal.", en: "sal.", es: "sal.", pt: "sal.", ru: "ЗП", de: "Geh." })})`}</option>
                  <option value={15}>{`15% (-20% / +10% ${pickLang(lang, { fr: "sal.", en: "sal.", es: "sal.", pt: "sal.", ru: "ЗП", de: "Geh." })})`}</option>
                  <option value={25}>{`25% (-25% / +15% ${pickLang(lang, { fr: "sal.", en: "sal.", es: "sal.", pt: "sal.", ru: "ЗП", de: "Geh." })})`}</option>
                </select>
              </div>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
              onClick={() => {
                const res = executeBuyoutOr2TeamTrade(
                  state,
                  selectedTarget.name,
                  activeSellIds,
                  mercatoCashOffer,
                  mercatoDealType,
                  mercatoSellOnPct,
                  undefined,
                  lang
                );
                applyEngineAction(res);
                if (res.ok) {
                  setMercatoSellIds([]);
                  setMercatoCashOffer(0);
                }
              }}
            >
              💸 {pickLang(lang, { fr: "Buyout / Trade 2 Équipes", en: "Buyout / 2-Team Trade", es: "Buyout / Trade 2 Equipos", pt: "Buyout / Trade 2 Times", ru: "Выкуп / Трейд 2 команд", de: "Buyout / 2-Team-Trade" })}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
              onClick={() => {
                setShowThirdTeam(true);
                const found = findCompatibleThirdTeam(state, selectedTarget.name, activeSellIds);
                if (found) {
                  setMercatoThirdTeam(found.teamName);
                  notify(
                    pickLang(lang, {
                      fr: `🔗 3e équipe compatible : ${found.teamName} (pont : ${found.sendToB.name})`,
                      en: `🔗 Compatible 3rd team: ${found.teamName} (bridge: ${found.sendToB.name})`,
                      es: `🔗 3er equipo compatible: ${found.teamName} (puente: ${found.sendToB.name})`,
                      pt: `🔗 3º time compatível: ${found.teamName} (ponte: ${found.sendToB.name})`,
                      ru: `🔗 Подходящая 3-я команда: ${found.teamName} (мост: ${found.sendToB.name})`,
                      de: `🔗 Passendes 3. Team: ${found.teamName} (Brücke: ${found.sendToB.name})`
                    })
                  );
                } else {
                  notify(
                    pickLang(lang, {
                      fr: "Aucune 3e équipe auto-compatible trouvée — choisis-la manuellement.",
                      en: "No auto-compatible 3rd team found — pick one manually.",
                      es: "No se encontró un 3er equipo compatible — elígelo manualmente.",
                      pt: "Nenhum 3º time compatível encontrado — escolha manualmente.",
                      ru: "Автоподбор 3-й команды не нашёл вариант — выбери вручную.",
                      de: "Kein automatisch passendes 3. Team gefunden — bitte manuell wählen."
                    })
                  );
                }
              }}
            >
              🔗 {pickLang(lang, {
                fr: "+ Ajouter 3e équipe",
                en: "+ Add 3rd team",
                es: "+ Añadir 3er equipo",
                pt: "+ Adicionar 3º time",
                ru: "+ Добавить 3-ю команду",
                de: "+ 3. Team hinzufügen"
              })}
            </button>
          </div>

          {(showThirdTeam || mercatoThirdTeam) && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end", maxWidth: "100%", boxSizing: "border-box" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: "1 1 180px", minWidth: 160, maxWidth: "100%", boxSizing: "border-box" }}>
                <label className="muted" style={{ fontSize: 11.5 }}>
                  {pickLang(lang, {
                    fr: "Équipe C (optionnel)",
                    en: "Team C (optional)",
                    es: "Equipo C (opcional)",
                    pt: "Time C (opcional)",
                    ru: "Команда C (необяз.)",
                    de: "Team C (optional)"
                  })}
                </label>
                <select
                  className="select"
                  value={validThirdTeam}
                  onChange={(e) => setMercatoThirdTeam(e.target.value)}
                  style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box", padding: "6px 8px", borderRadius: 6 }}
                >
                  <option value="">
                    {pickLang(lang, {
                      fr: "— Choisir Équipe C —",
                      en: "— Pick Team C —",
                      es: "— Elegir Equipo C —",
                      pt: "— Escolher Time C —",
                      ru: "— Выбрать команду C —",
                      de: "— Team C wählen —"
                    })}
                  </option>
                  {thirdTeamOptions.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.country} {t.name} (T{t.tier})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ whiteSpace: "normal", maxWidth: "100%", boxSizing: "border-box" }}
                disabled={!validThirdTeam}
                onClick={() => {
                  const res = execute3TeamTrade(
                    state,
                    selectedTarget.name,
                    validThirdTeam,
                    activeSellIds,
                    mercatoCashOffer,
                    lang
                  );
                  applyEngineAction(res);
                  if (res.ok) {
                    setMercatoSellIds([]);
                    setMercatoCashOffer(0);
                    setMercatoThirdTeam("");
                    setShowThirdTeam(false);
                  }
                }}
              >
                💣 {pickLang(lang, {
                  fr: "Boucler Trade 3 Équipes",
                  en: "Close 3-Team Trade",
                  es: "Cerrar Trade 3 Equipos",
                  pt: "Fechar Trade 3 Times",
                  ru: "Закрыть трейд 3 команд",
                  de: "3-Team-Trade abschließen"
                })}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="muted" style={{ fontSize: 12 }}>
          {pickLang(lang, {
            fr: "Aucune cible disponible sur le marché.",
            en: "No targets available on the market.",
            es: "Sin objetivos disponibles en el mercado.",
            pt: "Nenhum alvo disponível no mercado.",
            ru: "Нет доступных целей на рынке.",
            de: "Keine Ziele auf dem Markt verfügbar."
          })}
        </div>
      )}
      <ContractsHistoryCard history={state.mercatoHistory} lang={lang} />
    </div>
  );
}
