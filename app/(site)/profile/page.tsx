import type { Metadata } from "next";
import Link from "next/link";
import { SignOut } from "@phosphor-icons/react/dist/ssr";

import { logoutAction } from "@/actions/auth";
import { ConfigNotice } from "@/components/config-notice";
import { AccountPassword } from "@/components/profile/account-password";
import { AvatarForm } from "@/components/profile/avatar-form";
import { ProfileForm } from "@/components/profile/profile-form";
import { ThemePreference } from "@/components/profile/theme-preference";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAvatarUrl, requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { formatDate, formatCount, getInitials } from "@/lib/utils";
import { getProfileStats } from "@/services/profile";

export const metadata: Metadata = {
  title: "Profil dan pengaturan",
  description: "Kelola profil, foto, keamanan akun, dan preferensi tampilan MANGAKU.",
};

export default async function ProfilePage() {
  if (!isSupabaseConfigured) return <ConfigNotice />;

  const session = await requireUser("/profile");
  const [stats, avatarUrl] = await Promise.all([
    getProfileStats(session.user.id),
    getAvatarUrl(session.profile?.avatar_url ?? null),
  ]);

  const profile = session.profile;
  const name = profile?.full_name?.trim() || profile?.username || "Pembaca";
  const email = session.user.email ?? "Email tidak tersedia";
  const isVerified = Boolean(session.user.email_confirmed_at);
  const isAdmin = profile?.role === "admin";

  return (
    <div>
      <section className="border-b border-border bg-card/35">
        <div className="container-page py-10 sm:py-14">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-20">
                {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
                <AvatarFallback className="text-xl">{getInitials(name)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="h-px w-6 bg-primary" aria-hidden="true" />
                  Profil pembaca
                </p>
                <h1 className="mt-2 font-display text-4xl font-semibold leading-tight sm:text-5xl">
                  {name}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">@{profile?.username ?? "pembaca"}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline">{isAdmin ? "Admin" : "Pembaca"}</Badge>
                  <Badge variant={isVerified ? "muted" : "destructive"}>
                    {isVerified ? "Email terverifikasi" : "Email belum diverifikasi"}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href="/library">Buka perpustakaan</Link>
              </Button>
              <form action={logoutAction}>
                <Button type="submit" variant="ghost">
                  <SignOut className="size-4" aria-hidden="true" />
                  Keluar
                </Button>
              </form>
            </div>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">Tersimpan</dt>
              <dd className="mt-1 font-display text-2xl">{formatCount(stats.saved)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Sedang dibaca</dt>
              <dd className="mt-1 font-display text-2xl">{formatCount(stats.reading)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Selesai</dt>
              <dd className="mt-1 font-display text-2xl">{formatCount(stats.completed)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Riwayat judul</dt>
              <dd className="mt-1 font-display text-2xl">{formatCount(stats.history)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="container-page py-10" id="pengaturan">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.8fr]">
          <div className="space-y-10">
            <section aria-labelledby="profil-publik">
              <h2 id="profil-publik" className="font-display text-2xl font-semibold">
                Profil publik
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Nama dan username tampil di komentar. Email tidak pernah ditampilkan ke pembaca
                lain.
              </p>
              <div className="mt-5 border-t border-border pt-5">
                <ProfileForm profile={profile} />
              </div>
            </section>

            <section aria-labelledby="foto-profil">
              <h2 id="foto-profil" className="font-display text-2xl font-semibold">
                Foto profil
              </h2>
              <div className="mt-5 border-t border-border pt-5">
                <AvatarForm avatarUrl={avatarUrl} name={name} />
              </div>
            </section>

            <section aria-labelledby="tampilan">
              <h2 id="tampilan" className="font-display text-2xl font-semibold">
                Tampilan
              </h2>
              <div className="mt-5 border-t border-border pt-5">
                <ThemePreference />
              </div>
            </section>
          </div>

          <aside className="space-y-8">
            <section className="rounded-lg border border-border bg-card p-5" aria-labelledby="akun">
              <h2 id="akun" className="font-display text-xl font-semibold">
                Detail akun
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="mt-0.5 break-all">{email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Status email</dt>
                  <dd className="mt-0.5">{isVerified ? "Terverifikasi" : "Belum terverifikasi"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Role</dt>
                  <dd className="mt-0.5">{isAdmin ? "Admin" : "Pembaca"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Bergabung</dt>
                  <dd className="mt-0.5">
                    {formatDate(session.user.created_at, false)}
                  </dd>
                </div>
              </dl>
              {isAdmin ? (
                <Button asChild className="mt-4 w-full" variant="outline">
                  <Link href="/admin">Buka dashboard admin</Link>
                </Button>
              ) : null}
            </section>

            <section className="rounded-lg border border-border bg-card p-5" aria-labelledby="keamanan">
              <h2 id="keamanan" className="font-display text-xl font-semibold">
                Keamanan
              </h2>
              <div className="mt-3">
                <AccountPassword email={email} />
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card p-5" aria-labelledby="pintasan">
              <h2 id="pintasan" className="font-display text-xl font-semibold">
                Pintasan
              </h2>
              <ul className="mt-3 divide-y divide-border border-y border-border">
                <li>
                  <Link
                    href="/history"
                    className="flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
                  >
                    Riwayat baca
                  </Link>
                </li>
                <li>
                  <Link
                    href="/notifications"
                    className="flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
                  >
                    Notifikasi chapter
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
                  >
                    Kebijakan privasi
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
                  >
                    Ketentuan penggunaan
                  </Link>
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
