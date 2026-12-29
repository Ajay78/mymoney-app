import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AppErrorBoundary from "./AppErrorBoundary";
import DesignSystemPreview from "./design-system/DesignSystemPreview";
import DashboardPrototype from "./dashboard/DashboardPrototype";
import "./design-system/tokens.css";
import "./styles.css";
import "./design-system/app-wide-consistency.css";

const showcase = new URLSearchParams(window.location.search).get("showcase");
const screen = showcase === "design-system" ? <DesignSystemPreview /> : showcase === "dashboard" ? <DashboardPrototype /> : <App />;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppErrorBoundary>{screen}</AppErrorBoundary>
  </React.StrictMode>,
);
