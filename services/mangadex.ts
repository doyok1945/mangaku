import "server-only";

import { cache } from "react";
import { headers } from "next/headers";

import type {
  Chapter,
  ChapterPage,
  MangaStatus,
  MangaType,
  MangaWithMeta,
  Paginated,
  SearchResult,
} from "@/types";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/http";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createPublicSupabase } from "@/lib/supabase/public";
import {
  EXTERNAL_SLUG_PREFIX,
  MANGADEX_API,
  MANGADEX_USER_AGENT,
  MANGADEX_WEB,
  externalMangaIdFromSlug,
  externalMangaSlug,
  isExternalMangaSlug,
  mangaDexDescription,
  mangadexImageProxyUrl,
  mapMangaDexStatus,
  mapMangaDexType,
  parseMangadexImageUrl,
} from "@/lib/mangadex";
import { sanitizeSearchTerm, slugify } from "@/lib/utils";

const REQUEST_TIMEOUT_MS = 8_000;
const MAX_RETRIES = 2;
const REQUEST_GAP_MS = 250;
const MAX_PAGES = 3;
const FEED_PAGE_SIZE = 500;
const EXTERNAL_FRESH_MS = 10 * 60 * 1000;

const USER_AGENT = MANGADEX_USER_AGENT;

type MangaDexRelationship = {
  id: string;
  type: string;
  attributes?: {
    fileName?: string;
    name?: string;
  };
};

type MangaDexTag = {
  id: string;
  attributes: {
    name: Record<string, string>;
  };
};

type MangaDexManga = {
  id: string;
  attributes: {
    title: Record<string, string>;
    altTitles: Record<string, string>[];
    description: Record<string, string>;
    originalLanguage: string;
    status: string;
    year: number | null;
    tags: MangaDexTag[];
    latestUploadedChapter?: string | null;
  };
  relationships: MangaDexRelationship[];
};

type MangaDexChapter = {
  id: string;
  attributes: {
    chapter: string | null;
    title: string | null;
    pages: number;
    translatedLanguage: string;
    readableAt: string;
    publishAt: string;
    externalUrl: string | null;
  };
  relationships: MangaDexRelationship[];
};

type MangaDexCollection<T> = {
  result: string;
  data: T[];
  total?: number;
  limit?: number;
  offset?: number;
};

type MangaDexAtHome = {
  result: string;
  baseUrl: string;
  chapter: {
    hash: string;
    data: string[];
    dataSaver: string[];
  };
};

type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue | QueryValue[]>;

let nextRequestAt = 0;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForRequestSlot() {
  const now = Date.now();
  const wait = Math.max(0, nextRequestAt - now);
  nextRequestAt = Math.max(now, nextRequestAt) + REQUEST_GAP_MS;
  if (wait > 0) await sleep(wait);
}

function buildUrl(path: string, params?: QueryParams) {
  const url = new URL(path, MANGADEX_API);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null && item !== false) {
          url.searchParams.append(key, String(item));
        }
      }
    } else if (value !== true) {
      url.searchParams.set(key, String(value));
    }
  }
  return url;
}

function retryDelay(response?: Response) {
  if (!response) return 600;
  const retryAfter = response.headers.get("Retry-After");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.min(Math.max(seconds * 1000, 500), 5_000);
  }
  const reset = response.headers.get("X-RateLimit-Retry-After");
  if (reset) {
    const seconds = Number(reset);
    if (Number.isFinite(seconds)) {
      return Math.min(Math.max(seconds * 1000 - Date.now(), 500), 5_000);
    }
  }
  return 1_500;
}

