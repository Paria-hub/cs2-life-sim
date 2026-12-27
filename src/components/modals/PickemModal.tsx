import { useEffect, useMemo, useState } from "react";
import { getEraTeams } from "../../data/gameData";
import { ensureWorldState, getSortedWorldTeams } from "../../engine/worldSim";
import { TeamLogo } from "../TeamLogo";
import { PickemCoin } from "../PickemCoin";
import { clamp } from "../../engine/utils";
import { simulatePlayoffBo3Series } from "../../engine/bountiesPickemAudioEngine";
import { pickLang } from "../../i18n/uiText";
import type { LangCode, TeamDef, WorldRankingState } from "../../types/game";

interface Props {
  year: number;
  lang?: LangCode;
  worldState?: WorldRankingState;
  onClose: () => void;
  onResult: (medal: string) => void;
}

type BucketId = "3-0" | "adv" | "0-3";

interface SimResult {
  threeZero: string[];
  advanced: string[];
  zeroThree: string[];
  hits: number;
  medal: string;
}

const BUCKET_LIMITS: Record<BucketId, number> = {
  "3-0": 2,
  adv: 6,
  "0-3": 2
};

function simulateSwiss(teams: TeamDef[]): Omit<SimResult, "hits" | "medal"> {
  const rec = new Map<string, { w: number; l: number; elo: number }>();
  teams.forEach((t) => rec.set(t.name, { w: 0, l: 0, elo: t.elo }));

  const playRound = () => {
    const groups = new Map<string, string[]>();
    for (const [name, r] of rec.entries()) {
      if (r.w >= 3 || r.l >= 3) continue;
      const key = `${r.w}-${r.l}`;
      const list = groups.get(key) ?? [];
      list.push(name);
      groups.set(key, list);
    }
    for (const list of groups.values()) {
      const shuffled = [...list].sort(() => Math.random() - 0.5);
      for (let i = 0; i + 1 < shuffled.length; i += 2) {
        const a = shuffled[i];
        const b = shuffled[i + 1];
        if (!a || !b) continue;
        const ra = rec.get(a)!;
        const rb = rec.get(b)!;
        const pA = clamp(0.5 + (ra.elo - rb.elo) / 700, 0.2, 0.8);
        if (Math.random() < pA) {
          ra.w += 1;
          rb.l += 1;
        } else {
          rb.w += 1;
          ra.l += 1;
        }
      }
    }
  };

  for (let round = 0; round < 5; round++) playRound();

  const threeZero: string[] = [];
  const advanced: string[] = [];
  const zeroThree: string[] = [];
  for (const [name, r] of rec.entries()) {
    if (r.w === 3 && r.l === 0) threeZero.push(name);
    else if (r.w === 3) advanced.push(name);
    else if (r.w === 0 && r.l === 3) zeroThree.push(name);
  }
  return { threeZero, advanced, zeroThree };
}

