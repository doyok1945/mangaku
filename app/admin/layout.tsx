import type { Metadata } from "next";
import Link from "next/link";

import { AdminShell } from "@/components/admin/admin-shell";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: {
    default: "Dashboard admin",
    template: "%s | Admin MANGAKU",
  },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const secret = process.env.SUPABASE_SECRET_KEY;
  const secretConfigured = Boolean(secret && !secret.startsWith("ISI_"));

  if (!secretConfigured) {
    return (
      <main id="main" className="flex min-h-dvh flex-col px-6 py-6">
        <Logo />
        <div className="m-auto w-full max-w-lg">
          <p className="text-xs font-medium text-muted-foreground">Konfigurasi admin</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight">
            Secret key belum diatur
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Dashboard admin membutuhkan <code>SUPABASE_SECRET_KEY</code> di <code>.env.local</code>.
            Kunci ini hanya dipakai di server untuk mengelola pengguna dan membersihkan file
            storage. Jangan pernah memakai kunci ini di browser atau mengirimkannya ke pengguna.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/">Kembali ke situs</Link>
            </Button>
            <Button asChild>
              <Link href="/admin">Muat ulang dashboard</Link>
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const name =
    session.profile?.full_name?.trim() || session.profile?.username || "Admin";
  const username = session.profile?.username ?? "admin";

  return (
    <AdminShell name={name} username={username}>
      {children}
    </AdminShell>
  );
}
