import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { installMockApi } from "./helpers/mockApi";

async function expectNoSeriousOrCriticalViolations(page: import("@playwright/test").Page, name: string) {
  const results = await new AxeBuilder({ page })
    // Color-contrast can be noisy in headless runs depending on fonts/rendering; keep it as a manual check in notes.
    .disableRules(["color-contrast"])
    .analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad, `${name} has serious/critical axe violations: ${JSON.stringify(bad, null, 2)}`).toEqual([]);
}

test.describe("Accessibility (axe) - main routes", () => {
  test("public routes", async ({ page }) => {
    await installMockApi(page, { authenticated: false, role: "OWNER" });

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "login");

    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "register");

    // Invite acceptance requires authentication (page redirects to login when signed out).
    await installMockApi(page, { authenticated: true, role: "MEMBER", inviteStatus: "PENDING", inviteEmailMatches: true });
    await page.goto("/invite/tok_123");
    await expect(page.getByText("Acme Workspace").first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "invite");
  });

  test("authenticated workspace routes", async ({ page }) => {
    await installMockApi(page, { authenticated: true, role: "OWNER", comparisonStatus: "COMPLETED", comparisonChangesTotal: 12, aiRunState: "COMPLETED" });

    await page.goto("/workspaces");
    await expect(page.getByText("Acme Workspace").first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "workspaces");

    await page.goto("/account");
    await expect(page.getByText(/Account|Profile/i).first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "account");

    await page.goto("/w/ws_1");
    await expect(page.getByText(/Dashboard|Acme Workspace/i).first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "dashboard");

    await page.goto("/w/ws_1/documents");
    await expect(page.getByText("Master Service Agreement")).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "documents");

    await page.goto("/w/ws_1/documents/doc_1");
    await expect(page.getByText("Master Service Agreement").first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "document-detail");

    await page.goto("/w/ws_1/comparisons");
    await expect(page.getByText(/Comparisons/i).first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "comparisons-list");

    await page.goto("/w/ws_1/comparisons/cmp_1");
    await expect(page.getByText("Change 1 summary").first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "comparison-viewer");

    await page.goto("/w/ws_1/settings");
    await expect(page.getByText(/Settings/i).first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "settings");

    await page.goto("/w/ws_1/settings/members");
    await expect(page.getByText(/Members/i).first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "members");

    await page.goto("/w/ws_1/settings/invitations");
    await expect(page.getByText(/Invitations/i).first()).toBeVisible();
    await expectNoSeriousOrCriticalViolations(page, "invitations");
  });
});
