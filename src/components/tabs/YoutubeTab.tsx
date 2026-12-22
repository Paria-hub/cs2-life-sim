import { useState } from "react";
import { CS_SPONSORS, STREAMERS } from "../../data/gameData";
import { clamp, formatMoney, rand } from "../../engine/utils";
import type { PlayerState, SponsorDef, StreamerDef } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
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

const VIDEO_TYPES: ReadonlyArray<VideoType> = [
  {
    id: "highlights",
    label: "Highlights",
    icon: "🎬",
    energyCost: 10,
    baseSubs: [80, 220],
    baseFans: [120, 340],
    baseCash: [18, 48],
    repGain: 1,
    desc: "Montage fragmovie & clutches Faceit."
  },
  {
    id: "demo_analysis",
    label: "Démo Analyse",
    icon: "🧠",
    energyCost: 12,
    baseSubs: [120, 300],
    baseFans: [160, 420],
    baseCash: [25, 60],
    repGain: 2,
    desc: "Décryptage tactique de rounds pros."
  },
  {
    id: "case_opening",
    label: "Opening Caisses",
    icon: "📦",
    energyCost: 8,
    baseSubs: [150, 420],
    baseFans: [260, 720],
    baseCash: [35, 95],
    repGain: 1,
    desc: "Gros buzz viral & réactions chat."
  },
  {
    id: "vlog_lan",
    label: "Vlog LAN",
    icon: "🎥",
    energyCost: 14,
    baseSubs: [180, 480],
    baseFans: [320, 820],
    baseCash: [45, 110],
    repGain: 2,
    desc: "Coulisses d'un événement CS2."
  }
];

function checkSponsorUnlocked(state: PlayerState, sp: SponsorDef): boolean {
  return state.stats.rep >= sp.minRep && state.fans >= sp.minFans;
}

function getStreamerChecklist(state: PlayerState, st: StreamerDef) {
  const sponsorsDone = CS_SPONSORS.every((s) => state.completedSponsors.includes(s.id));
  const tierOk =
    st.maxTier === null || (state.contract !== null && state.contract.tier <= st.maxTier);

  const items = [
    { label: `5/5 Sponsors CS`, ok: sponsorsDone },
    { label: `Rép ${st.rep}+ (${state.stats.rep})`, ok: state.stats.rep >= st.rep },
    { label: `${st.fans.toLocaleString("fr-FR")} Fans`, ok: state.fans >= st.fans },
    { label: `${st.ytSubs.toLocaleString("fr-FR")} YT Subs`, ok: state.ytSubs >= st.ytSubs },
    { label: `${st.twitchSubs.toLocaleString("fr-FR")} Twitch Subs`, ok: state.twitchSubs >= st.twitchSubs },
    { label: `Elo ${st.elo}+ (${state.elo})`, ok: state.elo >= st.elo },
    { label: `LAN ${st.lans}+ (${state.lansPlayed})`, ok: state.lansPlayed >= st.lans },
    {
      label:
        st.maxTier === null
          ? "Contrat pro : Libre"
          : `Contrat Tier ≤ ${st.maxTier}`,
      ok: tierOk
    }
  ];

  return {
    items,
    unlocked: items.every((it) => it.ok)
  };
}

