import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Flag, UploadSimple } from "@phosphor-icons/react/dist/ssr";

import { AdminPageHeader } from "@/components/admin/page-header";
import { MangaCover } from "@/components/manga-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { getAdminChapters, getAdminMangas, getAdminStats } from "@/services/admin";
import { formatChapterNumber, formatCount, formatRelativeDate } from "@/lib/utils";
import { mangaStatusLabels } from "@/lib/site";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function AdminDashboardPage() {
  await requireAdmin();
  const [stats, mangas, chapters] = await Promise.all([
    getAdminStats(),
    getAdminMangas(),
    getAdminChapters(),
  ]);

  const recentMangas = mangas.slice(0, 5);
  const recentChapters = chapters.slice(0, 6);

  return (
    <div>
      <AdminPageHeader
        kicker="Ringkasan"
        title="Kondisi rak hari ini"
        description="Angka di bawah dibaca langsung dari Supabase. Gunakan pintasan untuk menambah katalog atau chapter baru."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/admin/manga/new">
                <BookOpen className="size-4" aria-hidden="true" />
                Tambah manga
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/chapters/new">
                <UploadSimple className="size-4" aria-hidden="true" />
                Unggah chapter
              </Link>
            </Button>
          </>
        }
      />

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-lg border border-border bg-card p-6">
          <p className="text-xs font-medium text-muted-foreground">Pembaca unik</p>
          <p className="mt-3 font-display text-6xl font-semibold leading-none">
            {formatCount(stats.totalReaders)}
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Dihitung dari penanda pembaca unik pada catatan kunjungan harian. Angka ini tidak
            memakai nama atau alamat IP pembaca.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/users">
                Lihat {formatCount(stats.totalUsers)} pengguna
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/comments">
                {formatCount(stats.totalComments)} komentar
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>

        <dl className="grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-border">
          {[
            { label: "Total manga", value: stats.totalMangas },
            { label: "Total chapter", value: stats.totalChapters },
            { label: "Total pengguna", value: stats.totalUsers },
            { label: "Komentar", value: stats.totalComments },
          ].map((item) => (
            <div key={item.label} className="bg-card p-5">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-2 font-display text-3xl font-semibold">
                {formatCount(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-5 py-4">
          <div className="flex items-start gap-3">
            <Flag className="mt-0.5 size-5 text-primary" aria-hidden="true" />
            <div>
              <p className="font-medium">
                {stats.openReports > 0
                  ? `${stats.openReports} laporan menunggu peninjauan`
                  : "Tidak ada laporan terbuka"}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {stats.openReports > 0
                  ? "Tinjau laporan sebelum menentukan tindakan pada komentar atau manga."
                  : "Laporan baru akan muncul di sini ketika pembaca mengirimkannya."}
              </p>
            </div>
          </div>
          <Button asChild variant={stats.openReports > 0 ? "default" : "outline"} size="sm">
            <Link href="/admin/reports">Buka laporan</Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[1.15fr_0.85fr]">
        <section aria-labelledby="manga-terbaru">
          <div className="flex items-end justify-between gap-3">
            <h2 id="manga-terbaru" className="font-display text-2xl font-semibold">
              Manga terbaru
            </h2>
            <Link href="/admin/manga" className="text-sm font-medium text-primary link-underline">
              Kelola semua
            </Link>
          </div>

          {recentMangas.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border px-5 py-10">
              <p className="font-medium">Belum ada manga.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Tambahkan genre, lalu terbitkan manga pertama.
              </p>
              <Button asChild className="mt-4" size="sm">
                <Link href="/admin/manga/new">Tambah manga</Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {recentMangas.map((manga) => (
                <li key={manga.id}>
                  <div className="flex items-center gap-3 py-3">
                    <div className="w-10 shrink-0 overflow-hidden rounded-[4px] border border-border">
                      <MangaCover src={manga.cover_url} title={manga.title} sizes="40px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/manga/${manga.id}`}
                        className="line-clamp-1 font-medium hover:text-primary"
                      >
                        {manga.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {manga.chapterCount} chapter · {formatCount(manga.views)} pembaca ·{" "}
                        {formatRelativeDate(manga.updated_at)}
                      </p>
                    </div>
                    <Badge variant="muted">{mangaStatusLabels[manga.status]}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="chapter-terbaru">
          <div className="flex items-end justify-between gap-3">
            <h2 id="chapter-terbaru" className="font-display text-2xl font-semibold">
              Chapter terbaru
            </h2>
            <Link href="/admin/chapters" className="text-sm font-medium text-primary link-underline">
              Kelola chapter
            </Link>
          </div>

          {recentChapters.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border px-5 py-10">
              <p className="font-medium">Belum ada chapter.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Unggah chapter setelah manga pertama tersedia.
              </p>
            </div>
          ) : (
            <ol className="mt-3 divide-y divide-border border-y border-border">
              {recentChapters.map((chapter) => (
                <li key={chapter.id}>
                  <Link
                    href={`/admin/chapters/${chapter.id}`}
                    className="flex items-center gap-3 py-3 hover:text-primary"
                  >
                    <span className="w-12 shrink-0 font-display text-lg text-primary">
                      {formatChapterNumber(chapter.chapter_number)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 font-medium">
                        {chapter.manga?.title ?? "Manga tidak ditemukan"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {chapter.pageCount} halaman · {formatRelativeDate(chapter.published_at)}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