async function mangadexRequest<T>(
  path: string,
  params: QueryParams | undefined,
  revalidate: number,
): Promise<T> {
  const url = buildUrl(path, params);
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    await waitForRequestSlot();
    let response: Response | undefined;

    try {
      response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": USER_AGENT,
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate },
      });
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("MangaDex tidak merespons.");
      if (attempt < MAX_RETRIES) {
        await sleep(500 * (attempt + 1));
        continue;
      }
      break;
    }

    if (response.status === 429 || response.status >= 500) {
      lastError = new Error(`MangaDex membalas ${response.status}.`);
      if (attempt < MAX_RETRIES) {
        await sleep(retryDelay(response));
        continue;
      }
      break;
    }

    if (response.status === 404) {
      throw new Error("Data MangaDex tidak ditemukan.");
    }

    if (!response.ok) {
      throw new Error(`MangaDex membalas ${response.status}.`);
    }

    const payload = (await response.json()) as T & { result?: string };
    if (payload.result && payload.result !== "ok") {
      throw new Error("MangaDex mengembalikan hasil yang tidak valid.");
    }
    return payload;
  }

  throw lastError ?? new Error("MangaDex tidak dapat dihubungi.");
}

function coverUrl(manga: MangaDexManga) {
  const cover = manga.relationships.find((item) => item.type === "cover_art");
  const fileName = cover?.attributes?.fileName;
  if (!fileName) return null;
  return mangadexImageProxyUrl(
    `https://uploads.mangadex.org/covers/${manga.id}/${fileName}.512.jpg`,
  );
}

function authorNames(manga: MangaDexManga, type: "author" | "artist") {
  const names = manga.relationships
    .filter((item) => item.type === type)
    .map((item) => item.attributes?.name?.trim())
    .filter((name): name is string => Boolean(name));
  return names.length > 0 ? [...new Set(names)].join(", ").slice(0, 100) : null;
}

function displayTitle(manga: MangaDexManga) {
  const primary = manga.attributes.title;
  const altEnglish = manga.attributes.altTitles.find((item) => item.en)?.en;
  return (
    primary.en ||
    primary.id ||
    primary.ja ||
    altEnglish ||
    Object.values(primary)[0] ||
    "Tanpa judul"
  ).slice(0, 200);
}

function altTitle(manga: MangaDexManga, title: string) {
  const candidates = manga.attributes.altTitles
    .flatMap((item) => Object.values(item))
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item !== title);
  return candidates[0]?.slice(0, 200) ?? null;
}

function genresFromManga(manga: MangaDexManga) {
  const genres = manga.attributes.tags
    .map((tag) => {
      const name = tag.attributes.name.en ?? Object.values(tag.attributes.name)[0];
      return name ? { id: tag.id, name, slug: slugify(name) } : null;
    })
    .filter(
      (genre): genre is { id: string; name: string; slug: string } =>
        Boolean(genre?.slug),
    );

  const unique = new Map(genres.map((genre) => [genre.slug, genre]));
  return [...unique.values()].slice(0, 8);
}

