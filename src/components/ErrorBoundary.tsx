import { Component, type ErrorInfo, type ReactNode } from "react";
import { pickLang } from "../i18n/uiText";
import type { LangCode } from "../types/game";

function readSavedLang(): LangCode {
  try {
    const raw = window.localStorage.getItem("cs2_life_sim_lang");
    if (raw === "fr" || raw === "en" || raw === "es" || raw === "pt" || raw === "ru" || raw === "de") return raw;
  } catch { /* ignore */ }
  return "en";
}

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = { hasError: false, message: "" };

  public static getDerivedStateFromError(error: Error): State {
    const lang = readSavedLang();
    return {
      hasError: true,
      message: import.meta.env.DEV
        ? (error.message || "Unexpected error.")
        : pickLang(lang, {
            fr: "Une erreur interne est survenue.",
            en: "An internal error occurred.",
            es: "Se produjo un error interno.",
            pt: "Ocorreu um erro interno.",
            ru: "Произошла внутренняя ошибка.",
            de: "Ein interner Fehler ist aufgetreten."
          })
    };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[CS2 Life Sim] ErrorBoundary caught:", error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleRecover = (): void => {
    this.setState({ hasError: false, message: "" });
  };

  public override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    const lang = readSavedLang();

    return (
      <div className="app-shell">
        <div className="card start-wrap" role="alert" style={{ borderTop: "3px solid var(--red)" }}>
          <h1 className="title" style={{ marginBottom: 8 }}>
            {pickLang(lang, { fr: "Une erreur est survenue", en: "Something went wrong", es: "Algo salió mal", pt: "Algo deu errado", ru: "Произошла ошибка", de: "Etwas ist schiefgelaufen" })}
          </h1>
          <p className="muted" style={{ marginBottom: 14 }}>
            {pickLang(lang, {
              fr: "Ta sauvegarde locale n'est pas affectée. Tu peux réessayer ou recharger la page.",
              en: "Your local save is unaffected. You can retry or reload the page.",
              es: "Tu partida local no se ha visto afectada. Puedes reintentar o recargar.",
              pt: "Seu save local não foi afetado. Você pode tentar novamente ou recarregar.",
              ru: "Локальное сохранение не затронуто. Попробуй снова или перезагрузи страницу.",
              de: "Dein lokaler Spielstand ist sicher. Du kannst es erneut versuchen oder neu laden."
            })}
          </p>
          <div className="schedule-box" style={{ borderLeftColor: "var(--red)", marginBottom: 14, fontFamily: "var(--mono)", fontSize: 12 }}>
            {this.state.message}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              ↻ {pickLang(lang, { fr: "Recharger le jeu (F5)", en: "Reload game (F5)", es: "Recargar juego (F5)", pt: "Recarregar jogo (F5)", ru: "Перезагрузить (F5)", de: "Neu laden (F5)" })}
            </button>
            <button type="button" className="btn" onClick={this.handleRecover}>
              {pickLang(lang, { fr: "Réessayer sans recharger", en: "Retry without reloading", es: "Reintentar sin recargar", pt: "Tentar sem recarregar", ru: "Повторить без перезагрузки", de: "Ohne Neuladen erneut versuchen" })}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
