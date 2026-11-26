"use client";

import { Eye, EyeSlash, Trash } from "@phosphor-icons/react";

import { moderateCommentAction } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";

export function AdminCommentActions({
  commentId,
  isHidden,
}: {
  commentId: string;
  isHidden: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <form action={moderateCommentAction}>
        <input type="hidden" name="comment_id" value={commentId} />
        <input type="hidden" name="action" value={isHidden ? "show" : "hide"} />
        <Button type="submit" variant="outline" size="sm">
          {isHidden ? (
            <Eye className="size-4" aria-hidden="true" />
          ) : (
            <EyeSlash className="size-4" aria-hidden="true" />
          )}
          {isHidden ? "Tampilkan" : "Sembunyikan"}
        </Button>
      </form>

      <ConfirmAction
        title="Hapus komentar ini?"
        description="Komentar dihapus permanen dari database dan tidak muncul lagi di halaman publik."
        confirmLabel="Hapus komentar"
        fields={{ comment_id: commentId, action: "delete" }}
        action={moderateCommentAction}
        successMessage="Komentar dihapus."
        trigger={
          <Button variant="ghost" size="sm" className="text-destructive">
            <Trash className="size-4" aria-hidden="true" />
            Hapus
          </Button>
        }
      />
    </div>
  );
}
