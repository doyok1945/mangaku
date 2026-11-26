import type { Metadata } from "next";
import Link from "next/link";
import { PencilSimple, Plus } from "@phosphor-icons/react/dist/ssr";

import { AdminPageHeader } from "@/components/admin/page-header";
import { MangaCover } from "@/components/manga-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { getAdminMangas } from "@/services/admin";
import { mangaStatusLabels, mangaTypeLabels } from "@/lib/site";
import { formatCount, formatRelativeDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Manga",
};

export default async function AdminMangaPage() {
  await requireAdmin();
  const mangas = await getAdminMangas();

  return (
    <div>
      <AdminPageHeader
        kicker="Katalog"
        title="Kelola manga"
        description="Tambah, ubah, dan hapus judul. Cover disimpan di Supabase Storage."
        actions={
          <Button asChild>
            <Link href="/admin/manga/new">
              <Plus className="size-4" aria-hidden="true" />
              Tambah manga
            </Link>
          </Button>
        }
      />

      {mangas.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-border px-6 py-12 text-center">
          <p className="font-display text-2xl font-semibold">Belum ada manga</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Tambahkan genre terlebih dahulu jika belum ada, lalu terbitkan judul pertama.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link href="/admin/manga/new">Tambah manga</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/genres">Kelola genre</Link>
            </Button>
          </div>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {mangas.map((manga) => (
            <li key={manga.id}>
              <article className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
                <div className="w-14 shrink-0 overflow-hidden rounded-sm border border-border">
                  <MangaCover src={manga.cover_url} title={manga.title} sizes="56px" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/manga/${manga.id}`}
                      className="font-display text-xl font-semibold hover:text-primary"
                    >
                      {manga.title}
                    </Link>
                    {manga.is_featured ? <Badge>Pilihan</Badge> : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">/manga/{manga.slug}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{mangaTypeLabels[manga.type]}</span>
                    <span>{mangaStatusLabels[manga.status]}</span>
                    <span>{manga.chapterCount} chapter</span>
                    <span>{formatCount(manga.views)} pembaca</span>
                    <span>{formatCount(manga.rating_count)} rating</span>
                    <span>Diperbarui {formatRelativeDate(manga.updated_at)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/manga/${manga.id}`}>
                      <PencilSimple className="size-4" aria-hidden="true" />
                      Edit
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/manga/${manga.slug}`} target="_blank" rel="noreferrer">
                      Lihat
                    </Link>
                  </Button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
