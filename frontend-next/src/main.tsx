import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import DesignSystemPreview from "./design-system/DesignSystemPreview";
import "./design-system/tokens.css";
import "./styles.css";

const isDesignSystemPreview = new URLSearchParams(window.location.search).get("showcase") === "design-system";
const screen = isDesignSystemPreview ? <DesignSystemPreview /> : <App />;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>{screen}</React.StrictMode>,
);
