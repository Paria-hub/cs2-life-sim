import { useEffect, useState } from "react";
import { signInAccount, signOutAccount, signUpAccount, type AuthSession, type UserProfile } from "../../engine/auth";

interface Props {
  session: AuthSession | null;
  profile: UserProfile | null;
  onAuthChange: (session: AuthSession | null, profile: UserProfile | null) => void;
  onClose: () => void;
}

export function AuthModal({ session, profile, onAuthChange, onClose }: Props) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    const res = mode === "login"
      ? await signInAccount(email, password)
      : await signUpAccount(email, password, username);
    setBusy(false);

    if (!res.ok) {
      setMsg({ kind: "error", text: res.error ?? "Erreur inconnue." });
      return;
    }
    if (res.needsEmailConfirmation) {
      setMsg({ kind: "ok", text: "Compte créé ! Vérifie ta boîte email pour confirmer ton compte, puis connecte-toi." });
      setMode("login");
      return;
    }
    onAuthChange(res.session ?? null, res.profile ?? null);
    setMsg({ kind: "ok", text: mode === "login" ? "Connexion réussie !" : "Compte créé et connecté !" });
  };

  const handleLogout = async () => {
    setBusy(true);
    await signOutAccount();
    setBusy(false);
    onAuthChange(null, null);
    setMsg({ kind: "ok", text: "Déconnecté." });
  };

  return (
    <div className="modal-bg" onClick={onClose} role="dialog" aria-modal="true" aria-label="Compte joueur">
      <div className="card modal-box" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>👤 Compte CS2 Life Sim</h2>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>

        {session ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 16 }}>{profile?.username ?? session.username ?? "Joueur"}</strong>
                {profile?.isAdmin && <span className="tag tag-gold">🛡️ ADMIN</span>}
              </div>
              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Connecté</div>
              {profile?.isAdmin && (
                <div style={{ fontSize: 11.5, color: "var(--gold)", marginTop: 6 }}>
                  Accès Admin Panel actif dans la barre du jeu.
                </div>
              )}
            </div>
            <button className="btn btn-danger btn-sm" disabled={busy} onClick={handleLogout}>
              Se déconnecter
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${mode === "login" ? "btn-primary" : ""}`}
                style={{ flex: 1 }}
                onClick={() => { setMode("login"); setMsg(null); }}
              >
                Connexion
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mode === "signup" ? "btn-primary" : ""}`}
                style={{ flex: 1 }}
                onClick={() => { setMode("signup"); setMsg(null); }}
              >
                Créer un compte
              </button>
            </div>

            {mode === "signup" && (
              <div>
                <label className="muted" style={{ fontSize: 11.5 }}>Pseudo</label>
                <input
                  className="input"
                  style={{ width: "100%", marginTop: 3 }}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Paria"
                  maxLength={24}
                  required
                />
              </div>
            )}

            <div>
              <label className="muted" style={{ fontSize: 11.5 }}>Email</label>
              <input
                className="input"
                style={{ width: "100%", marginTop: 3 }}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="joueur@email.com"
                required
              />
            </div>

            <div>
              <label className="muted" style={{ fontSize: 11.5 }}>Mot de passe (min. 6 caractères)</label>
              <input
                className="input"
                style={{ width: "100%", marginTop: 3 }}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                minLength={6}
                required
              />
            </div>

            {msg && (
              <div className={`tag ${msg.kind === "ok" ? "tag-ok" : "tag-ko"}`} style={{ display: "block", padding: "6px 8px" }}>
                {msg.text}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Chargement..." : mode === "login" ? "Se connecter" : "Créer mon compte"}
            </button>
            <div className="muted" style={{ fontSize: 11, textAlign: "center" }}>
              Optionnel : tu peux jouer hors-ligne sans compte avec les 4 slots locaux.
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
