import { SUPABASE_CONFIG } from "../data/gameData";

export interface GlobalStats {
  totalPlayers: number;
  totalCareers: number;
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
