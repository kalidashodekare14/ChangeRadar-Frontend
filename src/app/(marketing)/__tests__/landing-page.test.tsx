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

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }) => {
    const { priority: _priority, alt = "", ...rest } = props;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt} {...rest} />;
  },
}));

vi.mock("@/features/auth/components/DemoButton", () => ({
  DemoButton: () => <button type="button">Try demo</button>,
}));

import HomePage from "../page";

afterEach(() => {
  cleanup();
  cookiesHas.mockReset();
});

describe("Landing page", () => {
  it("renders key sections, trust badges, and logged-out CTAs", async () => {
    cookiesHas.mockReturnValue(false);
    const ui = await HomePage();
    render(ui);

    expect(
      screen.getByRole("heading", { level: 1, name: /Catch risky document changes/i }),
    ).toBeInTheDocument();

    // Trust badges
    expect(screen.getByText("Deterministic diff first")).toBeInTheDocument();
    expect(screen.getByText("AI is assistive, not a source of truth")).toBeInTheDocument();

    // Section headings (anchors/targets)
    expect(screen.getByRole("heading", { name: /Manual comparison is slow/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Everything needed for a practical change review/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /From two versions to a reviewed decision/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Made for documents where small changes carry real risk/i })).toBeInTheDocument();

    // Auth-aware CTAs (logged out)
    expect(screen.getAllByRole("link", { name: "Sign in" }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("link", { name: /Create account/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("button", { name: "Try demo" }).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole("link", { name: "Go to Dashboard" })).not.toBeInTheDocument();
  });

  it("shows dashboard CTA when logged in", async () => {
    cookiesHas.mockReturnValue(true);
    const ui = await HomePage();
    render(ui);

    expect(screen.getAllByRole("link", { name: "Go to Dashboard" }).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole("link", { name: /^Sign in$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try demo" })).not.toBeInTheDocument();
  });
});
