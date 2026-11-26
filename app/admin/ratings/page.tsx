import type { Metadata } from "next";
import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/page-header";
import { DeleteRating } from "@/components/admin/delete-rating";
import { requireAdmin } from "@/lib/auth";
import { getAdminRatings } from "@/services/admin";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Rating",
};

export default async function AdminRatingsPage() {
  await requireAdmin();
  const ratings = await getAdminRatings();

  return (
    <div>
      <AdminPageHeader
        kicker="Komunitas"
        title="Rating pembaca"
        description="Hapus rating yang terindikasi penyalahgunaan. Rata-rata manga dihitung ulang otomatis oleh trigger database."
      />

      {ratings.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-border px-6 py-12 text-center">
          <p className="font-display text-2xl font-semibold">Belum ada rating</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Rating pembaca akan tampil di sini setelah ada yang menilai manga.
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {ratings.map((rating) => {
            const name = rating.profile?.full_name || rating.profile?.username || "Pembaca";
            return (
              <li key={rating.id} className="flex flex-wrap items-center gap-4 py-4">
                <span className="font-display text-2xl text-primary">{rating.rating}/5</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {rating.manga ? (
                      <Link href={`/manga/${rating.manga.slug}`} className="hover:text-foreground">
                        {rating.manga.title}
                      </Link>
                    ) : (
                      "Manga tidak ditemukan"
                    )}
                    {" · "}
                    {formatDate(rating.created_at, true)}
                  </p>
                </div>
                <DeleteRating
                  ratingId={rating.id}
                  mangaTitle={rating.manga?.title ?? "manga ini"}
                  value={rating.rating}
                />
              </li>
            );
          })}
        </ul>
      )}

      {ratings.length >= 100 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Menampilkan 100 rating terbaru.
        </p>
      ) : null}
    </div>
  );
}
