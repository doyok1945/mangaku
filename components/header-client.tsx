"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Books,
  ClockCounterClockwise,
  Gear,
  SignOut,
  SquaresFour,
  UserCircle,
} from "@phosphor-icons/react";

import { logoutAction } from "@/actions/auth";
import { Logo } from "@/components/logo";
import { MobileNav } from "@/components/mobile-nav";
import { SearchDialog } from "@/components/search-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { siteConfig } from "@/lib/site";
import { cn, getInitials } from "@/lib/utils";

export type HeaderUser = {
  username: string;
  fullName: string | null;
  role: "user" | "admin";
  avatarUrl: string | null;
} | null;

export function HeaderClient({
  user,
  unreadCount,
}: {
  user: HeaderUser;
  unreadCount: number;
}) {
  const pathname = usePathname();
  const name = user?.fullName?.trim() || user?.username || "Pembaca";
  const initials = getInitials(name);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="container-page flex h-16 items-center gap-3">
          <Logo />

          <nav aria-label="Navigasi utama" className="ml-6 hidden items-center gap-1 md:flex">
            {siteConfig.navigation.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-sm px-3 text-sm font-medium transition-colors",
                    active
                      ? "text-foreground underline decoration-primary decoration-2 underline-offset-8"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <SearchDialog />

            {user ? (
              <Button asChild variant="ghost" size="icon" className="relative">
                <Link
                  href="/notifications"
                  aria-label={
                    unreadCount > 0
                      ? `Notifikasi, ${unreadCount} belum dibaca`
                      : "Notifikasi"
                  }
                >
                  <Bell className="size-5" aria-hidden="true" />
                  {unreadCount > 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold leading-4 text-primary-foreground"
                    >
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  ) : null}
                </Link>
              </Button>
            ) : null}

            <ThemeToggle />

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="ml-1 flex size-11 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Menu akun ${name}`}
                  >
                    <Avatar>
                      {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
                      <AvatarFallback>{initials}</AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="font-normal">
                    <span className="block truncate text-sm font-medium">{name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      @{user.username}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile">
                      <UserCircle aria-hidden="true" />
                      Profil dan pengaturan
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/library">
                      <Books aria-hidden="true" />
                      Perpustakaan
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/history">
                      <ClockCounterClockwise aria-hidden="true" />
                      Riwayat baca
                    </Link>
                  </DropdownMenuItem>
                  {user.role === "admin" ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/admin">
                          <SquaresFour aria-hidden="true" />
                          Dashboard admin
                        </Link>
                      </DropdownMenuItem>
                    </>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile#pengaturan">
                      <Gear aria-hidden="true" />
                      Pengaturan akun
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <form action={logoutAction}>
                    <DropdownMenuItem asChild>
                      <button type="submit" className="w-full">
                        <SignOut aria-hidden="true" />
                        Keluar
                      </button>
                    </DropdownMenuItem>
                  </form>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="ml-1 hidden items-center gap-2 sm:flex">
                <Button asChild variant="ghost">
                  <Link href="/login">Masuk</Link>
                </Button>
                <Button asChild>
                  <Link href="/register">Buat akun</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <MobileNav
        isAuthenticated={Boolean(user)}
        isAdmin={user?.role === "admin"}
        unreadCount={unreadCount}
      />
    </>
  );
}
