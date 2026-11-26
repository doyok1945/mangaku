import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/page-header";
import { GenreManager } from "@/components/admin/genre-manager";
import { requireAdmin } from "@/lib/auth";
import { getAdminGenres } from "@/services/admin";

export const metadata: Metadata = {
  title: "Genre",
};

export default async function AdminGenresPage() {
  await requireAdmin();
  const genres = await getAdminGenres();

  return (
    <div>
      <AdminPageHeader
        kicker="Katalog"
        title="Kelola genre"
        description="Genre dipakai untuk filter katalog dan rekomendasi. Menghapus genre tidak menghapus manga."
      />
      <div className="mt-6">
        <GenreManager genres={genres} />
      </div>
    </div>
  );
}
