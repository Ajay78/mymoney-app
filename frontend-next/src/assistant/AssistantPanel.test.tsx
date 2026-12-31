import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AssistantPanel from "./AssistantPanel";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("My Money assistant panel", () => {
  it("opens with help-only privacy guidance and suggested questions", () => {
    render(<AssistantPanel section="dashboard" />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    expect(screen.getByRole("dialog", { name: "My Money assistant" })).toBeInTheDocument();
    expect(screen.getByText("Privacy & how access works")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Privacy & how access works"));
    expect(screen.getByText(/read financial information across your My Money workspace/i)).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Allow read-only financial access/i })).not.toBeChecked();
    expect(screen.getByText("Off · Financial data stays private")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Share current section/i })).not.toBeChecked();
    expect(screen.getByText("Off · Section context not shared")).toBeInTheDocument();
    expect(screen.getByText("Explore Home").closest("details")).not.toHaveAttribute("open");
    expect(screen.getByRole("button", { name: /How do I export a backup/ })).toBeInTheDocument();
  });

  it("shows section-aware quick actions and requires financial consent before running them", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ reply: "Your recorded principal outstanding is ₹100.00." }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AssistantPanel section="lending" />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    const action = screen.getByRole("button", { name: /Show borrowers with outstanding balances/ });
    fireEvent.click(action);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/Enable read-only financial access/i);
    fireEvent.click(screen.getByRole("checkbox", { name: /Allow read-only financial access/i }));
    fireEvent.click(action);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ message: "Show borrowers with outstanding balances", financialConsent: true });
  });


  it("renders selectable loan cards and sends the selected loan as a follow-up", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        reply: "I found multiple lending records for Akshay Hagawane. Which one do you mean?",
        interaction: { type: "loan_choice", title: "Choose the loan", options: [
          { label: "Loan 1", date: "2026-10-01", principal: "₹5,000.00", purpose: "Medical", value: "The first one" },
          { label: "Loan 2", date: "2026-12-01", principal: "₹2,000.00", purpose: "Education", value: "The second one" }
        ] }
      }), { status: 200, headers: { "Content-Type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ reply: "Principal outstanding is ₹4,000.00." }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AssistantPanel section="lending" />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Allow read-only financial access/i }));
    const input = screen.getByRole("textbox", { name: "Message the assistant" });
    fireEvent.change(input, { target: { value: "Akshay Hagawane total outstanding" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    const choice = await screen.findByRole("button", { name: /Loan 2.*2026-12-01.*₹2,000.00.*Education.*View outstanding/i });
    fireEvent.click(choice);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).message).toBe("The second one");
    expect(await screen.findByText("Principal outstanding is ₹4,000.00.")).toBeInTheDocument();
  });

  it("sends only the current message to the same-origin assistant endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ reply: "Open Settings, then choose Export local data." }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AssistantPanel section="dashboard" />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Message the assistant" }), { target: { value: "How do I back up my data?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.getByText("Open Settings, then choose Export local data.")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/assistant/chat", expect.objectContaining({
      method: "POST", credentials: "same-origin", body: JSON.stringify({ message: "How do I back up my data?", history: [] })
    }));
  });


  it("sends the previous clarification turn with the user's follow-up", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ reply: "I found multiple lending records for Akshay Hagawane. Which one do you mean? 1. 2026-10-01; 2. 2026-12-01." }), { status: 200, headers: { "Content-Type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ reply: "Principal outstanding is ₹4,000.00." }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AssistantPanel section="lending" />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Allow read-only financial access/i }));
    const input = screen.getByRole("textbox", { name: "Message the assistant" });
    fireEvent.change(input, { target: { value: "Akshay Hagawane total outstanding" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.getByText(/I found multiple lending records for Akshay/i)).toBeInTheDocument());
    fireEvent.change(input, { target: { value: "The first one" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.getByText(/Principal outstanding is ₹4,000.00/i)).toBeInTheDocument());
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      message: "The first one",
      history: [
        { role: "user", content: "Akshay Hagawane total outstanding" },
        { role: "assistant", content: "I found multiple lending records for Akshay Hagawane. Which one do you mean? 1. 2026-10-01; 2. 2026-12-01." }
      ],
      financialConsent: true
    });
  });

  it("shares only the allowlisted current section after explicit opt-in", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ reply: "Open the current section." }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AssistantPanel section="investments" />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Share current section/i }));
    expect(screen.getByText(/On · Sharing Investments with each message/i)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Message the assistant" }), { target: { value: "How do I link activity?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ message: "How do I link activity?", history: [], screenContext: "investments" });
  });

  it("shows a safe sign-in message when the Worker rejects an unauthenticated request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "A verified session is required." }), { status: 401 })));
    render(<AssistantPanel section="dashboard" />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Message the assistant" }), { target: { value: "Where are reports?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/sign in with your passkey/i));
  });

  it("sends financial consent only after opt-in and resets it when the panel closes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ reply: "Your recorded expenses total ₹100.00." }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AssistantPanel section="dashboard" />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Allow read-only financial access/i }));
    fireEvent.change(screen.getByRole("textbox", { name: "Message the assistant" }), { target: { value: "How much did I spend this month?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ message: "How much did I spend this month?", history: [], financialConsent: true });
    fireEvent.click(screen.getByRole("button", { name: "Close assistant" }));
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    expect(screen.getByRole("checkbox", { name: /Allow read-only financial access/i })).not.toBeChecked();
  });

});
