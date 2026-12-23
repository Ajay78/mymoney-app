import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("My Money Next foundation", () => {
  it("renders the mock-only foundation status", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /a clearer relationship with your money starts here/i }),
    ).toBeInTheDocument();

    expect(screen.getByTestId("foundation-status")).toHaveTextContent(
      "Running locally with synthetic preview content only",
    );

    expect(screen.getByText("Mock environment")).toBeInTheDocument();
  });
});