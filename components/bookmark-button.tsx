"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { BookmarkSimple } from "@phosphor-icons/react";
import { toast } from "sonner";

import { toggleBookmarkAction } from "@/actions/library";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BookmarkButton({
  mangaId,
  slug,
  initialBookmarked,
  isAuthenticated,
  currentPath,
  className,
}: {
  mangaId: string;
  slug: string;
  initialBookmarked: boolean;
  isAuthenticated: boolean;
  currentPath: string;
  className?: string;
}) {
  const [state, formAction] = useActionState(toggleBookmarkAction, {});
  const bookmarked = state.bookmarked ?? initialBookmarked;

  useEffect(() => {
    if (state.success) toast.success(state.success);
    if (state.error) toast.error(state.error);
  }, [state]);

  if (!isAuthenticated) {
    return (
      <Button asChild variant="outline" className={cn("w-full sm:w-auto", className)}>
        <Link href={`/login?next=${encodeURIComponent(currentPath)}`}>
          <BookmarkSimple className="size-4" aria-hidden="true" />
          Masuk untuk menyimpan
        </Link>
      </Button>
    );
  }

  return (
    <form action={formAction} className={cn("w-full sm:w-auto", className)}>
      <input type="hidden" name="manga_id" value={mangaId} />
      <input type="hidden" name="slug" value={slug} />
      <Button
        type="submit"
        variant={bookmarked ? "secondary" : "outline"}
        aria-pressed={bookmarked}
        className="w-full sm:w-auto"
      >
        <BookmarkSimple
          className="size-4"
          weight={bookmarked ? "fill" : "regular"}
          aria-hidden="true"
        />
        {bookmarked ? "Tersimpan di rak" : "Simpan ke rak"}
      </Button>
    </form>
  );
}
