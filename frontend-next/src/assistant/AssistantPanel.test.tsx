import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AssistantPanel from "./AssistantPanel";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("My Money assistant panel", () => {
  it("opens with help-only privacy guidance and suggested questions", () => {
    render(<AssistantPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    expect(screen.getByRole("dialog", { name: "My Money assistant" })).toBeInTheDocument();
    expect(screen.getByText(/cannot see your accounts or transactions/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /How do I export a backup/ })).toBeInTheDocument();
  });

  it("sends only the current message to the same-origin assistant endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ reply: "Open Settings, then choose Export local data." }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AssistantPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Message the assistant" }), { target: { value: "How do I back up my data?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.getByText("Open Settings, then choose Export local data.")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/assistant/chat", expect.objectContaining({
      method: "POST", credentials: "same-origin", body: JSON.stringify({ message: "How do I back up my data?" })
    }));
  });

  it("shows a safe sign-in message when the Worker rejects an unauthenticated request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "A verified session is required." }), { status: 401 })));
    render(<AssistantPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Open My Money assistant" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Message the assistant" }), { target: { value: "Where are reports?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/sign in with your passkey/i));
  });
});
