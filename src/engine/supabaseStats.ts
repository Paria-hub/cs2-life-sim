import { SUPABASE_CONFIG } from "../data/gameData";
import { isTelemetryEnabled } from "./telemetry";

export interface GlobalStats {
  totalPlayers: number;
  totalCareers: number;
  onlineNow?: number;
}

export async function fetchGlobalStats(): Promise<GlobalStats | null> {
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/game_stats?id=eq.1&select=total_players,total_careers`, {
      headers: { apikey: SUPABASE_CONFIG.anonKey, Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}` }
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ total_players?: number; total_careers?: number }>;
    const first = rows[0];
    if (!first) return null;
    return {
      totalPlayers: Number(first.total_players ?? 0),
      totalCareers: Number(first.total_careers ?? 0)
    };
  } catch {
    return null;
  }
}

/**
 * Fetches the latest deployed revision from Supabase (`game_stats.live_revision`),
 * falling back to static `version.json` if the column is absent or null.
 */
export async function fetchLiveRevision(): Promise<string | null> {
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/game_stats?id=eq.1&select=live_revision`, {
      headers: { apikey: SUPABASE_CONFIG.anonKey, Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}` },
      cache: "no-store"
    });
    if (res.ok) {
      const rows = (await res.json()) as Array<{ live_revision?: string | null }>;
      const rev = rows[0]?.live_revision;
      if (typeof rev === "string" && rev.trim().length > 0) return rev.trim();
    }
  } catch { /* fallback to version.json */ }

  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { revision?: string };
    return typeof data?.revision === "string" && data.revision.trim().length > 0 ? data.revision.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Sends a lightweight presence heartbeat keyed by stable per-device UUID.
 * Multiple tabs on the same browser count as 1 online player.
 */
export async function pingOnlinePresence(deviceId: string): Promise<number | null> {
  if (!isTelemetryEnabled()) return null;
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/ping_online_presence`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_CONFIG.anonKey,
        Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_device_id: deviceId })
    });
    if (!res.ok) return null;
    const count = (await res.json()) as number;
    return typeof count === "number" && Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}
