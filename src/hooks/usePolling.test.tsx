// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePolling } from "./usePolling";

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("usePolling", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility("visible");
  });

  afterEach(() => {
    vi.useRealTimers();
    setVisibility("visible");
  });

  it("polls every 2s by default", async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);

    renderHook(() =>
      usePolling({
        refetch,
        status: "PROCESSING",
      }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1999);
    });
    expect(refetch).toHaveBeenCalledTimes(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(refetch).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(refetch).toHaveBeenCalledTimes(2);
  });

  it("backs off to 5s after 30s", async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);

    renderHook(() =>
      usePolling({
        refetch,
        status: "PROCESSING",
      }),
    );

    // 15 polls at 2s = 30s.
    for (let i = 0; i < 15; i++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
      });
    }
    expect(refetch).toHaveBeenCalledTimes(15);

    // Next delay should be 5s (elapsed >= 30s).
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(refetch).toHaveBeenCalledTimes(15);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(refetch).toHaveBeenCalledTimes(16);
  });

  it("pauses when tab is hidden and resumes when visible", async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);

    renderHook(() =>
      usePolling({
        refetch,
        status: "PROCESSING",
      }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(refetch).toHaveBeenCalledTimes(1);

    act(() => {
      setVisibility("hidden");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });
    expect(refetch).toHaveBeenCalledTimes(1);

    act(() => {
      setVisibility("visible");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(refetch).toHaveBeenCalledTimes(2);
  });

  it("stops polling on terminal status and calls onTerminal once", async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    const onTerminal = vi.fn();

    const { rerender } = renderHook(
      ({ status }: { status: string }) =>
        usePolling({
          refetch,
          status,
          onTerminal,
          terminalAnnouncement: (s) => `Processing ${s.toLowerCase()}`,
        }),
      { initialProps: { status: "PROCESSING" } },
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(refetch).toHaveBeenCalledTimes(1);

    rerender({ status: "COMPLETED" });

    expect(onTerminal).toHaveBeenCalledTimes(1);
    expect(onTerminal).toHaveBeenCalledWith("COMPLETED");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
