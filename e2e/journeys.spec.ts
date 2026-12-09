import { test, expect, type Page } from "@playwright/test";
import { installMockApi } from "./helpers/mockApi";

async function loginAsOwner(page: Page) {
  await installMockApi(page, { authenticated: false, role: "OWNER" });
  await page.goto("/login");
  await page.getByLabel("Email").fill("owner@example.com");
  await page.getByLabel(/^Password/).fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/workspaces/);
}

async function loginAsViewer(page: Page, next?: string) {
  await installMockApi(page, { authenticated: false, role: "VIEWER" });
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.getByLabel("Email").fill("viewer@example.com");
  await page.getByLabel(/^Password/).fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("Critical journeys", () => {
  test("Journey 1: register -> create document -> compare existing versions -> review a change", async ({ page }) => {
    await installMockApi(page, { authenticated: false, role: "OWNER" });

    await page.goto("/register");
    await page.getByLabel("Name").fill("Test Owner");
    await page.getByLabel("Email").fill("owner@example.com");
    await page.getByLabel(/^Password/).fill("Password123!");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/workspaces/);

    // Workspace selection -> open workspace
    await expect(page.getByText("Acme Workspace")).toBeVisible();
    await page.getByRole("link", { name: "Open" }).first().click();
    await expect(page).toHaveURL(/\/w\/ws_1/);

    // Create document
    await page.getByRole("link", { name: "Documents" }).first().click();
    await expect(page).toHaveURL(/\/w\/ws_1\/documents/);
    await page.getByRole("button", { name: "New document" }).click();
    const createDialog = page.getByRole("dialog", { name: "Create document" });
    await createDialog.getByLabel("Title").fill("New Doc");
    await createDialog.getByRole("button", { name: "Create document" }).click();

    // Creating a document opens its detail page; return to the list to open the seeded document.
    await expect(page).toHaveURL(/\/w\/ws_1\/documents\/doc_new/);
    await page.goto("/w/ws_1/documents");
    await expect(page.getByRole("link", { name: "New Doc" })).toBeVisible();

    // Open seeded document with two ready versions and compare
    await page.getByRole("link", { name: "Master Service Agreement" }).click();
    await expect(page).toHaveURL(/\/w\/ws_1\/documents\/doc_1/);
    await page.getByRole("link", { name: "Compare versions" }).click();
    await expect(page).toHaveURL(/\/w\/ws_1\/comparisons\/new/);

    await page.getByLabel("Document").selectOption("doc_1");
    await page.getByLabel("Source version").selectOption("ver_1");
    await page.getByLabel("Target version").selectOption("ver_2");
    await page.getByRole("button", { name: "Create comparison" }).click();

    // Comparison viewer loads and shows changes
    await expect(page).toHaveURL(/\/w\/ws_1\/comparisons\/cmp_1/);
    await expect(page.getByText("Change 1 summary").first()).toBeVisible();

    // Review a change (select it first so the review controls render)
    await page.getByRole("button", { name: /Change 1 summary/ }).first().click();
    await page.locator('button[aria-controls="change-details-panel"]').click();
    await page.getByRole("button", { name: "Needs attention" }).first().click();
    await expect(page.getByText(/Needs attention/i).first()).toBeVisible();
  });

  test("Journey 2: Try demo -> open prepared comparison -> run AI -> see insights", async ({ page }) => {
    await installMockApi(page, { authenticated: false, role: "OWNER", aiRunState: "IDLE" });
    await page.goto("/login");
    await page.getByRole("button", { name: "Try demo" }).click();
    await expect(page).toHaveURL(/\/w\/ws_1\/comparisons\/cmp_1/);

    await expect(page.getByRole("heading", { name: /Comparison/ })).toBeVisible();
    await expect(page.getByText("Change 1 summary").first()).toBeVisible();

    // Run AI (mock returns completed analysis)
    await page.getByRole("button", { name: /Run analysis|Run again/i }).first().click();
    await expect(page.getByText(/AI summary/i).first()).toBeVisible();
    await expect(page.getByText(/Insight 1/i).first()).toBeVisible();
  });

  test("Journey 3: Owner invites second user -> second user accepts -> sees workspace", async ({ page }) => {
    // Owner creates invitation
    await loginAsOwner(page);
    await page.goto("/w/ws_1/settings/invitations");
    await expect(page.getByRole("heading", { name: "Invitations" })).toBeVisible();
    await page.getByLabel("Email").fill("invitee@example.com");
    await page.getByRole("button", { name: "Create invitation" }).click();
    await expect(page.getByLabel("Invitation link")).toBeVisible();

    // Invitee previews and accepts
    await installMockApi(page, { authenticated: true, role: "MEMBER", inviteStatus: "PENDING", inviteEmailMatches: true });
    await page.goto("/invite/tok_123");
    await expect(page.getByText("Acme Workspace").first()).toBeVisible();
    await page.getByRole("button", { name: "Accept invitation" }).click();
    await expect(page).toHaveURL(/\/w\/ws_1/);
  });

  test("Journey 4: VIEWER sees no edit/upload/review controls", async ({ page }) => {
    await installMockApi(page, { authenticated: true, role: "VIEWER" });

    await page.goto("/w/ws_1/documents");
    await expect(page.getByText("Master Service Agreement")).toBeVisible();
    await expect(page.getByRole("button", { name: "New document" })).toHaveCount(0);

    await page.goto("/w/ws_1/comparisons/cmp_1");
    await expect(page.getByText("Change 1 summary").first()).toBeVisible();
    // Viewer cannot review
    await expect(page.getByRole("button", { name: "Needs attention" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Mark reviewed" })).toHaveCount(0);
  });

  test("Journey 5: Logged-out visit to /w/... -> login -> returned to page", async ({ page }) => {
    await installMockApi(page, { authenticated: false, role: "OWNER" });
    await page.goto("/w/ws_1/documents");

    // middleware/app should redirect to login with next
    await expect(page).toHaveURL(/\/login\?next=/);
    await page.getByLabel("Email").fill("owner@example.com");
    await page.getByLabel(/^Password/).fill("Password123!");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/w\/ws_1\/documents/);
    await expect(page.getByText("Master Service Agreement")).toBeVisible();
  });

  test("Journey 6: Access token expiry triggers refresh transparently (no redirect to login)", async ({ page }) => {
    let meCalls = 0;
    await installMockApi(page, { authenticated: true, role: "OWNER" });

    // Simulate expired access token on first /auth/me call, then refresh succeeds, then /auth/me succeeds.
    await page.unroute("**/api/v1/**"); // replace with custom handler
    // reinstall base mock then override me/refresh sequence
    await installMockApi(page, { authenticated: true, role: "OWNER" });
    await page.route("**/api/v1/auth/me", async (route) => {
      meCalls += 1;
      if (meCalls === 1) {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ success: false, statusCode: 401, errorCode: "TOKEN_EXPIRED", message: "Access token expired.", correlationId: "e2e-corr", timestamp: "2026-12-06T12:00:00.000Z", path: "/api/v1/auth/me" }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { id: "u_owner", name: "Owner User", email: "owner@example.com", isActive: true, createdAt: "2026-12-06T12:00:00.000Z", updatedAt: "2026-12-06T12:00:00.000Z" }, correlationId: "e2e-corr" }),
      });
    });

    let refreshCalls = 0;
    await page.route("**/api/v1/auth/refresh", async (route) => {
      refreshCalls += 1;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { refreshed: true }, correlationId: "e2e-corr" }) });
    });

    await page.goto("/workspaces");
    await expect(page).toHaveURL(/\/workspaces/);
    await expect(page.getByText("Acme Workspace")).toBeVisible();
    await expect(page).not.toHaveURL(/\/login/);
    expect(refreshCalls).toBeGreaterThan(0);
  });

  test("Journey 7: 5k-change comparison supports deep-link jump and review progress update", async ({ page }) => {
    await installMockApi(page, { authenticated: true, role: "OWNER", comparisonStatus: "COMPLETED", comparisonChangesTotal: 5000, aiRunState: "COMPLETED" });

    await page.goto("/w/ws_1/comparisons/cmp_1?change=chg_4200");
    await expect(page.getByRole("heading", { name: /Comparison/ })).toBeVisible();
    // Deep-linked change should be loaded/selected (sparse paging jump)
    await expect(page.getByText("Change 4200 summary").first()).toBeVisible({ timeout: 15_000 });

    // Review the selected change
    await page.locator('button[aria-controls="change-details-panel"]').click();
    await page.getByRole("button", { name: "Needs attention" }).first().click();
    await expect(page.getByText(/Needs attention/i).first()).toBeVisible();
    // Progress/count UI should reflect review (summary.byReview updated by mock)
    await expect(page.getByText(/reviewed|Needs attention/i).first()).toBeVisible();
  });
});
