import { describe, expect, it } from "vitest";
import {
  buildLoginRedirectUrl,
  getRouteProtectionDecision,
  isGuestOnlyPath,
  isProtectedPath,
  resolvePostAuthRedirect,
} from "../routeProtection";

describe("routeProtection", () => {
  it("identifies protected paths", () => {
    expect(isProtectedPath("/workspaces")).toBe(true);
    expect(isProtectedPath("/workspaces/123")).toBe(true);
    expect(isProtectedPath("/account")).toBe(true);
    expect(isProtectedPath("/w/ws-1")).toBe(true);
    expect(isProtectedPath("/login")).toBe(false);
    expect(isProtectedPath("/")).toBe(false);
  });

  it("identifies guest-only paths", () => {
    expect(isGuestOnlyPath("/login")).toBe(true);
    expect(isGuestOnlyPath("/register")).toBe(true);
    expect(isGuestOnlyPath("/workspaces")).toBe(false);
  });

  it("builds login redirect with safe next path", () => {
    const url = new URL("http://localhost:3000/w/ws-1/comparisons/123?tab=ai#section");
    const redirect = buildLoginRedirectUrl(url);
    expect(redirect).toBe(
      "http://localhost:3000/login?next=%2Fw%2Fws-1%2Fcomparisons%2F123%3Ftab%3Dai%23section",
    );
  });

  it("drops unsafe next values", () => {
    expect(resolvePostAuthRedirect("https://evil.com")).toBe("/workspaces");
    expect(resolvePostAuthRedirect("//evil.com")).toBe("/workspaces");
    expect(resolvePostAuthRedirect("/login")).toBe("/workspaces");
    expect(resolvePostAuthRedirect("/register")).toBe("/workspaces");
    expect(resolvePostAuthRedirect("/w/ws-1")).toBe("/w/ws-1");
  });

  it("uses last workspace when next is missing or unsafe", () => {
    expect(resolvePostAuthRedirect(null, { lastWorkspaceId: "ws-123" })).toBe("/w/ws-123");
    expect(resolvePostAuthRedirect("/login", { lastWorkspaceId: "ws-123" })).toBe("/w/ws-123");
    expect(resolvePostAuthRedirect("https://evil.com", { lastWorkspaceId: "ws-123" })).toBe("/w/ws-123");
    expect(resolvePostAuthRedirect(null, { lastWorkspaceId: "../bad" })).toBe("/workspaces");
    expect(resolvePostAuthRedirect("/w/ws-safe", { lastWorkspaceId: "ws-123" })).toBe("/w/ws-safe");
  });

  it("redirects unauthenticated protected requests to login with next", () => {
    const decision = getRouteProtectionDecision({
      pathname: "/account",
      hasAccessCookie: false,
      requestUrl: new URL("http://localhost:3000/account?tab=sessions"),
    });
    expect(decision).toEqual({
      action: "redirect",
      to: "http://localhost:3000/login?next=%2Faccount%3Ftab%3Dsessions",
    });
  });

  it("redirects authenticated guest-only requests to next or default", () => {
    const decision = getRouteProtectionDecision({
      pathname: "/login",
      hasAccessCookie: true,
      requestUrl: new URL("http://localhost:3000/login?next=%2Fw%2Fws-1"),
    });
    expect(decision).toEqual({
      action: "redirect",
      to: "http://localhost:3000/w/ws-1",
    });
  });

  it("falls back when guest-only next is unsafe", () => {
    const decision = getRouteProtectionDecision({
      pathname: "/register",
      hasAccessCookie: true,
      requestUrl: new URL("http://localhost:3000/register?next=https%3A%2F%2Fevil.com"),
    });
    expect(decision).toEqual({
      action: "redirect",
      to: "http://localhost:3000/workspaces",
    });
  });

  it("allows public or authenticated protected requests through", () => {
    expect(
      getRouteProtectionDecision({
        pathname: "/",
        hasAccessCookie: false,
        requestUrl: new URL("http://localhost:3000/"),
      }),
    ).toEqual({ action: "next" });
    expect(
      getRouteProtectionDecision({
        pathname: "/workspaces",
        hasAccessCookie: true,
        requestUrl: new URL("http://localhost:3000/workspaces"),
      }),
    ).toEqual({ action: "next" });
  });
});
