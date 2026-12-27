import { Component, type ReactNode } from "react";
import { pickLang } from "../i18n/uiText";
import type { LangCode } from "../types/game";

interface Props {
  lang: LangCode;
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

/** Prevents blank screens when a lazy-loaded chunk fails offline or after a deploy. */
export class LazyErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Intentionally silent in production UI — offers clean reload action below.
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      const { lang } = this.props;
      return (
        <div className="card" role="alert" style={{ borderLeft: "3px solid var(--gold)", margin: "10px 0" }}>
          <strong style={{ display: "block", marginBottom: 4 }}>
            {pickLang(lang, {
              fr: "Module indisponible hors-ligne ou après une mise à jour.",
              en: "Module unavailable offline or after an update.",
              es: "Módulo no disponible sin conexión o tras actualizar.",
              pt: "Módulo indisponível offline ou após atualização.",
              ru: "Модуль недоступен офлайн или после обновления.",
              de: "Modul offline oder nach einem Update nicht verfügbar."
            })}
          </strong>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>
              {pickLang(lang, { fr: "↻ Actualiser", en: "↻ Refresh", es: "↻ Actualizar", pt: "↻ Atualizar", ru: "↻ Обновить", de: "↻ Aktualisieren" })}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => this.setState({ hasError: false })}>
              {pickLang(lang, { fr: "Réessayer", en: "Retry", es: "Reintentar", pt: "Tentar novamente", ru: "Повторить", de: "Erneut" })}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
