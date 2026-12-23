import type { PlayerState } from "../types/game";

export type EventCheckStat = "aim" | "sense" | "mental" | "energy" | "rep";

export interface EventChoiceFx {
  elo?: number;
  money?: number;
  aim?: number;
  sense?: number;
  mental?: number;
  energy?: number;
  form?: number;
  rep?: number;
  ban?: boolean;
}

export interface EventOutcome {
  text: string;
  fx: EventChoiceFx;
}

export interface EventCheck {
  stat: EventCheckStat;
  base: number;
}

export interface EventChoice {
  title: string;
  hint: string;
  check: EventCheck | null;
  success: EventOutcome;
  fail?: EventOutcome;
}

export interface NarrativeEventDef {
  id: string;
  category: string;
  title: string;
  desc: string;
  minRep?: number;
  minElo?: number;
  requiresContract?: boolean;
  choices: EventChoice[];
}

export const NARRATIVE_EVENTS: NarrativeEventDef[] = [
  {
    id: "toxic_mate",
    category: "FACEIT",
    title: "Coéquipier ultra-toxique",
    desc: "Dès le round 2 sur Mirage, un joueur crie dans son micro et menace de throw parce qu'il a raté son duel mid.",
    choices: [
      {
        title: "Le mute et jouer ton jeu",
        hint: "Sûr • +Mental & +Elo léger",
        check: null,
        success: { text: "Tu restes zen et sauves la game.", fx: { mental: 5, elo: 22 } }
      },
      {
        title: "Le calmer et prendre le lead",
        hint: "Test Mental • Gros gain Elo",
        check: { stat: "mental", base: 52 },
        success: { text: "Il se calme, suit tes calls et vous gagnez 13-9 !", fx: { elo: 50, sense: 3, mental: 4 } },
        fail: { text: "Il t'insulte encore plus. Défaite dans le tilt.", fx: { elo: -32, mental: -8 } }
      },
      {
        title: "Lui répondre sur le même ton",
        hint: "Perte de mental & Elo",
        check: null,
        success: { text: "Vous passez la game à vous disputer.", fx: { mental: -12, elo: -38, rep: -3 } }
      }
    ]
  },
  {
    id: "mom_router",
    category: "VIE RÉELLE",
    title: "La Wi-Fi menace de couper !",
    desc: "Balle de match en overtime (14-14), mais tes parents t'appellent pour le dîner et menacent de couper la box.",
    choices: [
      {
        title: "Négocier '5 minutes promis !'",
        hint: "Test Mental • Sauve le match",
        check: { stat: "mental", base: 48 },
        success: { text: "Ils acceptent ! Tu clutches le round et cours à table.", fx: { elo: 40, mental: 4, energy: 6 } },
        fail: { text: "Box coupée en plein 1v1… cooldown Faceit.", fx: { elo: -42, mental: -10 } }
      },
      {
        title: "Déco proprement et descendre",
        hint: "+Énergie, -Elo léger",
        check: null,
        success: { text: "Bon repas en famille, zéro embrouille.", fx: { elo: -18, energy: 18, mental: 4 } }
      }
    ]
  },
  {
    id: "matchfix_dm",
    category: "SCANDALE",
    title: "DM suspect sur Discord",
    desc: "Un inconnu te propose 2 500 $ en crypto pour « lâcher discrètement » ton prochain match officiel.",
    choices: [
      {
        title: "Refuser et signaler à l'ESIC",
        hint: "Intégrité • +Mental & +Rep",
        check: null,
        success: { text: "Tu restes clean et gagnes le respect de la scène.", fx: { mental: 6, rep: 9 } }
      },
      {
        title: "Accepter le 322",
        hint: "TRÈS RISQUÉ • +2 500 $ ou BAN DÉFINITIF",
        check: { stat: "sense", base: 34 },
        success: { text: "Personne ne remarque… mais tu dors mal la nuit.", fx: { money: 2500, mental: -16, elo: -45, rep: -8 } },
        fail: { text: "Enquête ESIC : tu es banni à vie des tournois !", fx: { ban: true } }
      }
    ]
  },
  {
    id: "reddit_cheat",
    category: "REDDIT / X",
    title: "Accusé de cheat après un clip fou !",
    desc: "Ton 1v4 traversé de smoke fait le tour de Reddit. Certains pros crient au radar hack.",
    choices: [
      {
        title: "Poster ta POV complète + handcam",
        hint: "+Réputation & +Hype",
        check: null,
        success: { text: "Tout le monde applaudit ta transparence. Ton pseudo perce !", fx: { rep: 14, mental: 5 } }
      },
      {
        title: "Ignorer et laisser parler",
        hint: "Sûr • +Mental",
        check: null,
        success: { text: "Le drama retombe au bout de 48h.", fx: { mental: 6, rep: 3 } }
      }
    ]
  },
  {
    id: "patch_notes",
    category: "PATCH CS2",
    title: "Grosse mise à jour de Valve",
    desc: "Un nouveau patch ajuste le sub-tick et change la méta de certaines maps.",
    choices: [
      {
        title: "S'adapter immédiatement en PRAC",
        hint: "+Sense & +Aim",
        check: null,
        success: { text: "Tu prends une longueur d'avance sur la scène.", fx: { sense: 6, aim: 3, energy: -8 } }
      },
      {
        title: "Se plaindre sur X/Twitter",
        hint: "+Rep léger, -Mental",
        check: null,
        success: { text: "Ton tweet fait des likes mais tu ne progresses pas.", fx: { rep: 4, mental: -4, aim: -2 } }
      }
    ]
  },
  {
    id: "wrist_pain",
    category: "SANTÉ",
    title: "Douleur au poignet droit",
    desc: "Tes longues sessions de Deathmatch commencent à tirer sur ton poignet.",
    choices: [
      {
        title: "Repos complet & étirements",
        hint: "+Énergie, léger ralentissement",
        check: null,
        success: { text: "La douleur s'estompe rapidement.", fx: { energy: 24, mental: 5, form: -2 } }
      },
      {
        title: "Forcer avec un bandage",
        hint: "Risque de tendinite",
        check: { stat: "energy", base: 58 },
        success: { text: "Tu tiens le coup mais attention à la fatigue.", fx: { aim: 3, energy: -16 } },
        fail: { text: "Tendinite légère : -6 Aim & -20 Énergie.", fx: { aim: -6, energy: -20, mental: -6 } }
      }
    ]
  },
  {
    id: "sponsor_deal",
    category: "SPONSOR",
    minRep: 18,
    title: "Offre de partenariat matériel",
    desc: "Une marque gaming veut te payer pour afficher son logo sur ton profil et ton stream.",
    choices: [
      {
        title: "Signer tout de suite",
        hint: "+700 $ & +Réputation",
        check: null,
        success: { text: "Un joli virement tombe sur ton compte.", fx: { money: 700, rep: 7 } }
      },
      {
        title: "Négocier un contrat plus élevé",
        hint: "Test Réputation • 1 300 $ ou rien",
        check: { stat: "rep", base: 45 },
        success: { text: "Négociation parfaite ! Ils doublent presque la mise.", fx: { money: 1300, rep: 9 } },
        fail: { text: "Ils trouvent que tu es trop gourmand et annulent.", fx: { mental: -4 } }
      }
    ]
  },
  {
    id: "lan_nerves",
    category: "LAN",
    minElo: 2000,
    title: "Pression sous les projecteurs",
    desc: "Premier grand match devant la foule. Le casque serre, tes mains sont froides.",
    choices: [
      {
        title: "Routine respiration & focus",
        hint: "Test Mental • Gros boost Rating/Forme",
        check: { stat: "mental", base: 55 },
        success: { text: "Tu rentres dans la zone. La foule scande ton pseudo !", fx: { form: 14, elo: 70, rep: 12, mental: 6 } },
        fail: { text: "Tu mets du temps à te libérer. Match compliqué.", fx: { form: -8, mental: -6 } }
      },
      {
        title: "Sur-agresser dès le pistol",
        hint: "Test Aim • Tout ou rien",
        check: { stat: "aim", base: 58 },
        success: { text: "Tu ouvres la map en deux ! Highlight instantané.", fx: { form: 16, rep: 14, elo: 80 } },
        fail: { text: "Trop tendu, tu rates tes timings.", fx: { form: -10, mental: -5 } }
      }
    ]
  },
  {
    id: "bench_warning",
    category: "ÉQUIPE",
    requiresContract: true,
    title: "Tension avec le coach",
    desc: "Après quelques maps moyennes, la direction discute déjà d'ajustements dans le roster.",
    choices: [
      {
        title: "Faire un appel franc et demander du feedback",
        hint: "Test Sense • Renforce ta place",
        check: { stat: "sense", base: 50 },
        success: { text: "Le coach apprécie ta mentalité et te renouvelle sa confiance.", fx: { mental: 6, form: 8 } },
        fail: { text: "Ambiance froide. Il faudra prouver sur le serveur.", fx: { mental: -6 } }
      },
      {
        title: "Enchaîner 4h de DM en plus ce soir",
        hint: "+Aim, -Énergie",
        check: null,
        success: { text: "Tu travailles dur pour répondre sur le terrain.", fx: { aim: 5, energy: -16, form: 5 } }
      }
    ]
  }
];

export function pickRandomEvent(state?: PlayerState): NarrativeEventDef {
  const pool = state
    ? NARRATIVE_EVENTS.filter((ev) => {
        if (ev.minRep !== undefined && state.stats.rep < ev.minRep) return false;
        if (ev.minElo !== undefined && state.elo < ev.minElo) return false;
        if (ev.requiresContract && state.contract === null) return false;
        return true;
      })
    : NARRATIVE_EVENTS;

  const source = pool.length > 0 ? pool : NARRATIVE_EVENTS;
  return source[Math.floor(Math.random() * source.length)]!;
}
