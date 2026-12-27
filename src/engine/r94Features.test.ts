import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import type { LangCode } from "../types/game";
import appRaw from "../App.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import hofTabRaw from "../components/tabs/HofTab.tsx?raw";
import hltvTabRaw from "../components/tabs/HltvTab.tsx?raw";
import hltvMuseumRaw from "../components/tabs/hltv/HltvDefunctMuseumCard.tsx?raw";
import hltvCalRaw from "../components/tabs/hltv/HltvCalendarModal.tsx?raw";
import youtubeTabRaw from "../components/tabs/YoutubeTab.tsx?raw";
import eseaTabRaw from "../components/tabs/EseaTab.tsx?raw";
import contractsTabRaw from "../components/tabs/ContractsTab.tsx?raw";
import contractsMercatoRaw from "../components/tabs/contracts/ContractsMercatoCard.tsx?raw";
import contractsHistoryRaw from "../components/tabs/contracts/ContractsHistoryCard.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

describe("r94: Zero binary isFr/lang==='fr' across UI screens, HLTV splits & release sync", () => {
  it("contains zero isFr or lang === \"fr\" shortcuts across all 12 core UI files", () => {
    const files: Array<[string, string]> = [
      ["App.tsx", appRaw],
      ["MatchRoom.tsx", matchRoomRaw],
      ["StartScreen.tsx", startScreenRaw],
      ["HofTab.tsx", hofTabRaw],
      ["HltvTab.tsx", hltvTabRaw],
      ["HltvDefunctMuseumCard.tsx", hltvMuseumRaw],
      ["HltvCalendarModal.tsx", hltvCalRaw],
      ["YoutubeTab.tsx", youtubeTabRaw],
      ["EseaTab.tsx", eseaTabRaw],
      ["ContractsTab.tsx", contractsTabRaw],
      ["ContractsMercatoCard.tsx", contractsMercatoRaw],
      ["ContractsHistoryCard.tsx", contractsHistoryRaw]
    ];
    for (const [name, src] of files) {
      expect(/\bisFr\b/.test(src), `${name} still references isFr`).toBe(false);
      expect(/\blang\s*[!=]==?\s*["']fr["']/.test(src), `${name} still uses binary lang=="fr" check`).toBe(false);
    }
  });

  it("extracts HLTV subcards, formats all 6 Intl locales, keeps pre-alpha locks & syncs r94", () => {
    expect(hltvTabRaw).toContain("HltvDefunctMuseumCard");
    expect(hltvTabRaw).toContain("HltvCalendarModal");
    expect(youtubeTabRaw).toContain("getIntlLocale");
    expect(startScreenRaw).toContain("getIntlLocale");
    expect(contractsTabRaw).toContain("getIntlLocale");
    expect(youtubeTabRaw).not.toContain('toLocaleString("fr-FR")');
    expect(startScreenRaw).not.toContain('toLocaleString("fr-FR")');
    expect(contractsTabRaw).not.toContain('toLocaleString("fr-FR")');
    expect(contractsTabRaw).not.toContain('toLocaleString("en-US")');
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(startScreenRaw).toContain('const isCoachRole = r.id === "Coach";');
    expect(startScreenRaw).toContain('id="cs2-challenge"');
    expect(startScreenRaw).toContain("disabled={true}");
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    expect(PATCH_REVISION).toMatch(/^2026-12-27-r\d+$/);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r9\d+/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
