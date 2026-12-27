import { pickLang } from "../../../i18n/uiText";
import { getTeamRosterForYear } from "../../../data/rostersByEra";
import { getTeamTrophiesForYear, resolvePlayerEraState } from "../../../data/teamHistory";
import { getTeamCapSnapshot } from "../../../engine/mercatoEngine";
import type { ensureWorldState } from "../../../engine/worldSim";
import {
  clamp,
  formatMoney,
  getMarketValueByStars,
  getPlayerStars,
  splitStars
} from "../../../engine/utils";
import type { LangCode, PlayerState, ProPlayerDef, TeamDef } from "../../../types/game";
import { ProPortrait } from "../../ProPortrait";
import { TeamLogo } from "../../TeamLogo";
import { TrophySprite } from "../../TrophySprite";
import { RadarChartSvg } from "../../RadarChartSvg";
import { computeProRadarAxes } from "../../../engine/em26InsightsEngine";

export interface HltvDetailedPlayer {
  id: string;
  name: string;
  team: string;
  flag: string;
  role: ProPlayerDef["role"];
  rating: number;
  adr: number;
  kast: number;
  kd: number;
  stars: number;
  marketValue: number;
  eraStart?: number;
  eraEnd?: number;
}

interface HltvDetailModalsProps {
  state: PlayerState;
  lang: LangCode;
  liveWorld: ReturnType<typeof ensureWorldState>;
  isAltHistory: boolean;
  selectedTeam: TeamDef | null;
  selectedPlayer: HltvDetailedPlayer | null;
  onSelectPlayer: (player: HltvDetailedPlayer | null) => void;
  onCloseTeam: () => void;
  getTeamRoster: (team: TeamDef, year: number) => HltvDetailedPlayer[];
}

