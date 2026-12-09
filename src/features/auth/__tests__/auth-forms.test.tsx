// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { err, ok, mockUser } from "@/test/msw/handlers/auth";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { LoginForm } from "../components/LoginForm";
import { RegisterForm } from "../components/RegisterForm";
import { DemoButton } from "../components/DemoButton";

installRelativeFetchPatch();

const replaceMock = vi.fn();
const refreshMock = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock, push: vi.fn() }),
  useSearchParams: () => searchParams,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderWithStore(ui: React.ReactElement) {
  const store = makeStore();
  return {
    store,
    ...render(<Provider store={store}>{ui}</Provider>),
  };
}

beforeEach(() => {
  replaceMock.mockReset();
  refreshMock.mockReset();
  searchParams = new URLSearchParams();
  // clear cookies (jsdom)
  document.cookie.split(";").forEach((cookie) => {
    const eqPos = cookie.indexOf("=");
    const name = (eqPos > -1 ? cookie.slice(0, eqPos) : cookie).trim();
    if (name) document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
  });
});

afterEach(() => {
  cleanup();
});

describe("LoginForm", () => {
  it("shows validation errors and does not submit invalid input", async () => {
    renderWithStore(<LoginForm />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("maps INVALID_CREDENTIALS to a form error", async () => {
    server.use(
      http.post("*/api/v1/auth/csrf", () => ok({ csrfToken: "csrf-test-token" })),
      http.post("*/api/v1/auth/login", () =>
        err({ status: 401, errorCode: "INVALID_CREDENTIALS", message: "Invalid email or password." }),
      ),
    );

    renderWithStore(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "test@example.com" } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: "wrongpass" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("bootstraps CSRF on first login when cookie is missing and redirects to safe next", async () => {
    let csrfCalls = 0;
    let seenCsrfHeader: string | null = null;
    searchParams = new URLSearchParams("next=%2Fw%2Fws-1%2Fcomparisons%2Fcmp-1");

    server.use(
      http.get("*/api/v1/auth/csrf", () => {
        csrfCalls += 1;
        return ok({ csrfToken: "bootstrapped-token" });
      }),
      http.post("*/api/v1/auth/login", ({ request }) => {
        seenCsrfHeader = request.headers.get("X-CSRF-Token");
        return ok(mockUser);
      }),
    );

    renderWithStore(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "test@example.com" } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/w/ws-1/comparisons/cmp-1");
    });
    expect(csrfCalls).toBe(1);
    expect(seenCsrfHeader).toBe("bootstrapped-token");
  });

  it("ignores unsafe next and falls back to /workspaces", async () => {
    searchParams = new URLSearchParams("next=https%3A%2F%2Fevil.com");
    server.use(
      http.get("*/api/v1/auth/csrf", () => ok({ csrfToken: "csrf-test-token" })),
      http.post("*/api/v1/auth/login", () => ok(mockUser)),
    );

    renderWithStore(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "test@example.com" } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/workspaces");
    });
  });

  it("toggles password visibility with the show/hide button", () => {
    renderWithStore(<LoginForm />);

    const password = screen.getByLabelText(/^password/i);
    expect(password).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");

    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });
});

describe("RegisterForm", () => {
  it("maps EMAIL_TAKEN to a form error and keeps next on register link flow", async () => {
    searchParams = new URLSearchParams("next=%2Fworkspaces");
    server.use(
      http.get("*/api/v1/auth/csrf", () => ok({ csrfToken: "csrf-test-token" })),
      http.post("*/api/v1/auth/register", () =>
        err({ status: 409, errorCode: "EMAIL_TAKEN", message: "An account with this email already exists." }),
      ),
    );

    renderWithStore(<RegisterForm />);
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?next=%2Fworkspaces");

    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: "Test User" } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "test@example.com" } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("An account with this email already exists.");
    expect(replaceMock).not.toHaveBeenCalled();
  });
});

describe("DemoButton", () => {
  it("is hidden when demo is disabled", () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_ENABLED", "false");
    renderWithStore(<DemoButton />);
    expect(screen.queryByRole("button", { name: /try demo/i })).not.toBeInTheDocument();
  });

  it("starts demo and redirects to the comparison when enabled", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_ENABLED", "true");
    server.use(
      http.get("*/api/v1/auth/csrf", () => ok({ csrfToken: "csrf-test-token" })),
      http.post("*/api/v1/auth/demo", () =>
        ok({ user: mockUser, workspaceId: "ws-demo", comparisonId: "cmp-demo" }),
      ),
    );

    renderWithStore(<DemoButton />);
    fireEvent.click(screen.getByRole("button", { name: "Try demo" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/w/ws-demo/comparisons/cmp-demo");
    });
  });
});
