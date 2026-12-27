import type { LangCode } from "../../i18n";
import { getIntlLocale, pickLang, tr } from "../../i18n/uiText";
import { CS_SPONSORS, STREAMERS } from "../../data/gameData";
import { getMonthKey } from "../../engine/socialEngine";
import { clamp, formatMoney, rand } from "../../engine/utils";
import { signExclusiveStreamDeal } from "../../engine/tacticsAndMediaEngine";
import { activateVipFanClub, dropTeamMerchBatch } from "../../engine/merchAndFanClubEngine";
import { canRunCharityShowmatch, runCharityShowmatch } from "../../engine/charityAndPortfolioEngine";
import { claimTwitchPartnerPayout } from "../../engine/replayAnalysisEngine";
import { canHostWatchParty, hostMajorWatchParty } from "../../engine/captainAndTryoutEngine";
import { getFullYearEvents } from "../../data/eventCalendar";
import { SponsorNegotiationCard } from "./youtube/SponsorNegotiationCard";
import type { PlayerState, SponsorDef, StreamerDef } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

interface VideoType {
  id: string;
  label: string;
  icon: string;
  energyCost: number;
  baseSubs: [number, number];
  baseFans: [number, number];
  baseCash: [number, number];
  repGain: number;
  desc: string;
}

const MAX_VIDEOS_PER_MONTH = 2;
const MAX_STREAMS_PER_MONTH = 2;

const VIDEO_TYPES: ReadonlyArray<VideoType> = [
  {
    id: "highlights",
    label: "Highlights",
    icon: "🎬",
    energyCost: 12,
    baseSubs: [20, 55],
    baseFans: [35, 90],
    baseCash: [10, 26],
    repGain: 1,
    desc: "Fragmovie & Faceit clutches."
  },
  {
    id: "demo_analysis",
    label: "Demo Analysis",
    icon: "🧠",
    energyCost: 14,
    baseSubs: [28, 70],
    baseFans: [45, 110],
    baseCash: [14, 34],
    repGain: 1,
    desc: "Pro round tactical breakdown."
  },
  {
    id: "case_opening",
    label: "Case Opening",
    icon: "📦",
    energyCost: 10,
    baseSubs: [35, 90],
    baseFans: [60, 150],
    baseCash: [18, 45],
    repGain: 1,
    desc: "Viral buzz & chat reactions."
  },
  {
    id: "vlog_lan",
    label: "LAN Vlog",
    icon: "🎥",
    energyCost: 16,
    baseSubs: [40, 105],
    baseFans: [70, 165],
    baseCash: [22, 52],
    repGain: 2,
    desc: "Behind the scenes of a CS2 event."
  }
];

function checkSponsorUnlocked(state: PlayerState, sp: SponsorDef): boolean {
  return state.stats.rep >= sp.minRep && state.fans >= sp.minFans;
}

function getStreamerChecklist(state: PlayerState, st: StreamerDef, lang: LangCode = "fr") {
  const sponsorsDone = CS_SPONSORS.every((s) => state.completedSponsors.includes(s.id));
  const tierOk =
    st.maxTier === null || (state.contract !== null && state.contract.tier <= st.maxTier);
  const loc = getIntlLocale(lang);
  const repLbl = pickLang(lang, { fr: "Rép", en: "Rep", es: "Rep", pt: "Rep", ru: "Реп", de: "Rep" });
  const tierLbl = pickLang(lang, {
    fr: `Contrat Tier ≤ ${st.maxTier}`,
    en: `Tier ≤ ${st.maxTier} contract`,
    es: `Contrato Tier ≤ ${st.maxTier}`,
    pt: `Contrato Tier ≤ ${st.maxTier}`,
    ru: `Контракт Tier ≤ ${st.maxTier}`,
    de: `Tier ≤ ${st.maxTier}-Vertrag`
  });

  const items = [
    { label: `5/5 Sponsors CS`, ok: sponsorsDone },
    { label: `${repLbl} ${st.rep}+ (${state.stats.rep})`, ok: state.stats.rep >= st.rep },
    { label: `${st.fans.toLocaleString(loc)} Fans`, ok: state.fans >= st.fans },
    { label: `${st.ytSubs.toLocaleString(loc)} YT Subs`, ok: state.ytSubs >= st.ytSubs },
    { label: `${st.twitchSubs.toLocaleString(loc)} Twitch Subs`, ok: state.twitchSubs >= st.twitchSubs },
    { label: `Elo ${st.elo}+ (${state.elo})`, ok: state.elo >= st.elo },
    { label: `LAN ${st.lans}+ (${state.lansPlayed})`, ok: state.lansPlayed >= st.lans },
    {
      label:
        st.maxTier === null
          ? tr(lang, "Contrat pro : Libre")
          : tierLbl,
      ok: tierOk
    }
  ];

  return {
    items,
    unlocked: items.every((it) => it.ok)
  };
}

