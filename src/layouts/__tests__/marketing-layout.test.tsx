// @vitest-environment jsdom
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const cookiesHas = vi.fn();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    has: cookiesHas,
  }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

import { MarketingLayout } from "../MarketingLayout";

afterEach(() => {
  cleanup();
  cookiesHas.mockReset();
});

describe("MarketingLayout", () => {
  it("shows sign in and get started when logged out", async () => {
    cookiesHas.mockReturnValue(false);
    const ui = await MarketingLayout({ children: <div>content</div> });
    render(ui);

    const signInLinks = screen.getAllByRole("link", { name: "Sign in" });
    expect(signInLinks.length).toBeGreaterThanOrEqual(1);
    expect(signInLinks[0]).toHaveAttribute("href", "/login");
    const getStartedLinks = screen.getAllByRole("link", { name: "Get started" });
    expect(getStartedLinks.length).toBeGreaterThanOrEqual(1);
    expect(getStartedLinks[0]).toHaveAttribute("href", "/register");
    expect(screen.queryByRole("link", { name: "Dashboard" })).not.toBeInTheDocument();
  });

  it("shows dashboard when logged in", async () => {
    cookiesHas.mockReturnValue(true);
    const ui = await MarketingLayout({ children: <div>content</div> });
    render(ui);

    const dashboardLinks = screen.getAllByRole("link", { name: "Dashboard" });
    expect(dashboardLinks.length).toBeGreaterThanOrEqual(1);
    expect(dashboardLinks[0]).toHaveAttribute("href", "/workspaces");
    expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Get started" })).not.toBeInTheDocument();
  });
});
