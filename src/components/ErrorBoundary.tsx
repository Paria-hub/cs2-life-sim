import { Component, type ErrorInfo, type ReactNode } from "react";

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
    return {
      hasError: true,
      message: import.meta.env.DEV ? (error.message || "Erreur inattendue.") : "Une erreur interne est survenue."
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

    return (
      <div className="app-shell">
        <div className="card start-wrap" role="alert" style={{ borderTop: "3px solid var(--red)" }}>
          <h1 className="title" style={{ marginBottom: 8 }}>
            Une erreur <span>est survenue</span>
          </h1>
          <p className="muted" style={{ marginBottom: 14 }}>
            Ta sauvegarde locale n&apos;est pas affectée. Tu peux réessayer ou recharger la page.
          </p>
          <div className="schedule-box" style={{ borderLeftColor: "var(--red)", marginBottom: 14, fontFamily: "var(--mono)", fontSize: 12 }}>
            {this.state.message}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              ↻ Recharger le jeu (F5)
            </button>
            <button type="button" className="btn" onClick={this.handleRecover}>
              Réessayer sans recharger
            </button>
          </div>
        </div>
      </div>
    );
  }
}
