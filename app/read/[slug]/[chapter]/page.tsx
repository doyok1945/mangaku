import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ExternalMangaUnavailable } from "@/components/external-manga-unavailable";
import { ReaderShell } from "@/components/reader/reader-shell";
import { getCurrentUser } from "@/lib/auth";
import { isExternalMangaSlug } from "@/lib/mangadex";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { absoluteUrl, formatChapterNumber } from "@/lib/utils";
import {
  ensureExternalManga,
  getExternalMangaPreview,
} from "@/services/mangadex";
import { getMangaDetail, getReaderData } from "@/services/mangas";

type PageProps = {
  params: Promise<{ slug: string; chapter: string }>;
};

function parseChapter(value: string) {
  const decoded = decodeURIComponent(value);
  const number = Number(decoded);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, chapter } = await params;
  const chapterNumber = parseChapter(chapter);
  if (!isSupabaseConfigured || chapterNumber === null) {
    return { title: "Baca chapter" };
  }

  if (isExternalMangaSlug(slug)) {
    const manga =
      (await getExternalMangaPreview(slug)) ?? (await getMangaDetail(slug))?.manga;
    if (!manga) return { title: "Chapter tidak ditemukan" };

    return {
      title: `${manga.title} Chapter ${formatChapterNumber(chapterNumber)}`,
      description: `Baca ${manga.title} chapter ${formatChapterNumber(chapterNumber)} di MANGAKU.`,
      openGraph: {
        title: `${manga.title} Chapter ${formatChapterNumber(chapterNumber)}`,
        description: `Chapter ${formatChapterNumber(chapterNumber)}`,
        images: manga.cover_url ? [{ url: absoluteUrl(manga.cover_url) }] : undefined,
      },
    };
  }

  const data = await getReaderData(slug, chapterNumber);
  if (!data) return { title: "Chapter tidak ditemukan" };

  return {
    title: `${data.manga.title} Chapter ${formatChapterNumber(data.chapter.chapter_number)}`,
    description: `Baca ${data.manga.title} chapter ${formatChapterNumber(data.chapter.chapter_number)} di MANGAKU.`,
    openGraph: {
      title: `${data.manga.title} Chapter ${formatChapterNumber(data.chapter.chapter_number)}`,
      description: data.chapter.title ?? `Chapter ${formatChapterNumber(data.chapter.chapter_number)}`,
      images: data.manga.cover_url ? [{ url: absoluteUrl(data.manga.cover_url) }] : undefined,
    },
  };
}

export default async function ReaderPage({ params }: PageProps) {
  const { slug, chapter } = await params;
  const chapterNumber = parseChapter(chapter);

  if (chapterNumber === null || !isSupabaseConfigured) notFound();

  if (isExternalMangaSlug(slug)) {
    const synced = await ensureExternalManga(slug);
    if (!synced) return <ExternalMangaUnavailable slug={slug} />;
  }

  const session = await getCurrentUser();
  const data = await getReaderData(slug, chapterNumber, session?.user.id);

  if (!data) notFound();

  return <ReaderShell key={data.chapter.id} data={data} />;
}
