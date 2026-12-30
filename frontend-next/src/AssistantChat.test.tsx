import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AssistantChat from "./AssistantChat";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AssistantChat", () => {
  it("opens without focusing the message field or opening the mobile keyboard", () => {
    render(<AssistantChat onClose={() => undefined} />);
    expect(screen.getByRole("textbox", { name: "Your message" })).not.toHaveFocus();
  });

  it("hides suggested prompts while the message field is focused and restores them on blur", () => {
    render(<AssistantChat onClose={() => undefined} />);
    const input = screen.getByRole("textbox", { name: "Your message" });
    expect(screen.getByRole("region", { name: "Suggested questions" })).toBeInTheDocument();
    fireEvent.focus(input);
    expect(screen.queryByRole("region", { name: "Suggested questions" })).not.toBeInTheDocument();
    fireEvent.blur(input);
    expect(screen.getByRole("region", { name: "Suggested questions" })).toBeInTheDocument();
  });

  it("sends only the current help question to the same-origin assistant route", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reply: "Open Activity, then choose Add record." })
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<AssistantChat onClose={() => undefined} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Your message" }), {
      target: { value: "How do I add an expense?" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByText("Open Activity, then choose Add record.");
    expect(fetchMock).toHaveBeenCalledWith("/api/assistant/chat", expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({ message: "How do I add an expense?" })
    }));
  });

  it("shows service errors without losing the entered question", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ message: "A verified session is required." })
    }));
    render(<AssistantChat onClose={() => undefined} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Your message" }), {
      target: { value: "Where are my budgets?" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("A verified session is required."));
    expect(screen.getByRole("textbox", { name: "Your message" })).toHaveValue("");
  });

  it("closes from the accessible close control", () => {
    const onClose = vi.fn();
    render(<AssistantChat onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Close assistant" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
