const DEVICE_ID_KEY = "cs2_life_sim_device_id";
const PLAYER_COUNTED_KEY = "cs2_life_sim_player_counted_v2";

/**
 * Returns true ONLY in real production human browser sessions.
 * Blocks unit tests, Vite DEV server, localhost/127.0.0.1, and automated bots/QA (webdriver).
 */
export function isTelemetryEnabled(): boolean {
  if (typeof window === "undefined") return false;
  if (import.meta.env?.MODE === "test") return false;
  if (import.meta.env?.DEV) return false;
  const host = window.location?.hostname ?? "";
  if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host.endsWith(".local")) return false;
  if (typeof navigator !== "undefined" && navigator.webdriver === true) return false;
  return true;
}

/**
 * Generates or retrieves a stable per-device UUID stored in localStorage.
 * Used as the idempotency / presence deduplication key (never IP/MAC):
 * - 5 tabs opened on the same browser/PC share 1 deviceId => 1 online player
 * - 2 different devices on the same Wi-Fi have 2 deviceIds => 2 online players
 */
export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `ephemeral_${Math.random().toString(36).slice(2, 10)}`;
  }
}

/**
 * Idempotency guard ensuring a device increments total_players at most once.
 */
export function shouldCountPlayerOnce(): boolean {
  if (!isTelemetryEnabled()) return false;
  try {
    if (localStorage.getItem(PLAYER_COUNTED_KEY) === "1") return false;
    localStorage.setItem(PLAYER_COUNTED_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

/**
 * Deduplicates an array of online presence records by deviceId.
 */
export function countUniqueOnlineDevices(entries: ReadonlyArray<{ deviceId: string }>): number {
  const unique = new Set<string>();
  for (const e of entries) {
    if (e.deviceId) unique.add(e.deviceId);
  }
  return unique.size;
}
