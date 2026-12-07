export const LAST_WORKSPACE_STORAGE_KEY = "changeradar:lastWorkspaceId";

export function loadLastWorkspaceId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(LAST_WORKSPACE_STORAGE_KEY);
    if (!value) return null;
    // Conservative safety check; workspace IDs are opaque but should be path-safe.
    if (!/^[A-Za-z0-9._:-]+$/.test(value)) return null;
    return value;
  } catch {
    return null;
  }
}

export function saveLastWorkspaceId(value: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      window.localStorage.setItem(LAST_WORKSPACE_STORAGE_KEY, value);
    } else {
      window.localStorage.removeItem(LAST_WORKSPACE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures (private mode / blocked storage).
  }
}
