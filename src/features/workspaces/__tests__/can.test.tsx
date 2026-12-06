// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { ok, mockUser } from "@/test/msw/handlers/auth";
import { Can } from "../components/Can";

installRelativeFetchPatch();

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderWithStore(ui: React.ReactElement) {
  const store = makeStore();
  return render(<Provider store={store}>{ui}</Provider>);
}

beforeEach(() => {
  server.use(http.get("*/api/v1/auth/me", () => ok(mockUser)));
});

afterEach(() => {
  cleanup();
});

describe("Can", () => {
  it("renders children when permission is present", async () => {
    renderWithStore(
      <Can permission="workspace:update" permissions={["workspace:read", "workspace:update"]}>
        <button type="button">Save</button>
      </Can>,
    );

    expect(await screen.findByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("hides children when permission is missing", async () => {
    renderWithStore(
      <Can permission="workspace:update" permissions={["workspace:read"]} fallback={<span>No access</span>}>
        <button type="button">Save</button>
      </Can>,
    );

    expect(await screen.findByText("No access")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });

  it("allows document delete for owner-created document when user has document:delete:own", async () => {
    renderWithStore(
      <Can
        permission="document:delete"
        permissions={["workspace:read", "document:delete:own"]}
        ownerId={mockUser.id}
      >
        <button type="button">Delete</button>
      </Can>,
    );

    expect(await screen.findByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("hides document delete for non-owner document when user only has document:delete:own", async () => {
    renderWithStore(
      <Can
        permission="document:delete"
        permissions={["workspace:read", "document:delete:own"]}
        ownerId="someone-else"
        fallback={<span>Hidden</span>}
      >
        <button type="button">Delete</button>
      </Can>,
    );

    expect(await screen.findByText("Hidden")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("allows document delete when full document:delete permission is present", async () => {
    renderWithStore(
      <Can permission="document:delete" permissions={["document:delete"]} ownerId="someone-else">
        <button type="button">Delete</button>
      </Can>,
    );

    expect(await screen.findByRole("button", { name: "Delete" })).toBeInTheDocument();
  });
});
