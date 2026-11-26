"use client";

import { Trash } from "@phosphor-icons/react";

import { deleteCommentAction } from "@/actions/engagement";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Button } from "@/components/ui/button";

export function DeleteComment({
  commentId,
  path,
}: {
  commentId: string;
  path: string;
}) {
  return (
    <ConfirmAction
      title="Hapus komentar ini?"
      description="Komentar akan hilang dari diskusi. Tindakan ini tidak bisa dibatalkan."
      confirmLabel="Hapus komentar"
      fields={{ comment_id: commentId, path }}
      action={deleteCommentAction}
      trigger={
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Trash className="size-4" aria-hidden="true" />
          Hapus
        </Button>
      }
    />
  );
}
