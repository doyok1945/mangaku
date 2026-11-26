"use client";

import "@/app/globals.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id" className="dark">
      <body className="flex min-h-dvh items-center justify-center bg-background px-6 text-foreground">
        <main id="main" className="max-w-lg">
          <p className="font-display text-3xl font-semibold">Aplikasi gagal dimuat</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Terjadi kesalahan pada kerangka aplikasi. Muat ulang halaman untuk mencoba lagi.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Muat ulang
          </button>
        </main>
      </body>
    </html>
  );
}
