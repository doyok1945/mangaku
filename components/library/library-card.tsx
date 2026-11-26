"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { BookOpen, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";

import {
  removeFromLibraryAction,
  setLibraryStatusAction,
} from "@/actions/library";
import { MangaCover } from "@/components/manga-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { libraryStatusLabels } from "@/lib/site";
import type { LibraryItem } from "@/types";
import {
  chapterPath,
  formatChapterNumber,
  formatRelativeDate,
} from "@/lib/utils";

export function LibraryCard({
  item,
  hasNewChapter,
}: {
  item: LibraryItem;
  hasNewChapter: boolean;
}) {
  const [state, formAction] = useActionState(setLibraryStatusAction, {});
  const target = item.chapter ?? item.latestChapter;
  const href = target
    ? chapterPath(item.manga.slug, target.chapter_number)
    : `/manga/${item.manga.slug}`;

  useEffect(() => {
    if (state.success) toast.success(state.success);
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row">
      <Link
        href={`/manga/${item.manga.slug}`}
        className="w-24 shrink-0 self-start rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Detail ${item.manga.title}`}
      >
        <MangaCover src={item.manga.cover_url} title={item.manga.title} sizes="96px" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/manga/${item.manga.slug}`}
              className="line-clamp-2 font-display text-xl font-semibold leading-tight hover:text-primary"
            >
              {item.manga.title}
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">{libraryStatusLabels[item.status]}</Badge>
              {hasNewChapter ? <Badge>Chapter baru</Badge> : null}
            </div>
          </div>
          <form action={formAction} className="flex items-center gap-1">
            <input type="hidden" name="manga_id" value={item.manga.id} />
            <label htmlFor={`shelf-${item.manga.id}`} className="sr-only">
              Status rak untuk {item.manga.title}
            </label>
            <select
              id={`shelf-${item.manga.id}`}
              name="status"
              defaultValue={item.status}
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
              className="h-11 rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {Object.entries(libraryStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <Button type="submit" variant="ghost" size="sm" className="px-2">
              Simpan
            </Button>
          </form>
        </div>

        <div className="mt-3">
          <p className="text-xs text-muted-foreground">
            {item.latestChapter
              ? `Chapter terbaru ${formatChapterNumber(item.latestChapter.chapter_number)} · ${formatRelativeDate(item.latestChapter.published_at)}`
              : "Belum ada chapter"}
          </p>
          {item.progress ? (
            <>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(Math.max(Number(item.progress.progress_percentage), 0), 100)}%` }}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {item.chapter
                  ? `Terakhir di chapter ${formatChapterNumber(item.chapter.chapter_number)}, halaman ${item.progress.page_number}`
                  : "Progres tersimpan"}
                <span className="ml-1">
                  · {Math.round(Number(item.progress.progress_percentage))}%
                </span>
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">
              Belum dimulai. Buka chapter untuk mencatat progres.
            </p>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <Button asChild size="sm">
            <Link href={href}>
              <BookOpen className="size-4" aria-hidden="true" />
              {item.progress ? "Lanjutkan" : "Mulai baca"}
            </Link>
          </Button>

          <ConfirmAction
            title="Hapus dari perpustakaan?"
            description="Judul ini keluar dari rak Anda. Riwayat baca dan progres tetap tersimpan."
            confirmLabel="Hapus dari rak"
            fields={{ manga_id: item.manga.id }}
            action={removeFromLibraryAction}
            trigger={
              <Button variant="ghost" size="sm" className="text-muted-foreground">
                <Trash className="size-4" aria-hidden="true" />
                Hapus dari rak
              </Button>
            }
          />
        </div>
      </div>
    </article>
  );
}
