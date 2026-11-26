import type { Metadata } from "next";
import Link from "next/link";

import { ConfigNotice } from "@/components/config-notice";
import { EmptyState } from "@/components/empty-state";
import { MangaCard } from "@/components/manga-card";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { mangaStatusLabels, mangaTypeLabels } from "@/lib/site";
import type { MangaStatus, MangaType, MangaWithMeta, Paginated } from "@/types";
import { getExternalExploreMangas } from "@/services/mangadex";
import { getExploreMangas, getGenres } from "@/services/mangas";

export const metadata: Metadata = {
  title: "Jelajahi katalog",
  description:
    "Cari dan filter manga, manhwa, manhua, serta komik berdasarkan genre, status, jenis, dan rating.",
};

type SearchParams = Record<string, string | string[] | undefined>;

const validStatuses = ["ongoing", "completed", "hiatus", "cancelled"] as const;
const validTypes = ["manga", "manhwa", "manhua", "comic"] as const;
const validSorts = ["latest", "popular", "rating", "title"] as const;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function oneOf<T extends readonly string[]>(value: string | undefined, allowed: T): T[number] {
  return allowed.includes(value as T[number]) ? (value as T[number]) : allowed[0];
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  if (!isSupabaseConfigured) return <ConfigNotice />;

  const params = await searchParams;
  const q = (first(params.q) ?? "").slice(0, 100);
  const genre = first(params.genre) ?? "all";
  const status = oneOf(first(params.status), ["all", ...validStatuses] as const) as
    | MangaStatus
    | "all";
  const type = oneOf(first(params.type), ["all", ...validTypes] as const) as MangaType | "all";
  const sort = oneOf(first(params.sort), validSorts);
  const minRating = Math.min(Math.max(Number(first(params.minRating) ?? 0) || 0, 0), 5);
  const page = Math.max(Number(first(params.page) ?? 1) || 1, 1);
  const sourceParam = first(params.source);
  const requestedSource =
    sourceParam === "mangadex" ? "mangadex" : sourceParam === "local" ? "local" : null;

  const genres = await getGenres();
  const localResult =
    requestedSource === "mangadex"
      ? null
      : await getExploreMangas({ q, genre, status, type, minRating, sort, page, pageSize: 24 });

  const wantsExternal =
    requestedSource === "mangadex" ||
    (requestedSource === null && (localResult?.total ?? 0) === 0);
  const effectiveSource = wantsExternal ? "mangadex" : "local";

  let externalResult: Paginated<MangaWithMeta> | null = null;
  let externalError = false;

  if (wantsExternal) {
    try {
      externalResult = await getExternalExploreMangas({
        q,
        genreName: genres.find((item) => item.slug === genre)?.name,
        status,
        type,
        sort,
        page,
        pageSize: 24,
      });
    } catch {
      externalError = true;
    }
  }

  const result: Paginated<MangaWithMeta> =
    externalResult ??
    localResult ?? {
      items: [],
      page,
      pageSize: 24,
      total: 0,
      totalPages: 0,
    };

  const totalLabel =
    result.total >= 10_000
      ? "10.000+"
      : new Intl.NumberFormat("id-ID").format(result.total);

  const activeFilters =
    Boolean(q) || genre !== "all" || status !== "all" || type !== "all" || minRating > 0;
  const queryParams = {
    q: q || undefined,
    genre: genre !== "all" ? genre : undefined,
    status: status !== "all" ? status : undefined,
    type: type !== "all" ? type : undefined,
    minRating: effectiveSource === "local" && minRating > 0 ? String(minRating) : undefined,
    sort,
    source: effectiveSource === "mangadex" ? "mangadex" : undefined,
  };

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-px w-7 bg-primary" aria-hidden="true" />
            Katalog
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Jelajahi rak
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Cari berdasarkan judul, saring genre dan status, lalu urutkan sesuai cara Anda memilih
            bacaan dari katalog lokal atau MangaDex.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">{totalLabel} judul ditemukan</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Sumber katalog">
        <span className="mr-1 text-xs font-medium text-muted-foreground">Sumber</span>
        <Button asChild size="sm" variant={effectiveSource === "local" ? "secondary" : "ghost"}>
          <Link href="/explore">Katalog lokal</Link>
        </Button>
        <Button
          asChild
          size="sm"
          variant={effectiveSource === "mangadex" ? "secondary" : "ghost"}
        >
          <Link href="/explore?source=mangadex">MangaDex</Link>
        </Button>
        {effectiveSource === "mangadex" ? (
          <span className="text-xs text-muted-foreground">
            Data dan gambar dari MangaDex. Filter rating hanya untuk katalog lokal.
          </span>
        ) : null}
      </div>

      <form action="/explore" method="get" className="mt-5 rounded-lg border border-border bg-card p-4 sm:p-5">
        <input type="hidden" name="source" value={effectiveSource} />
        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <Label htmlFor="explore-q">Judul</Label>
            <Input
              id="explore-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Cari judul atau judul alternatif"
              className="mt-2"
              maxLength={100}
            />
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="explore-genre">Genre</Label>
            <select
              id="explore-genre"
              name="genre"
              defaultValue={genre}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">Semua genre</option>
              {genres.map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="explore-type">Jenis</Label>
            <select
              id="explore-type"
              name="type"
              defaultValue={type}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">Semua jenis</option>
              {validTypes.map((item) => (
                <option key={item} value={item}>
                  {mangaTypeLabels[item]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="explore-status">Status</Label>
            <select
              id="explore-status"
              name="status"
              defaultValue={status}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">Semua status</option>
              {validStatuses.map((item) => (
                <option key={item} value={item}>
                  {mangaStatusLabels[item]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="explore-rating">Rating minimum (lokal)</Label>
            <select
              id="explore-rating"
              name="minRating"
              defaultValue={String(minRating)}
              disabled={effectiveSource === "mangadex"}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="0">Semua rating</option>
              <option value="3">3,0 ke atas</option>
              <option value="4">4,0 ke atas</option>
              <option value="4.5">4,5 ke atas</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <Label htmlFor="explore-sort">Urutkan</Label>
            <select
              id="explore-sort"
              name="sort"
              defaultValue={sort}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="latest">Baru diperbarui</option>
              <option value="popular">Paling banyak dibaca</option>
              <option value="rating">Rating tertinggi</option>
              <option value="title">Judul A sampai Z</option>
            </select>
          </div>

          <div className="flex items-end gap-2 md:col-span-9">
            <Button type="submit" className="w-full sm:w-auto">
              Terapkan filter
            </Button>
            {activeFilters ? (
              <Button asChild variant="ghost">
                <Link href={effectiveSource === "mangadex" ? "/explore?source=mangadex" : "/explore"}>
                  Hapus filter
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </form>

      {result.items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={
              externalError
                ? "MangaDex sedang tidak dapat dihubungi"
                : effectiveSource === "mangadex"
                  ? activeFilters
                    ? "Tidak ada judul MangaDex yang cocok"
                    : "Katalog MangaDex belum berisi judul"
                  : activeFilters
                    ? "Tidak ada judul yang cocok"
                    : "Katalog belum berisi judul"
            }
            description={
              externalError
                ? "Katalog lokal tetap tersedia. Coba muat ulang sumber MangaDex beberapa saat lagi."
                : effectiveSource === "mangadex"
                  ? activeFilters
                    ? "Kurangi filter atau coba kata kunci lain. Filter rating tidak diterapkan pada MangaDex."
                    : "MangaDex tidak mengembalikan judul untuk permintaan ini."
                  : activeFilters
                    ? "Kurangi filter atau coba kata kunci lain. Katalog hanya menampilkan judul yang benar-benar sudah diterbitkan."
                    : "Belum ada manga yang diterbitkan. Kembali lagi setelah koleksi pertama ditambahkan."
            }
            actionHref={
              externalError || activeFilters
                ? effectiveSource === "mangadex"
                  ? "/explore?source=mangadex"
                  : "/explore"
                : "/"
            }
            actionLabel={
              externalError
                ? "Coba lagi"
                : activeFilters
                  ? "Hapus semua filter"
                  : "Kembali ke beranda"
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {result.items.map((manga, index) => (
              <MangaCard
                key={manga.id}
                manga={manga}
                priority={index < 4}
                sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 260px"
              />
            ))}
          </div>
          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            pathname="/explore"
            params={queryParams}
          />
        </>
      )}
    </div>
  );
}
