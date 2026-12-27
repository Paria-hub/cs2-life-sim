import type { LangCode } from "../../i18n";
import { getIntlLocale, pickLang, tr } from "../../i18n/uiText";
import { ACADEMIES, ACADEMY_TOURNAMENTS, TEAMS, TIER_CONTRACT_RULES } from "../../data/gameData";
import { generateTeammates } from "../../engine/gameLogic";
import { requestAcademyLoan } from "../../engine/marketAndDeskEngine";
import { claimAcademyScholarship } from "../../engine/academyScholarshipEngine";
import {
  calcPlayerHype,
  calcTeamChemistry,
  clamp,
  formatMoney,
  getCareerRating,
  getEraScaledSalaryRange,
  rand
} from "../../engine/utils";
import type { AcademyDef, AcademyTournamentDef, Contract, PlayerState } from "../../types/game";
import { TeamLogo } from "../TeamLogo";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

const LEVEL_RANK: Record<"local" | "eu" | "elite", number> = {
  local: 1,
  eu: 2,
  elite: 3
};

const LEVEL_LABEL: Record<"local" | "eu" | "elite", string> = {
  local: "Local / D-C Tier",
  eu: "EU / B-C Tier",
  elite: "Elite / Academy LAN"
};

function getCoachEval(trust: number): { label: string; className: string } {
  if (trust >= 70) return { label: "🟢 Satisfait", className: "tag-ok" };
  if (trust >= 45) return { label: "🟡 Sous pression", className: "tag-gold" };
  return { label: "🔴 Menacé de banc/kick", className: "tag-ko" };
}

function barColor(value: number): string {
  if (value >= 70) return "var(--green)";
  if (value >= 45) return "var(--gold)";
  return "var(--red)";
}

