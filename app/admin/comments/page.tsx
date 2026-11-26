import type { Metadata } from "next";
import Link from "next/link";

import { AdminCommentActions } from "@/components/admin/comment-actions";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { getAdminComments } from "@/services/admin";
import { formatRelativeDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Komentar",
};

export default async function AdminCommentsPage() {
  await requireAdmin();
  const comments = await getAdminComments();

  return (
    <div>
      <AdminPageHeader
        kicker="Komunitas"
        title="Moderasi komentar"
        description="Sembunyikan komentar tanpa menghapus bukti, atau hapus permanen jika melanggar."
      />

      {comments.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-border px-6 py-12 text-center">
          <p className="font-display text-2xl font-semibold">Belum ada komentar</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Komentar pembaca akan muncul di sini untuk dimoderasi.
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {comments.map((comment) => {
            const name = comment.profile?.full_name || comment.profile?.username || "Pembaca";
            return (
              <li key={comment.id} className="py-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{name}</p>
                      {comment.profile?.username ? (
                        <p className="text-xs text-muted-foreground">@{comment.profile.username}</p>
                      ) : null}
                      {comment.is_hidden ? <Badge variant="destructive">Disembunyikan</Badge> : null}
                      <Badge variant="outline">
                        {comment.chapter_id ? "Komentar chapter" : "Diskusi manga"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <Link
                        href={`/admin/manga/${comment.manga_id}`}
                        className="hover:text-foreground"
                      >
                        {comment.mangaTitle}
                      </Link>
                      {" · "}
                      {formatRelativeDate(comment.created_at)}
                    </p>
                  </div>
                  <AdminCommentActions commentId={comment.id} isHidden={comment.is_hidden} />
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {comment.content}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {comments.length >= 100 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Menampilkan 100 komentar terbaru. Komentar lama tetap tersimpan.
        </p>
      ) : null}
    </div>
  );
}