export function YoutubeTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const doneCollabs = state.doneCollabs ?? [];
  const monthKey = getMonthKey(state.year, state.month);
  const curQuota = state.mediaQuota?.monthKey === monthKey
    ? state.mediaQuota
    : { monthKey, videos: 0, streams: 0 };
  const videosLeft = Math.max(0, MAX_VIDEOS_PER_MONTH - curQuota.videos);
  const streamsLeft = Math.max(0, MAX_STREAMS_PER_MONTH - curQuota.streams);

  const monthlyTwitchRevenue = Math.round(state.twitchSubs * 2.5);
  const completedSponsorCount = CS_SPONSORS.filter((s) =>
    state.completedSponsors.includes(s.id)
  ).length;
  const allSponsorsDone = completedSponsorCount === CS_SPONSORS.length;
  const activeWatchPartyEvents = getFullYearEvents(state.year).filter(
    (e) => e.month === state.month && (e.category === "major" || e.category === "stier")
  );
  const watchPartyEventName =
    activeWatchPartyEvents[0]?.name ??
    pickLang(lang, {
      fr: "Match de la Semaine",
      en: "Match of the Week",
      es: "Partido de la Semana",
      pt: "Jogo da Semana",
      ru: "Матч недели",
      de: "Match der Woche"
    });
  const isMajorWatchParty = activeWatchPartyEvents.length > 0;

  const publishVideo = (v: VideoType) => {
    const numLoc = getIntlLocale(lang);
    if (videosLeft <= 0) {
      notify(pickLang(lang, {
        fr: `Quota mensuel atteint (${MAX_VIDEOS_PER_MONTH} vidéos/mois). Passe au mois suivant !`,
        en: `Monthly quota reached (${MAX_VIDEOS_PER_MONTH} videos/month). Advance to next month!`,
        es: `Cuota mensual alcanzada (${MAX_VIDEOS_PER_MONTH} vídeos/mes). ¡Pasa al mes siguiente!`,
        pt: `Cota mensal atingida (${MAX_VIDEOS_PER_MONTH} vídeos/mês). Avance para o próximo mês!`,
        ru: `Месячный лимит исчерпан (${MAX_VIDEOS_PER_MONTH} видео/мес). Перейди к следующему месяцу!`,
        de: `Monatslimit erreicht (${MAX_VIDEOS_PER_MONTH} Videos/Monat). Weiter zum nächsten Monat!`
      }));
      return;
    }
    if (state.ap <= 0) {
      notify(pickLang(lang, {
        fr: "Plus d'AP disponible aujourd'hui.",
        en: "No AP left today.",
        es: "Sin AP disponible hoy.",
        pt: "Sem AP disponível hoje.",
        ru: "Сегодня больше нет AP.",
        de: "Heute keine AP mehr verfügbar."
      }));
      return;
    }
    if (state.stats.energy < v.energyCost) {
      notify(pickLang(lang, {
        fr: `Énergie insuffisante (${v.energyCost} requis).`,
        en: `Not enough energy (${v.energyCost} required).`,
        es: `Energía insuficiente (${v.energyCost} requerida).`,
        pt: `Energia insuficiente (${v.energyCost} necessária).`,
        ru: `Недостаточно энергии (нужно ${v.energyCost}).`,
        de: `Zu wenig Energie (${v.energyCost} benötigt).`
      }));
      return;
    }
    const mult = 1 + Math.min(1.6, state.fans / 60000) + state.stats.rep * 0.005;
    const subsGain = Math.round(rand(v.baseSubs[0], v.baseSubs[1]) * mult);
    const fansGain = Math.round(rand(v.baseFans[0], v.baseFans[1]) * mult);
    const cashGain = Math.round(rand(v.baseCash[0], v.baseCash[1]) * mult);

    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
        mediaQuota: { ...curQuota, videos: curQuota.videos + 1 },
        ytSubs: state.ytSubs + subsGain,
        fans: state.fans + fansGain,
        money: Math.round((state.money + cashGain) * 100) / 100,
        totalEarned: state.totalEarned + cashGain,
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - v.energyCost),
          rep: clamp(state.stats.rep + v.repGain)
        }
      },
      `${v.icon} ${pickLang(lang, { fr: "Vidéo YouTube", en: "YouTube video", es: "Vídeo YouTube", pt: "Vídeo YouTube", ru: "Видео YouTube", de: "YouTube-Video" })} « ${v.label} » (+${subsGain} YT, +${fansGain} fans, +${formatMoney(cashGain, lang)}) — ${videosLeft - 1}/${MAX_VIDEOS_PER_MONTH}`
    );
    notify(`${v.icon} ${v.label}: +${subsGain.toLocaleString(numLoc)} YT!`);
  };

  const launchTwitchLive = () => {
    if (streamsLeft <= 0) {
      notify(pickLang(lang, {
        fr: `Quota mensuel atteint (${MAX_STREAMS_PER_MONTH} lives/mois). Passe au mois suivant !`,
        en: `Monthly quota reached (${MAX_STREAMS_PER_MONTH} streams/month). Advance to next month!`,
        es: `Cuota mensual alcanzada (${MAX_STREAMS_PER_MONTH} directos/mes). ¡Pasa al mes siguiente!`,
        pt: `Cota mensal atingida (${MAX_STREAMS_PER_MONTH} lives/mês). Avance para o próximo mês!`,
        ru: `Месячный лимит исчерпан (${MAX_STREAMS_PER_MONTH} стримов/мес). Перейди к следующему месяцу!`,
        de: `Monatslimit erreicht (${MAX_STREAMS_PER_MONTH} Streams/Monat). Weiter zum nächsten Monat!`
      }));
      return;
    }
    if (state.ap <= 0) {
      notify(pickLang(lang, {
        fr: "Plus d'AP disponible aujourd'hui.",
        en: "No AP left today.",
        es: "Sin AP disponible hoy.",
        pt: "Sem AP disponível hoje.",
        ru: "Сегодня больше нет AP.",
        de: "Heute keine AP mehr verfügbar."
      }));
      return;
    }
    if (state.stats.energy < 12) {
      notify(pickLang(lang, {
        fr: "Énergie insuffisante (12 requis).",
        en: "Not enough energy (12 required).",
        es: "Energía insuficiente (12 requerida).",
        pt: "Energia insuficiente (12 necessária).",
        ru: "Недостаточно энергии (нужно 12).",
        de: "Zu wenig Energie (12 benötigt)."
      }));
      return;
    }
    const mult = 1 + Math.min(1.5, state.fans / 65000) + state.stats.rep * 0.004;
    const twitchGain = Math.max(1, Math.round(rand(2, 6) * mult));
    const fansGain = Math.round(rand(35, 95) * mult);
    const cashGain = Math.round(rand(10, 28) * mult + twitchGain * 2.5);
    const repGain = 1;

    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
        mediaQuota: { ...curQuota, streams: curQuota.streams + 1 },
        twitchSubs: state.twitchSubs + twitchGain,
        fans: state.fans + fansGain,
        money: Math.round((state.money + cashGain) * 100) / 100,
        totalEarned: state.totalEarned + cashGain,
        dailyQ: { ...state.dailyQ, stream: Math.max(0, state.dailyQ.stream - 1) },
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - 12),
          rep: clamp(state.stats.rep + repGain)
        }
      },
      `🟣 Twitch Live (+${twitchGain} subs, +${fansGain} fans, +${formatMoney(cashGain, lang)}, +${repGain} Rep) — ${streamsLeft - 1}/${MAX_STREAMS_PER_MONTH}`
    );
    notify(`🟣 Twitch Live: +${twitchGain} subs!`);
  };

  const signSponsor = (sp: SponsorDef) => {
    if (state.completedSponsors.includes(sp.id)) return;
    if (!checkSponsorUnlocked(state, sp)) {
      notify(pickLang(lang, {
        fr: `Conditions non remplies pour ${sp.name}.`,
        en: `Requirements not met for ${sp.name}.`,
        es: `Requisitos no cumplidos para ${sp.name}.`,
        pt: `Requisitos não atendidos para ${sp.name}.`,
        ru: `Условия для ${sp.name} не выполнены.`,
        de: `Anforderungen für ${sp.name} nicht erfüllt.`
      }));
      return;
    }

    onUpdate(
      {
        ...state,
        completedSponsors: [...state.completedSponsors, sp.id],
        money: Math.round((state.money + sp.cash) * 100) / 100,
        totalEarned: state.totalEarned + sp.cash,
        fans: state.fans + sp.fansGain,
        stats: {
          ...state.stats,
          rep: clamp(state.stats.rep + 2)
        }
      },
      `🤝 ${pickLang(lang, { fr: "Sponsor signé", en: "Sponsor signed", es: "Patrocinador firmado", pt: "Patrocinador assinado", ru: "Спонсор подписан", de: "Sponsor unterzeichnet" })}: ${sp.name} (+${formatMoney(sp.cash, lang)}, +${sp.fansGain} fans)`
    );
    notify(`🤝 ${sp.name} ✓`);
  };

  const runCollab = (st: StreamerDef) => {
    const numLoc = getIntlLocale(lang);
    const check = getStreamerChecklist(state, st, lang);
    if (!check.unlocked) {
      notify(pickLang(lang, {
        fr: `Prérequis incomplets pour collaborer avec ${st.name}.`,
        en: `Incomplete requirements to collab with ${st.name}.`,
        es: `Requisitos incompletos para colaborar con ${st.name}.`,
        pt: `Requisitos incompletos para collab com ${st.name}.`,
        ru: `Условия для коллаба с ${st.name} не выполнены.`,
        de: `Voraussetzungen für Collab mit ${st.name} fehlen.`
      }));
      return;
    }
    if (state.ap < 1) {
      notify(pickLang(lang, {
        fr: "AP insuffisant (-1 AP requis pour une collab).",
        en: "Not enough AP (-1 AP required for a collab).",
        es: "AP insuficiente (-1 AP requerido).",
        pt: "AP insuficiente (-1 AP necessário).",
        ru: "Недостаточно AP (нужен -1 AP).",
        de: "Zu wenig AP (-1 AP benötigt)."
      }));
      return;
    }
    if (state.stats.energy < 12) {
      notify(pickLang(lang, {
        fr: "Énergie insuffisante (-12 ⚡ requis pour une collab).",
        en: "Not enough energy (-12 ⚡ required for a collab).",
        es: "Energía insuficiente (-12 ⚡ requerida).",
        pt: "Energia insuficiente (-12 ⚡ necessária).",
        ru: "Недостаточно энергии (нужно -12 ⚡).",
        de: "Zu wenig Energie (-12 ⚡ benötigt)."
      }));
      return;
    }
    const alreadyDone = doneCollabs.includes(st.id);
    if (alreadyDone) {
      notify(pickLang(lang, {
        fr: `Collab déjà réalisée avec ${st.name} (non spammable).`,
        en: `Collab already completed with ${st.name}.`,
        es: `Collab ya realizada con ${st.name}.`,
        pt: `Collab já realizada com ${st.name}.`,
        ru: `Коллаб с ${st.name} уже выполнен.`,
        de: `Collab mit ${st.name} bereits abgeschlossen.`
      }));
      return;
    }
    const cashGain = st.cash;
    const fansGain = st.fansGain;
    const ytGain = Math.round(fansGain * 0.14);
    const twitchGain = Math.max(3, Math.round(fansGain * 0.006));

    const nextDoneCollabs = [...doneCollabs, st.id];

    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
        doneCollabs: nextDoneCollabs,
        money: Math.round((state.money + cashGain) * 100) / 100,
        totalEarned: state.totalEarned + cashGain,
        fans: state.fans + fansGain,
        ytSubs: state.ytSubs + ytGain,
        twitchSubs: state.twitchSubs + twitchGain,
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - 12),
          rep: clamp(state.stats.rep + 3)
        }
      },
      `🔥 Collab ${st.name} (${st.region}) (+${formatMoney(cashGain, lang)}, +${fansGain.toLocaleString(numLoc)} fans, -1 AP)`
    );
    notify(`🔥 Collab ${st.name}!`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0, maxWidth: "100%" }}>
      {/* KPIs */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <div>
            <h2>{tr(lang, "YouTube & Twitch Studio")}</h2>
            <div className="muted">{pickLang(lang, { fr: "Développe ta communauté, signe les 5 sponsors CS et débloque les collabs majeures", en: "Grow your community, sign all 5 CS sponsors and unlock major collabs", es: "Haz crecer tu comunidad, firma los 5 patrocinios CS y desbloquea collabs", pt: "Cresce a tua comunidade, assina os 5 patrocinadores CS e desbloqueia collabs", ru: "Развивай аудиторию, подпиши 5 спонсоров CS и открой коллабы", de: "Vergrößere deine Community, unterschreibe bei allen 5 CS-Sponsoren und schalte Top-Collabs frei" })}</div>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={state.merchMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}` || (state.fans < 5000 && !state.ownTeam?.org)}
              onClick={() => {
                const res = dropTeamMerchBatch(state, lang);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              {(state.fans < 5000 && !state.ownTeam?.org) ? "🔒" : "👕"} Drop Merch (5k+ fans)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${state.vipFanClub ? "btn-primary" : ""}`}
              disabled={Boolean(state.vipFanClub) || state.fans < 10000}
              onClick={() => {
                const res = activateVipFanClub(state, lang);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              {state.vipFanClub ? pickLang(lang, { fr: "🌟 Fan Club VIP Actif", en: "🌟 VIP Fan Club Active", es: "🌟 Club VIP Activo", pt: "🌟 Clube VIP Ativo", ru: "🌟 VIP-клуб активен", de: "🌟 VIP-Fanclub aktiv" }) : `${state.fans < 10000 ? "🔒" : "🌟"} ${pickLang(lang, { fr: "Ouvrir Fan Club VIP (10k+ fans)", en: "Open VIP Fan Club (10k+ fans)", es: "Abrir Club VIP (10k+)", pt: "Abrir Clube VIP (10k+)", ru: "VIP-клуб (10k+)", de: "VIP-Fanclub (10k+)" })}`}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={state.charityYear === state.year || state.ap < 1 || !canRunCharityShowmatch(state, lang).ok}
              title={!canRunCharityShowmatch(state, lang).ok ? canRunCharityShowmatch(state, lang).reason : undefined}
              onClick={() => {
                const res = runCharityShowmatch(state, lang);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              {!canRunCharityShowmatch(state, lang).ok ? "🔒" : "💖"} {pickLang(lang, { fr: "Showmatch Caritatif (1×/an)", en: "Charity Showmatch (1×/yr)", es: "Showmatch Benéfico (1×/año)", pt: "Showmatch Beneficente (1×/ano)", ru: "Благотворит. шоу-матч", de: "Charity-Showmatch (1×/J)" })}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={state.twitchPartnerMonthKey === `${state.year}-${String(state.month + 1).padStart(2, "0")}` || state.twitchSubs < 500}
              onClick={() => {
                const res = claimTwitchPartnerPayout(state, lang);
                if (!res.ok) { notify(res.msg); return; }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              {state.twitchSubs < 500 ? "🔒" : "🟣"} {pickLang(lang, { fr: "Partenaire Twitch (500+ subs)", en: "Twitch Partner (500+ subs)", es: "Partner Twitch (500+)", pt: "Parceiro Twitch (500+)", ru: "Партнёр Twitch (500+)", de: "Twitch-Partner (500+)" })}
            </button>
          </div>
          <button
            className="btn btn-sm"
            style={{
              background: "rgba(167, 139, 250, 0.2)",
              borderColor: "#a78bfa",
              color: "#ede9fe"
            }}
            disabled={streamsLeft <= 0 || state.ap <= 0 || state.stats.energy < 12}
            onClick={launchTwitchLive}
          >
            {streamsLeft <= 0
              ? `⏳ ${pickLang(lang, { fr: "Quota lives", en: "Stream quota", es: "Cuota streams", pt: "Cota lives", ru: "Лимит стримов", de: "Stream-Limit" })} (0/${MAX_STREAMS_PER_MONTH})`
              : `🟣 ${pickLang(lang, { fr: "Lancer un Live Twitch", en: "Start Twitch Stream", es: "Iniciar Directo Twitch", pt: "Iniciar Live Twitch", ru: "Запустить стрим Twitch", de: "Twitch-Stream starten" })} (${streamsLeft}/${MAX_STREAMS_PER_MONTH})`}
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            <div className="muted">{pickLang(lang, { fr: "Fans totaux", en: "Total Fans", es: "Fans totales", pt: "Fãs totais", ru: "Всего фанатов", de: "Fans gesamt" })}</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "var(--mono)" }}>
              {state.fans.toLocaleString(getIntlLocale(lang))}
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--red)" }}>
            <div className="muted">{pickLang(lang, { fr: "Abonnés YT", en: "YT Subscribers", es: "Subs YT", pt: "Inscritos YT", ru: "Подписчики YT", de: "YT-Abos" })}</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "var(--mono)" }}>
              {state.ytSubs.toLocaleString(getIntlLocale(lang))}
            </div>
          </div>
          <div className="schedule-box ev" style={{ marginBottom: 0 }}>
            <div className="muted">{pickLang(lang, { fr: "Subs Twitch", en: "Twitch Subs", es: "Subs Twitch", pt: "Subs Twitch", ru: "Подп. Twitch", de: "Twitch-Abos" })}</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "var(--mono)" }}>
              {state.twitchSubs.toLocaleString(getIntlLocale(lang))}
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--green)" }}>
            <div className="muted">{pickLang(lang, { fr: "Revenu mensuel estimé", en: "Est. Monthly Income", es: "Ingreso mensual est.", pt: "Renda mensal est.", ru: "Ожидаемый доход/мес", de: "Gesch. Monatseinkommen" })}</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "var(--mono)", color: "var(--green)" }}>
              {formatMoney(monthlyTwitchRevenue, lang)}
            </div>
          </div>
        </div>
      </div>

      {/* Watch Party Major / S-Tier */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: 14 }}>📺 Watch Party — {watchPartyEventName} (1×/{pickLang(lang, { fr: "mois", en: "mo", es: "mes", pt: "mês", ru: "мес", de: "M" })} • -1 AP)</h3>
            <div className="muted" style={{ fontSize: 11.5 }}>
              {isMajorWatchParty
                ? pickLang(lang, {
                    fr: `Événement du mois actif (${watchPartyEventName}) : boost subs YT/Twitch, fans & revenus pub.`,
                    en: `Active monthly event (${watchPartyEventName}): boosts YT/Twitch subs, fans & ad revenue.`,
                    es: `Evento activo (${watchPartyEventName}): sube subs YT/Twitch, fans e ingresos.`,
                    pt: `Evento ativo (${watchPartyEventName}): aumenta inscritos YT/Twitch, fãs e receita.`,
                    ru: `Активный турнир (${watchPartyEventName}): бонус подп. YT/Twitch, фанов и дохода.`,
                    de: `Aktives Event (${watchPartyEventName}): Boost für YT/Twitch-Abos, Fans & Werbung.`
                  })
                : pickLang(lang, {
                    fr: "Aucun Major / S-Tier ce mois — Watch Party Match de la Semaine (subs YT/Twitch, fans & pub).",
                    en: "No Major / S-Tier this month — Match of the Week Watch Party (YT/Twitch subs, fans & ads).",
                    es: "Sin Major / S-Tier este mes — Watch Party del Partido de la Semana (subs, fans y ads).",
                    pt: "Sem Major / S-Tier este mês — Watch Party do Jogo da Semana (inscritos, fãs e anúncios).",
                    ru: "Нет Мейджора / S-Tier — Watch Party матча недели (подп. YT/Twitch, фаны и реклама).",
                    de: "Kein Major / S-Tier diesen Monat — Match-der-Woche Watch Party (Abos, Fans & Werbung)."
                  })}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={state.watchPartyMonthKey === monthKey || state.ap < 1 || !canHostWatchParty(state, lang).ok}
            title={!canHostWatchParty(state, lang).ok ? tr(lang, canHostWatchParty(state, lang).reason) : undefined}
            onClick={() => {
              const res = hostMajorWatchParty(state, undefined, lang);
              if (!res.ok) { notify(res.msg); return; }
              onUpdate(res.next, res.msg);
              notify(res.msg);
            }}
          >
            {state.watchPartyMonthKey === monthKey
              ? pickLang(lang, { fr: "✓ Faite ce mois", en: "✓ Done this month", es: "✓ Hecha este mes", pt: "✓ Feita este mês", ru: "✓ Проведено", de: "✓ Diesen Monat erledigt" })
              : !canHostWatchParty(state, lang).ok
                ? pickLang(lang, { fr: "🔒 Pro / 200 abos / 1.5k fans", en: "🔒 Pro / 200 subs / 1.5k fans", es: "🔒 Pro / 200 subs / 1.5k fans", pt: "🔒 Pro / 200 insc. / 1.5k fãs", ru: "🔒 Про / 200 подп. / 1.5k фан.", de: "🔒 Pro / 200 Abos / 1.5k Fans" })
                : pickLang(lang, { fr: "📺 Lancer (-1 AP)", en: "📺 Host (-1 AP)", es: "📺 Lanzar (-1 AP)", pt: "📺 Iniciar (-1 AP)", ru: "📺 Запустить (-1 AP)", de: "📺 Starten (-1 AP)" })}
          </button>
        </div>
      </div>

      {/* Publier une vidéo YouTube */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <h3>{pickLang(lang, { fr: "Publier une vidéo YouTube", en: "Publish YouTube Video", es: "Publicar video YouTube", pt: "Publicar vídeo YouTube", ru: "Опубликовать видео YouTube", de: "YouTube-Video veröffentlichen" })}</h3>
          <span className={`tag ${videosLeft > 0 ? "" : "tag-ko"}`}>
            Quota: {videosLeft}/{MAX_VIDEOS_PER_MONTH} • 1 AP
          </span>
        </div>

        <div className="grid-auto">
          {VIDEO_TYPES.map((v) => {
            const disabled = videosLeft <= 0 || state.ap <= 0 || state.stats.energy < v.energyCost;
            return (
              <div key={v.id} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--red)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <strong>{v.icon} {tr(lang, v.label)}</strong>
                  <span className="tag">-{v.energyCost} ⚡</span>
                </div>
                <div className="muted" style={{ marginBottom: 8 }}>{tr(lang, v.desc)}</div>
                <button
                  className="btn btn-primary btn-sm"
                  disabled={disabled}
                  onClick={() => publishVideo(v)}
                >
                  {videosLeft <= 0 ? pickLang(lang, { fr: "⏳ Quota atteint", en: "⏳ Quota reached", es: "⏳ Cupo lleno", pt: "⏳ Cota cheia", ru: "⏳ Лимит", de: "⏳ Limit erreicht" }) : pickLang(lang, { fr: "Publier (-1 AP)", en: "Publish (-1 AP)", es: "Publicar (-1 AP)", pt: "Publicar (-1 AP)", ru: "Выпустить (-1 AP)", de: "Posten (-1 AP)" })}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5 CS Sponsors */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h3>{pickLang(lang, { fr: "Sponsors CS2 (Prérequis obligatoire collabs)", en: "CS2 Sponsors (Required for collabs)", es: "Patrocinadores CS2 (Requisito collabs)", pt: "Patrocinadores CS2 (Requisito collabs)", ru: "Спонсоры CS2 (нужны для коллабов)", de: "CS2-Sponsoren (Pflicht für Collabs)" })}</h3>
            <div className="muted">{pickLang(lang, { fr: "Valide les 5 sponsors pour débloquer les collaborations streamers", en: "Sign all 5 sponsors to unlock streamer collaborations", es: "Firma los 5 patrocinadores para desbloquear collabs", pt: "Assine os 5 patrocinadores para liberar collabs", ru: "Подпишите 5 спонсоров для коллабов", de: "Schließe alle 5 Sponsoren für Collabs ab" })}</div>
          </div>
          <span className={`tag ${allSponsorsDone ? "tag-ok" : "tag-gold"}`}>
            {completedSponsorCount}/{CS_SPONSORS.length}
          </span>
        </div>

        <div className="grid-auto">
          {CS_SPONSORS.map((sp) => {
            const signed = state.completedSponsors.includes(sp.id);
            const repOk = state.stats.rep >= sp.minRep;
            const fansOk = state.fans >= sp.minFans;
            const canSign = !signed && repOk && fansOk;

            return (
              <div
                key={sp.id}
                className="schedule-box"
                style={{
                  marginBottom: 0,
                  borderLeftColor: signed ? "var(--green)" : canSign ? "var(--accent)" : "var(--border)"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 4 }}>
                  <strong>{sp.name}</strong>
                  {signed ? (
                    <span className="tag tag-ok">✅ {pickLang(lang, { fr: "Validé", en: "Signed", es: "Firmado", pt: "Assinado", ru: "Подписан", de: "Aktiv" })}</span>
                  ) : canSign ? (
                    <span className="tag tag-gold">{pickLang(lang, { fr: "Disponible", en: "Available", es: "Disponible", pt: "Disponível", ru: "Доступно", de: "Verfügbar" })}</span>
                  ) : (
                    <span className="tag tag-ko">{pickLang(lang, { fr: "Verrouillé", en: "Locked", es: "Bloqueado", pt: "Bloqueado", ru: "Закрыто", de: "Gesperrt" })}</span>
                  )}
                </div>
                <div className="muted" style={{ marginBottom: 6 }}>{tr(lang, sp.desc)}</div>
                <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 2, marginBottom: 8 }}>
                  <span style={{ color: repOk ? "#86efac" : "#fca5a5" }}>
                    {repOk ? "✅" : "❌"} Rep {sp.minRep}+ ({state.stats.rep})
                  </span>
                  <span style={{ color: fansOk ? "#86efac" : "#fca5a5" }}>
                    {fansOk ? "✅" : "❌"} {sp.minFans.toLocaleString(getIntlLocale(lang))} Fans ({state.fans.toLocaleString(getIntlLocale(lang))})
                  </span>
                  <span className="muted">
                    Bonus: +{formatMoney(sp.cash, lang)} • +{sp.fansGain.toLocaleString(getIntlLocale(lang))} fans
                  </span>
                </div>
                <button
                  className={`btn ${canSign ? "btn-primary" : ""} btn-sm`}
                  disabled={signed || !canSign}
                  onClick={() => signSponsor(sp)}
                >
                  {signed ? pickLang(lang, { fr: "✅ Sponsor signé", en: "✅ Sponsor signed", es: "✅ Firmado", pt: "✅ Assinado", ru: "✅ Подписан", de: "✅ Signiert" }) : canSign ? pickLang(lang, { fr: "Signer le sponsor", en: "Sign sponsor", es: "Firmar patrocinador", pt: "Assinar patrocinador", ru: "Подписать спонсора", de: "Sponsor signieren" }) : pickLang(lang, { fr: "Prérequis manquants", en: "Requirements unmet", es: "Faltan requisitos", pt: "Requisitos pendentes", ru: "Нет требований", de: "Voraussetzungen fehlen" })}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6 Streamer Collabs */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h3>{pickLang(lang, { fr: "Collabs Streamers", en: "Streamer Collabs", es: "Collabs Streamers", pt: "Collabs Streamers", ru: "Коллабы со стримерами", de: "Streamer-Collabs" })}</h3>
            <div className="muted">{pickLang(lang, { fr: "Complète toute la checklist pour lancer une collaboration", en: "Complete every requirement to run a collaboration", es: "Completa la lista para colaborar", pt: "Complete os requisitos para colaborar", ru: "Выполните список для коллаба", de: "Erfülle alle Anforderungen für Collabs" })}</div>
          </div>
          <span className={`tag ${allSponsorsDone ? "tag-ok" : "tag-ko"}`}>
            {allSponsorsDone ? "✅ Sponsors 5/5 OK" : `🔒 Sponsors ${completedSponsorCount}/5`}
          </span>
        </div>

        <div className="grid-2">
          {STREAMERS.map((st) => {
            const { items, unlocked } = getStreamerChecklist(state, st, lang);
            const completed = doneCollabs.includes(st.id);

            return (
              <div
                key={st.id}
                className="schedule-box ev"
                style={{
                  marginBottom: 0,
                  borderLeftColor: unlocked ? "var(--green)" : "#a78bfa",
                  borderColor: unlocked ? "rgba(56, 193, 114, 0.5)" : undefined
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <div>
                    <strong>{st.name}</strong> <span className="tag" style={{ marginLeft: 4 }}>{st.region}</span>
                  </div>
                  {completed ? (
                    <span className="tag tag-ok">{pickLang(lang, { fr: "✅ Collab faite", en: "✅ Collab done", es: "✅ Collab hecha", pt: "✅ Collab feita", ru: "✅ Коллаб выполнен", de: "✅ Collab erledigt" })}</span>
                  ) : unlocked ? (
                    <span className="tag tag-ok">{tr(lang, "Débloqué")}</span>
                  ) : (
                    <span className="tag tag-ko">{tr(lang, "🔒 Verrouillé")}</span>
                  )}
                </div>
                <div className="muted" style={{ marginBottom: 8 }}>{tr(lang, st.desc)}</div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: "4px 8px",
                    marginBottom: 10,
                    fontSize: 11.5
                  }}
                >
                  {items.map((item) => (
                    <div
                      key={item.label}
                      style={{ color: item.ok ? "#86efac" : "#fca5a5" }}
                    >
                      {item.ok ? "✅" : "❌"} {tr(lang, item.label)}
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {pickLang(lang, { fr: "Récompense :", en: "Reward:", es: "Recompensa:", pt: "Recompensa:", ru: "Награда:", de: "Belohnung:" })} +{formatMoney(st.cash, lang)} • +{st.fansGain.toLocaleString(getIntlLocale(lang))} fans
                  </span>
                  <button
                    className={`btn ${unlocked ? "btn-primary" : ""} btn-sm`}
                    disabled={!unlocked}
                    onClick={() => runCollab(st)}
                  >
                    {!unlocked
                      ? tr(lang, "🔒 Prérequis incomplets")
                      : completed
                      ? pickLang(lang, { fr: "🔁 Refaire une collab", en: "🔁 Repeat collab", es: "🔁 Repetir collab", pt: "🔁 Repetir collab", ru: "🔁 Повторить коллаб", de: "🔁 Collab wiederholen" })
                      : pickLang(lang, { fr: `🚀 Collab avec ${st.name}`, en: `🚀 Collab with ${st.name}`, es: `🚀 Collab con ${st.name}`, pt: `🚀 Collab com ${st.name}`, ru: `🚀 Коллаб с ${st.name}`, de: `🚀 Collab mit ${st.name}` })}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Contrat Exclusif Streaming */}
      <div className="card" style={{ marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>📺 {pickLang(lang, { fr: "Contrat Stream Exclusif (6 mois)", en: "Exclusive Stream Deal (6 months)", es: "Contrato Stream Exclusivo (6m)", pt: "Contrato Stream Exclusivo (6m)", ru: "Эксклюзивный стрим-контракт (6м)", de: "Exklusiv-Stream-Deal (6M)" })}</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Revenu mensuel garanti contre -1 AP/mois dédié au stream.", en: "Guaranteed monthly pay in exchange for -1 AP/mo.", es: "Ingreso mensual garantizado por -1 AP/mes.", pt: "Renda mensal garantida por -1 AP/mês.", ru: "Гарантированный доход за -1 AP/мес.", de: "Garantiertes Einkommen für -1 AP/Monat." })}
            </div>
          </div>
          {state.exclusiveStreamDeal ? (
            <span className="tag tag-gold">
              ✓ {state.exclusiveStreamDeal.platform} ({formatMoney(state.exclusiveStreamDeal.monthlyCash, lang)}/m • {state.exclusiveStreamDeal.monthsLeft}m)
            </span>
          ) : (
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn btn-sm"
                disabled={state.twitchSubs < 1500 && state.fans < 6000}
                onClick={() => {
                  const res = signExclusiveStreamDeal(state, "Twitch", lang);
                  if (!res.ok) { notify(res.reason ?? pickLang(lang, { fr: "Impossible", en: "Unavailable", es: "No disponible", pt: "Indisponível", ru: "Недоступно", de: "Nicht möglich" })); return; }
                  onUpdate(res.next, pickLang(lang, {
                    fr: "📺 Contrat exclusif Twitch signé (1 400 $/mois, 6 mois) !",
                    en: "📺 Exclusive Twitch deal signed ($1,400/mo, 6 mo)!",
                    es: "📺 ¡Acuerdo exclusivo Twitch firmado ($1,400/mes, 6 meses)!",
                    pt: "📺 Acordo exclusivo Twitch assinado ($1,400/mês, 6 meses)!",
                    ru: "📺 Эксклюзив Twitch подписан ($1,400/мес, 6 мес.)!",
                    de: "📺 Exklusiv-Deal mit Twitch unterzeichnet ($1,400/Mon., 6 Mon.)!"
                  }));
                }}
              >
                {(state.twitchSubs < 1500 && state.fans < 6000) ? "🔒 " : ""}Twitch ({formatMoney(1400, lang)}{pickLang(lang, { fr: "/m", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." })})
              </button>
              <button
                className={`btn btn-sm ${(state.twitchSubs >= 3000 || state.fans >= 12000) ? "btn-primary" : ""}`}
                disabled={state.twitchSubs < 3000 && state.fans < 12000}
                onClick={() => {
                  const res = signExclusiveStreamDeal(state, "Kick", lang);
                  if (!res.ok) { notify(res.reason ?? pickLang(lang, { fr: "Impossible", en: "Unavailable", es: "No disponible", pt: "Indisponível", ru: "Недоступно", de: "Nicht möglich" })); return; }
                  onUpdate(res.next, pickLang(lang, {
                    fr: "📺 Contrat exclusif Kick signé (2 200 $/mois, 6 mois) !",
                    en: "📺 Exclusive Kick deal signed ($2,200/mo, 6 mo)!",
                    es: "📺 ¡Acuerdo exclusivo Kick firmado ($2,200/mes, 6 meses)!",
                    pt: "📺 Acordo exclusivo Kick assinado ($2,200/mês, 6 meses)!",
                    ru: "📺 Эксклюзив Kick подписан ($2,200/мес, 6 мес.)!",
                    de: "📺 Exklusiv-Deal mit Kick unterzeichnet ($2,200/Mon., 6 Mon.)!"
                  }));
                }}
              >
                {(state.twitchSubs < 3000 && state.fans < 12000) ? "🔒 " : ""}Kick ({formatMoney(2200, lang)}{pickLang(lang, { fr: "/m", en: "/mo", es: "/mes", pt: "/mês", ru: "/мес", de: "/Mon." })})
              </button>
            </div>
          )}
        </div>
      </div>

      <SponsorNegotiationCard state={state} lang={lang} onUpdate={onUpdate} notify={notify} />
    </div>
  );
}
