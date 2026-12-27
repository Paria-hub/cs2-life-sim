import { useMemo, useState } from "react";
import { pickLang } from "../../i18n/uiText";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS } from "../../data/gameData";
import { getHltvBackboneAwardTitle, getTeamRosterForYear } from "../../data/rostersByEra";
import { HISTORICAL_HLTV_AWARDS } from "../../data/teamHistory";
import { formatMoney, formatStars, getCareerRating, getPlayerStars } from "../../engine/utils";
import { PickemCoin } from "../PickemCoin";
import { ProPortrait } from "../ProPortrait";
import type { LangCode, PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  lang?: LangCode;
  onRecord?: (entry: { year: number; rank: number | null; awper: boolean; igl: boolean; rookie: boolean }) => void;
  onClose: () => void;
}

interface Top20Entry {
  rank: number;
  name: string;
  team: string;
  flag: string;
  rating: number;
  isPlayer?: boolean;
}

function estimateTop20Rank(rating: number, majors: number, mvps: number, sTierWins: number): number | null {
  const score = (rating - 1.0) * 100 + majors * 12 + mvps * 7 + sTierWins * 3;
  if (score < 8) return null;
  return Math.max(1, Math.min(20, Math.round(21 - score / 2.2)));
}

const OFFICIAL_TOP3_2025: readonly Omit<Top20Entry, "rank">[] = [
  { name: "ZywOo", team: "Team Vitality", flag: "🇫🇷", rating: 1.34 },
  { name: "donk", team: "Team Spirit", flag: "🇷🇺", rating: 1.35 },
  { name: "ropz", team: "Team Vitality", flag: "🇪🇪", rating: 1.20 }
];

