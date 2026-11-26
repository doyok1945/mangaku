import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/auth/login-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke akun MANGAKU untuk melanjutkan bacaan dan membuka perpustakaan Anda.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; message?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next, "/");
  const notice =
    params.message === "password-updated"
      ? "Kata sandi berhasil diperbarui. Masuk dengan kata sandi baru."
      : null;
  const linkError =
    params.error === "auth-link"
      ? "Tautan autentikasi tidak valid atau sudah kedaluwarsa. Minta tautan baru."
      : params.error === "config"
        ? "Konfigurasi Supabase belum lengkap."
        : null;

  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="h-px w-7 bg-primary" aria-hidden="true" />
        Selamat datang kembali
      </p>
      <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">Masuk ke rak Anda</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Lanjutkan chapter terakhir, buka bookmark, dan lihat riwayat bacaan dari perangkat ini.
      </p>

      {notice ? (
        <div className="mt-6">
          <Alert>
            <AlertTitle>Kata sandi diperbarui</AlertTitle>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        </div>
      ) : null}

      {!isSupabaseConfigured ? (
        <div className="mt-6">
          <Alert variant="destructive">
            <AlertTitle>Supabase belum dikonfigurasi</AlertTitle>
            <AlertDescription>
              Isi kunci publik di <code>.env.local</code> sebelum mencoba masuk.
            </AlertDescription>
          </Alert>
        </div>
      ) : null}

      <LoginForm next={next} linkError={linkError} />

      <p className="mt-6 text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link href="/register" className="font-medium text-primary link-underline">
          Buat akun pembaca
        </Link>
      </p>
    </div>
  );
}
