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

function getCoachEval(trust: number, lang: LangCode): { label: string; className: string } {
  if (trust >= 70) return { label: pickLang(lang, { fr: "🟢 Satisfait", en: "🟢 Pleased", es: "🟢 Satisfecho", pt: "🟢 Satisfeito", ru: "🟢 Доволен", de: "🟢 Zufrieden" }), className: "tag-ok" };
  if (trust >= 45) return { label: pickLang(lang, { fr: "🟡 Sous pression", en: "🟡 Under pressure", es: "🟡 Bajo presión", pt: "🟡 Sob pressão", ru: "🟡 Под давлением", de: "🟡 Unter Druck" }), className: "tag-gold" };
  return { label: pickLang(lang, { fr: "🔴 Menacé de banc/kick", en: "🔴 Bench/kick risk", es: "🔴 Riesgo de banquillo", pt: "🔴 Risco de banco/kick", ru: "🔴 Риск запаса/кика", de: "🔴 Bank-/Kick-Risiko" }), className: "tag-ko" };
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
      notify(pickLang(lang, { fr: "Quitte ton contrat pro avant de postuler en académie.", en: "Leave your pro contract before applying to an academy.", es: "Deja tu contrato pro antes de postularte a una academia.", pt: "Saia do contrato pro antes de tentar uma academia.", ru: "Расторгни про-контракт перед подачей в академию.", de: "Beende deinen Profi-Vertrag vor einer Akademie-Bewerbung." }));
      return;
    }
    if (!ageOk || !eloOk || !hypeOk || !fansOk) {
      notify(pickLang(lang, { fr: "Tu ne remplis pas encore tous les prérequis.", en: "You don't meet all requirements yet.", es: "Aún no cumples todos los requisitos.", pt: "Você ainda não cumpre todos os requisitos.", ru: "Ты пока не выполняешь все требования.", de: "Du erfüllst noch nicht alle Anforderungen." }));
      return;
    }
    if (cooldown > 0) {
      notify(pickLang(lang, { fr: `Cooldown actif (${cooldown} mois restant${cooldown > 1 ? "s" : ""}).`, en: `Cooldown active (${cooldown} mo left).`, es: `Enfriamiento activo (${cooldown} ${cooldown === 1 ? "mes" : "meses"}).`, pt: `Cooldown ativo (${cooldown} ${cooldown === 1 ? "mês" : "meses"}).`, ru: `Кулдаун (${cooldown} мес.).`, de: `Cooldown aktiv (${cooldown} Mon.).` }));
      return;
    }
    if (state.ap < 1) {
      notify(pickLang(lang, { fr: "Pas assez d'AP (1 AP requis).", en: "Not enough AP (1 AP required).", es: "AP insuficiente (1 AP requerido).", pt: "AP insuficiente (1 AP necessário).", ru: "Недостаточно AP (нужен 1 AP).", de: "Zu wenig AP (1 AP benötigt)." }));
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
        pickLang(lang, {
          fr: `🎓 Essai réussi (${mapWins}/3 maps) ! Bienvenue chez ${def.name} (${formatMoney(allowance, lang)}/mois).`,
          en: `🎓 Trial passed (${mapWins}/3 maps)! Welcome to ${def.name} (${formatMoney(allowance, lang)}/mo).`,
          es: `🎓 ¡Prueba superada (${mapWins}/3 mapas)! Bienvenido a ${def.name} (${formatMoney(allowance, lang)}/mes).`,
          pt: `🎓 Teste aprovado (${mapWins}/3 mapas)! Bem-vindo à ${def.name} (${formatMoney(allowance, lang)}/mês).`,
          ru: `🎓 Просмотр пройден (${mapWins}/3 карт)! Добро пожаловать в ${def.name} (${formatMoney(allowance, lang)}/мес).`,
          de: `🎓 Probetraining bestanden (${mapWins}/3 Maps)! Willkommen bei ${def.name} (${formatMoney(allowance, lang)}/Mon.).`
        })
      );
      notify(pickLang(lang, {
        fr: `Recruté chez ${def.name} (${mapWins}/3) !`,
        en: `Signed by ${def.name} (${mapWins}/3)!`,
        es: `¡Fichado por ${def.name} (${mapWins}/3)!`,
        pt: `Contratado pela ${def.name} (${mapWins}/3)!`,
        ru: `Принят в ${def.name} (${mapWins}/3)!`,
        de: `Bei ${def.name} aufgenommen (${mapWins}/3)!`
      }));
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
        pickLang(lang, {
          fr: `❌ Essai raté chez ${def.name} (${mapWins}/3 maps). Cooldown 3 mois.`,
          en: `❌ Trial failed at ${def.name} (${mapWins}/3 maps). 3-month cooldown.`,
          es: `❌ Prueba fallida en ${def.name} (${mapWins}/3 mapas). Cooldown 3 meses.`,
          pt: `❌ Teste reprovado na ${def.name} (${mapWins}/3 mapas). Cooldown 3 meses.`,
          ru: `❌ Просмотр провален в ${def.name} (${mapWins}/3 карт). Кулдаун 3 мес.`,
          de: `❌ Probetraining bei ${def.name} gescheitert (${mapWins}/3 Maps). 3 Mon. Cooldown.`
        })
      );
      notify(pickLang(lang, {
        fr: `Essai raté chez ${def.name} (${mapWins}/3).`,
        en: `Trial failed at ${def.name} (${mapWins}/3).`,
        es: `Prueba fallida en ${def.name} (${mapWins}/3).`,
        pt: `Teste reprovado na ${def.name} (${mapWins}/3).`,
        ru: `Просмотр провален: ${def.name} (${mapWins}/3).`,
        de: `Probetraining gescheitert: ${def.name} (${mapWins}/3).`
      }));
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
            <strong>{pickLang(lang, { fr: `Contrat pro actif (${state.contract.teamName})`, en: `Active pro contract (${state.contract.teamName})`, es: `Contrato pro activo (${state.contract.teamName})`, pt: `Contrato pro ativo (${state.contract.teamName})`, ru: `Активный про-контракт (${state.contract.teamName})`, de: `Aktiver Profi-Vertrag (${state.contract.teamName})` })}</strong>
            <div className="muted">
              {pickLang(lang, { fr: "Tu ne peux pas postuler en académie tant que tu es sous contrat pro.", en: "You cannot apply to an academy while under a pro contract.", es: "No puedes postularte a una academia con contrato pro.", pt: "Você não pode entrar em academia com contrato pro.", ru: "Нельзя подать в академию с активным про-контрактом.", de: "Mit laufendem Profi-Vertrag keine Akademie-Bewerbung." })}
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
                  <span className="tag">{a.spots} {pickLang(lang, { fr: a.spots > 1 ? "places" : "place", en: a.spots > 1 ? "spots" : "spot", es: a.spots > 1 ? "plazas" : "plaza", pt: a.spots > 1 ? "vagas" : "vaga", ru: "мест.", de: a.spots > 1 ? "Plätze" : "Platz" })}</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5, marginBottom: 10 }}>
                  <div className="row" style={{ padding: "5px 8px" }}>
                    <span>{ageOk ? "✅" : "❌"} {pickLang(lang, { fr: "Âge 14–17 ans", en: "Age 14–17", es: "Edad 14–17", pt: "Idade 14–17", ru: "Возраст 14–17", de: "Alter 14–17" })}</span>
                    <span className="muted">{state.age}</span>
                  </div>
                  <div className="row" style={{ padding: "5px 8px" }}>
                    <span>{eloOk ? "✅" : "❌"} {pickLang(lang, { fr: "Elo requis", en: "Required Elo", es: "Elo requerido", pt: "Elo necessário", ru: "Нужно Elo", de: "Elo nötig" })}</span>
                    <span className="muted">{state.elo} / {a.minElo}</span>
                  </div>
                  <div className="row" style={{ padding: "5px 8px" }}>
                    <span>{hypeOk ? "✅" : "❌"} {pickLang(lang, { fr: "Hype requise", en: "Required Hype", es: "Hype requerido", pt: "Hype necessário", ru: "Нужно Hype", de: "Hype nötig" })}</span>
                    <span className="muted">{hype} / {a.minHype}</span>
                  </div>
                  <div className="row" style={{ padding: "5px 8px" }}>
                    <span>{fansOk ? "✅" : "❌"} {pickLang(lang, { fr: "Fans requis", en: "Required Fans", es: "Fans requeridos", pt: "Fãs necessários", ru: "Нужно фанатов", de: "Fans nötig" })}</span>
                    <span className="muted">
                      {state.fans.toLocaleString(getIntlLocale(lang))} / {a.minFans.toLocaleString(getIntlLocale(lang))}
                    </span>
                  </div>
                </div>

                <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                  {pickLang(lang, { fr: "Indemnité", en: "Stipend", es: "Beca", pt: "Bolsa", ru: "Стипендия", de: "Vergütung" })}: <strong>{formatMoney(a.salaryRange[0], lang)}–{formatMoney(a.salaryRange[1], lang)}{pickLang(lang, { fr: "/mois", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." })}</strong> • Promo Elo :{" "}
                  <strong>{a.promoElo}</strong>
                </div>

                {cooldown > 0 && (
                  <div className="tag tag-ko" style={{ display: "inline-block", marginBottom: 8 }}>
                    ⏳ Cooldown : {cooldown} {pickLang(lang, { fr: `mois restant${cooldown > 1 ? "s" : ""}`, en: "mo left", es: cooldown === 1 ? "mes" : "meses", pt: cooldown === 1 ? "mês" : "meses", ru: "мес.", de: "Mon." })}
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
          <div className="muted">{pickLang(lang, { fr: `Aucune académie disponible pour l'année ${state.year}.`, en: `No academy available for ${state.year}.`, es: `No hay academias disponibles para ${state.year}.`, pt: `Nenhuma academia disponível para ${state.year}.`, ru: `Нет академий для ${state.year} г.`, de: `Keine Akademie für ${state.year} verfügbar.` })}</div>
        )}
      </div>
    );
  }

  const chemistry = calcTeamChemistry(acad.teammates);
  const coachEval = getCoachEval(acad.trust, lang);

  const objRating = careerRating >= 1.05;
  const objElo = state.elo >= acad.promoElo;
  const objPrac = state.pracLevel >= 60;
  const objWin = acad.youthWins >= 1;
  const objDiscipline = state.tiltLevel < 50 && state.stats.mental >= 45;
  const canPromote = objRating && objElo && objPrac && objWin && objDiscipline && !state.contract;

  const handleSupportMate = (mateId: string) => {
    const cost = 25;
    if (state.ap < 1) {
      notify(pickLang(lang, { fr: "Pas assez d'AP (1 AP requis).", en: "Not enough AP (1 AP required).", es: "AP insuficiente (1 AP requerido).", pt: "AP insuficiente (1 AP necessário).", ru: "Недостаточно AP (нужен 1 AP).", de: "Zu wenig AP (1 AP benötigt)." }));
      return;
    }
    if (state.money < cost) {
      notify(pickLang(lang, { fr: `Pas assez d'argent (${formatMoney(cost, lang)} requis).`, en: `Not enough funds (${formatMoney(cost, lang)} required).`, es: `Saldo insuficiente (${formatMoney(cost, lang)}).`, pt: `Saldo insuficiente (${formatMoney(cost, lang)}).`, ru: `Недостаточно средств (${formatMoney(cost, lang)}).`, de: `Zu wenig Geld (${formatMoney(cost, lang)}).` }));
      return;
    }
    const targetMate = acad.teammates.find((m) => m.id === mateId);
    if (!targetMate) return;
    if (targetMate.affinity >= 100) {
      notify(pickLang(lang, { fr: `${targetMate.name} est déjà à 100% d'affinité.`, en: `${targetMate.name} is already at 100% affinity.`, es: `${targetMate.name} ya tiene 100% de afinidad.`, pt: `${targetMate.name} já está em 100% de afinidade.`, ru: `У ${targetMate.name} уже 100% доверия.`, de: `${targetMate.name} hat bereits 100% Bindung.` }));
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
      pickLang(lang, {
        fr: `☕ Soutien moral offert à ${targetMate.name} (-${formatMoney(cost, lang)}, +8% affinité).`,
        en: `☕ Morale boost for ${targetMate.name} (-${formatMoney(cost, lang)}, +8% affinity).`,
        es: `☕ Apoyo moral a ${targetMate.name} (-${formatMoney(cost, lang)}, +8% afinidad).`,
        pt: `☕ Apoio moral a ${targetMate.name} (-${formatMoney(cost, lang)}, +8% afinidade).`,
        ru: `☕ Поддержка ${targetMate.name} (-${formatMoney(cost, lang)}, +8% доверия).`,
        de: `☕ Moralhilfe für ${targetMate.name} (-${formatMoney(cost, lang)}, +8% Bindung).`
      })
    );
    notify(pickLang(lang, { fr: `+8% affinité avec ${targetMate.name} !`, en: `+8% affinity with ${targetMate.name}!`, es: `+8% afinidad con ${targetMate.name}!`, pt: `+8% afinidade com ${targetMate.name}!`, ru: `+8% доверия с ${targetMate.name}!`, de: `+8% Bindung mit ${targetMate.name}!` }));
  };

  const handleTeamBuilding = () => {
    if (state.ap < 1) {
      notify(pickLang(lang, { fr: "Pas assez d'AP (1 AP requis).", en: "Not enough AP (1 AP required).", es: "AP insuficiente (1 AP requerido).", pt: "AP insuficiente (1 AP necessário).", ru: "Недостаточно AP (нужен 1 AP).", de: "Zu wenig AP (1 AP benötigt)." }));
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
      pickLang(lang, {
        fr: `🤝 Team building avec ${acad.name} (+6% cohésion, -12% Tilt).`,
        en: `🤝 Team building with ${acad.name} (+6% chemistry, -12% Tilt).`,
        es: `🤝 Team building con ${acad.name} (+6% química, -12% Tilt).`,
        pt: `🤝 Team building com ${acad.name} (+6% química, -12% Tilt).`,
        ru: `🤝 Тимбилдинг с ${acad.name} (+6% химия, -12% тильт).`,
        de: `🤝 Teambuilding mit ${acad.name} (+6% Chemie, -12% Tilt).`
      })
    );
    notify(pickLang(lang, { fr: "Cohésion en hausse et -12% Tilt !", en: "Chemistry up and -12% Tilt!", es: "¡Química arriba y -12% Tilt!", pt: "Química em alta e -12% Tilt!", ru: "Химия выросла, тильт -12%!", de: "Chemie hoch & -12% Tilt!" }));
  };

  const handleScrimMain = () => {
    if (state.ap < 1) {
      notify(pickLang(lang, { fr: "Pas assez d'AP (1 AP requis).", en: "Not enough AP (1 AP required).", es: "AP insuficiente (1 AP requerido).", pt: "AP insuficiente (1 AP necessário).", ru: "Недостаточно AP (нужен 1 AP).", de: "Zu wenig AP (1 AP benötigt)." }));
      return;
    }
    if (state.scrimMainDoneMonth) {
      notify(pickLang(lang, { fr: "Scrim vs équipe principale déjà effectué ce mois.", en: "Scrim vs main roster already played this month.", es: "Scrim vs equipo principal ya jugada este mes.", pt: "Scrim vs time principal já feita este mês.", ru: "Скрим против основы уже сыгран в этом месяце.", de: "Scrim gegen Hauptteam diesen Monat bereits gespielt." }));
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
        ? pickLang(lang, {
            fr: `🔥 Scrim gagnée vs ${acad.parentTeam} ! (+${pracGain}% PRAC, +${trustDelta} Confiance)`,
            en: `🔥 Scrim won vs ${acad.parentTeam}! (+${pracGain}% PRAC, +${trustDelta} Trust)`,
            es: `🔥 Scrim ganada vs ${acad.parentTeam}! (+${pracGain}% PRAC, +${trustDelta} Confianza)`,
            pt: `🔥 Scrim vencida vs ${acad.parentTeam}! (+${pracGain}% PRAC, +${trustDelta} Confiança)`,
            ru: `🔥 Победа в скриме против ${acad.parentTeam}! (+${pracGain}% PRAC, +${trustDelta} доверие)`,
            de: `🔥 Scrim gegen ${acad.parentTeam} gewonnen! (+${pracGain}% PRAC, +${trustDelta} Vertrauen)`
          })
        : pickLang(lang, {
            fr: `🔥 Scrim disputée vs ${acad.parentTeam} (défaite formatrice, +${pracGain}% PRAC, +${trustDelta} Confiance)`,
            en: `🔥 Scrim played vs ${acad.parentTeam} (good learning loss, +${pracGain}% PRAC, +${trustDelta} Trust)`,
            es: `🔥 Scrim disputada vs ${acad.parentTeam} (+${pracGain}% PRAC, +${trustDelta} Confianza)`,
            pt: `🔥 Scrim disputada vs ${acad.parentTeam} (+${pracGain}% PRAC, +${trustDelta} Confiança)`,
            ru: `🔥 Скрим против ${acad.parentTeam} (+${pracGain}% PRAC, +${trustDelta} доверие)`,
            de: `🔥 Scrim gegen ${acad.parentTeam} (+${pracGain}% PRAC, +${trustDelta} Vertrauen)`
          })
    );
    notify(won
      ? pickLang(lang, { fr: `Victoire en scrim vs ${acad.parentTeam} !`, en: `Scrim win vs ${acad.parentTeam}!`, es: `¡Victoria en scrim vs ${acad.parentTeam}!`, pt: `Vitória em scrim vs ${acad.parentTeam}!`, ru: `Победа в скриме vs ${acad.parentTeam}!`, de: `Scrim-Sieg gegen ${acad.parentTeam}!` })
      : pickLang(lang, { fr: `Scrim vs ${acad.parentTeam} terminée (+${pracGain}% PRAC).`, en: `Scrim vs ${acad.parentTeam} done (+${pracGain}% PRAC).`, es: `Scrim vs ${acad.parentTeam} completada (+${pracGain}% PRAC).`, pt: `Scrim vs ${acad.parentTeam} concluída (+${pracGain}% PRAC).`, ru: `Скрим vs ${acad.parentTeam} (+${pracGain}% PRAC).`, de: `Scrim vs ${acad.parentTeam} beendet (+${pracGain}% PRAC).` }));
  };

  const handlePromote = () => {
    if (!canPromote) {
      notify(pickLang(lang, { fr: "Tous les objectifs de promotion doivent être validés.", en: "All promotion goals must be completed.", es: "Todos los objetivos de ascenso deben completarse.", pt: "Todas as metas de promoção devem ser concluídas.", ru: "Нужно выполнить все цели повышения.", de: "Alle Aufstiegsziele müssen erfüllt sein." }));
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
      pickLang(lang, {
        fr: `🚀 PROMOTION ! Tu signes avec ${acad.parentTeam} (T${promoTier}, ${formatMoney(salary, lang)}/mois, ${years} an${years > 1 ? "s" : ""}) !`,
        en: `🚀 PROMOTED! You signed with ${acad.parentTeam} (T${promoTier}, ${formatMoney(salary, lang)}/mo, ${years} yr${years > 1 ? "s" : ""})!`,
        es: `🚀 ¡ASCENSO! Fichas por ${acad.parentTeam} (T${promoTier}, ${formatMoney(salary, lang)}/mes, ${years} ${years > 1 ? "años" : "año"})!`,
        pt: `🚀 PROMOÇÃO! Você assinou com ${acad.parentTeam} (T${promoTier}, ${formatMoney(salary, lang)}/mês, ${years} ${years > 1 ? "anos" : "ano"})!`,
        ru: `🚀 ПОВЫШЕНИЕ! Контракт с ${acad.parentTeam} (T${promoTier}, ${formatMoney(salary, lang)}/мес, ${years} г.)!`,
        de: `🚀 AUFSTIEG! Vertrag bei ${acad.parentTeam} (T${promoTier}, ${formatMoney(salary, lang)}/Mon., ${years} J.)!`
      })
    );
    notify(pickLang(lang, {
      fr: `Promu chez ${acad.parentTeam} (T${promoTier}) !`,
      en: `Promoted to ${acad.parentTeam} (T${promoTier})!`,
      es: `¡Ascendido a ${acad.parentTeam} (T${promoTier})!`,
      pt: `Promovido para ${acad.parentTeam} (T${promoTier})!`,
      ru: `Повышение в ${acad.parentTeam} (T${promoTier})!`,
      de: `Aufstieg zu ${acad.parentTeam} (T${promoTier})!`
    }));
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
      pickLang(lang, {
        fr: `🚪 Tu as quitté ${acad.name}. Cooldown de 6 mois avant de pouvoir y postuler.`,
        en: `🚪 You left ${acad.name}. 6-month cooldown before reapplying.`,
        es: `🚪 Dejaste ${acad.name}. Cooldown de 6 meses para volver.`,
        pt: `🚪 Você deixou ${acad.name}. Cooldown de 6 meses para voltar.`,
        ru: `🚪 Ты покинул ${acad.name}. Кулдаун 6 мес.`,
        de: `🚪 Du hast ${acad.name} verlassen. 6 Mon. Cooldown.`
      })
    );
    notify(pickLang(lang, {
      fr: `Tu as quitté ${acad.name} (cooldown 6 mois).`,
      en: `You left ${acad.name} (6-mo cooldown).`,
      es: `Dejaste ${acad.name} (cooldown 6m).`,
      pt: `Você deixou ${acad.name} (cooldown 6m).`,
      ru: `Ты покинул ${acad.name} (6 мес. кулдаун).`,
      de: `${acad.name} verlassen (6 Mon. Cooldown).`
    }));
  };

  const handlePlayTournament = (t: AcademyTournamentDef) => {
    if (LEVEL_RANK[acad.level] < LEVEL_RANK[t.level]) {
      notify(pickLang(lang, { fr: `Niveau d'académie insuffisant pour ${t.name}.`, en: `Academy tier too low for ${t.name}.`, es: `Nivel de academia insuficiente para ${t.name}.`, pt: `Nível de academia insuficiente para ${t.name}.`, ru: `Недостаточный уровень академии для ${t.name}.`, de: `Akademie-Stufe zu niedrig für ${t.name}.` }));
      return;
    }
    if (state.ap < 1) {
      notify(pickLang(lang, { fr: "Pas assez d'AP (1 AP requis).", en: "Not enough AP (1 AP required).", es: "AP insuficiente (1 AP requerido).", pt: "AP insuficiente (1 AP necessário).", ru: "Недостаточно AP (нужен 1 AP).", de: "Zu wenig AP (1 AP benötigt)." }));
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
        pickLang(lang, {
          fr: `🏆 VICTOIRE ${t.name} ! (+${formatMoney(t.prize, lang)}, +${t.fans} fans, +${t.prac}% PRAC)`,
          en: `🏆 WON ${t.name}! (+${formatMoney(t.prize, lang)}, +${t.fans} fans, +${t.prac}% PRAC)`,
          es: `🏆 ¡VICTORIA ${t.name}! (+${formatMoney(t.prize, lang)}, +${t.fans} fans, +${t.prac}% PRAC)`,
          pt: `🏆 VITÓRIA ${t.name}! (+${formatMoney(t.prize, lang)}, +${t.fans} fãs, +${t.prac}% PRAC)`,
          ru: `🏆 ПОБЕДА ${t.name}! (+${formatMoney(t.prize, lang)}, +${t.fans} фан., +${t.prac}% PRAC)`,
          de: `🏆 SIEG ${t.name}! (+${formatMoney(t.prize, lang)}, +${t.fans} Fans, +${t.prac}% PRAC)`
        })
      );
      notify(pickLang(lang, {
        fr: `Champion ${t.name} (+${formatMoney(t.prize, lang)}) !`,
        en: `${t.name} Champion (+${formatMoney(t.prize, lang)})!`,
        es: `¡Campeón ${t.name} (+${formatMoney(t.prize, lang)})!`,
        pt: `Campeão ${t.name} (+${formatMoney(t.prize, lang)})!`,
        ru: `Чемпион ${t.name} (+${formatMoney(t.prize, lang)})!`,
        de: `Champion ${t.name} (+${formatMoney(t.prize, lang)})!`
      }));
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
        pickLang(lang, {
          fr: `❌ Éliminé en ${t.name} (+${consolationFans} fans, +2% PRAC, -4 Confiance).`,
          en: `❌ Eliminated from ${t.name} (+${consolationFans} fans, +2% PRAC, -4 Trust).`,
          es: `❌ Eliminado en ${t.name} (+${consolationFans} fans, +2% PRAC, -4 Confianza).`,
          pt: `❌ Eliminado em ${t.name} (+${consolationFans} fans, +2% PRAC, -4 Confiança).`,
          ru: `❌ Вылет из ${t.name} (+${consolationFans} фанатов, +2% PRAC, -4 доверие).`,
          de: `❌ Ausgeschieden in ${t.name} (+${consolationFans} Fans, +2% PRAC, -4 Vertrauen).`
        })
      );
      notify(pickLang(lang, { fr: `Éliminé en ${t.name}.`, en: `Eliminated from ${t.name}.`, es: `Eliminado en ${t.name}.`, pt: `Eliminado em ${t.name}.`, ru: `Вылет из ${t.name}.`, de: `Ausgeschieden in ${t.name}.` }));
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
                {pickLang(lang, { fr: "Académie de", en: "Academy of", es: "Academia de", pt: "Academia de", ru: "Академия", de: "Akademie von" })} <strong>{acad.parentTeam}</strong> (T{acad.parentTier}) •{" "}
                <strong>{formatMoney(acad.allowance, lang)}{pickLang(lang, { fr: "/mois", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." })}</strong> •{" "}
                <strong>{acad.monthsLeft}</strong> {pickLang(lang, { fr: `mois restant${acad.monthsLeft > 1 ? "s" : ""}`, en: "mo left", es: acad.monthsLeft === 1 ? "mes restante" : "meses restantes", pt: acad.monthsLeft === 1 ? "mês restante" : "meses restantes", ru: "мес. осталось", de: "Mon. übrig" })}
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
            <strong>{pickLang(lang, { fr: "Confiance du coach", en: "Coach Trust", es: "Confianza del coach", pt: "Confiança do coach", ru: "Доверие тренера", de: "Coach-Vertrauen" })}</strong>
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
            {pickLang(lang, { fr: "Quitter", en: "Leave", es: "Salir", pt: "Sair", ru: "Покинуть", de: "Verlassen" })}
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
          <h3 style={{ margin: 0 }}>{pickLang(lang, { fr: "Effectif Académie (4 coéquipiers)", en: "Academy Roster (4 teammates)", es: "Plantilla Academia (4 comp.)", pt: "Elenco Academia (4 colegas)", ru: "Состав академии (4 тиммейта)", de: "Akademie-Kader (4 Teammates)" })}</h3>
          <span className="tag">{pickLang(lang, { fr: "Cohésion", en: "Chemistry", es: "Química", pt: "Química", ru: "Химия", de: "Chemie" })} : {chemistry}%</span>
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
                  {m.age} {pickLang(lang, { fr: "ans", en: "y/o", es: "años", pt: "anos", ru: "л.", de: "J." })} • Rating {m.rating} • {pickLang(lang, { fr: "Affinité", en: "Affinity", es: "Afinidad", pt: "Afinidade", ru: "Доверие", de: "Bindung" })} {m.affinity}%
                </div>
              </div>
              <button
                className="btn btn-sm"
                disabled={state.money < 25 || m.affinity >= 100}
                onClick={() => handleSupportMate(m.id)}
              >
                ☕ {formatMoney(25, lang)}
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
          <h3 style={{ margin: 0 }}>{pickLang(lang, { fr: `Objectifs de promotion vers ${acad.parentTeam}`, en: `Promotion goals to ${acad.parentTeam}`, es: `Objetivos de ascenso a ${acad.parentTeam}`, pt: `Metas de promoção para ${acad.parentTeam}`, ru: `Цели повышения в ${acad.parentTeam}`, de: `Aufstiegsziele zu ${acad.parentTeam}` })}</h3>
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
            <span>{objRating ? "✅" : "❌"} {pickLang(lang, { fr: "Rating carrière ≥ 1.05", en: "Career rating ≥ 1.05", es: "Rating carrera ≥ 1.05", pt: "Rating carreira ≥ 1.05", ru: "Рейтинг карьеры ≥ 1.05", de: "Karriere-Rating ≥ 1.05" })}</span>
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
            <span>{objWin ? "✅" : "❌"} {pickLang(lang, { fr: "1 tournoi académie gagné", en: "1 academy tournament won", es: "1 torneo academia ganado", pt: "1 torneio academia vencido", ru: "1 турнир академии выигран", de: "1 Akademie-Turnier gewonnen" })}</span>
            <span className="muted">{acad.youthWins}</span>
          </div>
          <div className="row">
            <span>{objDiscipline ? "✅" : "❌"} {pickLang(lang, { fr: "Discipline (Tilt < 50 & Mental ≥ 45)", en: "Discipline (Tilt < 50 & Mental ≥ 45)", es: "Disciplina (Tilt < 50 y Mental ≥ 45)", pt: "Disciplina (Tilt < 50 e Mental ≥ 45)", ru: "Дисциплина (Тильт < 50 и Ментал ≥ 45)", de: "Disziplin (Tilt < 50 & Mental ≥ 45)" })}</span>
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
          <h3 style={{ margin: 0 }}>{pickLang(lang, { fr: "Tournois Académie", en: "Academy Tournaments", es: "Torneos Academia", pt: "Torneios Academia", ru: "Турниры академии", de: "Akademie-Turniere" })}</h3>
          <span className="tag">{state.academyCupWins.length} 🏆</span>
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
                  {pickLang(lang, { fr: "Gain", en: "Prize", es: "Premio", pt: "Prêmio", ru: "Приз", de: "Preis" })} : <strong>{formatMoney(t.prize, lang)}</strong> • +{t.fans} fans • +{t.prac}% PRAC • Diff {t.diff}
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
            <strong>📋 {pickLang(lang, { fr: "Prêt 3 mois vers Tier 2", en: "3-month Tier 2 Loan", es: "Cesión 3 meses a Tier 2", pt: "Empréstimo 3 meses para Tier 2", ru: "Аренда на 3 мес. в Tier 2", de: "3-Monats-Leihe zu Tier 2" })}</strong>
            <div className="muted" style={{ fontSize: 12 }}>
              {state.academyLoan
                ? pickLang(lang, {
                    fr: `En prêt chez ${state.academyLoan.teamName} (${state.academyLoan.monthsLeft}m restants • ${formatMoney(state.academyLoan.salary, lang)}/m)`,
                    en: `On loan at ${state.academyLoan.teamName} (${state.academyLoan.monthsLeft}m left • ${formatMoney(state.academyLoan.salary, lang)}/mo)`,
                    es: `Cedido en ${state.academyLoan.teamName} (${state.academyLoan.monthsLeft}m • ${formatMoney(state.academyLoan.salary, lang)}/m)`,
                    pt: `Emprestado em ${state.academyLoan.teamName} (${state.academyLoan.monthsLeft}m • ${formatMoney(state.academyLoan.salary, lang)}/m)`,
                    ru: `В аренде в ${state.academyLoan.teamName} (${state.academyLoan.monthsLeft}м • ${formatMoney(state.academyLoan.salary, lang)}/м)`,
                    de: `Verliehen an ${state.academyLoan.teamName} (${state.academyLoan.monthsLeft}M • ${formatMoney(state.academyLoan.salary, lang)}/M)`
                  })
                : pickLang(lang, {
                    fr: "Obtiens une exposition Tier 2 immédiate (1850+ Elo requis).",
                    en: "Get immediate Tier 2 exposure (1850+ Elo required).",
                    es: "Consigue experiencia Tier 2 inmediata (1850+ Elo).",
                    pt: "Ganhe experiência Tier 2 imediata (1850+ Elo).",
                    ru: "Получи опыт в Tier 2 сразу (нужно 1850+ Elo).",
                    de: "Sofortige Tier-2-Erfahrung (1850+ Elo nötig)."
                  })}
            </div>
          </div>
          {!state.academyLoan && (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => {
                const res = requestAcademyLoan(state, lang);
                if (!res.ok) { notify(res.reason ?? "Error"); return; }
                onUpdate(res.next, pickLang(lang, {
                  fr: `📋 Prêt 3 mois signé chez ${res.next.academyLoan?.teamName} !`,
                  en: `📋 3-month loan signed with ${res.next.academyLoan?.teamName}!`,
                  es: `📋 Cesión 3m firmada con ${res.next.academyLoan?.teamName}!`,
                  pt: `📋 Empréstimo 3m assinado com ${res.next.academyLoan?.teamName}!`,
                  ru: `📋 Аренда на 3 мес. в ${res.next.academyLoan?.teamName}!`,
                  de: `📋 3-Monats-Leihe bei ${res.next.academyLoan?.teamName}!`
                }));
                notify(pickLang(lang, {
                  fr: `Prêt T2 signé : ${res.next.academyLoan?.teamName} !`,
                  en: `T2 loan signed: ${res.next.academyLoan?.teamName}!`,
                  es: `Cesión T2 firmada: ${res.next.academyLoan?.teamName}!`,
                  pt: `Empréstimo T2 assinado: ${res.next.academyLoan?.teamName}!`,
                  ru: `Аренда T2: ${res.next.academyLoan?.teamName}!`,
                  de: `T2-Leihe: ${res.next.academyLoan?.teamName}!`
                }));
              }}
            >
              {pickLang(lang, { fr: "Demander Prêt T2", en: "Request T2 Loan", es: "Pedir Cesión T2", pt: "Pedir Empréstimo T2", ru: "Запросить аренду T2", de: "T2-Leihe anfragen" })}
            </button>
          )}
          {acad && (
            <button
              type="button"
              className="btn btn-sm"
              style={{ marginTop: 8, marginLeft: 8 }}
              disabled={state.academyBonusMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}`}
              onClick={() => {
                const res = claimAcademyScholarship(state, lang);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              🎓 {pickLang(lang, { fr: `Bourse Académie (+${formatMoney(200, lang)})`, en: `Academy Scholarship (+${formatMoney(200, lang)})`, es: `Beca Academia (+${formatMoney(200, lang)})`, pt: `Bolsa Academia (+${formatMoney(200, lang)})`, ru: `Стипендия (+${formatMoney(200, lang)})`, de: `Stipendium (+${formatMoney(200, lang)})` })}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
