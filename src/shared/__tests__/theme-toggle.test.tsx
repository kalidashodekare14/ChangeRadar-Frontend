// @vitest-environment jsdom
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "next-themes";
import { ThemeToggle } from "../ThemeToggle";

afterEach(() => {
  cleanup();
  window.localStorage?.clear?.();
  document.documentElement.className = "";
  document.documentElement.style.colorScheme = "";
});

function renderToggle(defaultTheme: "light" | "dark" | "system" = "system") {
  return render(
    <ThemeProvider attribute="class" defaultTheme={defaultTheme} enableSystem>
      <ThemeToggle />
    </ThemeProvider>,
  );
}

describe("ThemeToggle", () => {
  it("renders a theme button and exposes light, dark, and system choices", async () => {
    renderToggle("light");

    const trigger = await screen.findByRole("button", { name: /change theme/i });
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);

    expect(await screen.findByRole("menuitemradio", { name: "Light" })).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: "Dark" })).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: "System" })).toBeInTheDocument();
  });

  it("switches the selected theme", async () => {
    renderToggle("light");

    const trigger = await screen.findByRole("button", { name: /change theme/i });
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);

    const darkOption = await screen.findByRole("menuitemradio", { name: "Dark" });
    fireEvent.click(darkOption);

    expect(await screen.findByRole("button", { name: /Theme: Dark/i })).toBeInTheDocument();
  });
});