export function PickemModal({ year, lang = "fr", worldState, onClose, onResult }: Props) {
  const pool = useMemo(() => {
    if (worldState) {
      const live = getSortedWorldTeams(ensureWorldState(worldState, year), year);
      if (live.length >= 16) return live.slice(0, 16);
    }
    return getEraTeams(year).slice(0, 16);
  }, [year, worldState]);

  const [picks, setPicks] = useState<Record<BucketId, string[]>>({
    "3-0": [],
    adv: [],
    "0-3": []
  });
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [draggedTeam, setDraggedTeam] = useState<string | null>(null);
  const [stage, setStage] = useState<1 | 2 | 3 | "playoffs">(1);
  const [stagePassed, setStagePassed] = useState<Record<1 | 2 | 3, boolean | null>>({ 1: null, 2: null, 3: null });
  const [playoffPicks, setPlayoffPicks] = useState<{ qf: Array<string | null>; sf: Array<string | null>; champ: string | null }>({
    qf: [null, null, null, null],
    sf: [null, null],
    champ: null
  });
  const [playoffSim, setPlayoffSim] = useState<{ qf: string[]; sf: string[]; champ: string; hits: number } | null>(null);
  const [sim, setSim] = useState<SimResult | null>(null);

  const playoffTeams = useMemo(() => pool.slice(0, 8), [pool]);
  const qfPairs: Array<[TeamDef, TeamDef]> = useMemo(() => [
    [playoffTeams[0]!, playoffTeams[7]!],
    [playoffTeams[3]!, playoffTeams[4]!],
    [playoffTeams[1]!, playoffTeams[6]!],
    [playoffTeams[2]!, playoffTeams[5]!]
  ], [playoffTeams]);

  const pickQfWinner = (idx: number, name: string) => {
    if (playoffSim) return;
    setPlayoffPicks((prev) => {
      const qf = [...prev.qf];
      qf[idx] = name;
      const sfIdx = idx < 2 ? 0 : 1;
      const sf = [...prev.sf];
      if (sf[sfIdx] && sf[sfIdx] !== qf[sfIdx * 2] && sf[sfIdx] !== qf[sfIdx * 2 + 1]) sf[sfIdx] = null;
      const champ = prev.champ && prev.champ !== sf[0] && prev.champ !== sf[1] ? null : prev.champ;
      return { qf, sf, champ };
    });
  };

  const pickSfWinner = (idx: number, name: string) => {
    if (playoffSim) return;
    setPlayoffPicks((prev) => {
      const sf = [...prev.sf];
      sf[idx] = name;
      const champ = prev.champ && prev.champ !== sf[0] && prev.champ !== sf[1] ? null : prev.champ;
      return { ...prev, sf, champ };
    });
  };

  const simulatePlayoffs = () => {
    if (!playoffPicks.champ) return;
    const eloOf = (name: string) => pool.find((t) => t.name === name)?.elo ?? 3000;
    const qfSeries = qfPairs.map(([a, b]) => simulatePlayoffBo3Series(a.name, a.elo, b.name, b.elo));
    const qf = qfSeries.map((s) => s.winner);
    const sfSeries = [
      simulatePlayoffBo3Series(qf[0]!, eloOf(qf[0]!), qf[1]!, eloOf(qf[1]!)),
      simulatePlayoffBo3Series(qf[2]!, eloOf(qf[2]!), qf[3]!, eloOf(qf[3]!))
    ];
    const sf = sfSeries.map((s) => s.winner);
    const finalSeries = simulatePlayoffBo3Series(sf[0]!, eloOf(sf[0]!), sf[1]!, eloOf(sf[1]!));
    const champ = finalSeries.winner;
    let hits = 0;
    qf.forEach((w, i) => { if (playoffPicks.qf[i] === w) hits += 1; });
    sf.forEach((w, i) => { if (playoffPicks.sf[i] === w) hits += 1; });
    if (playoffPicks.champ === champ) hits += 1;
    setPlayoffSim({ qf, sf, champ, hits });
    const passed = Object.values(stagePassed).filter((v) => v === true).length + (hits >= 4 ? 1 : 0);
    const medal = passed >= 4 ? "Diamant" : passed >= 2 ? "Or" : passed === 1 ? "Argent" : "Bronze";
    onResult(medal);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const placedSet = useMemo(
    () => new Set([...picks["3-0"], ...picks.adv, ...picks["0-3"]]),
    [picks]
  );
  const totalPicks = placedSet.size;

  const placeTeam = (teamName: string, bucket: BucketId) => {
    if (sim) return;
    setPicks((prev) => {
      if (prev[bucket].includes(teamName)) return prev;
      if (prev[bucket].length >= BUCKET_LIMITS[bucket]) return prev;
      return {
        "3-0": prev["3-0"].filter((x) => x !== teamName),
        adv: prev.adv.filter((x) => x !== teamName),
        "0-3": prev["0-3"].filter((x) => x !== teamName),
        [bucket]: [...prev[bucket].filter((x) => x !== teamName), teamName]
      };
    });
    setSelectedTeam(null);
  };

  const removeTeam = (teamName: string, bucket: BucketId) => {
    if (sim) return;
    setPicks((prev) => ({ ...prev, [bucket]: prev[bucket].filter((x) => x !== teamName) }));
  };

  const autoRandom = () => {
    if (sim) return;
    const shuffled = [...pool].sort(() => Math.random() - 0.5).map((t) => t.name);
    setPicks({
      "3-0": shuffled.slice(0, 2),
      adv: shuffled.slice(2, 8),
      "0-3": shuffled.slice(8, 10)
    });
    setSelectedTeam(null);
  };

  const resetAll = () => {
    setPicks({ "3-0": [], adv: [], "0-3": [] });
    setSelectedTeam(null);
    setSim(null);
  };

  const validate = () => {
    if (totalPicks < 10) return;
    const outcome = simulateSwiss(pool);
    // Valve official rule: exact bracket match only (3:0 placed in 3:1/3:2 = 0 pt, and vice versa)
    let hits = 0;
    picks["3-0"].forEach((t) => { if (outcome.threeZero.includes(t)) hits += 1; });
    picks.adv.forEach((t) => { if (outcome.advanced.includes(t)) hits += 1; });
    picks["0-3"].forEach((t) => { if (outcome.zeroThree.includes(t)) hits += 1; });

    const passed = hits >= 5;
    const nextStagePassed = { ...stagePassed, [stage]: passed };
    setStagePassed(nextStagePassed);

    const passedCount = Object.values(nextStagePassed).filter((v) => v === true).length;
    const medal = passedCount === 3 ? "Diamant" : passedCount === 2 ? "Or" : passedCount === 1 ? "Argent" : "Bronze";
    setSim({ ...outcome, hits, medal });
    onResult(medal);
  };

  const isHit = (name: string, bucket: BucketId): boolean | null => {
    if (!sim) return null;
    // Valve official rule: strict bracket match
    if (bucket === "3-0") return sim.threeZero.includes(name);
    if (bucket === "adv") return sim.advanced.includes(name);
    return sim.zeroThree.includes(name);
  };

  const switchStage = (next: 1 | 2 | 3 | "playoffs") => {
    setStage(next);
    if (next !== "playoffs") {
      setPicks({ "3-0": [], adv: [], "0-3": [] });
      setSelectedTeam(null);
      setSim(null);
    }
  };

  const renderSlotRow = (bucket: BucketId, count: number, label: string, subLabel: string, tone: "win" | "loss") => {
    const items = picks[bucket];
    return (
      <div
        className={`swiss-bucket ${tone}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => {
          if (draggedTeam) placeTeam(draggedTeam, bucket);
          setDraggedTeam(null);
        }}
        onClick={() => {
          if (selectedTeam) placeTeam(selectedTeam, bucket);
        }}
      >
        <div className="swiss-bucket-head">
          <strong>{label}</strong>
          <span>{subLabel}</span>
        </div>
        <div className="swiss-slot-grid" style={{ gridTemplateColumns: `repeat(${count >= 6 ? 3 : 2}, 42px)` }}>
          {Array.from({ length: count }).map((_, idx) => {
            const teamName = items[idx];
            const hit = teamName ? isHit(teamName, bucket) : null;
            return (
              <button
                key={idx}
                type="button"
                className={`swiss-slot ${teamName ? "filled" : ""} ${hit === true ? "hit" : hit === false ? "miss" : ""}`}
                title={teamName
                  ? pickLang(lang, { fr: `${teamName} (cliquer pour retirer)`, en: `${teamName} (click to remove)`, es: `${teamName} (clic para quitar)`, pt: `${teamName} (clique para remover)`, ru: `${teamName} (клик — убрать)`, de: `${teamName} (Klick zum Entfernen)` })
                  : selectedTeam
                    ? pickLang(lang, { fr: `Placer ${selectedTeam}`, en: `Place ${selectedTeam}`, es: `Colocar ${selectedTeam}`, pt: `Colocar ${selectedTeam}`, ru: `Поставить ${selectedTeam}`, de: `${selectedTeam} platzieren` })
                    : pickLang(lang, { fr: "Emplacement libre", en: "Empty slot", es: "Espacio libre", pt: "Slot livre", ru: "Свободный слот", de: "Freier Slot" })}
                onClick={(e) => {
                  e.stopPropagation();
                  if (teamName) removeTeam(teamName, bucket);
                  else if (selectedTeam) placeTeam(selectedTeam, bucket);
                }}
              >
                {teamName ? <TeamLogo teamName={teamName} size={26} year={year} /> : <span className="muted" style={{ fontSize: 12 }}>+</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMatchBox = (title: string, rows: number) => (
    <div className="swiss-col-box">
      <div className="swiss-col-title">{title}</div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="swiss-match-row">
          <span>?</span>
          <small>VS</small>
          <span>?</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="card modal-box" role="dialog" aria-modal="true" style={{ maxWidth: 980, width: "100%" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>Pick&apos;Em Major {year} — {stage === "playoffs" ? "Playoffs" : `Stage ${stage === 1 ? "I" : stage === 2 ? "II" : "III"}`}</h2>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {([1, 2, 3] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`btn btn-sm ${stage === s ? "btn-primary" : ""}`}
                  onClick={() => switchStage(s)}
                >
                  Stage {s === 1 ? "I" : s === 2 ? "II" : "III"}
                  {stagePassed[s] === true ? " ✓" : stagePassed[s] === false ? " ×" : ""}
                </button>
              ))}
              <button
                type="button"
                className={`btn btn-sm ${stage === "playoffs" ? "btn-primary" : ""}`}
                onClick={() => switchStage("playoffs")}
              >
                Playoffs{playoffSim ? (playoffSim.hits >= 4 ? " ✓" : " ×") : ""}
              </button>
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label={pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}>×</button>
        </div>
        <div className="muted" style={{ fontSize: 11.5, marginBottom: 10 }}>
          {pickLang(lang, {
            fr: <>Règles officielles Valve : <strong>5/10 bons pronostics minimum</strong> pour valider chaque Stage. Correspondance exacte requise (un <code>3:0</code> placé en <code>3:1/3:2</code> vaut 0 pt, et inversement).</>,
            en: <>Official Valve rules: <strong>5/10 correct picks minimum</strong> to clear each Stage. Exact slot match required (a <code>3:0</code> placed in <code>3:1/3:2</code> scores 0).</>,
            es: <>Reglas oficiales de Valve: <strong>mínimo 5/10 aciertos</strong> por Stage. Coincidencia exacta requerida (<code>3:0</code> en <code>3:1/3:2</code> vale 0).</>,
            pt: <>Regras oficiais da Valve: <strong>mínimo 5/10 acertos</strong> por Stage. Posição exata exigida (<code>3:0</code> em <code>3:1/3:2</code> vale 0).</>,
            ru: <>Официальные правила Valve: <strong>минимум 5/10 верных пиков</strong> на этап. Нужно точное совпадение (<code>3:0</code> в <code>3:1/3:2</code> = 0).</>,
            de: <>Offizielle Valve-Regeln: <strong>mind. 5/10 richtige Tipps</strong> pro Stage. Exakter Slot nötig (<code>3:0</code> in <code>3:1/3:2</code> = 0).</>
          })}
        </div>

        {stage === "playoffs" ? (
          <div style={{ padding: "8px 0" }}>
            <div className="muted" style={{ fontSize: 11.5, marginBottom: 12 }}>
              {pickLang(lang, {
                fr: "Bracket élimination directe BO3 (Quarts → Demis → Grande Finale). Clique le vainqueur de chaque duel.",
                en: "Single-elimination BO3 bracket (Quarters → Semis → Grand Final). Click each match winner.",
                es: "Bracket eliminación directa BO3 (Cuartos → Semis → Final). Pulsa el ganador.",
                pt: "Bracket mata-mata BO3 (Quartas → Semis → Final). Clique no vencedor.",
                ru: "Сетка на вылет BO3 (Четвертьфиналы → Полуфиналы → Финал). Выбери победителя.",
                de: "K.o.-Bracket BO3 (Viertel- → Halbfinale → Finale). Klicke den Sieger."
              })}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, alignItems: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="dash-label" style={{ marginBottom: 2 }}>{pickLang(lang, { fr: "Quarts de finale", en: "Quarterfinals", es: "Cuartos de final", pt: "Quartas de final", ru: "Четвертьфиналы", de: "Viertelfinale" })}</div>
                {qfPairs.map(([a, b], idx) => (
                  <div key={idx} className="schedule-box" style={{ marginBottom: 0, padding: 8, display: "flex", flexDirection: "column", gap: 5 }}>
                    {[a, b].map((tm) => {
                      const picked = playoffPicks.qf[idx] === tm.name;
                      const isWinner = playoffSim?.qf[idx] === tm.name;
                      return (
                        <button
                          key={tm.name}
                          type="button"
                          onClick={() => pickQfWinner(idx, tm.name)}
                          className={`btn btn-sm ${picked ? "btn-primary" : ""}`}
                          style={{ justifyContent: "space-between", borderColor: isWinner ? "var(--green)" : undefined }}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <TeamLogo teamName={tm.name} size={18} year={year} />
                            {tm.name}
                          </span>
                          <span style={{ fontFamily: "var(--mono)", fontSize: 10 }}>#{tm.rank}{isWinner ? " ✓" : ""}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="dash-label" style={{ marginBottom: 2 }}>{pickLang(lang, { fr: "Demi-finales", en: "Semifinals", es: "Semifinales", pt: "Semifinais", ru: "Полуфиналы", de: "Halbfinale" })}</div>
                {[0, 1].map((sfIdx) => {
                  const t1 = playoffPicks.qf[sfIdx * 2];
                  const t2 = playoffPicks.qf[sfIdx * 2 + 1];
                  return (
                    <div key={sfIdx} className="schedule-box" style={{ marginBottom: 0, padding: 8, display: "flex", flexDirection: "column", gap: 5 }}>
                      {[t1, t2].map((nm, j) => (
                        <button
                          key={`${sfIdx}-${j}`}
                          type="button"
                          disabled={!nm}
                          onClick={() => nm && pickSfWinner(sfIdx, nm)}
                          className={`btn btn-sm ${nm && playoffPicks.sf[sfIdx] === nm ? "btn-primary" : ""}`}
                          style={{ justifyContent: "space-between", borderColor: nm && playoffSim?.sf[sfIdx] === nm ? "var(--green)" : undefined }}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            {nm && <TeamLogo teamName={nm} size={18} year={year} />}
                            {nm ?? pickLang(lang, { fr: "À choisir", en: "Pick team", es: "Elegir", pt: "Escolher", ru: "Выбрать", de: "Wählen" })}
                          </span>
                          {nm && playoffSim?.sf[sfIdx] === nm && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="dash-label" style={{ marginBottom: 2 }}>{pickLang(lang, { fr: "Grande Finale BO3", en: "Grand Final BO3", es: "Gran Final BO3", pt: "Grande Final BO3", ru: "Гранд-финал BO3", de: "Großes Finale BO3" })}</div>
                <div className="schedule-box" style={{ marginBottom: 0, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                  {playoffPicks.sf.map((nm, j) => (
                    <button
                      key={j}
                      type="button"
                      disabled={!nm}
                      onClick={() => nm && !playoffSim && setPlayoffPicks((p) => ({ ...p, champ: nm }))}
                      className={`btn btn-sm ${nm && playoffPicks.champ === nm ? "btn-primary" : ""}`}
                      style={{ justifyContent: "space-between", borderColor: nm && playoffSim?.champ === nm ? "var(--green)" : undefined }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        {nm && <TeamLogo teamName={nm} size={18} year={year} />}
                        {nm ?? "Finaliste"}
                      </span>
                      {nm && playoffSim?.champ === nm && <span>Champion</span>}
                    </button>
                  ))}
                </div>
                {playoffSim ? (
                  <div className="tag tag-gold" style={{ justifyContent: "center", padding: "8px 10px" }}>
                    {playoffSim.hits}/7 — Champion : {playoffSim.champ}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!playoffPicks.champ}
                    onClick={simulatePlayoffs}
                  >
                    {pickLang(lang, { fr: "Simuler les Playoffs", en: "Simulate Playoffs", es: "Simular Playoffs", pt: "Simular Playoffs", ru: "Симулировать плей-офф", de: "Playoffs simulieren" })}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
        <div className="swiss-layout">
          {/* Left: 16-team pool */}
          <div className="swiss-pool">
            <div className="muted" style={{ fontSize: 11, marginBottom: 8, lineHeight: 1.35 }}>
              {selectedTeam
                ? <>{pickLang(lang, { fr: "Sélection", en: "Selected", es: "Selección", pt: "Seleção", ru: "Выбрано", de: "Auswahl" })}: <strong style={{ color: "var(--accent)" }}>{selectedTeam}</strong></>
                : pickLang(lang, { fr: "Glisse ou clique une équipe puis un slot.", en: "Drag or click a team, then a slot.", es: "Arrastra o pulsa un equipo y un slot.", pt: "Arraste ou clique um time e um slot.", ru: "Перетащи или кликни команду и слот.", de: "Team ziehen oder klicken, dann Slot wählen." })}
            </div>
            <div className="swiss-pool-grid">
              {pool.map((team) => {
                const used = placedSet.has(team.name);
                const active = selectedTeam === team.name;
                return (
                  <button
                    key={team.name}
                    type="button"
                    draggable={!used && !sim}
                    onDragStart={() => setDraggedTeam(team.name)}
                    onDragEnd={() => setDraggedTeam(null)}
                    onClick={() => {
                      if (used || sim) return;
                      setSelectedTeam((prev) => (prev === team.name ? null : team.name));
                    }}
                    className={`swiss-team-tile ${used ? "used" : ""} ${active ? "active" : ""}`}
                    title={`${team.name} (#${team.rank})`}
                  >
                    <TeamLogo teamName={team.name} size={28} year={year} />
                    <span>{team.short}</span>
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              <button type="button" className="btn btn-sm" style={{ flex: 1 }} disabled={!!sim} onClick={autoRandom}>{pickLang(lang, { fr: "Aléatoire", en: "Random", es: "Aleatorio", pt: "Aleatório", ru: "Случайно", de: "Zufall" })}</button>
              <button type="button" className="btn btn-sm" onClick={resetAll}>Reset</button>
            </div>
          </div>

          {/* Right: Swiss bracket columns + official pick buckets */}
          <div className="swiss-board">
            <div className="swiss-col">{renderMatchBox("0:0", 8)}</div>
            <div className="swiss-col">
              {renderMatchBox("1:0", 4)}
              {renderMatchBox("0:1", 4)}
            </div>
            <div className="swiss-col">
              {renderMatchBox("2:0", 2)}
              {renderMatchBox("1:1", 4)}
              {renderMatchBox("0:2", 2)}
            </div>
            <div className="swiss-col">
              {renderSlotRow("3-0", 2, "3:0", "ADVANCED", "win")}
              {renderMatchBox("2:1", 3)}
              {renderMatchBox("1:2", 3)}
              {renderSlotRow("0-3", 2, "0:3", "ELIMINATED", "loss")}
            </div>
            <div className="swiss-col">
              {renderSlotRow("adv", 6, "3:1 / 3:2", "ADVANCED", "win")}
              {renderMatchBox("2:2", 3)}
              <div className="swiss-col-box muted" style={{ textAlign: "center", fontSize: 10.5 }}>1:3 • ELIMINATED</div>
              <div className="swiss-col-box muted" style={{ textAlign: "center", fontSize: 10.5 }}>2:3 • ELIMINATED</div>
            </div>
          </div>
        </div>
        )}

        {stage !== "playoffs" && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          {sim ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <PickemCoin year={year} medal={sim.medal} size={38} />
              <span className={`tag ${sim.hits >= 5 ? "tag-ok" : "tag-ko"}`} style={{ fontSize: 12 }}>
                {sim.hits}/10 — {sim.hits >= 5
                  ? pickLang(lang, { fr: "Stage validé (5+)", en: "Stage cleared (5+)", es: "Stage superado (5+)", pt: "Stage aprovado (5+)", ru: "Этап пройден (5+)", de: "Stage geschafft (5+)" })
                  : pickLang(lang, { fr: "Stage échoué (< 5)", en: "Stage failed (< 5)", es: "Stage fallido (< 5)", pt: "Stage falhou (< 5)", ru: "Этап не пройден (< 5)", de: "Stage verpasst (< 5)" })}
              </span>
              <span className="tag tag-gold" style={{ fontSize: 12 }}>
                Coin : {sim.medal}
              </span>
              <span className="muted" style={{ fontSize: 11.5 }}>
                3:0: {sim.threeZero.join(", ") || "—"} • 0:3: {sim.zeroThree.join(", ") || "—"}
              </span>
            </div>
          ) : (
            <span className="tag" style={{ borderStyle: "dashed", fontFamily: "var(--mono)" }}>
              {totalPicks} / 10 PICKS
            </span>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            {sim ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>{pickLang(lang, { fr: "Fermer", en: "Close", es: "Cerrar", pt: "Fechar", ru: "Закрыть", de: "Schließen" })}</button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" disabled={totalPicks < 10} onClick={validate}>
                {pickLang(lang, { fr: "Valider le Pick'Em", en: "Lock Pick'Em", es: "Confirmar Pick'Em", pt: "Confirmar Pick'Em", ru: "Подтвердить Pick'Em", de: "Pick'Em bestätigen" })}
              </button>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
