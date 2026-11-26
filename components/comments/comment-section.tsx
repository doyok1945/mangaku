import { getCurrentUser } from "@/lib/auth";
import { getComments } from "@/services/comments";
import { formatRelativeDate, getInitials } from "@/lib/utils";
import { CommentForm } from "@/components/comments/comment-form";
import { DeleteComment } from "@/components/comments/delete-comment";
import { ReportDialog } from "@/components/comments/report-dialog";

export async function CommentSection({
  mangaId,
  chapterId = null,
  path,
}: {
  mangaId: string;
  chapterId?: string | null;
  path: string;
}) {
  const [session, comments] = await Promise.all([
    getCurrentUser(),
    getComments({ mangaId, chapterId, page: 1, pageSize: 20 }),
  ]);

  const loginHref = `/login?next=${encodeURIComponent(path)}`;

  return (
    <section aria-labelledby="diskusi-pembaca" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Ruang diskusi</p>
          <h2 id="diskusi-pembaca" className="mt-1 font-display text-2xl font-semibold">
            Komentar pembaca
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">{comments.total} komentar</p>
      </div>

      <div className="mt-5">
        <CommentForm
          mangaId={mangaId}
          chapterId={chapterId}
          path={path}
          isAuthenticated={Boolean(session)}
          loginHref={loginHref}
        />
      </div>

      {comments.items.length === 0 ? (
        <div className="mt-6 rounded-md border border-dashed border-border px-5 py-8">
          <p className="font-medium">Belum ada komentar.</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {session
              ? "Jadilah yang pertama membuka diskusi untuk judul ini."
              : "Masuk untuk meninggalkan komentar pertama."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {comments.items.map((comment) => {
            const name = comment.profile?.full_name || comment.profile?.username || "Pembaca";
            const isOwner = session?.user.id === comment.user_id;

            return (
              <li key={comment.id} className="py-5">
                <div className="flex gap-3">
                  <div
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
                    aria-hidden="true"
                  >
                    {getInitials(name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <p className="text-sm font-medium">{name}</p>
                      {comment.profile?.username ? (
                        <p className="text-xs text-muted-foreground">@{comment.profile.username}</p>
                      ) : null}
                      <time
                        dateTime={comment.created_at}
                        className="text-xs text-muted-foreground"
                      >
                        {formatRelativeDate(comment.created_at)}
                      </time>
                      {comment.updated_at !== comment.created_at ? (
                        <span className="text-xs text-muted-foreground">(diedit)</span>
                      ) : null}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
                      {comment.content}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      {isOwner ? (
                        <DeleteComment commentId={comment.id} path={path} />
                      ) : null}
                      {session && !isOwner ? (
                        <ReportDialog
                          mangaId={mangaId}
                          commentId={comment.id}
                          label="Laporkan komentar"
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {comments.total > comments.items.length ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Menampilkan {comments.items.length} komentar terbaru dari {comments.total}. Komentar lama
          tetap tersimpan.
        </p>
      ) : null}
    </section>
  );
}
