import { SUPABASE_CONFIG } from "../data/gameData";

const SESSION_KEY = "cs2_life_sim_auth_session_v1";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USERNAME_RE = /^[a-zA-Z0-9_-]{2,24}$/;

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  userId: string;
  email: string;
  username?: string;
  expiresAt: number;
}

export interface UserProfile {
  id: string;
  username: string;
  isAdmin: boolean;
}

export interface AuthResult {
  ok: boolean;
  session?: AuthSession;
  profile?: UserProfile | null;
  error?: string;
  needsEmailConfirmation?: boolean;
}

function getHeaders(accessToken?: string): Record<string, string> {
  return {
    apikey: SUPABASE_CONFIG.anonKey,
    Authorization: `Bearer ${accessToken ?? SUPABASE_CONFIG.anonKey}`,
    "Content-Type": "application/json"
  };
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed.accessToken || typeof parsed.userId !== "string" || !parsed.userId.trim() || !parsed.email) return null;
    if (typeof parsed.expiresAt !== "number" || !Number.isFinite(parsed.expiresAt) || Date.now() > parsed.expiresAt) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return {
      accessToken: parsed.accessToken,
      refreshToken: typeof parsed.refreshToken === "string" ? parsed.refreshToken : "",
      userId: parsed.userId,
      email: parsed.email,
      username: typeof parsed.username === "string" ? parsed.username.slice(0, 24) : undefined,
      expiresAt: parsed.expiresAt
    };
  } catch {
    return null;
  }
}

