import type { Metadata } from "next";
import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/page-header";
import { ChapterUploadForm } from "@/components/admin/chapter-upload-form";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { getAdminMangaOptions } from "@/services/admin";

export const metadata: Metadata = {
  title: "Unggah chapter",
};

export default async function NewChapterPage() {
  await requireAdmin();
  const mangas = await getAdminMangaOptions();

  return (
    <div>
      <AdminPageHeader
        kicker="Katalog"
        title="Unggah chapter"
        description="Pilih manga, isi nomor chapter, susun gambar, lalu terbitkan. Data chapter dibuat setelah seluruh halaman terunggah."
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/chapters">Kembali</Link>
          </Button>
        }
      />

      <div className="mt-6">
        {mangas.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-6 py-10">
            <p className="font-display text-2xl font-semibold">Belum ada manga</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Chapter harus terhubung ke manga. Tambahkan manga terlebih dahulu.
            </p>
            <Button asChild className="mt-4">
              <Link href="/admin/manga/new">Tambah manga</Link>
            </Button>
          </div>
        ) : (
          <ChapterUploadForm mangas={mangas} />
        )}
      </div>
    </div>
  );
}
