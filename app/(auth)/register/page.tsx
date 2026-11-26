import type { Metadata } from "next";
import Link from "next/link";

import { RegisterForm } from "@/components/auth/register-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Buat akun",
  description: "Buat akun MANGAKU untuk menyimpan perpustakaan dan progres membaca.",
};

export default function RegisterPage() {
  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="h-px w-7 bg-primary" aria-hidden="true" />
        Akun baru
      </p>
      <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">
        Buat rak baca pribadi
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Simpan judul, atur status baca, dan lanjutkan dari halaman terakhir di perangkat mana pun.
      </p>

      {!isSupabaseConfigured ? (
        <div className="mt-6">
          <Alert variant="destructive">
            <AlertTitle>Supabase belum dikonfigurasi</AlertTitle>
            <AlertDescription>
              Isi kunci publik di <code>.env.local</code> sebelum membuat akun.
            </AlertDescription>
          </Alert>
        </div>
      ) : null}

      <RegisterForm />

      <p className="mt-6 text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-primary link-underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