export function saveStoredSession(session: AuthSession | null): void {
  try {
    if (!session) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch { /* ignore storage quota */ }
}

export function parseAuthError(rawMsg?: string): string {
  const msg = (rawMsg ?? "").toLowerCase();
  if (msg.includes("invalid login credentials")) return "Email ou mot de passe incorrect.";
  if (msg.includes("user already registered") || msg.includes("already exists")) return "Un compte existe déjà avec cet email.";
  if (msg.includes("password") && msg.includes("6")) return "Le mot de passe doit contenir au moins 6 caractères.";
  if (msg.includes("email not confirmed")) return "Confirme d'abord ton adresse email avant de te connecter.";
  if (msg.includes("rate limit")) return "Trop de tentatives. Réessaie dans quelques instants.";
  return "Impossible de traiter la demande d'authentification.";
}

export async function fetchMyProfile(accessToken: string, userId: string): Promise<UserProfile | null> {
  if (!accessToken || !UUID_RE.test(userId)) return null;
  try {
    const res = await fetch(
      `${SUPABASE_CONFIG.url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,username,is_admin`,
      { headers: getHeaders(accessToken) }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ id?: string; username?: string; is_admin?: boolean }>;
    if (!Array.isArray(rows)) return null;
    const row = rows[0];
    if (!row || typeof row.id !== "string") return null;
    return {
      id: row.id,
      username: typeof row.username === "string" ? row.username.slice(0, 24) : "Joueur",
      isAdmin: row.is_admin === true
    };
  } catch {
    return null;
  }
}

export async function signUpAccount(email: string, password: string, username: string): Promise<AuthResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanUser = username.trim().slice(0, 24);
  if (!cleanEmail.includes("@")) return { ok: false, error: "Adresse email invalide." };
  if (password.length < 6) return { ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." };
  if (!USERNAME_RE.test(cleanUser)) return { ok: false, error: "Le pseudo doit contenir 2 à 24 caractères (lettres, chiffres, _ ou -)." };

  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/auth/v1/signup`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        email: cleanEmail,
        password,
        data: { username: cleanUser }
      })
    });
    const data = (await res.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      user?: { id?: string; email?: string };
      error_description?: string;
      msg?: string;
    };
    if (!res.ok) {
      return { ok: false, error: parseAuthError(data.error_description ?? data.msg) };
    }
    if (!data.access_token || !data.user?.id) {
      return { ok: true, needsEmailConfirmation: true };
    }
    const session: AuthSession = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? "",
      userId: data.user.id,
      email: data.user.email ?? cleanEmail,
      expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000
    };
    saveStoredSession(session);
    const profile = await fetchMyProfile(session.accessToken, session.userId);
    return {
      ok: true,
      session: { ...session, username: cleanUser },
      profile: profile ?? { id: session.userId, username: cleanUser, isAdmin: false }
    };
  } catch {
    return { ok: false, error: "Connexion réseau impossible (mode hors-ligne)." };
  }
}

export async function signInAccount(email: string, password: string): Promise<AuthResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail.includes("@")) return { ok: false, error: "Adresse email invalide." };
  if (password.length < 1) return { ok: false, error: "Mot de passe requis." };

  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ email: cleanEmail, password })
    });
    const data = (await res.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      user?: { id?: string; email?: string; user_metadata?: { username?: string } };
      error_description?: string;
      msg?: string;
    };
    if (!res.ok || !data.access_token || !data.user?.id) {
      return { ok: false, error: parseAuthError(data.error_description ?? data.msg) };
    }
    const metaUser = typeof data.user.user_metadata?.username === "string" ? data.user.user_metadata.username.trim() : undefined;
    const session: AuthSession = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? "",
      userId: data.user.id,
      email: data.user.email ?? cleanEmail,
      username: metaUser,
      expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000
    };
    saveStoredSession(session);
    const profile = await fetchMyProfile(session.accessToken, session.userId);
    return {
      ok: true,
      session,
      profile: profile ?? (metaUser ? { id: session.userId, username: metaUser, isAdmin: false } : null)
    };
  } catch {
    return { ok: false, error: "Connexion réseau impossible (mode hors-ligne)." };
  }
}

export async function signOutAccount(): Promise<void> {
  const session = getStoredSession();
  saveStoredSession(null);
  if (!session) return;
  try {
    await fetch(`${SUPABASE_CONFIG.url}/auth/v1/logout`, {
      method: "POST",
      headers: getHeaders(session.accessToken)
    });
  } catch { /* ignore */ }
}

/**
 * Calls the server-side RBAC RPC `admin_reset_stats()`.
 * Succeeds ONLY if the authenticated user has `profiles.is_admin = true` in Supabase.
 */
export async function adminResetGlobalStats(accessToken: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/admin_reset_stats`, {
      method: "POST",
      headers: getHeaders(accessToken)
    });
    if (!res.ok) {
      return { ok: false, error: "Accès refusé (rôle Admin requis côté serveur)." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Erreur réseau." };
  }
}

export interface HofSubmitPayload {
  name: string;
  accountUsername: string;
  legacy: number;
  majors: number;
  rating: number;
  fans: number;
  role: string;
  bestTier?: string | null;
}

/**
 * Submits a retired career to Supabase Hall of Fame via `submit_hof_score` RPC.
 * Requires a valid authenticated session; server derives verified username and enforces bounds + cooldown.
 */
export async function submitHofScoreToSupabase(payload: HofSubmitPayload): Promise<{ ok: boolean; error?: string }> {
  const session = getStoredSession();
  if (!session) return { ok: false, error: "Connexion requise pour publier au Hall of Fame." };
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/submit_hof_score`, {
      method: "POST",
      headers: getHeaders(session.accessToken),
      body: JSON.stringify({
        p_name: payload.name,
        p_account_username: payload.accountUsername,
        p_legacy: Math.round(payload.legacy),
        p_majors: Math.round(payload.majors),
        p_rating: Number(payload.rating.toFixed(2)),
        p_fans: Math.round(payload.fans),
        p_role: payload.role,
        p_best_tier: payload.bestTier ?? null
      })
    });
    if (!res.ok) {
      return { ok: false, error: "Envoi refusé (délai ou données hors bornes)." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Erreur réseau." };
  }
}