function toLatestChapter(
  mangaId: string,
  chapter: MangaDexChapter | undefined,
): Chapter | null {
  if (!chapter?.attributes.chapter) return null;
  const number = Number.parseFloat(chapter.attributes.chapter);
  if (!Number.isFinite(number) || number < 0) return null;

  const group = chapter.relationships.find((item) => item.type === "scanlation_group")
    ?.attributes?.name;
  const title = [chapter.attributes.title, group].filter(Boolean).join(" · ");

  return {
    id: chapter.id,
    manga_id: mangaId,
    chapter_number: Number(number.toFixed(2)),
    title: title ? title.slice(0, 200) : null,
    slug: chapter.id,
    published_at: chapter.attributes.readableAt ?? chapter.attributes.publishAt,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function toMangaWithMeta(
  manga: MangaDexManga,
  latestChapter?: MangaDexChapter,
): MangaWithMeta {
  const title = displayTitle(manga);
  const now = new Date().toISOString();
  const type = mapMangaDexType(manga.attributes.originalLanguage);
  const status = mapMangaDexStatus(manga.attributes.status);

  return {
    id: manga.id,
    title,
    alternative_title: altTitle(manga, title),
    slug: externalMangaSlug(manga.id),
    synopsis: mangaDexDescription(manga.attributes.description)?.slice(0, 5000) ?? null,
    cover_url: coverUrl(manga),
    author: authorNames(manga, "author"),
    artist: authorNames(manga, "artist"),
    type,
    status,
    release_year:
      manga.attributes.year && manga.attributes.year >= 1900 ? manga.attributes.year : null,
    rating: 0,
    rating_count: 0,
    views: 0,
    is_featured: false,
    created_at: now,
    updated_at: now,
    genres: genresFromManga(manga),
    latestChapter: toLatestChapter(manga.id, latestChapter),
    external: true,
  };
}

function coverPayload(manga: MangaDexManga) {
  const title = displayTitle(manga);
  return {
    title,
    alternative_title: altTitle(manga, title),
    synopsis: mangaDexDescription(manga.attributes.description)?.slice(0, 5000) ?? null,
    cover_url: coverUrl(manga),
    author: authorNames(manga, "author"),
    artist: authorNames(manga, "artist"),
    type: mapMangaDexType(manga.attributes.originalLanguage) as MangaType,
    status: mapMangaDexStatus(manga.attributes.status) as MangaStatus,
    release_year:
      manga.attributes.year && manga.attributes.year >= 1900 ? manga.attributes.year : null,
  };
}

async function fetchManga(id: string) {
  const response = await mangadexRequest<{ result: string; data: MangaDexManga }>(
    `/manga/${id}`,
    {
      "includes[]": ["cover_art", "author", "artist"],
    },
    300,
  );
  return response.data;
}

async function fetchMangaByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const response = await mangadexRequest<MangaDexCollection<MangaDexManga>>(
    "/manga",
    {
      "ids[]": ids.slice(0, 100),
      limit: Math.min(ids.length, 100),
      "includes[]": ["cover_art", "author", "artist"],
      "contentRating[]": ["safe", "suggestive"],
    },
    300,
  );
  return response.data;
}

async function fetchChapterFeed(mangaId: string) {
  const chapters: MangaDexChapter[] = [];
  let total = 0;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const response = await mangadexRequest<MangaDexCollection<MangaDexChapter>>(
      `/manga/${mangaId}/feed`,
      {
        limit: FEED_PAGE_SIZE,
        offset: page * FEED_PAGE_SIZE,
        "translatedLanguage[]": ["id", "en"],
        "contentRating[]": ["safe", "suggestive"],
        "includes[]": ["scanlation_group"],
        "order[chapter]": "asc",
        includeFutureUpdates: 0,
        includeExternalUrl: 0,
      },
      300,
    );

    chapters.push(...response.data);
    total = response.total ?? chapters.length;
    if (response.data.length < FEED_PAGE_SIZE || chapters.length >= total) break;
  }

  return chapters;
}

type ReadableChapter = MangaDexChapter & {
  number: number;
  group: string | null;
};

function readableChapters(chapters: MangaDexChapter[]) {
  const byNumber = new Map<string, ReadableChapter>();

  for (const chapter of chapters) {
    if (chapter.attributes.pages <= 0 || !chapter.attributes.chapter) continue;
    const number = Number.parseFloat(chapter.attributes.chapter);
    if (!Number.isFinite(number) || number < 0 || number > 999_999) continue;

    const group =
      chapter.relationships.find((item) => item.type === "scanlation_group")?.attributes
        ?.name ?? null;
    const candidate: ReadableChapter = { ...chapter, number, group };
    const key = number.toFixed(2);
    const current = byNumber.get(key);
    const currentIsIndonesian = current?.attributes.translatedLanguage === "id";
    const candidateIsIndonesian = candidate.attributes.translatedLanguage === "id";

    if (!current || (candidateIsIndonesian && !currentIsIndonesian)) {
      byNumber.set(key, candidate);
    }
  }

  return [...byNumber.values()].sort((a, b) => a.number - b.number);
}

