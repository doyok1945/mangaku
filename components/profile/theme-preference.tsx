"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";

const subscribe = () => () => undefined;

export function ThemePreference() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const active = mounted ? resolvedTheme : "dark";

  return (
    <div>
      <p className="text-sm font-medium">Tampilan</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Mode gelap lebih nyaman untuk membaca dalam ruangan redup. Mode terang mengikuti kertas.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={active === "dark"}
          onClick={() => setTheme("dark")}
          className={cn(
            "flex min-h-14 items-center gap-2 rounded-md border px-3 text-left text-sm",
            active === "dark"
              ? "border-primary bg-primary/10"
              : "border-border hover:bg-secondary",
          )}
        >
          <Moon className="size-5" aria-hidden="true" />
          Mode gelap
        </button>
        <button
          type="button"
          aria-pressed={active === "light"}
          onClick={() => setTheme("light")}
          className={cn(
            "flex min-h-14 items-center gap-2 rounded-md border px-3 text-left text-sm",
            active === "light"
              ? "border-primary bg-primary/10"
              : "border-border hover:bg-secondary",
          )}
        >
          <Sun className="size-5" aria-hidden="true" />
          Mode terang
        </button>
      </div>
    </div>
  );
}
