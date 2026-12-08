import * as React from "react";
import Link from "next/link";
import { BrandMark } from "@/shared/BrandMark";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mx-auto mb-6 flex w-fit items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="ChangeRadar home"
        >
          <BrandMark size={44} decorative className="shrink-0" />
          <span className="text-xl font-semibold tracking-tight text-foreground">ChangeRadar</span>
        </Link>
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">{children}</div>
      </div>
    </div>
  );
}