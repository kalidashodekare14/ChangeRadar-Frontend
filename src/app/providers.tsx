"use client";

import * as React from "react";
import { Provider } from "react-redux";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { usePathname, useRouter } from "next/navigation";
import { makeStore } from "@/store/store";
import { setOnAuthFailure } from "@/lib/api/auth-events";
import { loadLastWorkspaceId, saveLastWorkspaceId } from "@/store/uiPersistence";
import { setLastWorkspaceId } from "@/store/uiSlice";

function AuthFailureBridge() {
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    setOnAuthFailure((event) => {
      const current = typeof window !== "undefined" ? window.location.pathname : pathname;
      if (current.startsWith("/login") || current.startsWith("/register")) {
        return;
      }
      const params = new URLSearchParams();
      if (event.next) params.set("next", event.next);
      const query = params.toString();
      router.replace(query ? `/login?${query}` : "/login");
    });
    return () => setOnAuthFailure(null);
  }, [router, pathname]);

  return null;
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      richColors
      closeButton
      position="top-right"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [store] = React.useState(() => makeStore());

  React.useEffect(() => {
    const stored = loadLastWorkspaceId();
    if (stored) {
      store.dispatch(setLastWorkspaceId(stored));
    }

    let previous = store.getState().ui.lastWorkspaceId;
    const unsubscribe = store.subscribe(() => {
      const next = store.getState().ui.lastWorkspaceId;
      if (next !== previous) {
        previous = next;
        saveLastWorkspaceId(next);
      }
    });
    return unsubscribe;
  }, [store]);

  return (
    <Provider store={store}>
      <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <AuthFailureBridge />
        {children}
        <ThemedToaster />
      </NextThemesProvider>
    </Provider>
  );
}