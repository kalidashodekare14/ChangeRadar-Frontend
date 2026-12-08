"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";

type ThemeMode = "light" | "dark" | "system";

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }> }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

function iconForTheme(theme: string | undefined) {
  if (theme === "dark") return Moon;
  if (theme === "light") return Sun;
  return Monitor;
}

function labelForTheme(theme: string | undefined) {
  if (theme === "dark") return "Dark";
  if (theme === "light") return "Light";
  return "System";
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Avoid hydration mismatch: next-themes resolves the active theme on the client.
  if (!mounted) {
    return (
      <Button
        variant="outline"
        size="sm"
        className={className}
        aria-label="Theme"
        title="Theme"
        disabled
      >
        <Sun className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Toggle theme</span>
      </Button>
    );
  }

  const current = (theme === "light" || theme === "dark" || theme === "system" ? theme : "system") as ThemeMode;
  const Icon = iconForTheme(current);
  const currentLabel = labelForTheme(current);
  const resolvedLabel = resolvedTheme === "dark" ? "Dark" : "Light";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={className}
          aria-label={`Theme: ${currentLabel}${current === "system" ? ` (${resolvedLabel})` : ""}. Change theme`}
          title={`Theme: ${currentLabel}${current === "system" ? ` (${resolvedLabel})` : ""}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">Change theme. Current: {currentLabel}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={current} onValueChange={(value) => setTheme(value)}>
          {THEME_OPTIONS.map((option) => {
            const OptionIcon = option.icon;
            return (
              <DropdownMenuRadioItem key={option.value} value={option.value} className="gap-2 pl-8">
                <OptionIcon className="h-4 w-4" aria-hidden="true" />
                <span>{option.label}</span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