async function findLocalExternal(slug: string) {
  const db = createPublicSupabase();
  const { data, error } = await db
    .from("mangas")
    .select("id, slug, updated_at")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

async function syncExternalManga(slug: string) {
  const mangaId = externalMangaIdFromSlug(slug);
  if (!mangaId) return null;

  const manga = await fetchManga(mangaId);
  const chapters = readableChapters(await fetchChapterFeed(mangaId));
  const admin = createAdminSupabase();
  const cover = coverPayload(manga);
  const now = new Date().toISOString();

  const { data: mangaRow, error: mangaError } = await admin
    .from("mangas")
    .upsert(
      {
        slug,
        ...cover,
        updated_at: now,
      },
      { onConflict: "slug" },
    )
    .select("id")
    .single();

  if (mangaError) throw new Error(mangaError.message);

  const genreIds: string[] = [];
  for (const genre of genresFromManga(manga)) {
    if (!genre.slug) continue;
    const cleanName = genre.name.slice(0, 60);
    const cleanSlug = genre.slug.slice(0, 60).replace(/-+$/g, "");
    if (!cleanSlug) continue;

    let { data: existing } = await admin
      .from("genres")
      .select("id")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (!existing) {
      const { data: created, error: insertError } = await admin
        .from("genres")
        .insert({ name: cleanName, slug: cleanSlug })
        .select("id")
        .maybeSingle();

      existing = created;

      if (insertError) {
        const { data: byName } = await admin
          .from("genres")
          .select("id")
          .eq("name", cleanName)
          .maybeSingle();
        existing = byName;
      }
    }

    if (existing?.id) genreIds.push(existing.id);
  }

  const uniqueGenreIds = [...new Set(genreIds)];
  await admin.from("manga_genres").delete().eq("manga_id", mangaRow.id);
  if (uniqueGenreIds.length > 0) {
    const { error: genreError } = await admin.from("manga_genres").insert(
      uniqueGenreIds.map((genreId) => ({ manga_id: mangaRow.id, genre_id: genreId })),
    );
    if (genreError) throw new Error(genreError.message);
  }

  if (chapters.length > 0) {
    const chapterRows = chapters.map((chapter) => ({
      manga_id: mangaRow.id,
      chapter_number: Number(chapter.number.toFixed(2)),
      title: [chapter.attributes.title, chapter.group]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 200) || null,
      slug: chapter.id,
      published_at: chapter.attributes.readableAt ?? chapter.attributes.publishAt,
      updated_at: now,
    }));

    const { error: chapterError } = await admin
      .from("chapters")
      .upsert(chapterRows, { onConflict: "manga_id,chapter_number" });
    if (chapterError) throw new Error(chapterError.message);
  }

  return { id: mangaRow.id, slug };
}

export const ensureExternalManga = cache(async (slug: string) => {
  if (!isExternalMangaSlug(slug)) return null;

  let local: Awaited<ReturnType<typeof findLocalExternal>> = null;
  try {
    local = await findLocalExternal(slug);
  } catch {
    local = null;
  }

  if (local && Date.now() - new Date(local.updated_at).getTime() < EXTERNAL_FRESH_MS) {
    return local;
  }

  const requestHeaders = await headers();
  const ip = getClientIp(requestHeaders);
  const limit = checkRateLimit(`mangadex-import:${ip}`, 20, 60_000);
  if (!limit.success) return local;

  try {
    return await syncExternalManga(slug);
  } catch (error) {
    console.error(
      "[mangadex] gagal menyinkronkan metadata:",
      error instanceof Error ? error.message : error,
    );
    return local;
  }
});

export async function getExternalMangaPreview(slug: string) {
  const mangaId = externalMangaIdFromSlug(slug);
  if (!mangaId) return null;

  try {
    const manga = await fetchManga(mangaId);
    return toMangaWithMeta(manga);
  } catch {
    return null;
  }
}

