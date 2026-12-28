import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "An unexpected interface error occurred.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("OBSCURA UI ErrorBoundary:", error, info);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-canvas px-6 text-ink">
          <section className="w-full max-w-lg border hairline-strong bg-canvas-pure p-10">
            <p className="font-mono text-[11px] uppercase tracking-editorial text-amber-brand-deep">
              Interface Recovery
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink">
              Something interrupted the view.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-amber relative mt-8 rounded-md px-5 py-2.5 text-xs font-semibold uppercase tracking-editorial"
            >
              Reload Application
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