export function AwardsModal({ state, lang = "fr", onRecord, onClose }: Props) {
  // Unskippable annual ceremony: player progresses through all 4 gala scenes
  const [scene, setScene] = useState<1 | 2 | 3 | 4>(1);
  const [predictedNo1, setPredictedNo1] = useState<string | null>(null);

  const ceremony = useMemo(() => {
    const rating = getCareerRating(state);
    const playerRank = estimateTop20Rank(rating, state.majorsWon, state.mvps, state.sTierWins);
    const eraTeams = getEraTeams(state.year);

    // Gather unique real players from era rosters to form an authentic Top 20
    const seen = new Set<string>();
    const rosterPool: Array<{ name: string; team: string; flag: string; role: string; rating: number }> = [];
    for (const tm of eraTeams) {
      const r = getTeamRosterForYear(tm.name, state.year);
      if (!r) continue;
      for (const p of r) {
        if (seen.has(p.name)) continue;
        seen.add(p.name);
        rosterPool.push({ name: p.name, team: tm.name, flag: p.flag, role: p.role, rating: p.rating });
      }
    }
    if (rosterPool.length < 20) {
      for (const p of PRO_PLAYERS) {
        if (!isRealHltvPro(p) || seen.has(p.name)) continue;
        seen.add(p.name);
        rosterPool.push({ name: p.name, team: p.team, flag: p.flag, role: p.role, rating: p.baseRating });
      }
    }
    rosterPool.sort((a, b) => b.rating - a.rating);

    const canonical = HISTORICAL_HLTV_AWARDS[state.year];
    const top20: Top20Entry[] = [];
    if (canonical) {
      canonical.top3.forEach((p) => top20.push({ ...p }));
      const rest = rosterPool.filter((p) => !canonical.top3.some((o) => o.name === p.name));
      for (let i = 0; top20.length < 20 && i < rest.length; i++) {
        const p = rest[i]!;
        top20.push({ rank: top20.length + 1, name: p.name, team: p.team, flag: p.flag, rating: p.rating });
      }
    } else if (state.year === 2025) {
      OFFICIAL_TOP3_2025.forEach((p, idx) => top20.push({ rank: idx + 1, ...p }));
      const rest = rosterPool.filter((p) => !OFFICIAL_TOP3_2025.some((o) => o.name === p.name));
      for (let i = 0; top20.length < 20 && i < rest.length; i++) {
        const p = rest[i]!;
        top20.push({ rank: top20.length + 1, name: p.name, team: p.team, flag: p.flag, rating: p.rating });
      }
    } else {
      for (let i = 0; i < 20 && i < rosterPool.length; i++) {
        const p = rosterPool[i]!;
        top20.push({ rank: i + 1, name: p.name, team: p.team, flag: p.flag, rating: p.rating });
      }
    }

    if (playerRank !== null) {
      const idx = playerRank - 1;
      top20.splice(idx, 1, {
        rank: playerRank,
        name: state.name,
        team: state.contract?.teamName ?? state.academy?.name ?? "Free Agent",
        flag: state.originFlag,
        rating,
        isPlayer: true
      });
    }

    const bestTeam =
      state.majorsWon >= 2 && state.contract?.tier === 1
        ? {
            name: state.contract.teamName,
            country: state.contract.country,
            note: pickLang(lang, {
              fr: "Domination Major & régularité Tier 1",
              en: "Major dominance & Tier 1 consistency",
              es: "Dominio en Majors y regularidad Tier 1",
              pt: "Domínio em Majors e consistência Tier 1",
              ru: "Доминация на Мейджорах и стабильность в Tier 1",
              de: "Major-Dominanz & Tier-1-Konstanz"
            })
          }
        : canonical
          ? {
              ...canonical.teamOfTheYear,
              note: lang === "fr"
                ? canonical.teamOfTheYear.note
                : pickLang(lang, {
                    fr: canonical.teamOfTheYear.note,
                    en: `HLTV #1 Team of the Year (${state.year})`,
                    es: `Equipo #1 HLTV del año (${state.year})`,
                    pt: `Time #1 HLTV do ano (${state.year})`,
                    ru: `Команда года #1 HLTV (${state.year})`,
                    de: `HLTV-Team des Jahres #1 (${state.year})`
                  })
            }
          : {
              name: eraTeams[0]?.name ?? "Team Vitality",
              country: eraTeams[0]?.country ?? "🇫🇷",
              note: pickLang(lang, {
                fr: "N°1 mondial HLTV sur la saison",
                en: "HLTV World #1 over the season",
                es: "N.º 1 mundial HLTV en la temporada",
                pt: "N.º 1 mundial HLTV na temporada",
                ru: "Топ-1 мира HLTV по итогам сезона",
                de: "HLTV-Weltrangliste #1 der Saison"
              })
            };

    const pickByRole = (role: string) => rosterPool.find((p) => p.role === role) ?? rosterPool[0]!;
    const backboneLabel = getHltvBackboneAwardTitle(state.year);

    const playerWinsAwper = state.role === "AWPer" && rating >= (pickByRole("AWPer")?.rating ?? 1.25);
    const playerWinsIgl = state.role === "IGL" && state.majorsWon >= 1 && rating >= 1.05;
    const playerWinsRookie = state.age <= 20 && rating >= 1.12;

    const panelAwards = [
      { category: "Opener of the Year", winner: canonical ? { ...canonical.panel.opener, rating: 0 } : pickByRole("Entry"), isPlayer: false },
      { category: "Closer of the Year", winner: canonical ? { ...canonical.panel.closer, rating: 0 } : pickByRole("Lurker"), isPlayer: false },
      {
        category: "AWPer of the Year",
        winner: playerWinsAwper
          ? { name: state.name, team: state.contract?.teamName ?? "Free Agent", flag: state.originFlag, rating }
          : canonical
            ? { ...canonical.panel.awper, rating: 0 }
            : pickByRole("AWPer"),
        isPlayer: playerWinsAwper
      },
      {
        category: "IGL of the Year",
        winner: playerWinsIgl
          ? { name: state.name, team: state.contract?.teamName ?? "Free Agent", flag: state.originFlag, rating }
          : canonical
            ? { ...canonical.panel.igl, rating: 0 }
            : pickByRole("IGL"),
        isPlayer: playerWinsIgl
      },
      { category: backboneLabel, winner: canonical ? { ...canonical.panel.backbone, rating: 0 } : pickByRole("Support"), isPlayer: false },
      { category: "Coach of the Year", winner: canonical ? { ...canonical.panel.coach, rating: 0 } : { name: bestTeam.name, team: "Staff", flag: bestTeam.country, rating: 0 }, isPlayer: false },
      { category: "Highlight of the Year", winner: top20[0]!, isPlayer: Boolean(top20[0]?.isPlayer) },
      {
        category: "Rookie of the Year",
        winner: playerWinsRookie
          ? { name: state.name, team: state.contract?.teamName ?? "Free Agent", flag: state.originFlag, rating }
          : canonical
            ? { ...canonical.panel.rookie, rating: 0 }
            : (() => {
                const preferred = state.year >= 2024 ? ["donk", "Jimpphat", "Senzu", "m0NESY"] : state.year >= 2021 ? ["m0NESY", "b1t", "broky"] : state.year >= 2018 ? ["ZywOo", "ropz", "electronic"] : ["s1mple", "NiKo", "coldzera", "Snax"];
                for (const nm of preferred) {
                  const hit = rosterPool.find((p) => p.name === nm);
                  if (hit) return hit;
                }
                return top20[6] ?? top20[0]!;
              })(),
        isPlayer: playerWinsRookie
      }
    ];

    return {
      rating,
      playerRank,
      stars: getPlayerStars(rating),
      bestTeam,
      top20,
      podium: [top20[2]!, top20[1]!, top20[0]!],
      panelAwards,
      playerWinsAwper,
      playerWinsIgl,
      playerWinsRookie
    };
  }, [state, lang]);

  const finishGala = () => {
    onRecord?.({
      year: state.year,
      rank: ceremony.playerRank,
      awper: ceremony.playerWinsAwper,
      igl: ceremony.playerWinsIgl,
      rookie: ceremony.playerWinsRookie
    });
    onClose();
  };

  const seasonCoin = (state.pickemMedals ?? []).find((m) => m.year === state.year);
  const predictionHit = predictedNo1 !== null && predictedNo1 === ceremony.top20[0]?.name;

  return (
    <div className="modal-bg">
      <div
        className="card modal-box gala-shell"
        role="dialog"
        aria-modal="true"
        style={{ maxWidth: 760 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.14em", color: "var(--gold)", fontWeight: 700 }}>
              {state.year >= 2025
                ? pickLang(lang, {
                    fr: "BELGRADE • CÉRÉMONIE ANNUELLE",
                    en: "BELGRADE • ANNUAL CEREMONY",
                    es: "BELGRADO • CEREMONIA ANUAL",
                    pt: "BELGRADO • CERIMÔNIA ANUAL",
                    ru: "БЕЛГРАД • ЕЖЕГОДНАЯ ЦЕРЕМОНИЯ",
                    de: "BELGRAD • JAHRESGALA"
                  })
                : pickLang(lang, {
                    fr: "HLTV.ORG • BILAN ANNUEL",
                    en: "HLTV.ORG • YEAR-IN-REVIEW",
                    es: "HLTV.ORG • RESUMEN ANUAL",
                    pt: "HLTV.ORG • RESUMO ANUAL",
                    ru: "HLTV.ORG • ИТОГИ ГОДА",
                    de: "HLTV.ORG • JAHRESRÜCKBLICK"
                  })}{" "}
              • {pickLang(lang, { fr: "SCÈNE", en: "SCENE", es: "ESCENA", pt: "CENA", ru: "СЦЕНА", de: "SZENE" })} {scene}/4
            </div>
            <h2 style={{ margin: "2px 0 0" }}>HLTV Awards {state.year}</h2>
          </div>
          <span className="tag tag-gold">
            {pickLang(lang, {
              fr: "En direct (non skippable)",
              en: "Live (unskippable)",
              es: "En directo (obligatorio)",
              pt: "Ao vivo (obrigatório)",
              ru: "Прямой эфир",
              de: "Live (nicht überspringbar)"
            })}
          </span>
        </div>

        {/* Scene progress bar */}
        <div className="gala-progress" aria-hidden="true">
          {[1, 2, 3, 4].map((s) => (
            <span key={s} className={scene >= s ? "on" : ""} />
          ))}
        </div>

        {/* SCENE 1: Opening & Team of the Year + Season Recap */}
        {scene === 1 && (
          <div key="gala-1" className="gala-scene">
            <div className="dash-label">
              {pickLang(lang, {
                fr: "Ouverture du Gala & Bilan de saison",
                en: "Gala Opening & Season Recap",
                es: "Apertura de la Gala y Resumen",
                pt: "Abertura da Gala e Resumo",
                ru: "Открытие гала и итоги сезона",
                de: "Gala-Eröffnung & Saisonbilanz"
              })}
            </div>
            <div className="dash-kpi-strip" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", marginTop: 0 }}>
              <div className="dash-kpi-item">
                <span>Winrate</span>
                <strong>{state.matchesPlayed > 0 ? Math.round((state.wins / state.matchesPlayed) * 100) : 0}%</strong>
              </div>
              <div className="dash-kpi-item">
                <span>Elo FACEIT</span>
                <strong>{state.elo}</strong>
              </div>
              <div className="dash-kpi-item">
                <span>{pickLang(lang, { fr: "Gains", en: "Earnings", es: "Ganancias", pt: "Ganhos", ru: "Призовые", de: "Einnahmen" })}</span>
                <strong>{formatMoney(state.totalEarned, lang)}</strong>
              </div>
              <div className="dash-kpi-item">
                <span>Pick&apos;Em</span>
                <strong style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  {seasonCoin ? <PickemCoin year={state.year} medal={seasonCoin.medal} size={22} /> : "—"}
                </strong>
              </div>
            </div>

            <div className="schedule-box" style={{ textAlign: "center", padding: "24px 16px", borderColor: "var(--gold)" }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10.5, letterSpacing: "0.14em", color: "var(--gold)", fontWeight: 700, marginBottom: 6 }}>
                TEAM OF THE YEAR {state.year}
              </div>
              <div style={{ fontSize: 26, fontWeight: 900 }}>
                {ceremony.bestTeam.country} {ceremony.bestTeam.name}
              </div>
              <div className="muted" style={{ marginTop: 4 }}>{ceremony.bestTeam.note}</div>
            </div>
          </div>
        )}

        {/* SCENE 2: Official HLTV Panel Awards */}
        {scene === 2 && (
          <div key="gala-2" className="gala-scene">
            <div className="dash-label">
              {pickLang(lang, {
                fr: `Panel Awards officiels HLTV (${state.year})`,
                en: `Official HLTV Panel Awards (${state.year})`,
                es: `Panel Awards oficiales HLTV (${state.year})`,
                pt: `Panel Awards oficiais HLTV (${state.year})`,
                ru: `Официальные награды HLTV (${state.year})`,
                de: `Offizielle HLTV-Panel-Awards (${state.year})`
              })}
            </div>
            <div className="grid-2" style={{ gap: 8 }}>
              {ceremony.panelAwards.map((aw) => (
                <div
                  key={aw.category}
                  className="row"
                  style={{
                    borderColor: aw.isPlayer ? "var(--gold)" : "var(--border)",
                    background: aw.isPlayer ? "var(--accent-soft)" : "var(--surface-2)"
                  }}
                >
                  <div>
                    <div style={{ fontFamily: "var(--mono)", fontSize: 9.5, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      {aw.category}
                    </div>
                    <strong style={{ fontSize: 13 }}>{aw.winner.flag} {aw.winner.name}</strong>
                    <div className="muted" style={{ fontSize: 11 }}>{aw.winner.team}</div>
                  </div>
                  {aw.isPlayer && <span className="tag tag-gold">{pickLang(lang, { fr: "TOI", en: "YOU", es: "TÚ", pt: "VC", ru: "ВЫ", de: "DU" })}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SCENE 3: Top 20 Countdown (#20 -> #4) + No.1 Prediction */}
        {scene === 3 && (
          <div key="gala-3" className="gala-scene">
            <div className="dash-label">
              {pickLang(lang, {
                fr: `Top 20 HLTV ${state.year} — Positions #20 à #4`,
                en: `HLTV Top 20 ${state.year} — Ranks #20 to #4`,
                es: `Top 20 HLTV ${state.year} — Puestos #20 al #4`,
                pt: `Top 20 HLTV ${state.year} — Posições #20 ao #4`,
                ru: `Топ-20 HLTV ${state.year} — Места #20–#4`,
                de: `HLTV Top 20 ${state.year} — Plätze #20 bis #4`
              })}
            </div>
            <div style={{ maxHeight: 240, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4, marginBottom: 14 }}>
              {[...ceremony.top20].slice(3).reverse().map((p) => (
                <div
                  key={p.rank}
                  className="row"
                  style={{
                    padding: "6px 10px",
                    borderColor: p.isPlayer ? "var(--gold)" : "var(--border)"
                  }}
                >
                  <span>
                    <strong style={{ fontFamily: "var(--mono)", color: "var(--accent)", marginRight: 8 }}>#{p.rank}</strong>
                    {p.flag} <strong>{p.name}</strong> <span className="muted">({p.team})</span>
                  </span>
                  <span className="tag">{p.rating.toFixed(2)} R</span>
                </div>
              ))}
            </div>
            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <div className="dash-label" style={{ marginBottom: 6 }}>
                {pickLang(lang, {
                  fr: "Prédiction Top 1 avant la révélation finale",
                  en: "Predict #1 before the grand reveal",
                  es: "Predicción Top 1 antes del final",
                  pt: "Previsão Top 1 antes da revelação",
                  ru: "Прогноз Топ-1 перед финалом",
                  de: "Tipp für Platz #1 vor der Enthüllung"
                })}
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {ceremony.podium.map((cand) => (
                  <button
                    key={cand.name}
                    type="button"
                    className={`btn btn-sm ${predictedNo1 === cand.name ? "btn-primary" : ""}`}
                    onClick={() => setPredictedNo1(cand.name)}
                  >
                    {cand.flag} {cand.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SCENE 4: Grand Podium (#3 -> #2 -> #1 Player of the Year) */}
        {scene === 4 && (
          <div key="gala-4" className="gala-scene">
            <div className="dash-label">
              {pickLang(lang, {
                fr: `Révélation Finale — Player of the Year ${state.year}`,
                en: `Final Reveal — Player of the Year ${state.year}`,
                es: `Revelación Final — Player of the Year ${state.year}`,
                pt: `Revelação Final — Player of the Year ${state.year}`,
                ru: `Финал — Игрок года ${state.year}`,
                de: `Finale — Spieler des Jahres ${state.year}`
              })}
            </div>
            <div className="grid-3" style={{ alignItems: "end", gap: 10, marginBottom: 14 }}>
              {ceremony.podium.map((p) => {
                const isNo1 = p.rank === 1;
                return (
                  <div
                    key={p.rank}
                    className="schedule-box"
                    style={{
                      marginBottom: 0,
                      textAlign: "center",
                      padding: isNo1 ? "20px 10px" : "14px 10px",
                      borderColor: isNo1 ? "var(--gold)" : "var(--border-strong)",
                      background: isNo1 ? "var(--accent-soft)" : "var(--surface-2)"
                    }}
                  >
                    <div style={{ fontFamily: "var(--mono)", fontSize: 11, fontWeight: 800, color: isNo1 ? "var(--gold)" : "var(--text-secondary)", marginBottom: 8 }}>
                      #{p.rank} {isNo1 ? "PLAYER OF THE YEAR" : "HLTV"}
                    </div>
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
                      <ProPortrait name={p.name} flag={p.flag} rating={p.rating} size={isNo1 ? 66 : 50} teamName={p.team} />
                    </div>
                    <strong style={{ display: "block", fontSize: isNo1 ? 16 : 13.5 }}>{p.flag} {p.name}</strong>
                    <div className="muted" style={{ fontSize: 11 }}>{p.team}</div>
                    <span className={`tag ${isNo1 ? "tag-gold" : ""}`} style={{ marginTop: 6 }}>{p.rating.toFixed(2)} R</span>
                  </div>
                );
              })}
            </div>

            <div className="row" style={{ marginBottom: 6 }}>
              <span>
                {pickLang(lang, {
                  fr: "Ton classement estimé :",
                  en: "Your estimated rank:",
                  es: "Tu puesto estimado:",
                  pt: "Seu ranking estimado:",
                  ru: "Твой прогноз места:",
                  de: "Dein geschätzter Rang:"
                })}{" "}
                <strong>
                  {ceremony.playerRank !== null
                    ? `#${ceremony.playerRank} ${pickLang(lang, { fr: "Mondial", en: "World", es: "Mundial", pt: "Mundial", ru: "в мире", de: "Welt" })}`
                    : pickLang(lang, { fr: "Hors Top 20", en: "Outside Top 20", es: "Fuera del Top 20", pt: "Fora do Top 20", ru: "Вне Топ-20", de: "Außerhalb Top 20" })}
                </strong>
                <span className="muted"> ({ceremony.rating.toFixed(2)} R {formatStars(ceremony.stars)})</span>
              </span>
              {predictedNo1 && (
                <span className={`tag ${predictionHit ? "tag-ok" : "tag-ko"}`}>
                  {predictionHit
                    ? `${pickLang(lang, { fr: "Pronostic #1 réussi", en: "#1 Pick hit", es: "Acierto #1", pt: "Acerto #1", ru: "Прогноз #1 точен", de: "Tipp #1 richtig" })} (${predictedNo1}) !`
                    : `${pickLang(lang, { fr: "Pronostic #1", en: "#1 Pick", es: "Pronóstico #1", pt: "Palpite #1", ru: "Прогноз #1", de: "Tipp #1" })}: ${predictedNo1}`}
                </span>
              )}
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          {scene < 4 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setScene((s) => (s + 1) as 1 | 2 | 3 | 4)}
            >
              {scene === 1
                ? pickLang(lang, { fr: "Révéler les Panel Awards →", en: "Reveal Panel Awards →", es: "Revelar Panel Awards →", pt: "Revelar Panel Awards →", ru: "Показать Panel Awards →", de: "Panel-Awards enthüllen →" })
                : scene === 2
                  ? pickLang(lang, { fr: "Révéler le Top 20 →", en: "Reveal Top 20 →", es: "Revelar Top 20 →", pt: "Revelar Top 20 →", ru: "Показать Топ-20 →", de: "Top 20 enthüllen →" })
                  : pickLang(lang, { fr: "Révéler le Podium #3 → #1 →", en: "Reveal Podium #3 → #1 →", es: "Revelar Podio #3 → #1 →", pt: "Revelar Pódio #3 → #1 →", ru: "Показать подиум #3 → #1 →", de: "Podium #3 → #1 enthüllen →" })}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={finishGala}>
              {pickLang(lang, { fr: "Terminer la cérémonie", en: "Finish Ceremony", es: "Finalizar ceremonia", pt: "Encerrar cerimônia", ru: "Завершить церемонию", de: "Zeremonie beenden" })}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