export function AcademyTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const hype = calcPlayerHype(state);
  const careerRating = getCareerRating(state);
  const acad = state.academy;

  const handleApply = (def: AcademyDef) => {
    const cooldown = state.academyCooldowns[def.id] ?? 0;
    const ageOk = state.age >= 14 && state.age <= 17;
    const eloOk = state.elo >= def.minElo;
    const hypeOk = hype >= def.minHype;
    const fansOk = state.fans >= def.minFans;

    if (state.contract) {
      notify("Quitte ton contrat pro avant de postuler en académie.");
      return;
    }
    if (!ageOk || !eloOk || !hypeOk || !fansOk) {
      notify("Tu ne remplis pas encore tous les prérequis.");
      return;
    }
    if (cooldown > 0) {
      notify(`Cooldown actif (${cooldown} mois restant${cooldown > 1 ? "s" : ""}).`);
      return;
    }
    if (state.ap < 1) {
      notify("Pas assez d'AP (1 AP requis).");
      return;
    }

    const power =
      state.stats.aim * 0.34 +
      state.stats.sense * 0.24 +
      state.stats.mental * 0.16 +
      state.stats.form * 0.14 +
      hype * 0.12 -
      state.tiltLevel * 0.12;
    const target = 42 + LEVEL_RANK[def.level] * 8;

    let mapWins = 0;
    for (let i = 0; i < 3; i += 1) {
      const winChance = clamp(50 + (power - target) * 1.4 + rand(-14, 14), 18, 88);
      if (rand(1, 100) <= winChance) mapWins += 1;
    }

    const passed = mapWins >= 2;
    const baseNext: PlayerState = {
      ...state,
      ap: Math.max(0, state.ap - 1),
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - 6)
      }
    };

    if (passed) {
      const allowance = rand(def.salaryRange[0], def.salaryRange[1]);
      onUpdate(
        {
          ...baseNext,
          academyHypeBonus: clamp(state.academyHypeBonus + 3, 0, 20),
          stats: {
            ...baseNext.stats,
            rep: clamp(state.stats.rep + 2),
            mental: clamp(state.stats.mental + 3)
          },
          academy: {
            id: def.id,
            name: def.name,
            parentTeam: def.parentTeam,
            parentTier: def.parentTier,
            level: def.level,
            country: def.country,
            allowance,
            monthsLeft: 12,
            monthsPlayed: 0,
            renewed: false,
            trust: 62,
            promoElo: def.promoElo,
            youthWins: 0,
            teammates: generateTeammates(true)
          }
        },
        `🎓 Essai réussi (${mapWins}/3 maps) ! Bienvenue chez ${def.name} (${formatMoney(allowance, lang)}/mois).`
      );
      notify(`Recruté chez ${def.name} (${mapWins}/3) !`);
    } else {
      onUpdate(
        {
          ...baseNext,
          academyCooldowns: {
            ...state.academyCooldowns,
            [def.id]: 3
          },
          tiltLevel: clamp(state.tiltLevel + 6)
        },
        `❌ Essai raté chez ${def.name} (${mapWins}/3 maps). Cooldown 3 mois.`
      );
      notify(`Essai raté chez ${def.name} (${mapWins}/3).`);
    }
  };

  if (!acad) {
    const eraAcademies = ACADEMIES.filter(
      (a) => state.year >= a.minYear && state.year <= a.maxYear
    );
    const ageOk = state.age >= 14 && state.age <= 17;

    return (
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>{tr(lang, "Académies CS")} — {state.year}</h2>
            <div className="muted">
              {pickLang(lang, {
                fr: "Éligibilité jeune talent (14–17 ans) • Essai en 3 maps (-1 AP)",
                en: "Youth talent eligibility (14–17 yrs) • 3-map trial (-1 AP)",
                es: "Elegibilidad joven talento (14–17 años) • Prueba de 3 mapas (-1 AP)",
                pt: "Elegibilidade jovem talento (14–17 anos) • Teste em 3 mapas (-1 AP)",
                ru: "Доступно для юниоров (14–17 лет) • Просмотр на 3 картах (-1 AP)",
                de: "Nachwuchstalent-Eignung (14–17 J.) • 3-Map-Probetraining (-1 AP)"
              })}
            </div>
          </div>
          <span className="tag tag-gold">🔥 Hype : {hype}/100</span>
        </div>

        {state.contract && (
          <div className="schedule-box" style={{ borderLeftColor: "var(--red)" }}>
            <strong>Contrat pro actif ({state.contract.teamName})</strong>
            <div className="muted">
              Tu ne peux pas postuler en académie tant que tu es sous contrat pro.
            </div>
          </div>
        )}

        <div className="grid-auto">
          {eraAcademies.map((a) => {
            const eloOk = state.elo >= a.minElo;
            const hypeOk = hype >= a.minHype;
            const fansOk = state.fans >= a.minFans;
            const cooldown = state.academyCooldowns[a.id] ?? 0;
            const eligible = ageOk && eloOk && hypeOk && fansOk && cooldown === 0 && !state.contract;

            return (
              <div key={a.id} className="schedule-box" style={{ marginBottom: 0 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <TeamLogo teamName={a.parentTeam} size={30} year={state.year} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>
                        {a.country} {a.name}
                      </div>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {a.parentTeam} (T{a.parentTier}) • {LEVEL_LABEL[a.level]}
                      </div>
                    </div>
                  </div>
                  <span className="tag">{a.spots} place{a.spots > 1 ? "s" : ""}</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5, marginBottom: 10 }}>
                  <div className="row" style={{ padding: "5px 8px" }}>
                    <span>{ageOk ? "✅" : "❌"} Âge 14–17 ans</span>
                    <span className="muted">{state.age} ans</span>
                  </div>
                  <div className="row" style={{ padding: "5px 8px" }}>
                    <span>{eloOk ? "✅" : "❌"} Elo requis</span>
                    <span className="muted">{state.elo} / {a.minElo}</span>
                  </div>
                  <div className="row" style={{ padding: "5px 8px" }}>
                    <span>{hypeOk ? "✅" : "❌"} Hype requise</span>
                    <span className="muted">{hype} / {a.minHype}</span>
                  </div>
                  <div className="row" style={{ padding: "5px 8px" }}>
                    <span>{fansOk ? "✅" : "❌"} Fans requis</span>
                    <span className="muted">
                      {state.fans.toLocaleString(getIntlLocale(lang))} / {a.minFans.toLocaleString(getIntlLocale(lang))}
                    </span>
                  </div>
                </div>

                <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                  Indemnité : <strong>{a.salaryRange[0]}–{a.salaryRange[1]} $/mois</strong> • Promo Elo :{" "}
                  <strong>{a.promoElo}</strong>
                </div>

                {cooldown > 0 && (
                  <div className="tag tag-ko" style={{ display: "inline-block", marginBottom: 8 }}>
                    ⏳ Cooldown : {cooldown} mois restant{cooldown > 1 ? "s" : ""}
                  </div>
                )}

                <div>
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ width: "100%" }}
                    disabled={!eligible || state.ap < 1}
                    onClick={() => handleApply(a)}
                  >
                    🎓 {pickLang(lang, { fr: "Postuler (-1 AP, essai 3 maps)", en: "Apply (-1 AP, 3-map tryout)", es: "Postular (-1 AP, prueba 3 mapas)", pt: "Candidatar (-1 AP, teste 3 mapas)", ru: "Подать заявку (-1 AP, тест)", de: "Bewerben (-1 AP, 3-Map-Test)" })}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {eraAcademies.length === 0 && (
          <div className="muted">Aucune académie disponible pour l&apos;année {state.year}.</div>
        )}
      </div>
    );
  }

  const chemistry = calcTeamChemistry(acad.teammates);
  const coachEval = getCoachEval(acad.trust);

  const objRating = careerRating >= 1.05;
  const objElo = state.elo >= acad.promoElo;
  const objPrac = state.pracLevel >= 60;
  const objWin = acad.youthWins >= 1;
  const objDiscipline = state.tiltLevel < 50 && state.stats.mental >= 45;
  const canPromote = objRating && objElo && objPrac && objWin && objDiscipline && !state.contract;

  const handleSupportMate = (mateId: string) => {
    const cost = 25;
    if (state.ap < 1) {
      notify("Pas assez d'AP (1 AP requis).");
      return;
    }
    if (state.money < cost) {
      notify("Pas assez d'argent (25 $ requis).");
      return;
    }
    const targetMate = acad.teammates.find((m) => m.id === mateId);
    if (!targetMate) return;
    if (targetMate.affinity >= 100) {
      notify(`${targetMate.name} est déjà à 100% d'affinité.`);
      return;
    }

    const nextMates = acad.teammates.map((m) =>
      m.id === mateId ? { ...m, affinity: clamp(m.affinity + 8) } : m
    );
    onUpdate(
      {
        ...state,
        ap: Math.max(0, state.ap - 1),
        money: Math.round((state.money - cost) * 100) / 100,
        academy: {
          ...acad,
          trust: clamp(acad.trust + 2),
          teammates: nextMates
        }
      },
      `☕ Soutien moral offert à ${targetMate.name} (-25 $, +8% affinité).`
    );
    notify(`+8% affinité avec ${targetMate.name} !`);
  };

  const handleTeamBuilding = () => {
    if (state.ap < 1) {
      notify("Pas assez d'AP (1 AP requis).");
      return;
    }
    const nextMates = acad.teammates.map((m) => ({
      ...m,
      affinity: clamp(m.affinity + 6)
    }));
    onUpdate(
      {
        ...state,
        ap: Math.max(0, state.ap - 1),
        tiltLevel: clamp(state.tiltLevel - 12),
        stats: {
          ...state.stats,
          mental: clamp(state.stats.mental + 2)
        },
        academy: {
          ...acad,
          trust: clamp(acad.trust + 3),
          teammates: nextMates
        }
      },
      `🤝 Team building avec ${acad.name} (+6% cohésion, -12% Tilt).`
    );
    notify("Cohésion en hausse et -12% Tilt !");
  };

  const handleScrimMain = () => {
    if (state.ap < 1) {
      notify("Pas assez d'AP (1 AP requis).");
      return;
    }
    if (state.scrimMainDoneMonth) {
      notify("Scrim vs équipe principale déjà effectué ce mois.");
      return;
    }

    const parentDef = TEAMS.find((t) => t.name === acad.parentTeam);
    const parentElo = parentDef?.elo ?? (acad.parentTier === 1 ? 3400 : acad.parentTier === 2 ? 2700 : 2250);
    const myPower =
      state.stats.aim * 0.35 +
      state.stats.sense * 0.25 +
      state.pracLevel * 0.2 +
      chemistry * 0.2 -
      state.tiltLevel * 0.15;
    const oppPower = clamp((parentElo - 1500) / 28, 45, 86);
    const winChance = clamp(42 + (myPower - oppPower) * 1.1 + rand(-10, 10), 15, 78);
    const won = rand(1, 100) <= winChance;

    const pracGain = won ? 6 : 4;
    const trustDelta = won ? 8 : 2;
    const hypeGain = won ? 2 : 0;

    onUpdate(
      {
        ...state,
        ap: Math.max(0, state.ap - 1),
        scrimMainDoneMonth: true,
        pracLevel: clamp(state.pracLevel + pracGain),
        academyHypeBonus: clamp(state.academyHypeBonus + hypeGain, 0, 20),
        fans: state.fans + (won ? 260 : 80),
        stats: {
          ...state.stats,
          aim: clamp(state.stats.aim + 1),
          sense: clamp(state.stats.sense + (won ? 2 : 1)),
          energy: clamp(state.stats.energy - 8)
        },
        academy: {
          ...acad,
          trust: clamp(acad.trust + trustDelta)
        }
      },
      won
        ? `🔥 Scrim gagnée vs ${acad.parentTeam} ! (+${pracGain}% PRAC, +${trustDelta} Confiance)`
        : `🔥 Scrim disputée vs ${acad.parentTeam} (défaite formatrice, +${pracGain}% PRAC, +${trustDelta} Confiance)`
    );
    notify(won ? `Victoire en scrim vs ${acad.parentTeam} !` : `Scrim vs ${acad.parentTeam} terminée (+${pracGain}% PRAC).`);
  };

  const handlePromote = () => {
    if (!canPromote) {
      notify("Tous les objectifs de promotion doivent être validés.");
      return;
    }

    const promoTier: 2 | 3 = acad.parentTier === 3 ? 3 : 2;
    const rules = TIER_CONTRACT_RULES[promoTier];
    const eraRange = getEraScaledSalaryRange(rules.salaryRange, state.year);
    const salary = rand(eraRange[0], eraRange[1]);
    const years = rules.minYears;
    const parentTeamDef = TEAMS.find((t) => t.name === acad.parentTeam);

    const newContract: Contract = {
      teamName: acad.parentTeam,
      tier: promoTier,
      country: parentTeamDef?.country ?? acad.country,
      salary,
      yearsTotal: years,
      monthsLeft: years * 12,
      monthsPlayed: 0,
      matchesInTeam: 0,
      trust: 68,
      benched: false,
      isTop5: (parentTeamDef?.rank ?? 99) <= 5,
      minRating: rules.minRating,
      minMatches: rules.minMatches,
      minPrac: rules.minPrac,
      minChemistry: rules.minChemistry,
      majorsAtSign: state.majorsWon,
      teammates: generateTeammates(false)
    };

    onUpdate(
      {
        ...state,
        contract: newContract,
        academy: null,
        academyLoan: null,
        fans: state.fans + (promoTier === 2 ? 2500 : 1000),
        academyHypeBonus: clamp(state.academyHypeBonus + 4, 0, 20),
        stats: {
          ...state.stats,
          rep: clamp(state.stats.rep + (promoTier === 2 ? 6 : 3)),
          mental: clamp(state.stats.mental + 5)
        }
      },
      `🚀 PROMOTION ! Tu signes avec ${acad.parentTeam} (T${promoTier}, ${formatMoney(salary, lang)}/mois, ${years} an${years > 1 ? "s" : ""}) !`
    );
    notify(`Promu chez ${acad.parentTeam} (T${promoTier}) !`);
  };

  const handleLeave = () => {
    onUpdate(
      {
        ...state,
        academy: null,
        academyLoan: null,
        academyCooldowns: {
          ...state.academyCooldowns,
          [acad.id]: 6
        }
      },
      `🚪 Tu as quitté ${acad.name}. Cooldown de 6 mois avant de pouvoir y postuler.`
    );
    notify(`Tu as quitté ${acad.name} (cooldown 6 mois).`);
  };

  const handlePlayTournament = (t: AcademyTournamentDef) => {
    if (LEVEL_RANK[acad.level] < LEVEL_RANK[t.level]) {
      notify(`Niveau d'académie insuffisant pour ${t.name}.`);
      return;
    }
    if (state.ap < 1) {
      notify("Pas assez d'AP (1 AP requis).");
      return;
    }

    const power =
      state.stats.aim * 0.28 +
      state.stats.sense * 0.22 +
      state.pracLevel * 0.2 +
      chemistry * 0.18 +
      state.stats.form * 0.12 -
      state.tiltLevel * 0.14;
    const winChance = clamp(50 + (power - t.diff) * 1.35 + rand(-10, 10), 16, 86);
    const won = rand(1, 100) <= winChance;
    const energyCost = 10;

    if (won) {
      const alreadyWon = state.academyCupWins.includes(t.id);
      const nextCups = alreadyWon ? state.academyCupWins : [...state.academyCupWins, t.id];
      const isLan = t.id === "weplay_al";

      onUpdate(
        {
          ...state,
          ap: Math.max(0, state.ap - 1),
          money: Math.round((state.money + t.prize) * 100) / 100,
          totalEarned: Math.round((state.totalEarned + t.prize) * 100) / 100,
          fans: state.fans + t.fans,
          pracLevel: clamp(state.pracLevel + t.prac),
          lansPlayed: isLan ? state.lansPlayed + 1 : state.lansPlayed,
          academyHypeBonus: clamp(state.academyHypeBonus + (alreadyWon ? 1 : 3), 0, 20),
          academyCupWins: nextCups,
          stats: {
            ...state.stats,
            rep: clamp(state.stats.rep + (isLan ? 4 : 2)),
            mental: clamp(state.stats.mental + 3),
            energy: clamp(state.stats.energy - energyCost)
          },
          academy: {
            ...acad,
            youthWins: acad.youthWins + 1,
            trust: clamp(acad.trust + 10)
          }
        },
        `🏆 VICTOIRE ${t.name} ! (+${formatMoney(t.prize, lang)}, +${t.fans} fans, +${t.prac}% PRAC)`
      );
      notify(`Champion ${t.name} (+${formatMoney(t.prize, lang)}) !`);
    } else {
      const consolationFans = Math.round(t.fans * 0.25);
      onUpdate(
        {
          ...state,
          ap: Math.max(0, state.ap - 1),
          fans: state.fans + consolationFans,
          pracLevel: clamp(state.pracLevel + 2),
          tiltLevel: clamp(state.tiltLevel + 5),
          stats: {
            ...state.stats,
            energy: clamp(state.stats.energy - energyCost)
          },
          academy: {
            ...acad,
            trust: clamp(acad.trust - 4)
          }
        },
        `❌ Éliminé en ${t.name} (+${consolationFans} fans, +2% PRAC, -4 Confiance).`
      );
      notify(`Éliminé en ${t.name}.`);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Header card */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 12
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <TeamLogo teamName={acad.parentTeam} size={36} year={state.year} />
            <div>
              <h2 style={{ margin: 0 }}>
                {acad.country} {acad.name}
              </h2>
              <div className="muted">
                Académie de <strong>{acad.parentTeam}</strong> (T{acad.parentTier}) •{" "}
                <strong>{formatMoney(acad.allowance, lang)}/mois</strong> •{" "}
                <strong>{acad.monthsLeft}</strong> mois restant{acad.monthsLeft > 1 ? "s" : ""}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span className="tag tag-gold">🔥 Hype : {hype}/100</span>
            <span className={`tag ${coachEval.className}`}>{coachEval.label}</span>
          </div>
        </div>

        {/* Coach Trust bar */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
            <strong>Confiance du coach</strong>
            <span>{acad.trust}%</span>
          </div>
          <div className="stat-bar">
            <div
              className="stat-fill"
              style={{ width: `${acad.trust}%`, background: barColor(acad.trust) }}
            />
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className="btn btn-sm"
            disabled={state.ap < 1}
            onClick={handleTeamBuilding}
          >
            🤝 Team building (-1 AP)
          </button>
          <button
            className="btn btn-primary btn-sm"
            disabled={state.ap < 1 || state.scrimMainDoneMonth}
            onClick={handleScrimMain}
          >
            🔥 Scrim vs {acad.parentTeam} (-1 AP){state.scrimMainDoneMonth ? " ✓" : ""}
          </button>
          <button className="btn btn-danger btn-sm" onClick={handleLeave}>
            Quitter
          </button>
        </div>
      </div>

      {/* Teammates & Chemistry */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8
          }}
        >
          <h3 style={{ margin: 0 }}>Effectif Académie (4 coéquipiers)</h3>
          <span className="tag">Cohésion : {chemistry}%</span>
        </div>

        <div className="stat-bar" style={{ marginBottom: 12 }}>
          <div
            className="stat-fill"
            style={{ width: `${chemistry}%`, background: barColor(chemistry) }}
          />
        </div>

        <div className="grid-2">
          {acad.teammates.map((m) => (
            <div key={m.id} className="row">
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>
                  {m.flag} {m.name} <span className="tag">{m.role}</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  {m.age} ans • Rating {m.rating} • Affinité {m.affinity}%
                </div>
              </div>
              <button
                className="btn btn-sm"
                disabled={state.money < 25 || m.affinity >= 100}
                onClick={() => handleSupportMate(m.id)}
              >
                ☕ 25$
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Promotion Objectives */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 10
          }}
        >
          <h3 style={{ margin: 0 }}>Objectifs de promotion vers {acad.parentTeam}</h3>
          <button
            className="btn btn-primary btn-sm"
            disabled={!canPromote}
            onClick={handlePromote}
          >
            🚀 Promotion {acad.parentTeam}
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          <div className="row">
            <span>{objRating ? "✅" : "❌"} Rating carrière ≥ 1.05</span>
            <span className="muted">{careerRating.toFixed(2)}</span>
          </div>
          <div className="row">
            <span>{objElo ? "✅" : "❌"} Elo ≥ {acad.promoElo}</span>
            <span className="muted">{state.elo} / {acad.promoElo}</span>
          </div>
          <div className="row">
            <span>{objPrac ? "✅" : "❌"} PRAC ≥ 60%</span>
            <span className="muted">{state.pracLevel}% / 60%</span>
          </div>
          <div className="row">
            <span>{objWin ? "✅" : "❌"} 1 tournoi académie gagné</span>
            <span className="muted">{acad.youthWins} gagné{acad.youthWins > 1 ? "s" : ""}</span>
          </div>
          <div className="row">
            <span>{objDiscipline ? "✅" : "❌"} Discipline (Tilt &lt; 50 &amp; Mental ≥ 45)</span>
            <span className="muted">
              Tilt {state.tiltLevel}% • Mental {state.stats.mental}
            </span>
          </div>
        </div>
      </div>

      {/* Academy Tournaments */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 10
          }}
        >
          <h3 style={{ margin: 0 }}>Tournois Académie</h3>
          <span className="tag">{state.academyCupWins.length} trophée{state.academyCupWins.length > 1 ? "s" : ""}</span>
        </div>

        <div className="grid-auto">
          {ACADEMY_TOURNAMENTS.map((t) => {
            const unlocked = LEVEL_RANK[acad.level] >= LEVEL_RANK[t.level];
            const wonBefore = state.academyCupWins.includes(t.id);
            return (
              <div
                key={t.id}
                className="schedule-box pm"
                style={{ marginBottom: 0, opacity: unlocked ? 1 : 0.6 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <strong>
                    {unlocked ? "" : "🔒 "}
                    {t.name}
                  </strong>
                  {wonBefore && <span className="tag tag-ok">🏆</span>}
                </div>
                <div className="muted" style={{ fontSize: 12, margin: "4px 0" }}>
                  {t.desc}
                </div>
                <div style={{ fontSize: 12, marginBottom: 8 }}>
                  Gain : <strong>{formatMoney(t.prize, lang)}</strong> • +{t.fans} fans • +{t.prac}% PRAC • Diff {t.diff}
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ width: "100%" }}
                  disabled={!unlocked || state.ap < 1}
                  onClick={() => handlePlayTournament(t)}
                >
                  {unlocked ? `🏆 ${tr(lang, "Jouer")} (-1 AP)` : `🔒 ${t.level.toUpperCase()}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Prêt 3 mois Tier 2 */}
      <div className="schedule-box" style={{ marginTop: 12, marginBottom: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <strong>📋 Prêt 3 mois vers Tier 2</strong>
            <div className="muted" style={{ fontSize: 12 }}>
              {state.academyLoan
                ? `En prêt chez ${state.academyLoan.teamName} (${state.academyLoan.monthsLeft}m restants • ${formatMoney(state.academyLoan.salary, lang)}/m)`
                : "Obtiens une exposition Tier 2 immédiate (1850+ Elo requis)."}
            </div>
          </div>
          {!state.academyLoan && (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => {
                const res = requestAcademyLoan(state);
                if (!res.ok) { notify(res.reason ?? "Impossible"); return; }
                onUpdate(res.next, `📋 Prêt 3 mois signé chez ${res.next.academyLoan?.teamName} !`);
                notify(`Prêt T2 signé : ${res.next.academyLoan?.teamName} !`);
              }}
            >
              Demander Prêt T2
            </button>
          )}
          {acad && (
            <button
              type="button"
              className="btn btn-sm"
              style={{ marginTop: 8, marginLeft: 8 }}
              disabled={state.academyBonusMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}`}
              onClick={() => {
                const res = claimAcademyScholarship(state);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              🎓 Bourse Académie (+$200)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
