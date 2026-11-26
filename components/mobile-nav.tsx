"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Books,
  ClockCounterClockwise,
  Compass,
  House,
  UserCircle,
} from "@phosphor-icons/react";

import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Beranda", icon: House },
  { href: "/explore", label: "Jelajahi", icon: Compass },
  { href: "/library", label: "Rak", icon: Books },
  { href: "/history", label: "Riwayat", icon: ClockCounterClockwise },
] as const;

export function MobileNav({
  isAuthenticated,
  isAdmin,
  unreadCount,
}: {
  isAuthenticated: boolean;
  isAdmin: boolean;
  unreadCount: number;
}) {
  const pathname = usePathname();
  const accountHref = isAuthenticated ? "/profile" : "/login";

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-5" weight={active ? "fill" : "regular"} aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href={accountHref}
            aria-current={
              ["/profile", "/login", "/notifications", "/admin"].some((path) =>
                pathname.startsWith(path),
              )
                ? "page"
                : undefined
            }
            className={cn(
              "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
              ["/profile", "/login", "/notifications", "/admin"].some((path) =>
                pathname.startsWith(path),
              )
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <UserCircle className="size-5" aria-hidden="true" />
            {isAuthenticated ? "Akun" : "Masuk"}
            {isAuthenticated && unreadCount > 0 ? (
              <span className="absolute right-[27%] top-2 size-2 rounded-full bg-primary" aria-hidden="true" />
            ) : null}
          </Link>
        </li>
      </ul>
      {isAuthenticated ? (
        <div className="sr-only">
          <Link href="/notifications">Notifikasi {unreadCount} belum dibaca</Link>
          {isAdmin ? <Link href="/admin">Dashboard admin</Link> : null}
        </div>
      ) : null}
    </nav>
  );
}
