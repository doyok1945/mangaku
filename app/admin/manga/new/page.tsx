import type { Metadata } from "next";
import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/page-header";
import { MangaForm } from "@/components/admin/manga-form";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { getAdminGenres } from "@/services/admin";

export const metadata: Metadata = {
  title: "Tambah manga",
};

export default async function NewMangaPage() {
  await requireAdmin();
  const genres = await getAdminGenres();

  return (
    <div>
      <AdminPageHeader
        kicker="Katalog"
        title="Tambah manga"
        description="Isi metadata, unggah cover, lalu pilih genre. Judul langsung tampil di katalog setelah disimpan."
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/manga">Kembali</Link>
          </Button>
        }
      />

      <div className="mt-6">
        {genres.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-6 py-10">
            <p className="font-display text-2xl font-semibold">Genre belum tersedia</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Manga membutuhkan minimal satu genre. Tambahkan genre terlebih dahulu.
            </p>
            <Button asChild className="mt-4">
              <Link href="/admin/genres">Tambah genre</Link>
            </Button>
          </div>
        ) : (
          <MangaForm genres={genres} genreIds={[]} />
        )}
      </div>
    </div>
  );
}
