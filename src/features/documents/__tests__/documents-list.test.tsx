// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { ok } from "@/test/msw/handlers/auth";
import { okPaginated, mockDocument } from "@/test/msw/handlers/documents";
import DocumentsPage from "@/app/(app)/w/[workspaceId]/documents/page";

installRelativeFetchPatch();

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "ws-1" }),
  useRouter: () => ({ push: pushMock, replace: replaceMock, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams("status=ACTIVE&sort=updatedAt&order=desc&page=1"),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/features/workspaces", async () => {
  const actual = await vi.importActual<typeof import("@/features/workspaces")>("@/features/workspaces");
  return {
    ...actual,
    Can: ({ children }: { children: React.ReactNode }) => children,
  };
});

function renderPage() {
  const store = makeStore();
  return render(
    <Provider store={store}>
      <DocumentsPage />
    </Provider>,
  );
}

beforeEach(() => {
  pushMock.mockReset();
  replaceMock.mockReset();
  server.use(
    http.get("*/api/v1/auth/me", () => ok({ id: "user-1", name: "Test User", email: "test@example.com" })),
    http.get("*/api/v1/workspaces/:workspaceId", () =>
      ok({
        id: "ws-1",
        name: "Acme",
        settings: { aiEnabled: true },
        myRole: "OWNER",
        permissions: ["workspace:read", "document:write", "document:delete", "document:delete:own"],
      }),
    ),
  );
});

afterEach(() => {
  cleanup();
});

describe("DocumentsPage", () => {
  it("renders documents and filters", async () => {
    renderPage();

    expect(await screen.findByText("Supplier Agreement")).toBeInTheDocument();
    expect(screen.getByLabelText(/search title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^status$/i)).toHaveValue("ACTIVE");

    fireEvent.change(screen.getByLabelText(/search title/i), { target: { value: "Supplier" } });
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalled();
    });
  });

  it("creates a document from the dialog", async () => {
    let createBody: unknown = null;
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/documents", () => okPaginated([mockDocument])),
      http.post("*/api/v1/workspaces/:workspaceId/documents", async ({ request }) => {
        createBody = await request.json();
        return ok({ ...mockDocument, id: "doc-new", title: "New Doc", description: null, latestVersion: null });
      }),
    );

    renderPage();
    await screen.findByText("Supplier Agreement");

    fireEvent.click(await screen.findByRole("button", { name: /new document/i }, { timeout: 3000 }));
    const dialog = await screen.findByRole("dialog", { name: /create document/i });
    fireEvent.change(within(dialog).getByLabelText(/^title/i), { target: { value: "New Doc" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /^create document$/i }));

    await waitFor(() => {
      expect(createBody).toEqual({ title: "New Doc", description: undefined });
    });
  });
});
