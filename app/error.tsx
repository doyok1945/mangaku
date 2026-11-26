"use client";

import Link from "next/link";
import { WarningCircle } from "@phosphor-icons/react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main" className="flex min-h-dvh flex-col px-6 py-6">
      <Logo />
      <div className="m-auto w-full max-w-lg">
        <WarningCircle className="size-8 text-destructive" aria-hidden="true" />
        <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">
          Halaman gagal dimuat
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Ada masalah saat mengambil data. Koneksi ke Supabase atau server mungkin sedang terganggu.
          Coba muat ulang halaman ini.
        </p>
        {error.digest ? (
          <p className="mt-2 text-xs text-muted-foreground">Kode laporan: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button type="button" onClick={reset}>
            Coba lagi
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Kembali ke beranda</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
