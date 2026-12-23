import { useEffect, useMemo, useState } from "react";
import { getEraTeams } from "../../data/gameData";
import { TeamLogo } from "../TeamLogo";
import { PickemCoin } from "../PickemCoin";
import { clamp } from "../../engine/utils";
import type { TeamDef } from "../../types/game";

interface Props {
  year: number;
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

export function PickemModal({ year, onClose, onResult }: Props) {
  const pool = useMemo(() => getEraTeams(year).slice(0, 16), [year]);

  const [picks, setPicks] = useState<Record<BucketId, string[]>>({
    "3-0": [],
    adv: [],
    "0-3": []
  });
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [draggedTeam, setDraggedTeam] = useState<string | null>(null);
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [stagePassed, setStagePassed] = useState<Record<1 | 2 | 3, boolean | null>>({ 1: null, 2: null, 3: null });
  const [sim, setSim] = useState<SimResult | null>(null);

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

  const switchStage = (next: 1 | 2 | 3) => {
    setStage(next);
    setPicks({ "3-0": [], adv: [], "0-3": [] });
    setSelectedTeam(null);
    setSim(null);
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
                title={teamName ? `${teamName} (cliquer pour retirer)` : selectedTeam ? `Placer ${selectedTeam}` : "Emplacement libre"}
                onClick={(e) => {
                  e.stopPropagation();
                  if (teamName) removeTeam(teamName, bucket);
                  else if (selectedTeam) placeTeam(selectedTeam, bucket);
                }}
              >
                {teamName ? <TeamLogo teamName={teamName} size={26} /> : <span className="muted" style={{ fontSize: 12 }}>+</span>}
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
      <div className="card modal-box" style={{ maxWidth: 980, width: "100%" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>Pick&apos;Em Major {year} — Stage {stage === 1 ? "I" : stage === 2 ? "II" : "III"}</h2>
            <div style={{ display: "flex", gap: 4 }}>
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
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="muted" style={{ fontSize: 11.5, marginBottom: 10 }}>
          Règles officielles Valve : <strong>5/10 bons pronostics minimum</strong> pour valider chaque Stage. Correspondance exacte requise (un <code>3:0</code> placé en <code>3:1/3:2</code> vaut 0 pt, et inversement).
        </div>

        <div className="swiss-layout">
          {/* Left: 16-team pool */}
          <div className="swiss-pool">
            <div className="muted" style={{ fontSize: 11, marginBottom: 8, lineHeight: 1.35 }}>
              {selectedTeam
                ? <>Sélection : <strong style={{ color: "var(--accent)" }}>{selectedTeam}</strong> — clique un slot.</>
                : "Glisse ou clique une équipe puis un slot."}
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
                    <TeamLogo teamName={team.name} size={28} />
                    <span>{team.short}</span>
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              <button type="button" className="btn btn-sm" style={{ flex: 1 }} disabled={!!sim} onClick={autoRandom}>Aléatoire</button>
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

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          {sim ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <PickemCoin year={year} medal={sim.medal} size={38} />
              <span className={`tag ${sim.hits >= 5 ? "tag-ok" : "tag-ko"}`} style={{ fontSize: 12 }}>
                {sim.hits}/10 — {sim.hits >= 5 ? "Stage validé (5+)" : "Stage échoué (< 5)"}
              </span>
              <span className="tag tag-gold" style={{ fontSize: 12 }}>
                Coin : {sim.medal}
              </span>
              <span className="muted" style={{ fontSize: 11.5 }}>
                3:0 réel : {sim.threeZero.join(", ") || "—"} • 0:3 réel : {sim.zeroThree.join(", ") || "—"}
              </span>
            </div>
          ) : (
            <span className="tag" style={{ borderStyle: "dashed", fontFamily: "var(--mono)" }}>
              {totalPicks} / 10 PICKS
            </span>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            {sim ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>Fermer</button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" disabled={totalPicks < 10} onClick={validate}>
                Valider le Pick&apos;Em
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
