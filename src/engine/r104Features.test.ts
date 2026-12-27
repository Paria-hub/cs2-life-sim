import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import {
  ADMIN_MAX_SKINS,
  ADMIN_MAX_SPINS,
  ADMIN_SKIN_PRESETS,
  adminApplyCareerPatch,
  adminApplyResourcePatch,
  adminClearSkins,
  adminGrantCustomSkin,
  adminGrantSpins,
  adminRemoveSkin,
  adminRollFreeSpin,
  adminSetAllStats,
  adminSetSpins,
  adminSetStatValue
} from "./adminPanelEngine";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { createNewCareer } from "./gameLogic";
import { assertCareerInvariants } from "./stateInvariantsGuard";
import type { LangCode, PlayerState } from "../types/game";
import adminModalRaw from "../components/modals/AdminModal.tsx?raw";
import authModalRaw from "../components/modals/AuthModal.tsx?raw";
import appRaw from "../App.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(): PlayerState {
  return createNewCareer({
    name: "AdminQA",
    originId: "FR",
    role: "AWPer",
    startYear: 2026,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R104-SEED"
  });
}

describe("r104: Admin Panel 2.0 (Spins, Custom Skins, Stats, Career, AuthModal shortcut)", () => {
  it("clamps spins/tokens, supports guaranteed free spins, and keeps invariants valid in 6 langs", () => {
    const base = makeCareer();
    const g1 = adminGrantSpins(base, 25, "fr");
    expect(g1.next.souvenirTokens).toBe(25);
    expect(ADMIN_MAX_SPINS).toBe(200);
    expect(adminGrantSpins(g1.next, 5000, "en").next.souvenirTokens).toBe(200);
    expect(adminSetSpins(base, -10, "de").next.souvenirTokens).toBe(0);
    expect(adminSetSpins(base, Number.NaN, "ru").next.souvenirTokens).toBe(0);
    expect(new Set(ALL_LANGS.map((l) => adminGrantSpins(base, 5, l).label)).size).toBeGreaterThanOrEqual(4);

    // Guaranteed free spins never spend cash or tokens
    const rich = { ...base, money: 500, souvenirTokens: 2 };
    const goldSpin = adminRollFreeSpin(rich, "gold", "en", () => 0.1);
    expect(goldSpin.skin.rarity).toBe("gold");
    expect(goldSpin.next.money).toBe(500);
    expect(goldSpin.next.souvenirTokens).toBe(2);
    expect(goldSpin.next.skins.length).toBe(1);

    const redSpin = adminRollFreeSpin(rich, "red", "ru", () => 0.5);
    expect(redSpin.skin.rarity).toBe("red");
    expect(redSpin.label).toContain("Беспл. спин");

    const anySpin = adminRollFreeSpin(rich, "any", "fr", () => 0.99);
    expect(ADMIN_SKIN_PRESETS.some((p) => p.name === anySpin.skin.name)).toBe(true);
    expect(assertCareerInvariants(goldSpin.next)).toEqual([]);
  });

  it("creates, validates, caps, equips, removes, and clears custom skins safely", () => {
    const base = makeCareer();
    expect(ALL_LANGS.map((l) => adminGrantCustomSkin(base, { name: "x", rarity: "gold", value: 10 }, l).ok).every((v) => !v)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => adminGrantCustomSkin(base, { name: "x", rarity: "gold", value: 10 }, l).label)).size).toBe(6);

    const granted = adminGrantCustomSkin(base, {
      name: "AWP | Dragon Lore (Custom)",
      rarity: "gold",
      value: 999999,
      float: 0.0021,
      statTrak: true,
      equipSlot: "awpId"
    }, "en");
    expect(granted.ok).toBe(true);
    expect(granted.skin!.value).toBe(250_000);
    expect(granted.skin!.wear).toBe("FN");
    expect(granted.skin!.statTrak).toBe(true);
    expect(granted.next.equippedLoadout?.awpId).toBe(granted.skin!.id);

    const removed = adminRemoveSkin(granted.next, granted.skin!.id);
    expect(removed.skins.length).toBe(0);
    expect(removed.equippedLoadout?.awpId).toBeUndefined();

    // Enforce ADMIN_MAX_SKINS cap
    let filled = base;
    for (let i = 0; i < ADMIN_MAX_SKINS + 5; i++) {
      filled = adminGrantCustomSkin(filled, { name: `Skin ${i}`, rarity: "blue", value: 1 }, "fr").next;
    }
    expect(filled.skins.length).toBe(ADMIN_MAX_SKINS);
    const cleared = adminClearSkins(filled);
    expect(cleared.skins.length).toBe(0);
    expect(cleared.equippedLoadout).toEqual({});
  });

  it("clamps resources, stats, and career patches strictly within career invariants", () => {
    const base = makeCareer();
    const res = adminApplyResourcePatch(base, {
      money: -50,
      orgBudget: -100,
      elo: 9999,
      ap: 99,
      tiltLevel: 150,
      suspicion: -5,
      attitudeScore: 200
    });
    expect(res.money).toBe(0);
    expect(res.orgBudget).toBe(0);
    expect(res.elo).toBe(5000);
    expect(res.ap).toBeLessThanOrEqual(12);
    expect(res.tiltLevel).toBe(100);
    expect(res.suspicion).toBe(0);
    expect(res.attitudeScore).toBe(100);

    // Upper bounds align with saveManager normalizeLegacySave caps (zero truncation on reload)
    const maxRes = adminApplyResourcePatch(base, {
      money: 999_999_999,
      orgBudget: 999_999_999,
      fans: 999_999_999,
      drinks: 500
    });
    expect(maxRes.money).toBe(100_000_000);
    expect(maxRes.orgBudget).toBe(50_000_000);
    expect(maxRes.fans).toBe(50_000_000);
    expect(maxRes.drinks).toBe(20);

    const s99 = adminSetAllStats(adminSetStatValue(res, "aim", 120), 99);
    expect(s99.stats.aim).toBe(99);
    const banned = { ...s99, banType: "VAC BAN" as const, ended: true };
    const fixed = adminApplyCareerPatch(banned, { age: 99, year: 2200, month: 20, majorsWon: -2, captainRank: true, clearBan: true });
    expect(fixed.age).toBe(50);
    expect(fixed.year).toBe(2100);
    expect(fixed.month).toBe(11);
    expect(fixed.majorsWon).toBe(0);
    expect(fixed.captainRank).toBe(true);
    expect(fixed.banType).toBeUndefined();
    expect(fixed.ended).toBe(false);
    expect(assertCareerInvariants(fixed)).toEqual([]);
  });

  it("wires AuthModal shortcut, keeps RBAC/pre-alpha locks, zero .reverse(), and syncs r104", () => {
    expect(authModalRaw).toContain("profile?.isAdmin && (");
    expect(authModalRaw).toContain("onOpenAdmin ? (");
    expect(appRaw).toContain("Boolean(import.meta.env.DEV)");
    expect(appRaw).toContain("const canOpenAdmin = Boolean(authProfile?.isAdmin) || isDevAdminShortcut;");
    expect(appRaw).toContain("adminAccessToken={authProfile?.isAdmin ? authSession?.accessToken : undefined}");
    expect(appRaw).toContain("onOpenAdmin={canOpenAdmin ? () => { setShowAuth(false); setShowAdmin(true); } : undefined}");
    expect(adminModalRaw).toContain("if (!adminAccessToken)");
    expect(adminModalRaw).toContain("disabled={!adminAccessToken || resetBusy}");
    expect(adminModalRaw).toContain('spinInput.trim() === ""');
    expect(adminModalRaw).not.toContain(', "Skins cleared")');
    expect(adminModalRaw).toContain('fr: "Skins vidés"');
    expect(adminModalRaw).not.toContain('toLocaleString("fr-FR")');
    expect(adminModalRaw).not.toContain('toLocaleString("en-US")');
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const m = PATCH_REVISION.match(/^\d{4}-\d{2}-\d{2}-r(\d+)$/);
    expect(m && Number(m[1]) >= 104).toBe(true);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      const sm = (PATCH_NOTES[0]!.summary[l] ?? "").match(/r91–r(\d+)/);
      expect(sm && Number(sm[1]) >= 104).toBe(true);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
