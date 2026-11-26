import "server-only";

import { unstable_cache } from "next/cache";

import type {
  Chapter,
  ChapterPage,
  ContinueReadingItem,
  GenreWithCount,
  HomeData,
  Manga,
  MangaDetailData,
  MangaStatus,
  MangaType,
  MangaWithMeta,
  Paginated,
  ReaderData,
  SearchResult,
} from "@/types";
import { isExternalMangaSlug } from "@/lib/mangadex";
import { createPublicSupabase } from "@/lib/supabase/public";
import { createServerSupabase } from "@/lib/supabase/server";
import { sanitizeSearchTerm } from "@/lib/utils";
import { getExternalChapterPages } from "@/services/mangadex";

const HOME_REVALIDATE_SECONDS = 60;

async function hydrateMangas(rows: Manga[]): Promise<MangaWithMeta[]> {
  if (rows.length === 0) return [];

  const db = createPublicSupabase();
  const ids = rows.map((manga) => manga.id);

  const [{ data: links, error: linkError }, { data: chapters, error: chapterError }] =
    await Promise.all([
      db.from("manga_genres").select("manga_id, genre_id").in("manga_id", ids),
      db.rpc("get_latest_chapters", { p_manga_ids: ids }),
    ]);

  if (linkError) throw new Error(linkError.message);
  if (chapterError) throw new Error(chapterError.message);

  const genreIds = [...new Set((links ?? []).map((link) => link.genre_id))];
  let genres: Array<{ id: string; name: string; slug: string }> = [];

  if (genreIds.length > 0) {
    const { data, error } = await db
      .from("genres")
      .select("id, name, slug")
      .in("id", genreIds);
    if (error) throw new Error(error.message);
    genres = data ?? [];
  }

  const genreMap = new Map(genres.map((genre) => [genre.id, genre]));
  const genresByManga = new Map<string, typeof genres>();
  for (const link of links ?? []) {
    const genre = genreMap.get(link.genre_id);
    if (!genre) continue;
    const current = genresByManga.get(link.manga_id) ?? [];
    current.push(genre);
    genresByManga.set(link.manga_id, current);
  }

  const latestByManga = new Map((chapters ?? []).map((chapter) => [chapter.manga_id, chapter]));

  return rows.map((manga) => ({
    ...manga,
    genres: genresByManga.get(manga.id) ?? [],
    latestChapter: latestByManga.get(manga.id) ?? null,
    external: isExternalMangaSlug(manga.slug) || undefined,
  }));
}

export const getHomeData = unstable_cache(
  async (): Promise<HomeData> => {
    const db = createPublicSupabase();
    const trendingSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [
      { data: featured, error: featuredError },
      { data: latest, error: latestError },
      { data: popular, error: popularError },
      { data: trending, error: trendingError },
      { data: topRated, error: topRatedError },
      { data: latestChapters, error: chaptersError },
      { data: genreRows, error: genreError },
    ] = await Promise.all([
      db
        .from("mangas")
        .select("*")
        .eq("is_featured", true)
        .order("updated_at", { ascending: false })
        .limit(5),
      db.from("mangas").select("*").order("created_at", { ascending: false }).limit(10),
      db.from("mangas").select("*").order("views", { ascending: false }).limit(10),
      db
        .from("mangas")
        .select("*")
        .gte("updated_at", trendingSince)
        .order("views", { ascending: false })
        .limit(10),
      db
        .from("mangas")
        .select("*")
        .gt("rating_count", 0)
        .order("rating", { ascending: false })
        .order("rating_count", { ascending: false })
        .limit(10),
      db
        .from("chapters")
        .select("*")
        .order("published_at", { ascending: false })
        .limit(8),
      db.rpc("get_genre_counts"),
    ]);

    const firstError =
      featuredError ??
      latestError ??
      popularError ??
      trendingError ??
      topRatedError ??
      chaptersError ??
      genreError;
    if (firstError) throw new Error(firstError.message);

    const chapterRows = latestChapters ?? [];
    const mangaIds = [...new Set(chapterRows.map((chapter) => chapter.manga_id))];
    let mangaRows: Manga[] = [];

    if (mangaIds.length > 0) {
      const { data, error } = await db.from("mangas").select("*").in("id", mangaIds);
      if (error) throw new Error(error.message);
      mangaRows = data ?? [];
    }

    const mangaMap = new Map(mangaRows.map((manga) => [manga.id, manga]));
    const homeChapters = chapterRows
      .map((chapter) => {
        const manga = mangaMap.get(chapter.manga_id);
        return manga ? { chapter, manga } : null;
      })
      .filter((item): item is { chapter: Chapter; manga: Manga } => Boolean(item));

    const [
      hydratedFeatured,
      hydratedLatest,
      hydratedPopular,
      hydratedTrending,
      hydratedTopRated,
    ] = await Promise.all([
      hydrateMangas(featured ?? []),
      hydrateMangas(latest ?? []),
      hydrateMangas(popular ?? []),
      hydrateMangas(trending ?? []),
      hydrateMangas(topRated ?? []),
    ]);

    const genres: GenreWithCount[] = (genreRows ?? []).map((genre) => ({
      id: genre.id,
      name: genre.name,
      slug: genre.slug,
      mangaCount: Number(genre.manga_count),
    }));

    return {
      featured: hydratedFeatured,
      latest: hydratedLatest,
      popular: hydratedPopular,
      trending: hydratedTrending,
      topRated: hydratedTopRated,
      latestChapters: homeChapters,
      genres,
    };
  },
  ["home-data-v1"],
  { revalidate: HOME_REVALIDATE_SECONDS, tags: ["catalog", "chapters"] },
);

