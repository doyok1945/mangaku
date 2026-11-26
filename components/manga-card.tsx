import Link from "next/link";
import { Eye } from "@phosphor-icons/react/dist/ssr";

import type { MangaWithMeta } from "@/types";
import { Badge } from "@/components/ui/badge";
import { MangaCover } from "@/components/manga-cover";
import { mangaStatusLabels, mangaTypeLabels } from "@/lib/site";
import { chapterPath, formatChapterNumber, formatCount } from "@/lib/utils";

export function MangaCard({
  manga,
  priority = false,
  sizes,
}: {
  manga: MangaWithMeta;
  priority?: boolean;
  sizes?: string;
}) {
  const chapter = manga.latestChapter;
  const external = manga.external === true;

  return (
    <article className="group min-w-0">
      <Link
        href={`/manga/${manga.slug}`}
        className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <MangaCover
            src={manga.cover_url}
            title={manga.title}
            priority={priority}
            sizes={sizes}
            className="transition-transform duration-300 group-hover:scale-[1.015]"
          />
        </div>
        <h3 className="mt-3 line-clamp-2 font-display text-lg font-semibold leading-snug group-hover:text-primary">
          {manga.title}
        </h3>
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge variant="outline">{mangaTypeLabels[manga.type]}</Badge>
        <Badge variant="muted">{mangaStatusLabels[manga.status]}</Badge>
        {external ? <Badge variant="secondary">MangaDex</Badge> : null}
      </div>

      {manga.genres.length > 0 ? (
        <p className="mt-2 line-clamp-1 text-xs text-muted-foreground">
          {manga.genres.slice(0, 3).map((genre) => genre.name).join(" · ")}
        </p>
      ) : null}

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {external ? (
          <span>Katalog online</span>
        ) : manga.rating_count > 0 ? (
          <span>
            {Number(manga.rating).toFixed(1)}/5{" "}
            <span className="text-muted-foreground">({formatCount(manga.rating_count)})</span>
          </span>
        ) : (
          <span>Belum dinilai</span>
        )}
        {manga.views > 0 ? (
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3.5" aria-hidden="true" />
            {formatCount(manga.views)} pembaca
          </span>
        ) : null}
      </div>

      <div className="mt-2 min-h-5 text-xs">
        {chapter ? (
          <Link
            href={chapterPath(manga.slug, chapter.chapter_number)}
            className="inline-flex min-h-11 items-center font-medium text-primary link-underline"
          >
            Chapter {formatChapterNumber(chapter.chapter_number)}
            {chapter.title ? ` · ${chapter.title}` : ""}
          </Link>
        ) : external ? (
          <Link
            href={`/manga/${manga.slug}`}
            className="inline-flex min-h-11 items-center font-medium text-primary link-underline"
          >
            Lihat daftar chapter
          </Link>
        ) : (
          <span className="text-muted-foreground">Belum ada chapter</span>
        )}
      </div>
    </article>
  );
}
