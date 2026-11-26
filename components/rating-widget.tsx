"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { Star } from "@phosphor-icons/react";
import { toast } from "sonner";

import { rateMangaAction } from "@/actions/engagement";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function RatingWidget({
  mangaId,
  initialRating,
  isAuthenticated,
  currentPath,
}: {
  mangaId: string;
  initialRating: number | null;
  isAuthenticated: boolean;
  currentPath: string;
}) {
  const [state, formAction] = useActionState(rateMangaAction, {});
  const rating = state.rating ?? initialRating ?? 0;

  useEffect(() => {
    if (state.success) toast.success(state.success);
    if (state.error) toast.error(state.error);
  }, [state]);

  if (!isAuthenticated) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link href={`/login?next=${encodeURIComponent(currentPath)}`}>Masuk untuk menilai</Link>
      </Button>
    );
  }

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="manga_id" value={mangaId} />
      <input type="hidden" name="path" value={currentPath} />
      <span className="text-sm text-muted-foreground">
        {rating > 0 ? `Rating Anda: ${rating}/5` : "Beri rating"}
      </span>
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="submit"
            name="rating"
            value={value}
            aria-label={`Beri rating ${value} dari 5`}
            className="flex size-11 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Star
              className={cn("size-5", value <= rating && "text-primary")}
              weight={value <= rating ? "fill" : "regular"}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </form>
  );
}
