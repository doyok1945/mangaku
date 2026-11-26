import Link from "next/link";
import { WarningCircle } from "@phosphor-icons/react/dist/ssr";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function ConfigNotice() {
  return (
    <div className="container-page py-16">
      <Alert className="mx-auto max-w-2xl">
        <WarningCircle aria-hidden="true" />
        <AlertTitle>Koneksi Supabase belum aktif</AlertTitle>
        <AlertDescription className="mt-2 space-y-3">
          <p>
            Aplikasi sudah berjalan, tetapi belum dapat membaca katalog karena kunci publik
            Supabase belum diisi. Buka file <code>.env.local</code> di akar proyek, isi{" "}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>, lalu jalankan ulang server.
          </p>
          <Button asChild variant="outline">
            <Link href="/">Muat ulang beranda</Link>
          </Button>
        </AlertDescription>
      </Alert>
    </div>
  );
}
