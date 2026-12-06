import * as React from "react";

export function AppShell({
  children,
  sidebar,
  header,
}: {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        {sidebar ? (
          <aside className="hidden w-64 border-r border-border bg-card md:block">{sidebar}</aside>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          {header ? <header className="border-b border-border bg-card">{header}</header> : null}
          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}