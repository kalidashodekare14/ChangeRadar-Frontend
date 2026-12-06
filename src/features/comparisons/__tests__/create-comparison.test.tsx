// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { ok } from "@/test/msw/handlers/auth";
import { mockVersionCompleted } from "@/test/msw/handlers/documents";
import { CreateComparisonForm } from "../components/CreateComparisonForm";

installRelativeFetchPatch();

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, back: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderForm() {
  const store = makeStore();
  return render(
    <Provider store={store}>
      <CreateComparisonForm workspaceId="ws-1" documentId="doc-1" />
    </Provider>,
  );
}

describe("CreateComparisonForm", () => {
  beforeEach(() => {
    pushMock.mockReset();
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/documents/:documentId/versions", () =>
        ok([
          { ...mockVersionCompleted, id: "ver-1", versionNumber: 1 },
          { ...mockVersionCompleted, id: "ver-2", versionNumber: 2, originalFilename: "agreement-v2.pdf" },
        ]),
      ),
    );
  });
  afterEach(() => cleanup());

  it("validates required fields and prevents same-version comparison", async () => {
    renderForm();
    expect((await screen.findAllByRole('option', { name: /v1/i })).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /create comparison/i }));
    expect(await screen.findByText(/source version is required/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/source version/i), { target: { value: "ver-1" } });
    fireEvent.change(screen.getByLabelText(/target version/i), { target: { value: "ver-1" } });
    fireEvent.click(screen.getByRole("button", { name: /create comparison/i }));

    expect(await screen.findByText(/must be different/i)).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("submits and navigates to the new comparison", async () => {
    let body: any = null;
    server.use(
      http.post("*/api/v1/workspaces/:workspaceId/comparisons", async ({ request }) => {
        body = await request.json();
        return ok({
          id: "cmp-new",
          status: "QUEUED",
          errorCode: null,
          document: { id: "doc-1", title: "Supplier Agreement" },
          sourceVersion: { id: "ver-1", versionNumber: 1 },
          targetVersion: { id: "ver-2", versionNumber: 2 },
          createdBy: { id: "u1", name: "Test" },
          createdAt: new Date().toISOString(),
          completedAt: null,
          summary: null,
        });
      }),
    );

    renderForm();
    expect((await screen.findAllByRole('option', { name: /v2/i })).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText(/source version/i), { target: { value: "ver-1" } });
    fireEvent.change(screen.getByLabelText(/target version/i), { target: { value: "ver-2" } });
    fireEvent.click(screen.getByLabelText(/ignore whitespace/i));
    fireEvent.click(screen.getByRole("button", { name: /create comparison/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/w/ws-1/comparisons/cmp-new"));
    expect(body.documentId).toBe("doc-1");
    expect(body.sourceVersionId).toBe("ver-1");
    expect(body.targetVersionId).toBe("ver-2");
    expect(body.configuration).toEqual({ ignoreWhitespace: true, ignoreCase: false });
  });
});

