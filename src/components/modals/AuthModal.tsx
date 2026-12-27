import { useEffect, useState } from "react";
import { signInAccount, signOutAccount, signUpAccount, type AuthSession, type UserProfile } from "../../engine/auth";
import { pickLang } from "../../i18n/uiText";
import { previewCloudSaves, pullSlotsFromCloud, syncSlotsToCloud, type CloudSlotComparison } from "../../engine/saveManager";
import type { LangCode } from "../../types/game";

interface Props {
  session: AuthSession | null;
  profile: UserProfile | null;
  onAuthChange: (session: AuthSession | null, profile: UserProfile | null) => void;
  onOpenAdmin?: () => void;
  onClose: () => void;
  lang?: LangCode;
}

export function AuthModal({ session, profile, onAuthChange, onOpenAdmin, onClose, lang = "fr" }: Props) {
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
      setMsg({ kind: "error", text: res.error ?? pickLang(lang, { fr: "Erreur inconnue.", en: "Unknown error.", es: "Error desconocido.", pt: "Erro desconhecido.", ru: "Неизвестная ошибка.", de: "Unbekannter Fehler." }) });
      return;
    }
    if (res.needsEmailConfirmation) {
      setMsg({ kind: "ok", text: pickLang(lang, { fr: "Compte créé ! Vérifie ta boîte email pour confirmer, puis connecte-toi.", en: "Account created! Check your email to confirm, then sign in.", es: "¡Cuenta creada! Revisa tu correo para confirmar e inicia sesión.", pt: "Conta criada! Verifica o teu email para confirmar e faz login.", ru: "Аккаунт создан! Подтверди email и войди.", de: "Konto erstellt! Bestätige deine E-Mail und melde dich danach an." }) });
      setMode("login");
      return;
    }
    onAuthChange(res.session ?? null, res.profile ?? null);
    setMsg({ kind: "ok", text: mode === "login" ? pickLang(lang, { fr: "Connexion réussie !", en: "Signed in!", es: "¡Sesión iniciada!", pt: "Sessão iniciada!", ru: "Вход выполнен!", de: "Erfolgreich angemeldet!" }) : pickLang(lang, { fr: "Compte créé et connecté !", en: "Account created & signed in!", es: "¡Cuenta creada!", pt: "Conta criada!", ru: "Аккаунт создан!", de: "Konto erstellt und angemeldet!" }) });
  };

  const handleLogout = async () => {
    setBusy(true);
    await signOutAccount();
    setBusy(false);
    onAuthChange(null, null);
    setMsg({ kind: "ok", text: pickLang(lang, { fr: "Déconnecté.", en: "Signed out.", es: "Sesión cerrada.", pt: "Sessão terminada.", ru: "Вы вышли.", de: "Abgemeldet." }) });
  };

  return (
    <div className="modal-bg" onClick={onClose} role="dialog" aria-modal="true" aria-label={pickLang(lang, { fr: "Compte joueur", en: "Player account", es: "Cuenta de jugador", pt: "Conta de jogador", ru: "Аккаунт игрока", de: "Spielerkonto" })}>
      <div className="card modal-box" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>👤 {pickLang(lang, { fr: "Compte CS2 Life Sim", en: "CS2 Life Sim Account", es: "Cuenta CS2 Life Sim", pt: "Conta CS2 Life Sim", ru: "Аккаунт CS2 Life Sim", de: "CS2 Life Sim-Konto" })}</h2>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>

        {session ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="schedule-box" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 16 }}>{profile?.username ?? session.username ?? "Player"}</strong>
                {profile?.isAdmin && <span className="tag tag-gold">🛡️ ADMIN</span>}
              </div>
              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{pickLang(lang, { fr: "Connecté", en: "Signed in", es: "Conectado", pt: "Conectado", ru: "В сети", de: "Angemeldet" })}</div>
              {profile?.isAdmin && (
                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 11.5, color: "var(--gold)" }}>
                    {pickLang(lang, { fr: "Accès Admin Panel actif dans la barre du jeu.", en: "Admin Panel access active in topbar.", es: "Acceso Admin activo.", pt: "Acesso Admin ativo.", ru: "Доступ к Админ-панели активен.", de: "Admin-Panel-Zugang in der oberen Leiste aktiv." })}
                  </div>
                  {onOpenAdmin ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => { onClose(); onOpenAdmin(); }}
                    >
                      🛠️ {pickLang(lang, { fr: "Ouvrir Admin Panel (Spins, Skins, Stats)", en: "Open Admin Panel (Spins, Skins, Stats)", es: "Abrir Panel Admin (Spins, Skins, Stats)", pt: "Abrir Painel Admin (Spins, Skins, Stats)", ru: "Открыть Админ-панель (Спины, Скины, Статы)", de: "Admin-Panel öffnen (Spins, Skins, Stats)" })}
                    </button>
                  ) : (
                    <div className="muted" style={{ fontSize: 11 }}>
                      {pickLang(lang, { fr: "Lance une carrière pour utiliser l'éditeur Admin (Spins, Skins, Stats).", en: "Start or load a career to use the Admin editor (Spins, Skins, Stats).", es: "Inicia una carrera para usar el editor Admin.", pt: "Inicie uma carreira para usar o editor Admin.", ru: "Запусти карьеру, чтобы открыть редактор Admin.", de: "Starte eine Karriere für den Admin-Editor." })}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                className="btn btn-primary btn-sm"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const res = await syncSlotsToCloud(session.accessToken, session.userId);
                  setMsg({ kind: res.ok ? "ok" : "error", text: res.message });
                  setBusy(false);
                }}
              >
                ☁️ {pickLang(lang, { fr: "Sauvegarder sur Cloud", en: "Push to Cloud", es: "Subir a la Nube", pt: "Enviar p/ Nuvem", ru: "В облако", de: "In Cloud sichern" })}
              </button>
              <button
                className="btn btn-sm"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const preview = await previewCloudSaves(session.accessToken, session.userId);
                  const res = await pullSlotsFromCloud(session.accessToken, session.userId);
                  const detail = preview.length > 0
                    ? ` [${preview.map((p: CloudSlotComparison) => `S${p.slot}: ${p.cloudSummary}`).join(" | ")}]`
                    : "";
                  setMsg({ kind: res.ok ? "ok" : "error", text: `${res.message}${detail}` });
                  setBusy(false);
                }}
              >
                ☁️ {pickLang(lang, { fr: "Restaurer du Cloud", en: "Pull from Cloud", es: "Bajar de la Nube", pt: "Baixar da Nuvem", ru: "Из облака", de: "Aus Cloud laden" })}
              </button>
            </div>
            <button className="btn btn-danger btn-sm" disabled={busy} onClick={handleLogout}>
              {pickLang(lang, { fr: "Se déconnecter", en: "Sign out", es: "Cerrar sesión", pt: "Sair", ru: "Выйти", de: "Abmelden" })}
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
                {pickLang(lang, { fr: "Connexion", en: "Sign in", es: "Iniciar sesión", pt: "Entrar", ru: "Вход", de: "Anmelden" })}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mode === "signup" ? "btn-primary" : ""}`}
                style={{ flex: 1 }}
                onClick={() => { setMode("signup"); setMsg(null); }}
              >
                {pickLang(lang, { fr: "Créer un compte", en: "Sign up", es: "Registrarse", pt: "Criar conta", ru: "Регистрация", de: "Registrieren" })}
              </button>
            </div>

            {mode === "signup" && (
              <div>
                <label className="muted" style={{ fontSize: 11.5 }}>{pickLang(lang, { fr: "Pseudo", en: "Nickname", es: "Apodo", pt: "Apelido", ru: "Никнейм", de: "Spitzname" })}</label>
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
              <label className="muted" style={{ fontSize: 11.5 }}>{pickLang(lang, { fr: "Mot de passe (min. 6 caractères)", en: "Password (min. 6 chars)", es: "Contraseña (mín. 6 car.)", pt: "Palavra-passe (mín. 6 car.)", ru: "Пароль (мин. 6 символов)", de: "Passwort (mind. 6 Zeichen)" })}</label>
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
              {busy ? pickLang(lang, { fr: "Chargement...", en: "Loading...", es: "Cargando...", pt: "A carregar...", ru: "Загрузка...", de: "Lädt..." }) : mode === "login" ? pickLang(lang, { fr: "Se connecter", en: "Sign in", es: "Iniciar sesión", pt: "Entrar", ru: "Войти", de: "Anmelden" }) : pickLang(lang, { fr: "Créer mon compte", en: "Create account", es: "Crear cuenta", pt: "Criar conta", ru: "Создать аккаунт", de: "Konto erstellen" })}
            </button>
            <div className="muted" style={{ fontSize: 11, textAlign: "center" }}>
              {pickLang(lang, { fr: "Optionnel : tu peux jouer hors-ligne sans compte avec les 4 slots locaux.", en: "Optional: play offline without an account using the 4 local save slots.", es: "Opcional: puedes jugar sin cuenta con las 4 ranuras locales.", pt: "Opcional: podes jogar offline sem conta com os 4 slots locais.", ru: "Необязательно: можно играть оффлайн без аккаунта в 4 локальных слотах.", de: "Optional: Du kannst offline ohne Konto mit den 4 lokalen Speicherplätzen spielen." })}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
