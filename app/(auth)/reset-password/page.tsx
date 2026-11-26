import type { Metadata } from "next";
import Link from "next/link";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Kata sandi baru",
  description: "Buat kata sandi baru untuk akun MANGAKU.",
};

export default async function ResetPasswordPage() {
  const session = await getCurrentUser();

  if (!session) {
    return (
      <div>
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="h-px w-7 bg-primary" aria-hidden="true" />
          Tautan kedaluwarsa
        </p>
        <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">
          Sesi pengaturan tidak ditemukan
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Tautan mungkin sudah dipakai atau kedaluwarsa. Minta tautan baru untuk melanjutkan.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button asChild>
            <Link href="/forgot-password">Minta tautan baru</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/login">Kembali masuk</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="h-px w-7 bg-primary" aria-hidden="true" />
        Kata sandi baru
      </p>
      <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">
        Tentukan kata sandi baru
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Setelah kata sandi diperbarui, semua sesi akan keluar dan Anda perlu masuk kembali.
      </p>

      <ResetPasswordForm />
    </div>
  );
}