export async function getReadableExternalManga(limit = 8) {
  const seen = new Map<string, ReadableChapter>();
  const selected: MangaDexChapter[] = [];

  for (let page = 0; page < 2 && seen.size < limit; page += 1) {
    const response = await mangadexRequest<MangaDexCollection<MangaDexChapter>>(
      "/chapter",
      {
        limit: 100,
        offset: page * 100,
        "translatedLanguage[]": ["id", "en"],
        "contentRating[]": ["safe", "suggestive"],
        "order[readableAt]": "desc",
        "includes[]": ["manga", "scanlation_group"],
      },
      180,
    );

    for (const chapter of response.data) {
      if (chapter.attributes.pages <= 0 || !chapter.attributes.chapter) continue;
      const number = Number.parseFloat(chapter.attributes.chapter);
      if (!Number.isFinite(number) || number < 0) continue;
      const mangaRelationship = chapter.relationships.find((item) => item.type === "manga");
      if (!mangaRelationship) continue;

      if (!seen.has(mangaRelationship.id)) {
        seen.set(mangaRelationship.id, {
          ...chapter,
          number,
          group:
            chapter.relationships.find((item) => item.type === "scanlation_group")
              ?.attributes?.name ?? null,
        });
        selected.push(chapter);
      }

      if (seen.size >= limit) break;
    }

    if (response.data.length < 100) break;
  }

  if (selected.length === 0) return [];

  const ids = selected.map((chapter) =>
    chapter.relationships.find((item) => item.type === "manga")?.id,
  ).filter((id): id is string => Boolean(id));

  const mangaRows = await fetchMangaByIds(ids);
  const mangaMap = new Map(mangaRows.map((manga) => [manga.id, manga]));

  return selected
    .map((chapter) => {
      const mangaId = chapter.relationships.find((item) => item.type === "manga")?.id;
      const manga = mangaId ? mangaMap.get(mangaId) : undefined;
      return manga ? toMangaWithMeta(manga, chapter) : null;
    })
    .filter((manga): manga is MangaWithMeta => Boolean(manga));
}

export async function searchExternalMangas(query: string): Promise<SearchResult[]> {
  const term = sanitizeSearchTerm(query);
  if (term.length < 2) return [];

  const response = await mangadexRequest<MangaDexCollection<MangaDexManga>>(
    "/manga",
    {
      title: term,
      limit: 6,
      "includes[]": ["cover_art", "author", "artist"],
      "contentRating[]": ["safe", "suggestive"],
      "order[relevance]": "desc",
    },
    120,
  );

  return response.data.map((manga) => {
    const mapped = toMangaWithMeta(manga);
    return {
      id: mapped.id,
      title: mapped.title,
      slug: mapped.slug,
      cover_url: mapped.cover_url,
      type: mapped.type,
      status: mapped.status,
      rating: mapped.rating,
      latestChapter: null,
      source: "mangadex" as const,
    };
  });
}

async function getMangaDexTags() {
  const response = await mangadexRequest<{ result: string; data: MangaDexTag[] }>(
    "/manga/tag",
    undefined,
    86_400,
  );
  return response.data;
}

export type ExternalExploreParams = {
  q?: string;
  genreName?: string;
  status?: MangaStatus | "all";
  type?: MangaType | "all";
  sort?: "latest" | "popular" | "rating" | "title";
  page?: number;
  pageSize?: number;
};

