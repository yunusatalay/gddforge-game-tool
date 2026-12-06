import { Component, type ReactNode } from "react";
import { detectLang, dicts } from "@/lib/i18n";

/** Shows a way back instead of a blank page when rendering throws. Drafts are already in localStorage. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const t = dicts[detectLang()];
    return (
      <main role="alert" className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md space-y-4 text-center">
          <h1 className="font-display text-2xl text-foreground">{t.crashTitle}</h1>
          <p className="text-sm text-muted-foreground">{t.crashDesc}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-cat-primary h-10 px-5 rounded-full text-sm font-medium focus-ring"
          >
            {t.crashReload}
          </button>
        </div>
      </main>
    );
  }
}