export function HltvDetailModals({
  state,
  lang,
  liveWorld,
  isAltHistory,
  selectedTeam,
  selectedPlayer,
  onSelectPlayer,
  onCloseTeam,
  getTeamRoster
}: HltvDetailModalsProps) {
  return (
    <>
      {/* Team Detail Modal */}
      {selectedTeam && (
        <div
          className="modal-bg"
          onClick={onCloseTeam}
          role="dialog"
          aria-modal="true"
          aria-label={selectedTeam.name}
        >
          <div className="card modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <TeamLogo teamName={selectedTeam.name} size={52} year={state.year} />
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span className="tag tag-gold">#{selectedTeam.rank} HLTV</span>
                    <span className={`tag ${selectedTeam.tier === 1 ? "tag-ok" : ""}`}>Tier {selectedTeam.tier}</span>
                    <span className="tag">{selectedTeam.hltvPoints ?? 0} pts HLTV</span>
                    {(() => {
                      const capSnap = getTeamCapSnapshot(state, selectedTeam.name);
                      return (
                        <span className={`tag ${capSnap.capStatus === "crunch" ? "tag-ko" : capSnap.capStatus === "luxury" ? "tag-gold" : "tag-ok"}`}>
                          {pickLang(lang, {
                            fr: `Cap : ${capSnap.capUsagePct}%`,
                            en: `Cap: ${capSnap.capUsagePct}%`,
                            es: `Cap: ${capSnap.capUsagePct}%`,
                            pt: `Cap: ${capSnap.capUsagePct}%`,
                            ru: `Кэп: ${capSnap.capUsagePct}%`,
                            de: `Cap: ${capSnap.capUsagePct}%`
                          })}
                        </span>
                      );
                    })()}
                    {(() => {
                      const nemNames = (state.nemesisNames ?? []).map((n) => n.toLowerCase());
                      const seedNames = (getTeamRosterForYear(selectedTeam.name, state.year) ?? []).map((p) => p.name.toLowerCase());
                      const liveNames = (liveWorld.rosters[selectedTeam.name] ?? []).map((p) => p.name.toLowerCase());
                      const activeNames = liveNames.length > 0 ? liveNames : seedNames;
                      const hasNemesis = nemNames.some((n) => activeNames.includes(n));
                      return hasNemesis ? (
                        <span className="tag" style={{ background: "rgba(239,68,68,0.18)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.45)" }}>
                          ⚔️ {pickLang(lang, { fr: "Rivalité Active", en: "Active Rivalry", es: "Rivalidad Activa", pt: "Rivalidade Ativa", ru: "Активное соперничество", de: "Aktive Rivalität" })}
                        </span>
                      ) : null;
                    })()}
                  </div>
                  <h2 style={{ marginTop: 4 }}>
                    {selectedTeam.country} {selectedTeam.name}
                  </h2>
                </div>
              </div>
              <button
                className="btn btn-sm"
                aria-label={pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}
                onClick={onCloseTeam}
              >
                ✕
              </button>
            </div>

            <h3 style={{ marginBottom: 8 }}>{pickLang(lang, { fr: `Roster actif (${state.year})`, en: `Active Roster (${state.year})`, es: `Plantilla activa (${state.year})`, pt: `Elenco ativo (${state.year})`, ru: `Активный состав (${state.year})`, de: `Aktives Roster (${state.year})` })}</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(() => {
                const seedRoster = getTeamRosterForYear(selectedTeam.name, state.year) ?? [];
                const seedNames = new Set(seedRoster.map((s) => s.name));
                const liveRoster = liveWorld.rosters[selectedTeam.name];
                const players: Array<HltvDetailedPlayer & { transferred?: boolean }> =
                  liveRoster && liveRoster.length >= 5
                    ? liveRoster.map((p, idx) => {
                        const rating = Number(p.rating.toFixed(2));
                        const stars = getPlayerStars(rating);
                        const transferred = seedNames.size > 0 && !seedNames.has(p.name);
                        return {
                          id: `${selectedTeam.short.toLowerCase()}-live-${idx}-${p.name.toLowerCase()}`,
                          name: p.name,
                          team: selectedTeam.name,
                          flag: p.flag,
                          role: p.role,
                          rating,
                          adr: clamp(Math.round(rating * 66), 56, 96),
                          kast: Number(clamp(64 + (rating - 0.85) * 24, 61, 80).toFixed(1)),
                          kd: Number(Math.max(0.8, rating + (p.role === "AWPer" ? 0.08 : -0.02)).toFixed(2)),
                          stars,
                          marketValue: getMarketValueByStars(stars),
                          transferred
                        };
                      })
                    : getTeamRoster(selectedTeam, state.year);
                return players;
              })().map((rp) => (
                <button
                  key={rp.id}
                  type="button"
                  className="row"
                  style={{ width: "100%", textAlign: "left", cursor: "pointer", color: "var(--text)" }}
                  onClick={() => onSelectPlayer(rp)}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <ProPortrait name={rp.name} flag={rp.flag} rating={rp.rating} size={42} teamName={rp.team} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13.5, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                        <span>{rp.flag} {rp.name}</span>
                        <span className="tag">{rp.role}</span>
                        {rp.name.startsWith("Academy ") && <span className="tag" style={{ fontSize: 9.5, background: "rgba(56,189,248,0.16)", color: "#7dd3fc" }}>ACAD</span>}
                        {rp.transferred && (
                          <span className="tag tag-gold" style={{ fontSize: 9.5 }}>
                            {pickLang(lang, { fr: "Transfert", en: "Transfer", es: "Fichaje", pt: "Transf.", ru: "Трансфер", de: "Transfer" })}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11.5 }}>
                        {(() => {
                          const sp = splitStars(rp.stars);
                          return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                        })()} • <span className="muted">{formatMoney(rp.marketValue, lang)}</span>
                      </div>
                    </div>
                  </div>
                  <span className="pill">Rating {rp.rating.toFixed(2)}</span>
                </button>
              ))}
            </div>

            {(() => {
              const histTrophies = getTeamTrophiesForYear(selectedTeam.name, state.year);
              const simTrophies = liveWorld.simulatedTrophies.filter((t) => t.winnerTeam === selectedTeam.name);
              const allTrophies = [
                ...histTrophies.map((t) => ({ ...t, sim: false })),
                ...simTrophies.map((t) => ({ year: t.year, event: t.event, kind: t.kind, sim: true }))
              ];
              return (
                <div className="schedule-box" style={{ marginTop: 14, marginBottom: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <strong style={{ fontSize: 12.5 }}>🏆 {pickLang(lang, { fr: `Trophées de l'équipe (≤ ${state.year})`, en: `Team Trophies (≤ ${state.year})`, es: `Trofeos del equipo (≤ ${state.year})`, pt: `Troféus do time (≤ ${state.year})`, ru: `Трофеи команды (≤ ${state.year})`, de: `Team-Trophäen (≤ ${state.year})` })}</strong>
                    <span className="tag tag-gold">{allTrophies.length} 🏆</span>
                  </div>
                  {allTrophies.length === 0 ? (
                    <div className="muted" style={{ fontSize: 12 }}>{pickLang(lang, { fr: `Aucun trophée majeur recensé jusqu'à ${state.year}.`, en: `No major trophies recorded through ${state.year}.`, es: `Sin trofeos mayores hasta ${state.year}.`, pt: `Sem troféus principais até ${state.year}.`, ru: `Крупных трофеев до ${state.year} нет.`, de: `Keine großen Titel bis ${state.year}.` })}</div>
                  ) : (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {allTrophies.map((tr, ti) => (
                        <div
                          key={`${tr.year}-${tr.event}-${ti}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "3px 7px 3px 4px",
                            borderRadius: 6,
                            border: tr.sim ? "1px solid var(--gold)" : "1px solid var(--border)",
                            background: "rgba(255,255,255,0.03)",
                            fontSize: 11
                          }}
                          title={`${tr.year} • ${tr.event}${tr.sim ? ` (${pickLang(lang, { fr: "Simulé", en: "Simulated", es: "Simulado", pt: "Simulado", ru: "Сим.", de: "Sim." })})` : ""}`}
                        >
                          <TrophySprite kind={tr.kind} size={20} label={tr.event} />
                          <span><strong>{tr.year}</strong> {tr.event}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {(() => {
              const outLoans = (state.activeLoans ?? []).filter((l) => l.fromTeam === selectedTeam.name);
              const inLoans = (state.activeLoans ?? []).filter((l) => l.toTeam === selectedTeam.name);
              const pendingOpt =
                state.pendingLoanBuyOption &&
                (state.pendingLoanBuyOption.fromTeam === selectedTeam.name || state.pendingLoanBuyOption.toTeam === selectedTeam.name)
                  ? state.pendingLoanBuyOption
                  : null;
              if (outLoans.length === 0 && inLoans.length === 0 && !pendingOpt) return null;
              return (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                  <div className="muted" style={{ fontSize: 11, textTransform: "uppercase", marginBottom: 6 }}>
                    {pickLang(lang, {
                      fr: `📤📥 Prêts actifs (${selectedTeam.name})`,
                      en: `📤📥 Active loans (${selectedTeam.name})`,
                      es: `📤📥 Préstamos activos (${selectedTeam.name})`,
                      pt: `📤📥 Empréstimos ativos (${selectedTeam.name})`,
                      ru: `📤📥 Активные аренды (${selectedTeam.name})`,
                      de: `📤📥 Aktive Leihen (${selectedTeam.name})`
                    })}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {outLoans.map((l) => (
                      <div key={`out-${l.playerName}`} style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>
                        📤 <strong>{l.playerName}</strong> → {l.toTeam} ({l.monthsLeft}m{l.buyOptionPrice ? ` • Option ${formatMoney(l.buyOptionPrice, lang)}` : ""})
                      </div>
                    ))}
                    {inLoans.map((l) => (
                      <div key={`in-${l.playerName}`} style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>
                        📥 <strong>{l.playerName}</strong> ← {l.fromTeam} ({l.monthsLeft}m{l.buyOptionPrice ? ` • Option ${formatMoney(l.buyOptionPrice, lang)}` : ""})
                      </div>
                    ))}
                    {pendingOpt && (
                      <div style={{ fontSize: 11.5, color: "var(--gold)", overflowWrap: "anywhere" }}>
                        💰 <strong>{pendingOpt.playerName}</strong> ({pendingOpt.fromTeam} → {pendingOpt.toTeam}, {formatMoney(pendingOpt.price, lang)})
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {(() => {
              const escaped = selectedTeam.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              const teamRe = new RegExp(`\\b${escaped}\\b`, "i");
              const teamMoves = (state.mercatoHistory ?? []).filter((m) => teamRe.test(m.summary)).slice(0, 4);
              if (teamMoves.length === 0) return null;
              return (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                  <div className="muted" style={{ fontSize: 11, textTransform: "uppercase", marginBottom: 6 }}>
                    🔄 {pickLang(lang, { fr: "Transferts récents", en: "Recent transfers", es: "Fichajes recientes", pt: "Transferências recentes", ru: "Недавние трансферы", de: "Letzte Transfers" })} ({selectedTeam.name})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {teamMoves.map((mv) => (
                      <div key={mv.id} style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>
                        <strong>[{mv.year}]</strong> {mv.summary}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button className="btn" onClick={onCloseTeam}>{pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}</button>
            </div>
          </div>
        </div>
      )}

      {/* Player Detail Modal */}
      {selectedPlayer && ((player) => {
        const eraState = resolvePlayerEraState(player.name, player.team, state.year, isAltHistory);
        const snap = eraState.snapshot;
        const mvpItems = [
          ...snap.majors.filter((m) => m.mvp).map((m) => ({ year: m.year, event: m.event })),
          ...snap.bigEvents.filter((e) => e.mvp).map((e) => ({ year: e.year, event: e.event }))
        ];
        return (
          <div
            className="modal-bg"
            style={{ zIndex: 110 }}
            onClick={() => onSelectPlayer(null)}
            role="dialog"
            aria-modal="true"
            aria-label={pickLang(lang, {
              fr: `Profil ${player.name}`,
              en: `${player.name} profile`,
              es: `Perfil ${player.name}`,
              pt: `Perfil ${player.name}`,
              ru: `Профиль ${player.name}`,
              de: `Profil ${player.name}`
            })}
          >
            <div className="card modal-box" style={{ maxWidth: 500, maxHeight: "88vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <ProPortrait
                    name={player.name}
                    flag={player.flag}
                    rating={player.rating}
                    size={84}
                    teamName={eraState.displayTeam}
                  />
                  <div>
                    <h2 style={{ fontSize: 22 }}>
                      {player.flag} {player.name}
                    </h2>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <TeamLogo teamName={eraState.displayTeam} size={18} year={state.year} />
                      <span className="muted">{eraState.displayTeam}</span>
                    </div>
                    <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                      <span className="tag">{player.role}</span>
                      {eraState.hasOfficialJersey && <span className="tag tag-ok">{pickLang(lang, { fr: "Maillot officiel", en: "Official jersey", es: "Camiseta oficial", pt: "Camisa oficial", ru: "Офиц. джерси", de: "Offiz. Trikot" })}</span>}
                      <span className={`tag ${eraState.retired ? "tag-ko" : "tag-ok"}`}>
                        {eraState.retired ? pickLang(lang, { fr: "Retraité", en: "Retired", es: "Retirado", pt: "Aposentado", ru: "На пенсии", de: "Im Ruhestand" }) : pickLang(lang, { fr: "Actif", en: "Active", es: "Activo", pt: "Ativo", ru: "Активен", de: "Aktiv" })}
                      </span>
                      {player.eraStart && player.eraEnd && (
                        <span className="tag">{player.eraStart}–{player.eraEnd}</span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  className="btn btn-sm"
                  aria-label={pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}
                  onClick={() => onSelectPlayer(null)}
                >
                  ✕
                </button>
              </div>

              <div className="row" style={{ marginTop: 14 }}>
                <div>
                  <div className="muted" style={{ fontSize: 11 }}>{pickLang(lang, { fr: "Étoiles HLTV", en: "HLTV Stars", es: "Estrellas HLTV", pt: "Estrelas HLTV", ru: "Звёзды HLTV", de: "HLTV-Sterne" })}</div>
                  <div style={{ fontSize: 16, letterSpacing: 1.5 }}>
                    {(() => {
                      const sp = splitStars(player.stars);
                      return (<><span style={{ color: "var(--gold)" }}>{sp.filled}</span><span style={{ color: "rgba(148,163,184,0.52)" }}>{sp.empty}</span></>);
                    })()}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="muted" style={{ fontSize: 11 }}>
                    {pickLang(lang, { fr: "Valeur marchande", en: "Market value", es: "Valor de mercado", pt: "Valor de mercado", ru: "Рыночная стоимость", de: "Marktwert" })}
                  </div>
                  <div style={{ fontFamily: "var(--mono)", fontWeight: 900, fontSize: 16, color: "var(--green)" }}>
                    {formatMoney(player.marketValue, lang)}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 10, display: "flex", justifyContent: "center" }}>
                <RadarChartSvg
                  axes={computeProRadarAxes(player.rating, player.role, lang)}
                  size={180}
                  title={pickLang(lang, {
                    fr: "Radar 5 axes",
                    en: "5-axis radar",
                    es: "Radar 5 ejes",
                    pt: "Radar 5 eixos",
                    ru: "Радар (5 осей)",
                    de: "5-Achsen-Radar"
                  })}
                />
              </div>

              <div className="grid-2" style={{ marginTop: 10 }}>
                <div className="schedule-box" style={{ marginBottom: 0 }}>
                  <div className="muted" style={{ fontSize: 11 }}>Rating 2.1</div>
                  <div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 900, color: player.rating >= 1.2 ? "var(--gold)" : "var(--green)" }}>
                    {player.rating.toFixed(2)}
                  </div>
                </div>
                <div className="schedule-box pm" style={{ marginBottom: 0 }}>
                  <div className="muted" style={{ fontSize: 11 }}>ADR</div>
                  <div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 900 }}>
                    {player.adr}
                  </div>
                </div>
                <div className="schedule-box ev" style={{ marginBottom: 0 }}>
                  <div className="muted" style={{ fontSize: 11 }}>KAST</div>
                  <div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 900 }}>
                    {player.kast}%
                  </div>
                </div>
                <div className="schedule-box" style={{ marginBottom: 0 }}>
                  <div className="muted" style={{ fontSize: 11 }}>K/D Ratio</div>
                  <div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 900 }}>
                    {player.kd.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Pixel Art HLTV Trophy Shelf (era-bounded, never spoils future years) */}
              <div className="schedule-box" style={{ marginTop: 12, marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 12.5 }}>🏆 {pickLang(lang, { fr: `Trophies & Medals — arrêtés à ${state.year}`, en: `Trophies & Medals — through ${state.year}`, es: `Trofeos y Medallas — hasta ${state.year}`, pt: `Troféus e Medalhas — até ${state.year}`, ru: `Трофеи и медали — до ${state.year}`, de: `Trophäen & Medaillen — bis ${state.year}` })}</strong>
                  {isAltHistory && <span className="tag">{pickLang(lang, { fr: "Histoire alternative", en: "Alt. History", es: "Historia alt.", pt: "História alt.", ru: "Альт. история", de: "Alt. Geschichte" })}</span>}
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                  <span className="tag tag-gold">Majors: {snap.majors.length}</span>
                  <span className="tag">Big Events: {snap.bigEvents.length}</span>
                  <span className="tag">MVPs: {snap.mvps}</span>
                  <span className="tag">Top 20: {snap.top20.length}×</span>
                  {snap.hltvAwards.length > 0 && <span className="tag tag-ok">Awards: {snap.hltvAwards.length}</span>}
                </div>

                {/* Majors */}
                {snap.majors.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Majors</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      {snap.majors.map((m) => (
                        <TrophySprite
                          key={`maj-${m.year}-${m.event}`}
                          kind="major"
                          size={26}
                          label={`${m.year} • ${m.event}${m.mvp ? " (MVP)" : ""}`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Big Events / S-Tier LANs */}
                {snap.bigEvents.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Big Events / LAN</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      {snap.bigEvents.map((e) => (
                        <TrophySprite
                          key={`lan-${e.year}-${e.event}`}
                          kind="lan"
                          size={22}
                          label={`${e.year} • ${e.event}${e.mvp ? " (MVP)" : ""}`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* MVP Medals */}
                {mvpItems.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>HLTV MVP Medals</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      {mvpItems.map((m) => (
                        <TrophySprite
                          key={`mvp-${m.year}-${m.event}`}
                          kind="mvp"
                          size={22}
                          label={`MVP • ${m.year} ${m.event}`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Top 20 HLTV Plaques */}
                {snap.top20.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Top 20 HLTV</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      {snap.top20.map((t) => {
                        const tier = t.rank === 1 ? "gold" : t.rank <= 5 ? "silver" : "bronze";
                        return (
                          <div key={`t20-${t.year}`} style={{ display: "inline-flex", alignItems: "center", gap: 4, paddingRight: 6, borderRadius: 6, border: "1px solid var(--border)", background: "rgba(255,255,255,0.02)" }} title={`HLTV Top 20 • ${t.year} (#${t.rank})`}>
                            <TrophySprite kind="top20" tier={tier} size={20} label={`HLTV #${t.rank} (${t.year})`} />
                            <span style={{ fontSize: 10.5, fontFamily: "var(--mono)", fontWeight: 700 }}>#{t.rank} <span className="muted">{t.year}</span></span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* HLTV Panel Awards */}
                {snap.hltvAwards.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div className="muted" style={{ fontSize: 10.5, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>HLTV Panel Awards</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {snap.hltvAwards.map((aw) => (
                        <div key={`aw-${aw.year}-${aw.label}`} style={{ display: "inline-flex", alignItems: "center", gap: 4, paddingRight: 7, borderRadius: 6, border: "1px solid var(--border)", background: "rgba(255,255,255,0.02)" }} title={`${aw.year} • ${aw.label}`}>
                          <TrophySprite kind="award" size={20} label={`${aw.year} • ${aw.label}`} />
                          <span style={{ fontSize: 10.5, fontWeight: 700 }}>{aw.year} {aw.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Team timeline */}
                {snap.timeline.length > 0 && (
                  <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 3 }}>
                    {snap.timeline.map((seg) => (
                      <div key={`${seg.years}-${seg.team}`} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5 }}>
                        <span className="muted" style={{ fontFamily: "var(--mono)", minWidth: 74 }}>{seg.years}</span>
                        <TeamLogo teamName={seg.team} size={14} year={state.year} />
                        <strong>{seg.team}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
                <button className="btn btn-primary" onClick={() => onSelectPlayer(null)}>{pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}</button>
              </div>
            </div>
          </div>
        );
      })(selectedPlayer)}
    </>
  );
}