export async function getExternalExploreMangas(
  params: ExternalExploreParams,
): Promise<Paginated<MangaWithMeta>> {
  const page = Math.max(params.page ?? 1, 1);
  const pageSize = Math.min(Math.max(params.pageSize ?? 24, 1), 48);
  const offset = (page - 1) * pageSize;
  const empty = { items: [], page, pageSize, total: 0, totalPages: 0 };

  if (offset + pageSize > 10_000) return empty;

  let includedTagId: string | undefined;
  if (params.genreName) {
    const tags = await getMangaDexTags();
    const normalized = params.genreName.trim().toLowerCase();
    includedTagId = tags.find((tag) =>
      Object.values(tag.attributes.name).some(
        (name) => name.trim().toLowerCase() === normalized,
      ),
    )?.id;
    if (!includedTagId) return empty;
  }

  const query: QueryParams = {
    limit: pageSize,
    offset,
    "includes[]": ["cover_art", "author", "artist"],
    "contentRating[]": ["safe", "suggestive"],
  };

  const term = sanitizeSearchTerm(params.q ?? "");
  if (term.length >= 2) query.title = term;
  if (includedTagId) query["includedTags[]"] = [includedTagId];
  if (params.status && params.status !== "all") query["status[]"] = [params.status];

  if (params.type && params.type !== "all") {
    const language =
      params.type === "manga"
        ? "ja"
        : params.type === "manhwa"
          ? "ko"
          : params.type === "manhua"
            ? "zh"
            : null;
    if (language) query["originalLanguage[]"] = [language];
  }

  switch (params.sort) {
    case "popular":
      query["order[followedCount]"] = "desc";
      break;
    case "rating":
      query["order[rating]"] = "desc";
      break;
    case "title":
      query["order[title]"] = "asc";
      break;
    default:
      query["order[latestUploadedChapter]"] = "desc";
      break;
  }

  const response = await mangadexRequest<MangaDexCollection<MangaDexManga>>(
    "/manga",
    query,
    180,
  );
  const total = Math.min(response.total ?? 0, 10_000);
  const totalPages = Math.min(
    Math.ceil(total / pageSize),
    Math.floor(10_000 / pageSize),
  );

  return {
    items: response.data.map((manga) => toMangaWithMeta(manga)),
    page,
    pageSize,
    total,
    totalPages,
  };
}

export async function getExternalChapterPages(chapter: Chapter) {
  const chapterId = chapter.slug;
  if (!chapterId) return { pages: [] as ChapterPage[], attribution: null as string | null };

  const [infoResult, atHomeResult] = await Promise.allSettled([
    mangadexRequest<{ result: string; data: MangaDexChapter }>(
      `/chapter/${chapterId}`,
      { "includes[]": ["scanlation_group"] },
      300,
    ),
    mangadexRequest<MangaDexAtHome>(`/at-home/server/${chapterId}`, undefined, 180),
  ]);

  const info = infoResult.status === "fulfilled" ? infoResult.value.data : null;
  const atHome = atHomeResult.status === "fulfilled" ? atHomeResult.value : null;

  if (!atHome?.baseUrl || !atHome.chapter?.hash) {
    return { pages: [] as ChapterPage[], attribution: null };
  }

  const group = info?.relationships.find((item) => item.type === "scanlation_group")
    ?.attributes?.name;
  const useDataSaver = atHome.chapter.dataSaver.length > 0;
  const files = useDataSaver ? atHome.chapter.dataSaver : atHome.chapter.data;
  const dataPath = useDataSaver ? "data-saver" : "data";
  const now = new Date().toISOString();

  const pages: ChapterPage[] = [];
  for (const fileName of files) {
    const source = `${atHome.baseUrl}/${dataPath}/${atHome.chapter.hash}/${fileName}`;
    if (!parseMangadexImageUrl(source)) continue;

    const pageNumber = pages.length + 1;
    pages.push({
      id: `${chapter.id}-page-${pageNumber}`,
      chapter_id: chapter.id,
      page_number: pageNumber,
      image_path: mangadexImageProxyUrl(source),
      width: 900,
      height: 1300,
      created_at: now,
    });
  }

  return {
    pages,
    attribution: group
      ? `Chapter disediakan oleh ${group} melalui MangaDex.`
      : "Chapter disediakan melalui MangaDex.",
  };
}

export function externalMangaWebUrl(slug: string) {
  const mangaId = externalMangaIdFromSlug(slug);
  return mangaId ? `${MANGADEX_WEB}/title/${mangaId}` : MANGADEX_WEB;
}

export { EXTERNAL_SLUG_PREFIX };
