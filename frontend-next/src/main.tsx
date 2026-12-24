import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import DesignSystemPreview from "./design-system/DesignSystemPreview";
import DashboardPrototype from "./dashboard/DashboardPrototype";
import TransactionsAccountsPrototype from "./transactions/TransactionsAccountsPrototype";
import "./design-system/tokens.css";
import "./styles.css";

const showcase = new URLSearchParams(window.location.search).get("showcase");
const screen = showcase === "design-system" ? <DesignSystemPreview /> : showcase === "dashboard" ? <DashboardPrototype /> : showcase === "transactions-accounts" ? <TransactionsAccountsPrototype /> : <App />;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>{screen}</React.StrictMode>,
);
