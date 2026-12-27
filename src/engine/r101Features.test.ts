import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import type { LangCode } from "../types/game";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import appRaw from "../App.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import errorBoundaryRaw from "../components/ErrorBoundary.tsx?raw";
import coachProposalsRaw from "./coachProposals.ts?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];
const ALL_COMPONENT_RAWS = import.meta.glob<string>("../components/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true
});

function stripTranslatedAndComments(src: string): string {
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    const isContraction =
      ch === "'" && /[a-zA-ZÀ-ÿ]/.test(src[i - 1] ?? "") && /[a-zA-ZÀ-ÿ]/.test(src[i + 1] ?? "");
    if (!isContraction && (ch === "'" || ch === '"' || ch === "`")) {
      const q = ch;
      out += ch;
      i++;
      while (i < src.length) {
        const c = src[i];
        if (c === "\\") { out += src.slice(i, i + 2); i += 2; continue; }
        out += c;
        i++;
        if (c === q) break;
      }
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    if (ch === "{" && src.slice(i, i + 3) === "{/*") {
      i += 3;
      while (i < src.length && src.slice(i, i + 3) !== "*/}") i++;
      i += 3;
      continue;
    }
    if (
      (src.slice(i, i + 9) === "pickLang(" || src.slice(i, i + 3) === "tr(") &&
      !/[a-zA-Z0-9_.]/.test(src[i - 1] ?? "")
    ) {
      const len = src.slice(i, i + 9) === "pickLang(" ? 9 : 3;
      let j = i + len;
      let depth = 1;
      let str: string | null = null;
      while (j < src.length && depth > 0) {
        const c = src[j];
        if (str) {
          if (c === "\\") { j += 2; continue; }
          if (c === str) str = null;
        } else {
          if (c === "'" || c === '"' || c === "`") str = c;
          else if (c === "(") depth++;
          else if (c === ")") depth--;
        }
        j++;
      }
      i = j;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

const FORBIDDEN_HARDCODED_FR_IN_UI: ReadonlyArray<string> = [
  "Solde insuffisant",
  "Budget insuffisant",
  "Fonds insuffisants",
  "AP insuffisant",
  "Plus d'AP",
  "Énergie insuffisante",
  "Propositions déjà envoyées",
  "Valve Roster Lock (",
  "Quitte ton contrat pro avant de postuler",
  "Tu ne remplis pas encore tous les prérequis",
  "Aucun autographe joueur gravé",
  "Ouvrir Capsule Genuine Pin ($25)",
  "Règles officielles Valve :",
  "Valider le Pick",
  "Feed déjà actualisé ce mois-ci",
  "Vote enregistré !",
  "Stats exportées en CSV",
  "Stats exportées en JSON",
  "Règle d'intégrité ESIC",
  "Connecte-toi avec un compte Admin Supabase",
  "Ta sauvegarde locale n",
  "Réessayer sans recharger",
  "Transfert verrouillé pendant l'An 1",
  "Trahir ton équipe",
  "Signer Pacte Duo",
  "Transfert Groupé",
  "Demander Prêt T2",
  "Lancer Major Bracket",
  "Bootcamp Anti-Strat activé",
  "Voyage LAN & Visa validés",
  "Playoffs ESEA Top 4 lancés",
  "Recruter (350 $)",
  "Fonder (600 $)",
  "Achat : ",
  "Session théorie ",
  "Pic Rating ",
  "Recoil Case + Clé",
  "Kilowatt Case + Clé",
  "Demander un transfert",
  "Voie de Rédemption",
  "Excuses publiques (-1 AP)",
  "Proposition Mercato IA",
  "Contre-offrir (+80k)",
  "Coéquipier à libérer",
  "Club de prêt",
  "Pas assez d'AP (1 AP requis).",
  "Aucune académie disponible",
  "Quota mensuel atteint",
  "Aucun feedback enregistré",
  "Compte vérifié",
  "Contrat pro actif",
  "Session 1-on-1 avec",
  "cliquer pour retirer",
  "Emplacement libre",
  "Histoire alternative",
  "arrêtés à ",
  "Sous contrat",
  "Ta structure",
  "Indépendant",
  "Aucun post dans cette catégorie",
  "Prime : ",
  "Prime:",
  "Prime +",
  "Gestion Serveur (RBAC)",
  "Reset Stats Globales",
  "Table Souvenir :",
  "\"Anonyme\"",
  "'Anonyme'",
  ">Anonyme<",
  "res.reason ?? \"Impossible\""
];

describe("r101: Definitive 6-language UI sweep across all 53 components + MatchRoom + App.tsx", () => {
  it("blocks regression of any hardcoded FR UI string outside pickLang/tr() across all 53+ components and coachProposals.ts", () => {
    const entries: Array<[string, string]> = [
      ...Object.entries(ALL_COMPONENT_RAWS),
      ["./coachProposals.ts", coachProposalsRaw]
    ];
    expect(Object.keys(ALL_COMPONENT_RAWS).length).toBeGreaterThanOrEqual(53);

    const violations: string[] = [];
    for (const [rel, raw] of entries) {
      const cleaned = stripTranslatedAndComments(raw);
      for (const phrase of FORBIDDEN_HARDCODED_FR_IN_UI) {
        if (cleaned.includes(phrase)) {
          violations.push(`${rel}: "${phrase}"`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("localizes MatchRoom highlight labels (all 4 sites), ErrorBoundary, and App.tsx Major Sticker revenue", () => {
    expect(matchRoomRaw).toContain("function formatHighlightLabel");
    expect((matchRoomRaw.match(/formatHighlightLabel\(/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(matchRoomRaw).not.toContain("{liveHighlight.label}");
    expect(matchRoomRaw).not.toContain("{hl.kind} — {hl.label}");

    expect(errorBoundaryRaw).toContain("readSavedLang");
    expect(errorBoundaryRaw).toContain("Something went wrong");

    expect(appRaw).toContain("formatMoney(afterStickers.earned, lang)");
    expect(appRaw).toContain("Major Sticker Revenue:");
    expect(appRaw).toContain("formatMoney(state.money, lang)");
  });

  it("keeps pre-alpha locks, zero .reverse(), and syncs r101", () => {
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(startScreenRaw).toContain('const isCoachRole = r.id === "Coach";');
    expect(startScreenRaw).toContain('id="cs2-challenge"');
    expect(startScreenRaw).toContain("disabled={true}");
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const revMatch = /^\d{4}-\d{2}-\d{2}-r(\d+)$/.exec(PATCH_REVISION);
    expect(revMatch).not.toBeNull();
    expect(Number(revMatch![1])).toBeGreaterThanOrEqual(101);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      const sumMatch = /r91–r(\d+)/.exec((PATCH_NOTES[0]!.summary[l] ?? "").trim());
      expect(sumMatch).not.toBeNull();
      expect(Number(sumMatch![1])).toBeGreaterThanOrEqual(101);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
