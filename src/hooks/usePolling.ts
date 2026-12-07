import * as React from "react";

export type PollingStatus = string | null | undefined;

export type UsePollingOptions = {
  /** Refetch function (e.g. RTK Query refetch). Should be stable or memoized by caller. */
  refetch: () => unknown | Promise<unknown>;
  /** Current resource status. Polling stops when it matches a terminal status. */
  status?: PollingStatus;
  /** Terminal statuses that stop polling. Defaults to COMPLETED/FAILED. */
  terminalStatuses?: readonly string[];
  /** When false, no polling occurs. Defaults to true. */
  enabled?: boolean;
  /** Initial polling interval in ms. Defaults to 2000. */
  intervalMs?: number;
  /** Backoff interval in ms after backoffAfterMs elapses. Defaults to 5000. */
  backoffIntervalMs?: number;
  /** Elapsed time before backoff. Defaults to 30000. */
  backoffAfterMs?: number;
  /** Called once when a terminal status is observed. */
  onTerminal?: (status: string) => void;
  /** Optional aria-live announcement text when terminal status is reached. */
  terminalAnnouncement?: string | ((status: string) => string);
};

const DEFAULT_TERMINAL = ["COMPLETED", "FAILED"] as const;

function announcePolite(message: string): void {
  if (typeof document === "undefined" || !message) return;
  const el = document.createElement("div");
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.setAttribute("aria-atomic", "true");
  el.style.position = "absolute";
  el.style.width = "1px";
  el.style.height = "1px";
  el.style.padding = "0";
  el.style.margin = "-1px";
  el.style.overflow = "hidden";
  el.style.clip = "rect(0, 0, 0, 0)";
  el.style.whiteSpace = "nowrap";
  el.style.border = "0";
  el.textContent = message;
  document.body.appendChild(el);
  window.setTimeout(() => {
    el.remove();
  }, 1000);
}

export function usePolling({
  refetch,
  status,
  terminalStatuses = DEFAULT_TERMINAL,
  enabled = true,
  intervalMs = 2000,
  backoffIntervalMs = 5000,
  backoffAfterMs = 30000,
  onTerminal,
  terminalAnnouncement,
}: UsePollingOptions): void {
  const onTerminalRef = React.useRef(onTerminal);
  onTerminalRef.current = onTerminal;
  const refetchRef = React.useRef(refetch);
  refetchRef.current = refetch;
  const announcedRef = React.useRef<string | null>(null);

  const isTerminal = typeof status === "string" && terminalStatuses.includes(status);

  React.useEffect(() => {
    if (!isTerminal || !status) return;
    if (announcedRef.current === status) return;
    announcedRef.current = status;
    onTerminalRef.current?.(status);
    if (terminalAnnouncement) {
      const message =
        typeof terminalAnnouncement === "function"
          ? terminalAnnouncement(status)
          : terminalAnnouncement;
      announcePolite(message);
    }
  }, [isTerminal, status, terminalAnnouncement]);

  React.useEffect(() => {
    if (!enabled || isTerminal) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const startedAt = Date.now();

    const clear = () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const getDelay = () => {
      const elapsed = Date.now() - startedAt;
      return elapsed >= backoffAfterMs ? backoffIntervalMs : intervalMs;
    };

    const schedule = () => {
      if (cancelled) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      clear();
      timeoutId = setTimeout(async () => {
        if (cancelled) return;
        if (typeof document !== "undefined" && document.visibilityState === "hidden") {
          return;
        }
        try {
          await refetchRef.current();
        } finally {
          if (!cancelled) schedule();
        }
      }, getDelay());
    };

    const handleVisibility = () => {
      if (cancelled) return;
      if (document.visibilityState === "hidden") {
        clear();
      } else {
        // Resume when tab becomes visible.
        clear();
        schedule();
      }
    };

    schedule();
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      clear();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [enabled, isTerminal, intervalMs, backoffIntervalMs, backoffAfterMs]);
}
