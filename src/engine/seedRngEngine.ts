/**
 * LOT CF — Deterministic Seeded PRNG (FNV-1a + Mulberry32) for reproducible Career Runs.
 */
export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seed: string): () => number {
  let a = hashSeed(seed || "CS2-DEFAULT") || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function stepSeededRng(seed: string | undefined, step: number): () => number {
  if (!seed) return Math.random;
  return createSeededRng(`${seed}#${Math.max(0, Math.floor(step))}`);
}

export function randIntWithRng(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}