export async function searchMangas(query: string): Promise<SearchResult[]> {
  const term = sanitizeSearchTerm(query);
  if (term.length < 2) return [];

  const db = createPublicSupabase();
  const { data, error } = await db
    .from("mangas")
    .select("id, title, slug, cover_url, type, status, rating")
    .or(`title.ilike.%${term}%,alternative_title.ilike.%${term}%`)
    .order("views", { ascending: false })
    .limit(8);

  if (error) throw new Error(error.message);
  if (!data || data.length === 0) return [];

  const hydrated = await hydrateMangas(data as Manga[]);

  return hydrated.map((manga) => ({
    id: manga.id,
    title: manga.title,
    slug: manga.slug,
    cover_url: manga.cover_url,
    type: manga.type,
    status: manga.status,
    rating: manga.rating,
    latestChapter: manga.latestChapter
      ? {
          chapter_number: manga.latestChapter.chapter_number,
          slug: manga.latestChapter.slug,
          title: manga.latestChapter.title,
        }
      : null,
    source: isExternalMangaSlug(manga.slug) ? ("mangadex" as const) : undefined,
  }));
}

export type ExploreParams = {
  q?: string;
  genre?: string;
  status?: MangaStatus | "all";
  type?: MangaType | "all";
  minRating?: number;
  sort?: "latest" | "popular" | "rating" | "title";
  page?: number;
  pageSize?: number;
};

