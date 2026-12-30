import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { getWorkspaceSnapshot } from "./transactions/store";
import { acquireWorkspaceWriteLock } from "./auth/workspace-write-gate";

describe("My Money Next staging Home", () => {
  beforeEach(() => {
    if (!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    if (!HTMLDialogElement.prototype.close) HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
    window.history.pushState({}, "", "/");
    localStorage.removeItem("mymoney-appearance");
    localStorage.removeItem("mymoney-dashboard-layout-v1");
  });

  it("opens and closes the app-help assistant without changing the selected workspace", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    expect(screen.getByRole("dialog", { name: "My Money assistant" })).toBeInTheDocument();
    expect(screen.getByText(/I can’t see your financial records/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close assistant" }));
    expect(screen.queryByRole("dialog", { name: "My Money assistant" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "See the whole picture." })).toBeInTheDocument();
  });

  it("locks the page behind the assistant and restores scrolling when it closes", () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    const originalPosition = document.body.style.position;
    const originalOverflow = document.documentElement.style.overflow;
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    expect(document.body.style.position).toBe("fixed");
    expect(document.body.style.overflow).toBe("hidden");
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.querySelector(".assistant-overlay")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close assistant" }));
    expect(document.body.style.position).toBe(originalPosition);
    expect(document.documentElement.style.overflow).toBe(originalOverflow);
    expect(scrollTo).toHaveBeenCalled();
  });

  it("renders the workspace-backed Dashboard as the default Home instead of legacy sample figures", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "See the whole picture." })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(document.querySelector(".dp-preview-tag")).toBeNull();
    expect(screen.getByText("Tracked account balances")).toBeInTheDocument();
    expect(screen.queryByText("Your money, in focus.")).not.toBeInTheDocument();
    expect(screen.queryByText("Sample data only · No account connected")).not.toBeInTheDocument();
  });

  it("keeps the primary navigation available and opens Activity and Accounts in the existing app", () => {
    render(<App />);
    let navigation = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(navigation).getByRole("button", { name: /Activity/ }));
    expect(screen.getByRole("heading", { name: "Activity" })).toBeInTheDocument();

    navigation = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(navigation).getByRole("button", { name: /Accounts/ }));
    expect(screen.getByRole("heading", { name: "Accounts" })).toBeInTheDocument();
  });

  it("scrolls to the top whenever a navigation tab is selected, including the already-active tab", () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    render(<App />);
    const navigation = within(screen.getByRole("navigation", { name: "Main navigation" }));
    fireEvent.click(navigation.getByRole("button", { name: "Activity" }));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });
    scrollTo.mockClear();
    fireEvent.click(navigation.getByRole("button", { name: "Activity" }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });
  });

  it("opens More and returns to the workspace-backed Home without a page reload", () => {
    render(<App />);
    let navigation = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(navigation).getByRole("button", { name: /More/ }));
    expect(screen.getByRole("heading", { name: "More" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Personal Lending/ })).toBeInTheDocument();

    navigation = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(navigation).getByRole("button", { name: /Home/ }));
    expect(screen.getByRole("heading", { name: "See the whole picture." })).toBeInTheDocument();
  });

  it("opens the existing Activity entry form immediately with the Dashboard-selected type without saving", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Add a record/ }));
    fireEvent.click(screen.getByRole("button", { name: /Income/ }));
    expect(screen.getByRole("heading", { name: "Activity" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "New transaction" })).toBeInTheDocument();
    expect(screen.getByLabelText("Type")).toHaveValue("Income");
    expect(getWorkspaceSnapshot().transactions).toHaveLength(2);
  });

  it("supports period selection, balance masking and the shared top-bar appearance switch", () => {
    render(<App />);
    fireEvent.change(screen.getByRole("combobox", { name: "Period" }), { target: { value: "Previous month" } });
    expect(screen.getByText("Your month, decoded.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Hide amounts/ }));
    expect(screen.getAllByText("••••••").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(document.querySelector(".dashboard-prototype[data-theme=\"dark\"]")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    expect(document.querySelector(".dp-customise .dp-appearance-row")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open Settings" }));
    expect(screen.queryByRole("heading", { name: "Appearance" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeInTheDocument();
  });
  it("keeps More last and preserves one replaceable contextual module tab", () => {
    render(<App />);
    let navigation = within(screen.getByRole("navigation", { name: "Main navigation" }));
    fireEvent.click(navigation.getByRole("button", { name: "More" }));
    fireEvent.click(screen.getByRole("button", { name: /Personal Lending/ }));
    expect(screen.getByRole("heading", { name: "Personal Lending" })).toBeInTheDocument();
    expect(window.location.search).toContain("section=lending");

    navigation = within(screen.getByRole("navigation", { name: "Main navigation" }));
    const tabs = navigation.getAllByRole("button").map((button) => button.textContent?.trim());
    expect(tabs).toEqual(["Home", "Activity", "Accounts", "Personal Lending", "More"]);
    expect(navigation.getByRole("button", { name: /Personal Lending/ })).toHaveClass("active");

    fireEvent.click(navigation.getByRole("button", { name: "More" }));
    expect(screen.getByRole("heading", { name: "More" })).toBeInTheDocument();
    navigation = within(screen.getByRole("navigation", { name: "Main navigation" }));
    expect(navigation.getByRole("button", { name: /Personal Lending/ })).not.toHaveClass("active");
    expect(navigation.getAllByRole("button").slice(-1)[0]).toHaveAccessibleName("More");

    fireEvent.click(screen.getByRole("button", { name: /Budgets/ }));
    navigation = within(screen.getByRole("navigation", { name: "Main navigation" }));
    expect(navigation.getByRole("button", { name: /Budgets/ })).toHaveClass("active");
    expect(navigation.queryByRole("button", { name: /Personal Lending/ })).not.toBeInTheDocument();
    expect(navigation.getAllByRole("button").slice(-1)[0]).toHaveAccessibleName("More");
  });

  it("applies the selected appearance to the shared shell and Lending forms", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    fireEvent.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: /Activity/ }));
    expect(screen.getByRole("heading", { name: "Activity" })).toBeInTheDocument();
    expect(document.querySelector('.app-shell[data-theme="dark"]')).toBeTruthy();
    expect(document.querySelectorAll(".tw-activity-summary-card > strong").length).toBeGreaterThanOrEqual(2);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: /More/ }));
    fireEvent.click(screen.getByRole("button", { name: /Personal Lending/ }));
    expect(screen.getByRole("button", { name: /Back to More/ })).toBeInTheDocument();
    expect(document.querySelector('.app-shell[data-theme="dark"]')).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /New loan/ }));
    expect(screen.getByRole("dialog")).toHaveClass("ds-dialog");
    expect(screen.getByLabelText("Borrower name").closest("form")).toHaveClass("lend-form");
    expect(screen.getByRole("button", { name: "Save loan" })).toHaveClass("ds-button");
  });

  it("opens the functional Investments workspace and saves a holding with a dated valuation", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    window.history.pushState({}, "", "/?section=investments");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Investments" })).toBeInTheDocument();
    expect(screen.queryByText("Navigation ready · Module not implemented")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add holding/ }));
    fireEvent.change(screen.getByLabelText("Exact fund / scheme name"), { target: { value: "Test Index Fund" } });
    fireEvent.click(screen.getByText(/More Mutual Fund details/));
    expect(screen.getByLabelText("AMC")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("AMC"), { target: { value: "Sample AMC" } });
    fireEvent.change(screen.getByLabelText("Invested amount (₹)"), { target: { value: "10000" } });
    fireEvent.change(screen.getByLabelText("Opening current value (₹)"), { target: { value: "10500" } });
    fireEvent.change(screen.getByLabelText(/Opening valuation date/), { target: { value: "2026-12-01" } });
    await waitFor(() => expect(screen.getByRole("button", { name: "Create holding" })).not.toBeDisabled());
    fireEvent.click(screen.getByRole("button", { name: "Create holding" }));
    expect(screen.getByRole("button", { name: /Test Index Fund/ })).toBeInTheDocument();
    expect(screen.getByText("Sample AMC")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Edit details/ }));
    fireEvent.change(screen.getByLabelText("Investment type"), { target: { value: "Stocks" } });
    expect(screen.getByLabelText("Ticker / symbol")).toBeInTheDocument();
    expect(screen.queryByLabelText("AMC")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.change(screen.getByLabelText("Current value (₹)"), { target: { value: "11250" } });
    fireEvent.click(screen.getByRole("button", { name: "Save valuation" }));
    expect(screen.getByText(/Valuation saved/)).toBeInTheDocument();
    expect(screen.getAllByText("₹11,250.00").length).toBeGreaterThan(0);
  });

  it("restores the selected workspace when browser history changes", () => {
    render(<App />);
    window.history.pushState({ section: "lending" }, "", "/?section=lending");
    fireEvent.popState(window);
    expect(screen.getByRole("heading", { name: "Personal Lending" })).toBeInTheDocument();
    window.history.pushState({ section: "more" }, "", "/?section=more");
    fireEvent.popState(window);
    expect(screen.getByRole("heading", { name: "More" })).toBeInTheDocument();
  });
  it("opens Reports from More and switches into the functional Spending Analysis view", () => {
    window.history.pushState({}, "", "/?section=reports");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Reports" })).toBeInTheDocument();
    expect(screen.getByLabelText("Reporting month")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /CSV/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Spending analysis" }));
    expect(screen.getByRole("heading", { name: "Follow the details." })).toBeInTheDocument();
    expect(screen.getByText("Total spending")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Back to More/ }));
    expect(screen.getByRole("heading", { name: "More" })).toBeInTheDocument();
  });

  it("uses the shared outlined interactive icons for every More shortcut", () => {
    render(<App />);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: "More" }));
    const shortcuts = screen.getAllByRole("button").filter((button) => button.classList.contains("more-menu-card"));
    expect(shortcuts).toHaveLength(10);
    shortcuts.forEach((shortcut) => {
      expect(shortcut.querySelector("svg.tab-icon")).toBeInTheDocument();
      expect(shortcut.querySelector(".more-menu-icon")).toBeInTheDocument();
    });
    fireEvent.click(shortcuts.find((shortcut) => shortcut.textContent?.includes("Investments"))!);
    expect(screen.getByRole("heading", { name: "Investments" })).toBeInTheDocument();
  });

  it("renders the shared outlined icons across desktop and mobile navigation", () => {
    render(<App />);
    const desktopNav = screen.getByRole("navigation", { name: "Workspace navigation" });
    const mobileNav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(desktopNav.querySelectorAll("svg.tab-icon")).toHaveLength(4);
    expect(mobileNav.querySelectorAll("svg.tab-icon")).toHaveLength(4);
    expect(within(mobileNav).getByRole("button", { name: "Home" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(within(mobileNav).getByRole("button", { name: "Activity" }));
    expect(within(mobileNav).getByRole("button", { name: "Activity" })).toHaveAttribute("aria-current", "page");
  });

  it("uses the shared outlined interactive icons for every More shortcut", () => {
    render(<App />);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: "More" }));
    const shortcuts = document.querySelectorAll("button.more-menu-card");
    expect(shortcuts).toHaveLength(10);
    shortcuts.forEach((shortcut) => {
      expect(shortcut.querySelector("svg.tab-icon")).toBeInTheDocument();
      expect(shortcut.querySelector(".more-menu-icon")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Reports/ }));
    expect(screen.getByRole("heading", { name: "Reports" })).toBeInTheDocument();
    expect(screen.getByLabelText("Reporting month")).toBeInTheDocument();
  });

  it("shows a persistent app-wide read-only notice during an exclusive operation", () => {
    const release = acquireWorkspaceWriteLock("Synthetic import verification");
    try {
      render(<App />);
      expect(screen.getByRole("status")).toHaveTextContent("Workspace temporarily read-only");
      expect(screen.getByRole("status")).toHaveTextContent("Synthetic import verification");
      act(() => release());
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    } finally {
      release();
    }
  });

});
