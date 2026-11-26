import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DeleteMangaButton } from "@/components/admin/delete-manga-button";
import { AdminPageHeader } from "@/components/admin/page-header";
import { MangaForm } from "@/components/admin/manga-form";
import { Button } from "@/components/ui/button";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { getAdminGenres, getAdminManga } from "@/services/admin";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const session = await getCurrentUser();
  if (session?.profile?.role !== "admin") return { title: "Admin" };

  const { id } = await params;
  const detail = await getAdminManga(id);
  return { title: detail ? `Edit ${detail.manga.title}` : "Manga tidak ditemukan" };
}

export default async function EditMangaPage({ params }: PageProps) {
  await requireAdmin();
  const { id } = await params;
  const [detail, genres] = await Promise.all([getAdminManga(id), getAdminGenres()]);

  if (!detail) notFound();

  return (
    <div>
      <AdminPageHeader
        kicker="Katalog"
        title={`Edit ${detail.manga.title}`}
        description="Perubahan langsung terlihat di katalog setelah disimpan."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/manga/${detail.manga.slug}`} target="_blank" rel="noreferrer">
                Lihat di situs
              </Link>
            </Button>
            <DeleteMangaButton
              mangaId={detail.manga.id}
              title={detail.manga.title}
              chapterCount={detail.chapterCount}
            />
          </>
        }
      />

      <div className="mt-6">
        <MangaForm manga={detail.manga} genreIds={detail.genreIds} genres={genres} />
      </div>
    </div>
  );
}
