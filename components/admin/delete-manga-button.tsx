"use client";

import { Trash } from "@phosphor-icons/react";

import { deleteMangaAction } from "@/actions/admin";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Button } from "@/components/ui/button";

export function DeleteMangaButton({
  mangaId,
  title,
  chapterCount,
}: {
  mangaId: string;
  title: string;
  chapterCount: number;
}) {
  return (
    <ConfirmAction
      title={`Hapus "${title}"?`}
      description={`${chapterCount} chapter, seluruh halaman di Storage, komentar, rating, bookmark, dan riwayat terkait judul ini akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`}
      confirmLabel="Hapus permanen"
      fields={{ manga_id: mangaId }}
      action={deleteMangaAction}
      redirectTo="/admin/manga"
      trigger={
        <Button variant="ghost" className="text-destructive">
          <Trash className="size-4" aria-hidden="true" />
          Hapus manga
        </Button>
      }
    />
  );
}
