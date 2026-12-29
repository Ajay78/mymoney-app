import { Component, type ErrorInfo, type ReactNode } from "react";

type AppErrorBoundaryProps = { children: ReactNode };
type AppErrorBoundaryState = { hasError: boolean };

export default class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("My Money could not render the app.", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main role="alert" style={{ minHeight: "100dvh", display: "grid", placeContent: "center", padding: 24, boxSizing: "border-box", background: "#f5f7f6", color: "#172b36", fontFamily: "system-ui, sans-serif" }}>
          <section style={{ width: "min(100%, 420px)", textAlign: "center" }}>
            <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em" }}>MY MONEY</p>
            <h1 style={{ fontSize: 24, marginBottom: 8 }}>We couldn’t load this screen</h1>
            <p style={{ lineHeight: 1.55, color: "#52616b" }}>Your saved financial data has not been changed. Reload My Money to try again.</p>
            <button type="button" onClick={() => window.location.reload()} style={{ marginTop: 12, minHeight: 48, padding: "0 22px", border: 0, borderRadius: 12, background: "#176e56", color: "#fff", fontWeight: 700, fontSize: 16 }}>Reload My Money</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
