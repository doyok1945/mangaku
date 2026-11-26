import type { Metadata } from "next";
import Link from "next/link";

import { ResendVerificationForm } from "@/components/auth/resend-verification-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Verifikasi email",
  description: "Verifikasi email untuk mengaktifkan akun MANGAKU.",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; verified?: string }>;
}) {
  const params = await searchParams;
  const email = typeof params.email === "string" ? params.email.slice(0, 254) : "";
  const verified = params.verified === "1";

  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="h-px w-7 bg-primary" aria-hidden="true" />
        Verifikasi akun
      </p>
      <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">
        {verified ? "Email sudah diverifikasi" : "Satu langkah lagi"}
      </h1>

      {verified ? (
        <>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Akun Anda aktif. Masuk untuk membuka perpustakaan dan mulai menyimpan bacaan.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button asChild>
              <Link href="/login">Masuk ke akun</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/explore">Lihat katalog</Link>
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Kami mengirim tautan verifikasi ke email yang Anda daftarkan. Buka tautan tersebut
            sebelum masuk. Periksa juga folder spam atau promosi.
          </p>

          <div className="mt-6">
            <Alert>
              <AlertTitle>Tautan tidak datang?</AlertTitle>
              <AlertDescription>
                Kirim ulang tautan di bawah. Tunggu satu menit sebelum mencoba lagi agar tidak
                terkena batas pengiriman email.
              </AlertDescription>
            </Alert>
          </div>

          <ResendVerificationForm defaultEmail={email} />
        </>
      )}

      <p className="mt-6 text-sm text-muted-foreground">
        Sudah diverifikasi?{" "}
        <Link href="/login" className="font-medium text-primary link-underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
