import { PRO_PLAYERS } from "./../data/gameData";
import { BANNED_PROS } from "../data/bannedPros";
import { REAL_ROSTERS_BY_ERA } from "../data/rostersByEra";

/**
 * Normalizes a nickname for anti-impersonation matching:
 * - lowercases & strips diacritics
 * - converts common leetspeak digits (0->o, 1->l, 3->e, 4->a, 5->s, 7->t)
 * - strips spaces, punctuation, underscores, hyphens
 */
const HOMOGLYPH_MAP: Record<string, string> = {
  "\u0430": "a", "\u0410": "a", // Cyrillic а/А
  "\u0435": "e", "\u0415": "e", // Cyrillic е/Е
  "\u043e": "o", "\u041e": "o", // Cyrillic о/О
  "\u0440": "p", "\u0420": "p", // Cyrillic р/Р
  "\u0441": "c", "\u0421": "c", // Cyrillic с/С
  "\u0443": "y", "\u0423": "y", // Cyrillic у/У
  "\u0445": "x", "\u0425": "x", // Cyrillic х/Х
  "\u0456": "i", "\u0406": "i", // Cyrillic і/І
  "\u043a": "k", "\u041a": "k", // Cyrillic к/К
  "\u043c": "m", "\u041c": "m", // Cyrillic м/М
  "\u0442": "t", "\u0422": "t", // Cyrillic т/Т
  "\u043d": "h", "\u041d": "h"  // Cyrillic н/Н
};

export function normalizeNickname(raw: string): string {
  const mapped = Array.from(raw)
    .map((ch) => HOMOGLYPH_MAP[ch] ?? ch)
    .join("");
  return mapped
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/3/g, "e")
    .replace(/[4@]/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/7/g, "t")
    .replace(/8/g, "b")
    .replace(/[^a-z]/g, "");
}

function normalizeAltL(raw: string): string {
  return normalizeNickname(raw).replace(/i/g, "l");
}

let cachedBlocked: Set<string> | null = null;
let cachedBlockedAlt: Set<string> | null = null;

function ensureBlocklist(): { exact: Set<string>; alt: Set<string> } {
  if (cachedBlocked && cachedBlockedAlt) return { exact: cachedBlocked, alt: cachedBlockedAlt };
  const exact = new Set<string>();
  const alt = new Set<string>();
  const add = (name: string) => {
    const norm = normalizeNickname(name);
    if (norm.length >= 2) {
      exact.add(norm);
      alt.add(norm.replace(/i/g, "l"));
    }
  };

  for (const p of PRO_PLAYERS) add(p.name);
  for (const b of BANNED_PROS) add(b.name);
  for (const eraTeams of Object.values(REAL_ROSTERS_BY_ERA)) {
    for (const roster of Object.values(eraTeams)) {
      for (const pl of roster) add(pl.name);
    }
  }

  // Extra iconic aliases/pros to guard against
  const extras = ["s1mple", "zywoo", "donk", "m0nesy", "niko", "dev1ce", "device", "f0rest", "get_right", "kennys", "apex", "kqly", "forsaken", "ropz", "coldzera", "fallen", "karrigan", "olofmeister"];
  for (const e of extras) add(e);

  cachedBlocked = exact;
  cachedBlockedAlt = alt;
  return { exact, alt };
}

export function isProNicknameTaken(rawName: string): boolean {
  const norm = normalizeNickname(rawName);
  if (norm.length < 2) return false;
  const { exact, alt } = ensureBlocklist();
  return exact.has(norm) || alt.has(normalizeAltL(rawName));
}
