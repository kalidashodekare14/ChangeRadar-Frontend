// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { makeStore } from "@/store/store";
import { DocumentUploadPanel } from "../components/DocumentUploadPanel";

const requestUploadUrlMock = vi.fn();
const completeUploadMock = vi.fn();
const triggerGetVersionMock = vi.fn();

vi.mock("../api", async () => {
  const actual = await vi.importActual<typeof import("../api")>("../api");
  return {
    ...actual,
    useRequestUploadUrlMutation: () => [requestUploadUrlMock, { isLoading: false }],
    useCompleteUploadMutation: () => [completeUploadMock, { isLoading: false }],
    useLazyGetDocumentVersionQuery: () => [triggerGetVersionMock, { isFetching: false }],
  };
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

class MockXHR {
  static instances: MockXHR[] = [];
  upload: { onprogress: ((e: any) => void) | null } = { onprogress: null };
  status = 200;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  method = "";
  url = "";
  headers: Record<string, string> = {};
  body: unknown = null;
  withCredentials = false;
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  send(body: unknown) {
    this.body = body;
    MockXHR.instances.push(this);
  }
  abort() {
    this.onabort?.();
  }
  triggerProgress(loaded: number, total: number) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total });
  }
  triggerLoad(status = 200) {
    this.status = status;
    this.onload?.();
  }
}

function renderPanel() {
  const store = makeStore();
  return render(
    <Provider store={store}>
      <DocumentUploadPanel workspaceId="ws-1" documentId="doc-1" />
    </Provider>,
  );
}

function getFileInput(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement | null;
  if (!input) throw new Error("file input not found");
  return input;
}

function unwrapResult<T>(data: T) {
  return {
    unwrap: async () => data,
  };
}
function unwrapReject(error: unknown) {
  return {
    unwrap: async () => {
      throw error;
    },
  };
}

beforeEach(() => {
  MockXHR.instances = [];
  requestUploadUrlMock.mockReset();
  completeUploadMock.mockReset();
  triggerGetVersionMock.mockReset();
  vi.stubGlobal("XMLHttpRequest", MockXHR as any);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("DocumentUploadPanel", () => {
  it("uploads a file, polls processing, and becomes ready", async () => {
    requestUploadUrlMock.mockReturnValue(unwrapResult({ uploadUrl: "https://storage.local/upload/1", uploadToken: "tok-1" }));
    completeUploadMock.mockReturnValue(
      unwrapResult({
        id: "ver-new",
        versionNumber: 2,
        originalFilename: "contract.pdf",
        mimeType: "application/pdf",
        fileSize: 5,
        processingStatus: "PENDING",
        errorCode: null,
        uploadedBy: { id: "u1", name: "Test User" },
        createdAt: "2026-12-01T10:00:00.000Z",
      }),
    );
    let polls = 0;
    triggerGetVersionMock.mockImplementation(() => {
      polls += 1;
      return unwrapResult({
        id: "ver-new",
        versionNumber: 2,
        originalFilename: "contract.pdf",
        mimeType: "application/pdf",
        fileSize: 5,
        processingStatus: polls > 1 ? "COMPLETED" : "PROCESSING",
        errorCode: null,
        uploadedBy: { id: "u1", name: "Test User" },
        createdAt: "2026-12-01T10:00:00.000Z",
      });
    });

    const { container } = renderPanel();
    const input = getFileInput(container);
    fireEvent.change(input, { target: { files: [new File(["hello"], "contract.pdf", { type: "application/pdf" })] } });

    await waitFor(() => expect(MockXHR.instances.length).toBe(1));

    const xhr = MockXHR.instances[0];
    expect(xhr.method).toBe("PUT");
    expect(xhr.url).toBe("https://storage.local/upload/1");
    expect(xhr.headers["Content-Type"]).toBe("application/pdf");

    xhr.triggerProgress(5, 10);
    await screen.findByText("50%");
    xhr.triggerLoad(200);

    await screen.findByText(/version is ready/i, {}, { timeout: 5000 });
    expect(screen.queryByText(/failed/i)).not.toBeInTheDocument();
  });

  it("shows duplicate version error and does not mark as ready", async () => {
    requestUploadUrlMock.mockReturnValue(unwrapResult({ uploadUrl: "https://storage.local/upload/1", uploadToken: "tok-dup" }));
    completeUploadMock.mockReturnValue(
      unwrapReject({ statusCode: 409, errorCode: "DUPLICATE_VERSION", message: "Duplicate version." }),
    );

    const { container } = renderPanel();
    const input = getFileInput(container);
    fireEvent.change(input, { target: { files: [new File(["x"], "same.pdf", { type: "application/pdf" })] } });

    await waitFor(() => expect(MockXHR.instances.length).toBe(1));
    MockXHR.instances[0].triggerLoad(200);

    expect(await screen.findByText(/identical to the latest version/i)).toBeInTheDocument();
    expect(screen.queryByText(/version is ready/i)).not.toBeInTheDocument();
  });

  it("cancels an in-progress upload", async () => {
    requestUploadUrlMock.mockReturnValue(unwrapResult({ uploadUrl: "https://storage.local/upload/1", uploadToken: "tok-cancel" }));

    const { container } = renderPanel();
    const input = getFileInput(container);
    fireEvent.change(input, { target: { files: [new File(["x"], "cancel.pdf", { type: "application/pdf" })] } });

    await waitFor(() => expect(MockXHR.instances.length).toBe(1));
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    const canceledMessages = await screen.findAllByText(/upload canceled/i);
    expect(canceledMessages.length).toBeGreaterThan(0);
    expect(screen.queryByText(/version is ready/i)).not.toBeInTheDocument();
  });

  it("rejects unsupported file types before requesting upload URL", async () => {
    const { container } = renderPanel();
    const input = getFileInput(container);
    fireEvent.change(input, { target: { files: [new File(["x"], "bad.exe", { type: "application/octet-stream" })] } });

    expect(await screen.findByText(/unsupported file type/i)).toBeInTheDocument();
    expect(requestUploadUrlMock).not.toHaveBeenCalled();
  });
});
