import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Lupa kata sandi",
  description: "Minta tautan pengaturan ulang kata sandi akun MANGAKU.",
};

export default function ForgotPasswordPage() {
  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="h-px w-7 bg-primary" aria-hidden="true" />
        Bantuan akun
      </p>
      <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">
        Atur ulang kata sandi
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Masukkan email akun. Kami akan mengirim tautan untuk membuat kata sandi baru. Tautan
        berlaku terbatas dan hanya bisa dipakai sekali.
      </p>

      <ForgotPasswordForm />

      <p className="mt-6 text-sm text-muted-foreground">
        Ingat kata sandi?{" "}
        <Link href="/login" className="font-medium text-primary link-underline">
          Kembali masuk
        </Link>
      </p>
    </div>
  );
}
