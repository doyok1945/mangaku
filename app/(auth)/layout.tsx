import Link from "next/link";

import { Logo } from "@/components/logo";

const notes = [
  "Progres baca tersimpan di akun, bukan hanya di perangkat ini.",
  "Rak dan riwayat tetap rapi saat pindah dari ponsel ke laptop.",
  "Setiap akun hanya dapat mengubah data miliknya sendiri.",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[0.85fr_1.15fr]">
      <aside className="hidden border-r border-border bg-card p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <Logo />
        <div className="max-w-md">
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-px w-7 bg-primary" aria-hidden="true" />
            Akun pembaca
          </p>
          <p className="mt-5 font-display text-4xl font-semibold leading-[1.05] xl:text-5xl">
            Halaman terakhir selalu menunggu di tempat yang sama.
          </p>
          <ul className="mt-8 space-y-4 border-t border-border pt-5">
            {notes.map((note) => (
              <li key={note} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                <span className="mt-2 h-px w-5 shrink-0 bg-primary" aria-hidden="true" />
                {note}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">
          MANGAKU tidak menyimpan kata sandi di aplikasi. Autentikasi ditangani Supabase.
        </p>
      </aside>

      <div className="flex min-h-dvh flex-col px-5 py-5 sm:px-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <main id="main" className="m-auto w-full max-w-md py-10 sm:py-14">
          {children}
        </main>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} MANGAKU</p>
          <nav aria-label="Tautan informasi" className="flex items-center gap-4">
            <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-foreground">
              Privasi
            </Link>
            <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-foreground">
              Ketentuan
            </Link>
            <Link href="/" className="inline-flex min-h-11 items-center hover:text-foreground">
              Beranda
            </Link>
          </nav>
        </div>
      </div>
    </div>
  );
}
