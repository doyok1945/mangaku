import Link from "next/link";
import { Logo } from "@/components/logo";

const exploreLinks = [
  { href: "/explore", label: "Jelajahi katalog" },
  { href: "/explore?sort=popular", label: "Paling banyak dibaca" },
  { href: "/explore?sort=rating", label: "Rating tertinggi" },
  { href: "/explore?type=manhwa", label: "Manhwa" },
];

const accountLinks = [
  { href: "/library", label: "Perpustakaan" },
  { href: "/history", label: "Riwayat baca" },
  { href: "/notifications", label: "Notifikasi" },
  { href: "/profile", label: "Profil" },
];

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-border bg-card">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Rak baca digital untuk manga, manhwa, manhua, dan komik. Katalog, riwayat, dan rak
            Anda tersimpan dalam satu akun.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Katalog</h2>
          <ul className="mt-3 space-y-1">
            {exploreLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Akun</h2>
          <ul className="mt-3 space-y-1">
            {accountLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Informasi</h2>
          <ul className="mt-3 space-y-1">
            <li>
              <Link
                href="/privacy"
                className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
              >
                Privasi
              </Link>
            </li>
            <li>
              <Link
                href="/terms"
                className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
              >
                Ketentuan penggunaan
              </Link>
            </li>
            <li>
              <Link
                href="/download"
                className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
              >
                Aplikasi Android
              </Link>
            </li>
            <li>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
              >
                Masuk
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} MANGAKU. Hak atas karya tetap milik pencipta dan
            penerbitnya.
          </p>
          <p>
            Sumber data eksternal:{" "}
            <a
              href="https://mangadex.org"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary link-underline"
            >
              MangaDex
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