export async function getExploreMangas(
  params: ExploreParams,
): Promise<Paginated<MangaWithMeta>> {
  const db = createPublicSupabase();
  const page = Math.max(params.page ?? 1, 1);
  const pageSize = Math.min(Math.max(params.pageSize ?? 24, 1), 48);
  const term = sanitizeSearchTerm(params.q ?? "");

  let genreMangaIds: string[] | null = null;
  if (params.genre && params.genre !== "all") {
    const { data: genre, error: genreError } = await db
      .from("genres")
      .select("id")
      .eq("slug", params.genre)
      .maybeSingle();
    if (genreError) throw new Error(genreError.message);
    if (!genre) {
      return { items: [], page, pageSize, total: 0, totalPages: 0 };
    }

    const { data: links, error: linkError } = await db
      .from("manga_genres")
      .select("manga_id")
      .eq("genre_id", genre.id);
    if (linkError) throw new Error(linkError.message);

    genreMangaIds = (links ?? []).map((link) => link.manga_id);
    if (genreMangaIds.length === 0) {
      return { items: [], page, pageSize, total: 0, totalPages: 0 };
    }
  }

  let query = db.from("mangas").select("*", { count: "exact" });

  if (term.length >= 2) {
    query = query.or(`title.ilike.%${term}%,alternative_title.ilike.%${term}%`);
  }
  if (genreMangaIds) query = query.in("id", genreMangaIds);
  if (params.status && params.status !== "all") query = query.eq("status", params.status);
  if (params.type && params.type !== "all") query = query.eq("type", params.type);
  if (params.minRating && params.minRating > 0) query = query.gte("rating", params.minRating);

  switch (params.sort) {
    case "popular":
      query = query.order("views", { ascending: false });
      break;
    case "rating":
      query = query.order("rating", { ascending: false }).order("rating_count", { ascending: false });
      break;
    case "title":
      query = query.order("title", { ascending: true });
      break;
    default:
      query = query.order("updated_at", { ascending: false });
      break;
  }

  const from = (page - 1) * pageSize;
  const { data, count, error } = await query.range(from, from + pageSize - 1);
  if (error) throw new Error(error.message);

  const total = count ?? 0;

  return {
    items: await hydrateMangas(data ?? []),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getMangaDetail(
  slug: string,
  userId?: string,
): Promise<MangaDetailData | null> {
  const publicDb = createPublicSupabase();
  const { data: manga, error } = await publicDb
    .from("mangas")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!manga) return null;

  const [{ data: links }, { data: chapters }, { data: similarRows }] = await Promise.all([
    publicDb.from("manga_genres").select("genre_id").eq("manga_id", manga.id),
    publicDb
      .from("chapters")
      .select("*")
      .eq("manga_id", manga.id)
      .order("chapter_number", { ascending: false }),
    publicDb.rpc("get_similar_mangas", { p_manga_id: manga.id, p_limit: 6 }),
  ]);

  const genreIds = (links ?? []).map((link) => link.genre_id);
  let genres: Array<{ id: string; name: string; slug: string }> = [];
  if (genreIds.length > 0) {
    const { data, error: genreError } = await publicDb
      .from("genres")
      .select("id, name, slug")
      .in("id", genreIds);
    if (genreError) throw new Error(genreError.message);
    genres = data ?? [];
  }

  const chapterList = chapters ?? [];
  let bookmark = null;
  let progress = null;
  let userRating = null;

  if (userId) {
    const userDb = await createServerSupabase();
    const [{ data: bookmarkRow }, { data: progressRow }, { data: ratingRow }] = await Promise.all([
      userDb.from("bookmarks").select("*").eq("manga_id", manga.id).maybeSingle(),
      userDb.from("reading_progress").select("*").eq("manga_id", manga.id).maybeSingle(),
      userDb.from("ratings").select("*").eq("manga_id", manga.id).maybeSingle(),
    ]);
    bookmark = bookmarkRow;
    progress = progressRow;
    userRating = ratingRow;
  }

  return {
    manga: {
      ...manga,
      genres,
      latestChapter: chapterList[0] ?? null,
    },
    chapters: chapterList,
    similar: await hydrateMangas(similarRows ?? []),
    bookmark,
    progress,
    userRating,
  };
}

export async function getReaderData(
  slug: string,
  chapterNumber: number,
  userId?: string,
): Promise<ReaderData | null> {
  if (!Number.isFinite(chapterNumber)) return null;

  const publicDb = createPublicSupabase();
  const { data: manga, error: mangaError } = await publicDb
    .from("mangas")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (mangaError) throw new Error(mangaError.message);
  if (!manga) return null;

  const { data: chapter, error: chapterError } = await publicDb
    .from("chapters")
    .select("*")
    .eq("manga_id", manga.id)
    .eq("chapter_number", chapterNumber)
    .maybeSingle();

  if (chapterError) throw new Error(chapterError.message);
  if (!chapter) return null;

  const external = isExternalMangaSlug(manga.slug);
  const [{ data: previous }, { data: next }] = await Promise.all([
    publicDb
      .from("chapters")
      .select("*")
      .eq("manga_id", manga.id)
      .lt("chapter_number", chapter.chapter_number)
      .order("chapter_number", { ascending: false })
      .limit(1)
      .maybeSingle(),
    publicDb
      .from("chapters")
      .select("*")
      .eq("manga_id", manga.id)
      .gt("chapter_number", chapter.chapter_number)
      .order("chapter_number", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  let pageRows: ChapterPage[] = [];
  let attribution: string | null = null;

  if (external) {
    const externalPages = await getExternalChapterPages(chapter);
    pageRows = externalPages.pages;
    attribution = externalPages.attribution;
  } else {
    const { data: pages, error: pagesError } = await publicDb
      .from("chapter_pages")
      .select("*")
      .eq("chapter_id", chapter.id)
      .order("page_number", { ascending: true });
    if (pagesError) throw new Error(pagesError.message);
    pageRows = pages ?? [];
  }

  let initialPage = 1;
  let progressPercentage = 0;

  if (userId) {
    const userDb = await createServerSupabase();
    const { data: progress } = await userDb
      .from("reading_progress")
      .select("*")
      .eq("manga_id", manga.id)
      .maybeSingle();

    if (progress?.chapter_id === chapter.id) {
      initialPage = progress.page_number;
      progressPercentage = Number(progress.progress_percentage);
    }
  }

  initialPage = Math.min(Math.max(initialPage, 1), Math.max(pageRows.length, 1));

  return {
    manga,
    chapter,
    pages: pageRows,
    previousChapter: previous ?? null,
    nextChapter: next ?? null,
    initialPage,
    progressPercentage,
    isAuthenticated: Boolean(userId),
    external,
    attribution,
  };
}

export async function getContinueReading(): Promise<ContinueReadingItem[]> {
  const db = await createServerSupabase();
  const { data: progressRows, error } = await db
    .from("reading_progress")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(6);

  if (error) throw new Error(error.message);
  if (!progressRows || progressRows.length === 0) return [];

  const mangaIds = progressRows.map((row) => row.manga_id);
  const chapterIds = progressRows
    .map((row) => row.chapter_id)
    .filter((id): id is string => Boolean(id));

  const [mangaResult, chapterResult] = await Promise.all([
    createPublicSupabase().from("mangas").select("*").in("id", mangaIds),
    chapterIds.length > 0
      ? createPublicSupabase().from("chapters").select("*").in("id", chapterIds)
      : Promise.resolve({ data: [] as Chapter[], error: null }),
  ]);

  if (mangaResult.error) throw new Error(mangaResult.error.message);
  if (chapterResult.error) throw new Error(chapterResult.error.message);

  const mangaMap = new Map((mangaResult.data ?? []).map((manga) => [manga.id, manga]));
  const chapterMap = new Map((chapterResult.data ?? []).map((chapter) => [chapter.id, chapter]));

  return progressRows
    .map((progress) => {
      const manga = mangaMap.get(progress.manga_id);
      if (!manga) return null;
      const chapter = progress.chapter_id ? chapterMap.get(progress.chapter_id) ?? null : null;
      return {
        manga,
        chapter,
        pageNumber: progress.page_number,
        progressPercentage: Number(progress.progress_percentage),
        updatedAt: progress.updated_at,
      } satisfies ContinueReadingItem;
    })
    .filter((item): item is ContinueReadingItem => Boolean(item));
}

export async function getRecommendations(
  userId: string | null,
  limit = 6,
): Promise<{ items: MangaWithMeta[]; personalized: boolean }> {
  const db = createPublicSupabase();

  if (userId) {
    const userDb = await createServerSupabase();
    const { data: bookmarks } = await userDb
      .from("bookmarks")
      .select("manga_id")
      .eq("user_id", userId)
      .limit(60);

    const savedIds = (bookmarks ?? []).map((bookmark) => bookmark.manga_id);

    if (savedIds.length > 0) {
      const { data: savedLinks } = await db
        .from("manga_genres")
        .select("genre_id")
        .in("manga_id", savedIds);

      const genreIds = [...new Set((savedLinks ?? []).map((link) => link.genre_id))];

      if (genreIds.length > 0) {
        const { data: candidateLinks } = await db
          .from("manga_genres")
          .select("manga_id, genre_id")
          .in("genre_id", genreIds)
          .not("manga_id", "in", `(${savedIds.join(",")})`);

        const scores = new Map<string, number>();
        for (const link of candidateLinks ?? []) {
          scores.set(link.manga_id, (scores.get(link.manga_id) ?? 0) + 1);
        }

        const candidateIds = [...scores.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 24)
          .map(([id]) => id);

        if (candidateIds.length > 0) {
          const { data: candidates } = await db
            .from("mangas")
            .select("*")
            .in("id", candidateIds);

          const ranked = (candidates ?? []).sort((a, b) => {
            const scoreA = scores.get(a.id) ?? 0;
            const scoreB = scores.get(b.id) ?? 0;
            if (scoreA !== scoreB) return scoreB - scoreA;
            if (Number(b.rating) !== Number(a.rating)) return Number(b.rating) - Number(a.rating);
            return b.views - a.views;
          });

          const items = await hydrateMangas(ranked.slice(0, limit));
          if (items.length > 0) {
            return { items, personalized: true };
          }
        }
      }
    }
  }

  const { data: topRated } = await db
    .from("mangas")
    .select("*")
    .gt("rating_count", 0)
    .order("rating", { ascending: false })
    .order("rating_count", { ascending: false })
    .limit(limit);

  if (topRated && topRated.length > 0) {
    return { items: await hydrateMangas(topRated), personalized: false };
  }

  const { data: latest } = await db
    .from("mangas")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  return { items: await hydrateMangas(latest ?? []), personalized: false };
}

export async function getGenres(): Promise<GenreWithCount[]> {
  const db = createPublicSupabase();
  const { data, error } = await db.rpc("get_genre_counts");
  if (error) throw new Error(error.message);
  return (data ?? []).map((genre) => ({
    id: genre.id,
    name: genre.name,
    slug: genre.slug,
    mangaCount: Number(genre.manga_count),
  }));
}
