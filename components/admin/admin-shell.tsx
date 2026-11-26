"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowSquareOut,
  BookOpen,
  ChatCircle,
  Flag,
  SignOut,
  SquaresFour,
  Stack,
  Star,
  Tag,
  Users,
} from "@phosphor-icons/react";

import { logoutAction } from "@/actions/auth";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn, getInitials } from "@/lib/utils";

const sections = [
  {
    label: "Ringkasan",
    items: [{ href: "/admin", label: "Dashboard", icon: SquaresFour, exact: true }],
  },
  {
    label: "Katalog",
    items: [
      { href: "/admin/manga", label: "Manga", icon: BookOpen, exact: false },
      { href: "/admin/chapters", label: "Chapter", icon: Stack, exact: false },
      { href: "/admin/genres", label: "Genre", icon: Tag, exact: false },
    ],
  },
  {
    label: "Komunitas",
    items: [
      { href: "/admin/comments", label: "Komentar", icon: ChatCircle, exact: false },
      { href: "/admin/reports", label: "Laporan", icon: Flag, exact: false },
      { href: "/admin/ratings", label: "Rating", icon: Star, exact: false },
      { href: "/admin/users", label: "Pengguna", icon: Users, exact: false },
    ],
  },
];

export function AdminShell({
  children,
  name,
  username,
}: {
  children: React.ReactNode;
  name: string;
  username: string;
}) {
  const pathname = usePathname();

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="hidden border-r border-border bg-card lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="border-b border-border px-4 py-4">
          <Logo />
          <p className="mt-2 text-xs text-muted-foreground">Dashboard admin</p>
        </div>

        <nav aria-label="Navigasi admin" className="flex-1 overflow-y-auto px-2 py-4">
          {sections.map((section) => (
            <div key={section.label} className="mb-5">
              <p className="px-2 text-[11px] font-medium text-muted-foreground">{section.label}</p>
              <ul className="mt-1 space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href, item.exact);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium",
                          active
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5">
            <Avatar className="size-9">
              <AvatarFallback>{getInitials(name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{name}</p>
              <p className="truncate text-xs text-muted-foreground">@{username}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between gap-1">
            <Button asChild variant="ghost" size="sm" className="px-2">
              <Link href="/">
                <ArrowSquareOut className="size-4" aria-hidden="true" />
                Situs
              </Link>
            </Button>
            <form action={logoutAction}>
              <Button type="submit" variant="ghost" size="icon" aria-label="Keluar">
                <SignOut className="size-4" aria-hidden="true" />
              </Button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="border-b border-border bg-card/60 lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Logo />
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <Button asChild variant="ghost" size="icon" aria-label="Kembali ke situs">
                <Link href="/">
                  <ArrowSquareOut className="size-5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
          <nav aria-label="Navigasi admin" className="overflow-x-auto border-t border-border px-2 scrollbar-none">
            <ul className="flex min-w-max gap-1 py-1">
              {sections.flatMap((section) => section.items).map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, item.exact);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-1.5 rounded-md px-3 text-xs font-medium",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>

        <main id="main" className="mx-auto w-full max-w-[82rem] px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