export function YoutubeTab({ state, onUpdate, notify }: Props) {
  const [doneCollabs, setDoneCollabs] = useState<string[]>([]);

  const monthlyTwitchRevenue = Math.round(state.twitchSubs * 2.5);
  const completedSponsorCount = CS_SPONSORS.filter((s) =>
    state.completedSponsors.includes(s.id)
  ).length;
  const allSponsorsDone = completedSponsorCount === CS_SPONSORS.length;

  const publishVideo = (v: VideoType) => {
    if (state.ap <= 0) {
      notify("Plus d'AP disponible aujourd'hui.");
      return;
    }
    if (state.stats.energy < v.energyCost) {
      notify(`Énergie insuffisante (${v.energyCost} requis).`);
      return;
    }
    const mult = 1 + Math.min(2.5, state.fans / 40000) + state.stats.rep * 0.01;
    const subsGain = Math.round(rand(v.baseSubs[0], v.baseSubs[1]) * mult);
    const fansGain = Math.round(rand(v.baseFans[0], v.baseFans[1]) * mult);
    const cashGain = Math.round(rand(v.baseCash[0], v.baseCash[1]) * mult);

    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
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
      `${v.icon} Vidéo YouTube « ${v.label} » (+${subsGain} YT, +${fansGain} fans, +${formatMoney(cashGain)})`
    );
    notify(`${v.icon} ${v.label} publiée : +${subsGain.toLocaleString("fr-FR")} abonnés YT !`);
  };

  const launchTwitchLive = () => {
    if (state.ap <= 0) {
      notify("Plus d'AP disponible aujourd'hui.");
      return;
    }
    if (state.stats.energy < 10) {
      notify("Énergie insuffisante (10 requis).");
      return;
    }
    const mult = 1 + Math.min(2.2, state.fans / 45000) + state.stats.rep * 0.008;
    const twitchGain = Math.max(1, Math.round(rand(4, 14) * mult));
    const fansGain = Math.round(rand(90, 260) * mult);
    const cashGain = Math.round(rand(15, 45) * mult + twitchGain * 2.5);
    const repGain = rand(1, 2);

    onUpdate(
      {
        ...state,
        ap: state.ap - 1,
        twitchSubs: state.twitchSubs + twitchGain,
        fans: state.fans + fansGain,
        money: Math.round((state.money + cashGain) * 100) / 100,
        totalEarned: state.totalEarned + cashGain,
        dailyQ: { ...state.dailyQ, stream: Math.max(0, state.dailyQ.stream - 1) },
        stats: {
          ...state.stats,
          energy: clamp(state.stats.energy - 10),
          rep: clamp(state.stats.rep + repGain)
        }
      },
      `🟣 Live Twitch (+${twitchGain} subs, +${fansGain} fans, +${formatMoney(cashGain)}, +${repGain} Rép)`
    );
    notify(`🟣 Live Twitch terminé : +${twitchGain} subs Twitch !`);
  };

  const signSponsor = (sp: SponsorDef) => {
    if (state.completedSponsors.includes(sp.id)) return;
    if (!checkSponsorUnlocked(state, sp)) {
      notify(`Conditions non remplies pour ${sp.name}.`);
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
      `🤝 Sponsor signé : ${sp.name} (+${formatMoney(sp.cash)}, +${sp.fansGain} fans)`
    );
    notify(`🤝 Sponsor ${sp.name} validé !`);
  };

  const runCollab = (st: StreamerDef) => {
    const check = getStreamerChecklist(state, st);
    if (!check.unlocked) {
      notify(`Prérequis incomplets pour collaborer avec ${st.name}.`);
      return;
    }
    const alreadyDone = doneCollabs.includes(st.id);
    const cashGain = alreadyDone ? Math.round(st.cash * 0.5) : st.cash;
    const fansGain = alreadyDone ? Math.round(st.fansGain * 0.45) : st.fansGain;
    const ytGain = Math.round(fansGain * 0.18);
    const twitchGain = Math.max(5, Math.round(fansGain * 0.008));

    if (!alreadyDone) {
      setDoneCollabs((prev) => [...prev, st.id]);
    }

    onUpdate(
      {
        ...state,
        money: Math.round((state.money + cashGain) * 100) / 100,
        totalEarned: state.totalEarned + cashGain,
        fans: state.fans + fansGain,
        ytSubs: state.ytSubs + ytGain,
        twitchSubs: state.twitchSubs + twitchGain,
        stats: {
          ...state.stats,
          rep: clamp(state.stats.rep + 3)
        }
      },
      `🔥 Collab avec ${st.name} (${st.region}) (+${formatMoney(cashGain)}, +${fansGain.toLocaleString("fr-FR")} fans)`
    );
    notify(`🔥 Collab énorme avec ${st.name} !`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* KPIs */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <div>
            <h2>YouTube &amp; Twitch Studio</h2>
            <div className="muted">Développe ta communauté, signe les 5 sponsors CS et débloque les collabs majeures</div>
          </div>
          <button
            className="btn btn-sm"
            style={{
              background: "rgba(167, 139, 250, 0.2)",
              borderColor: "#a78bfa",
              color: "#ede9fe"
            }}
            disabled={state.ap <= 0 || state.stats.energy < 10}
            onClick={launchTwitchLive}
          >
            🟣 Lancer un Live Twitch (-1 AP)
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
          <div className="schedule-box" style={{ marginBottom: 0 }}>
            <div className="muted">Fans totaux</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "var(--mono)" }}>
              {state.fans.toLocaleString("fr-FR")}
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--red)" }}>
            <div className="muted">Abonnés YT</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "var(--mono)" }}>
              {state.ytSubs.toLocaleString("fr-FR")}
            </div>
          </div>
          <div className="schedule-box ev" style={{ marginBottom: 0 }}>
            <div className="muted">Subs Twitch</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "var(--mono)" }}>
              {state.twitchSubs.toLocaleString("fr-FR")}
            </div>
          </div>
          <div className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--green)" }}>
            <div className="muted">Revenu mensuel estimé</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "var(--mono)", color: "var(--green)" }}>
              {formatMoney(monthlyTwitchRevenue)}
            </div>
          </div>
        </div>
      </div>

      {/* Publier une vidéo YouTube */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <h3>Publier une vidéo YouTube</h3>
          <span className="tag">Coût : 1 AP / vidéo</span>
        </div>

        <div className="grid-auto">
          {VIDEO_TYPES.map((v) => {
            const disabled = state.ap <= 0 || state.stats.energy < v.energyCost;
            return (
              <div key={v.id} className="schedule-box" style={{ marginBottom: 0, borderLeftColor: "var(--red)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <strong>{v.icon} {v.label}</strong>
                  <span className="tag">-{v.energyCost} Énergie</span>
                </div>
                <div className="muted" style={{ marginBottom: 8 }}>{v.desc}</div>
                <button
                  className="btn btn-primary btn-sm"
                  disabled={disabled}
                  onClick={() => publishVideo(v)}
                >
                  Publier (-1 AP)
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
            <h3>Sponsors CS2 (Prérequis obligatoire collabs)</h3>
            <div className="muted">Valide les 5 sponsors pour débloquer les collaborations streamers</div>
          </div>
          <span className={`tag ${allSponsorsDone ? "tag-ok" : "tag-gold"}`}>
            {completedSponsorCount}/{CS_SPONSORS.length} validés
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
                    <span className="tag tag-ok">✅ Validé</span>
                  ) : canSign ? (
                    <span className="tag tag-gold">Disponible</span>
                  ) : (
                    <span className="tag tag-ko">Verrouillé</span>
                  )}
                </div>
                <div className="muted" style={{ marginBottom: 6 }}>{sp.desc}</div>
                <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 2, marginBottom: 8 }}>
                  <span style={{ color: repOk ? "#86efac" : "#fca5a5" }}>
                    {repOk ? "✅" : "❌"} Rép {sp.minRep}+ (actuel : {state.stats.rep})
                  </span>
                  <span style={{ color: fansOk ? "#86efac" : "#fca5a5" }}>
                    {fansOk ? "✅" : "❌"} {sp.minFans.toLocaleString("fr-FR")} Fans (actuel : {state.fans.toLocaleString("fr-FR")})
                  </span>
                  <span className="muted">
                    Bonus : +{formatMoney(sp.cash)} • +{sp.fansGain.toLocaleString("fr-FR")} fans
                  </span>
                </div>
                <button
                  className={`btn ${canSign ? "btn-primary" : ""} btn-sm`}
                  disabled={signed || !canSign}
                  onClick={() => signSponsor(sp)}
                >
                  {signed ? "✅ Sponsor signé" : canSign ? "Signer le sponsor" : "Prérequis manquants"}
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
            <h3>Collabs Streamers</h3>
            <div className="muted">Complète toute la checklist pour lancer une collaboration</div>
          </div>
          <span className={`tag ${allSponsorsDone ? "tag-ok" : "tag-ko"}`}>
            {allSponsorsDone ? "✅ Sponsors 5/5 OK" : `🔒 Sponsors ${completedSponsorCount}/5`}
          </span>
        </div>

        <div className="grid-2">
          {STREAMERS.map((st) => {
            const { items, unlocked } = getStreamerChecklist(state, st);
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
                    <span className="tag tag-ok">✅ Collab faite</span>
                  ) : unlocked ? (
                    <span className="tag tag-ok">Débloqué</span>
                  ) : (
                    <span className="tag tag-ko">🔒 Verrouillé</span>
                  )}
                </div>
                <div className="muted" style={{ marginBottom: 8 }}>{st.desc}</div>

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
                      {item.ok ? "✅" : "❌"} {item.label}
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <span className="muted" style={{ fontSize: 12 }}>
                    Récompense : +{formatMoney(st.cash)} • +{st.fansGain.toLocaleString("fr-FR")} fans
                  </span>
                  <button
                    className={`btn ${unlocked ? "btn-primary" : ""} btn-sm`}
                    disabled={!unlocked}
                    onClick={() => runCollab(st)}
                  >
                    {!unlocked
                      ? "🔒 Prérequis incomplets"
                      : completed
                      ? "🔁 Refaire une collab"
                      : `🚀 Collab avec ${st.name}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
