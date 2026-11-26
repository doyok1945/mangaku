import "server-only";

import type {
  Chapter,
  HistoryItem,
  LibraryItem,
  LibraryStatus,
  Manga,
  ReadingProgress,
} from "@/types";
import { createPublicSupabase } from "@/lib/supabase/public";
import { createServerSupabase } from "@/lib/supabase/server";

export async function getLibrary(
  userId: string,
  status?: LibraryStatus | "all",
): Promise<LibraryItem[]> {
  const userDb = await createServerSupabase();
  let bookmarkQuery = userDb
    .from("bookmarks")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (status && status !== "all") {
    bookmarkQuery = bookmarkQuery.eq("status", status);
  }

  const { data: bookmarks, error } = await bookmarkQuery;
  if (error) throw new Error(error.message);
  if (!bookmarks || bookmarks.length === 0) return [];

  const mangaIds = bookmarks.map((bookmark) => bookmark.manga_id);
  const publicDb = createPublicSupabase();
  const [mangaResult, progressResult, chapterResult] = await Promise.all([
    publicDb.from("mangas").select("*").in("id", mangaIds),
    userDb.from("reading_progress").select("*").in("manga_id", mangaIds),
    userDb.rpc("get_latest_chapters", { p_manga_ids: mangaIds }),
  ]);

  if (mangaResult.error) throw new Error(mangaResult.error.message);
  if (progressResult.error) throw new Error(progressResult.error.message);
  if (chapterResult.error) throw new Error(chapterResult.error.message);

  const mangaMap = new Map((mangaResult.data ?? []).map((manga) => [manga.id, manga]));
  const progressMap = new Map(
    (progressResult.data ?? []).map((progress) => [progress.manga_id, progress]),
  );
  const latestMap = new Map(
    (chapterResult.data ?? []).map((chapter) => [chapter.manga_id, chapter]),
  );

  const progressChapterIds = (progressResult.data ?? [])
    .map((progress) => progress.chapter_id)
    .filter((id): id is string => Boolean(id));

  const chapterMap = new Map<string, Chapter>();
  for (const chapter of chapterResult.data ?? []) {
    chapterMap.set(chapter.id, chapter);
  }

  if (progressChapterIds.length > 0) {
    const { data: chapters } = await publicDb
      .from("chapters")
      .select("*")
      .in("id", progressChapterIds);
    for (const chapter of chapters ?? []) chapterMap.set(chapter.id, chapter);
  }

  return bookmarks
    .map((bookmark) => {
      const manga = mangaMap.get(bookmark.manga_id);
      if (!manga) return null;
      const progress = progressMap.get(bookmark.manga_id) ?? null;
      return {
        manga,
        status: bookmark.status,
        latestChapter: latestMap.get(bookmark.manga_id) ?? null,
        progress,
        chapter: progress?.chapter_id ? chapterMap.get(progress.chapter_id) ?? null : null,
      } satisfies LibraryItem;
    })
    .filter((item): item is LibraryItem => Boolean(item));
}

export async function getHistory(userId: string): Promise<HistoryItem[]> {
  const userDb = await createServerSupabase();
  const { data: historyRows, error } = await userDb
    .from("reading_history")
    .select("*")
    .eq("user_id", userId)
    .order("last_read_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  if (!historyRows || historyRows.length === 0) return [];

  const mangaIds = historyRows.map((row) => row.manga_id);
  const chapterIds = historyRows
    .map((row) => row.chapter_id)
    .filter((id): id is string => Boolean(id));

  const publicDb = createPublicSupabase();
  const [mangaResult, chapterResult, progressResult] = await Promise.all([
    publicDb.from("mangas").select("*").in("id", mangaIds),
    chapterIds.length > 0
      ? publicDb.from("chapters").select("*").in("id", chapterIds)
      : Promise.resolve({ data: [] as Chapter[], error: null }),
    userDb.from("reading_progress").select("*").in("manga_id", mangaIds),
  ]);

  if (mangaResult.error) throw new Error(mangaResult.error.message);
  if (chapterResult.error) throw new Error(chapterResult.error.message);
  if (progressResult.error) throw new Error(progressResult.error.message);

  const mangaMap = new Map((mangaResult.data ?? []).map((manga) => [manga.id, manga]));
  const chapterMap = new Map((chapterResult.data ?? []).map((chapter) => [chapter.id, chapter]));
  const progressMap = new Map(
    (progressResult.data ?? []).map((progress) => [progress.manga_id, progress]),
  );

  return historyRows
    .map((row) => {
      const manga: Manga | undefined = mangaMap.get(row.manga_id);
      if (!manga) return null;
      const progress: ReadingProgress | undefined = progressMap.get(row.manga_id);
      return {
        manga,
        chapter: row.chapter_id ? chapterMap.get(row.chapter_id) ?? null : null,
        lastReadAt: row.last_read_at,
        pageNumber: progress?.page_number ?? 1,
        progressPercentage: Number(progress?.progress_percentage ?? 0),
      } satisfies HistoryItem;
    })
    .filter((item): item is HistoryItem => Boolean(item));
}
