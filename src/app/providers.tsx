"use client";

import * as React from "react";
import { Provider } from "react-redux";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "sonner";
import { makeStore } from "@/store/store";

export function Providers({ children }: { children: React.ReactNode }) {
  const [store] = React.useState(() => makeStore());
  return (
    <Provider store={store}>
      <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        {children}
        <Toaster richColors closeButton position="top-right" />
      </NextThemesProvider>
    </Provider>
  );
}