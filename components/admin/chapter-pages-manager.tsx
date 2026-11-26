"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";

import {
  deleteChapterAction,
  deleteChapterPageAction,
  reorderChapterPagesAction,
} from "@/actions/admin";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { getMangaPageUrl } from "@/lib/storage-url";
import type { Chapter, ChapterPage } from "@/types";

export function ChapterPagesManager({
  chapter,
  mangaTitle,
  pages: initialPages,
}: {
  chapter: Chapter;
  mangaTitle: string;
  pages: ChapterPage[];
}) {
  const [pages, setPages] = useState(initialPages);
  const [savedOrder, setSavedOrder] = useState(initialPages.map((page) => page.id));
  const [state, formAction] = useActionState(reorderChapterPagesAction, {});
  const router = useRouter();

  useEffect(() => {
    // Keep local ordering in sync when the server sends a new page list.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPages(initialPages);
    setSavedOrder(initialPages.map((page) => page.id));
  }, [initialPages]);

  useEffect(() => {
    if (state.success) {
      // Mark the submitted order as the new saved baseline.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSavedOrder(pages.map((page) => page.id));
      toast.success(state.success);
      router.refresh();
    }
    if (state.error) toast.error(state.error);
  }, [pages, router, state]);

  const hasChanges = pages.map((page) => page.id).join(",") !== savedOrder.join(",");

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;
    setPages((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <div className="space-y-6">
      {pages.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-5 py-10">
          <p className="font-medium">Chapter ini belum memiliki halaman.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Hapus chapter lalu unggah ulang halaman dengan nomor chapter yang sama.
          </p>
        </div>
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {pages.map((page, index) => (
              <li key={page.id} className="flex gap-3 rounded-lg border border-border bg-card p-3">
                <div className="w-20 shrink-0 overflow-hidden rounded-sm border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMangaPageUrl(page.image_path)}
                    alt={`Halaman ${index + 1}`}
                    width={page.width ?? 160}
                    height={page.height ?? 240}
                    loading="lazy"
                    className="h-auto w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Halaman {index + 1}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {page.width && page.height ? `${page.width} × ${page.height}` : "Dimensi tidak tercatat"}
                  </p>
                  <div className="mt-2 flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      aria-label={`Naikkan halaman ${index + 1}`}
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === pages.length - 1}
                      aria-label={`Turunkan halaman ${index + 1}`}
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </Button>

                    <ConfirmAction
                      title={`Hapus halaman ${index + 1}?`}
                      description="Gambar dihapus dari Storage dan halaman setelahnya dinomori ulang."
                      confirmLabel="Hapus halaman"
                      fields={{ page_id: page.id }}
                      action={deleteChapterPageAction}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-9 text-muted-foreground"
                          aria-label={`Hapus halaman ${index + 1}`}
                        >
                          <Trash className="size-4" aria-hidden="true" />
                        </Button>
                      }
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <form action={formAction} className="flex flex-wrap items-center gap-3">
            <input
              type="hidden"
              name="chapter_id"
              value={chapter.id}
            />
            <input
              type="hidden"
              name="page_ids"
              value={JSON.stringify(pages.map((page) => page.id))}
            />
            <SubmitButton disabled={!hasChanges} pendingLabel="Menyimpan urutan...">
              Simpan urutan halaman
            </SubmitButton>
            <p className="text-xs text-muted-foreground">
              {hasChanges
                ? "Urutan berubah. Simpan agar pembaca melihat urutan baru."
                : "Urutan sudah tersimpan."}
            </p>
          </form>
        </>
      )}

      <div className="border-t border-border pt-5">
        <ConfirmAction
          title="Hapus chapter ini?"
          description={`Chapter dari ${mangaTitle} beserta seluruh halaman di Storage, komentar chapter, dan notifikasinya akan dihapus. Tindakan tidak bisa dibatalkan.`}
          confirmLabel="Hapus chapter"
          fields={{ chapter_id: chapter.id }}
          action={deleteChapterAction}
          redirectTo="/admin/chapters"
          trigger={
            <Button variant="outline" className="text-destructive">
              <Trash className="size-4" aria-hidden="true" />
              Hapus chapter
            </Button>
          }
        />
      </div>
    </div>
  );
}
