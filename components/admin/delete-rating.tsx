"use client";

import { Trash } from "@phosphor-icons/react";

import { deleteRatingAction } from "@/actions/admin";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Button } from "@/components/ui/button";

export function DeleteRating({
  ratingId,
  mangaTitle,
  value,
}: {
  ratingId: string;
  mangaTitle: string;
  value: number;
}) {
  return (
    <ConfirmAction
      title={`Hapus rating ${value} untuk ${mangaTitle}?`}
      description="Rating ini dihapus dan rata-rata manga dihitung ulang. Tindakan tidak bisa dibatalkan."
      confirmLabel="Hapus rating"
      fields={{ rating_id: ratingId }}
      action={deleteRatingAction}
      trigger={
        <Button variant="ghost" size="sm" className="text-destructive">
          <Trash className="size-4" aria-hidden="true" />
          Hapus
        </Button>
      }
    />
  );
}
