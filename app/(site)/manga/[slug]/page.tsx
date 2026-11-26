import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Eye } from "@phosphor-icons/react/dist/ssr";

import { BookmarkButton } from "@/components/bookmark-button";
import { CommentSection } from "@/components/comments/comment-section";
import { ExternalMangaUnavailable } from "@/components/external-manga-unavailable";
import { MangaCover } from "@/components/manga-cover";
import { MangaViewTracker } from "@/components/manga-view-tracker";
import { RatingWidget } from "@/components/rating-widget";
import { ReportDialog } from "@/components/comments/report-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { isExternalMangaSlug } from "@/lib/mangadex";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { mangaStatusLabels, mangaTypeLabels } from "@/lib/site";
import {
  absoluteUrl,
  chapterPath,
  formatChapterNumber,
  formatCount,
  formatDate,
} from "@/lib/utils";
import {
  ensureExternalManga,
  externalMangaWebUrl,
  getExternalMangaPreview,
} from "@/services/mangadex";
import { getMangaDetail } from "@/services/mangas";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isSupabaseConfigured) return { title: "Detail manga" };

  const external = isExternalMangaSlug(slug);
  const manga = external
    ? (await getExternalMangaPreview(slug)) ?? (await getMangaDetail(slug))?.manga
    : (await getMangaDetail(slug))?.manga;

  if (!manga) return { title: "Manga tidak ditemukan" };

  const description =
    manga.synopsis?.slice(0, 160) || `Baca ${manga.title} di MANGAKU.`;

  return {
    title: manga.title,
    description,
    openGraph: {
      title: manga.title,
      description,
      images: manga.cover_url ? [{ url: absoluteUrl(manga.cover_url) }] : undefined,
      type: "book",
    },
  };
}

export default async function MangaDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const session = await getCurrentUser();

  if (isExternalMangaSlug(slug)) {
    const synced = await ensureExternalManga(slug);
    if (!synced) return <ExternalMangaUnavailable slug={slug} />;
  }

  const detail = await getMangaDetail(slug, session?.user.id);

  if (!detail) notFound();

  const { manga, chapters, similar, bookmark, progress, userRating } = detail;
  const external = isExternalMangaSlug(manga.slug);
  const path = `/manga/${manga.slug}`;
  const currentChapter =
    (progress?.chapter_id ? chapters.find((chapter) => chapter.id === progress.chapter_id) : null) ??
    chapters[chapters.length - 1] ??
    null;
  const latestChapter = chapters[0] ?? null;
  const readHref = currentChapter
    ? chapterPath(manga.slug, currentChapter.chapter_number)
    : null;
  const readLabel = progress?.chapter_id && currentChapter
    ? `Lanjutkan chapter ${formatChapterNumber(currentChapter.chapter_number)}`
    : "Baca chapter pertama";

  return (
    <>
      <MangaViewTracker mangaId={manga.id} />

      <div className="border-b border-border bg-card/35">
        <div className="container-page py-8 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">
              Beranda
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/explore" className="hover:text-foreground">
              Katalog
            </Link>
            <span aria-hidden="true">/</span>
            <span className="line-clamp-1 text-foreground">{manga.title}</span>
          </nav>

          <div className="grid gap-8 md:grid-cols-[13rem_1fr] lg:grid-cols-[15rem_1fr]">
            <div>
              <div className="mx-auto w-full max-w-[15rem] overflow-hidden rounded-md border border-border md:mx-0">
                <MangaCover
                  src={manga.cover_url}
                  title={manga.title}
                  priority
                  sizes="(max-width: 768px) 55vw, 240px"
                />
              </div>

              <div className="mx-auto mt-4 flex w-full max-w-[15rem] flex-col gap-2 md:mx-0">
                {readHref ? (
                  <Button asChild size="lg">
                    <Link href={readHref}>
                      <BookOpen className="size-4" aria-hidden="true" />
                      {readLabel}
                    </Link>
                  </Button>
                ) : (
                  <Button disabled size="lg">
                    Chapter belum tersedia
                  </Button>
                )}
                <BookmarkButton
                  mangaId={manga.id}
                  slug={manga.slug}
                  initialBookmarked={Boolean(bookmark)}
                  isAuthenticated={Boolean(session)}
                  currentPath={path}
                />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline">{mangaTypeLabels[manga.type]}</Badge>
                <Badge variant="muted">{mangaStatusLabels[manga.status]}</Badge>
                {external ? <Badge variant="secondary">MangaDex</Badge> : null}
                {!external && manga.is_featured ? <Badge>Pilihan rak</Badge> : null}
              </div>

              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.02] sm:text-5xl lg:text-6xl">
                {manga.title}
              </h1>
              {manga.alternative_title ? (
                <p className="mt-2 text-sm text-muted-foreground">{manga.alternative_title}</p>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {manga.rating_count > 0 ? (
                  <span className="font-medium text-foreground">
                    {Number(manga.rating).toFixed(1)}/5
                    <span className="ml-1 font-normal text-muted-foreground">
                      dari {formatCount(manga.rating_count)} rating
                    </span>
                  </span>
                ) : (
                  <span>Belum ada rating</span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="size-4" aria-hidden="true" />
                  {formatCount(manga.views)} pembaca
                </span>
                <span>{chapters.length} chapter</span>
              </div>

              <div className="mt-5 flex flex-wrap gap-1.5">
                {manga.genres.map((genre) => (
                  <Link
                    key={genre.id}
                    href={`/explore?genre=${genre.slug}`}
                    className="inline-flex min-h-11 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Badge variant="secondary">{genre.name}</Badge>
                  </Link>
                ))}
              </div>

              {external ? (
                <p className="mt-4 max-w-3xl text-xs leading-relaxed text-muted-foreground">
                  Sumber data dan gambar:{" "}
                  <a
                    href={externalMangaWebUrl(manga.slug)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary link-underline"
                  >
                    MangaDex
                  </a>
                  . Chapter disediakan oleh scanlation group masing-masing dan kreditnya tampil
                  di halaman baca.
                </p>
              ) : null}

              <div className="mt-6 max-w-3xl">
                <h2 className="text-sm font-semibold">Sinopsis</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {manga.synopsis || "Sinopsis belum ditambahkan."}
                </p>
              </div>

              <dl className="mt-6 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-3 border-t border-border pt-4 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Penulis</dt>
                  <dd className="mt-0.5 font-medium">{manga.author || "Belum diisi"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Ilustrator</dt>
                  <dd className="mt-0.5 font-medium">{manga.artist || "Belum diisi"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tahun rilis</dt>
                  <dd className="mt-0.5 font-medium">{manga.release_year ?? "Belum diisi"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Status</dt>
                  <dd className="mt-0.5 font-medium">{mangaStatusLabels[manga.status]}</dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <RatingWidget
                  mangaId={manga.id}
                  initialRating={userRating?.rating ?? null}
                  isAuthenticated={Boolean(session)}
                  currentPath={path}
                />
                {session ? (
                  <ReportDialog mangaId={manga.id} label="Laporkan manga" />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-10">
        <div className="grid gap-10 lg:grid-cols-[1.45fr_0.7fr]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Urutan terbaru</p>
                <h2 className="mt-1 font-display text-3xl font-semibold">Daftar chapter</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                {latestChapter
                  ? `Terbaru: chapter ${formatChapterNumber(latestChapter.chapter_number)} · ${formatDate(latestChapter.published_at)}`
                  : external
                    ? "Belum ada chapter yang dapat dibaca"
                    : "Belum ada chapter"}
              </p>
            </div>

            {chapters.length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-border px-5 py-10">
                <p className="font-medium">
                  {external ? "Chapter belum tersedia untuk dibaca" : "Chapter belum diterbitkan."}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {external
                    ? "MangaDex belum menyediakan halaman yang dapat dibaca untuk judul ini. Buka halaman MangaDex untuk melihat tautan resmi penerbit."
                    : "Simpan judul ini ke perpustakaan untuk menerima notifikasi saat chapter pertama terbit."}
                </p>
                {external ? (
                  <a
                    href={externalMangaWebUrl(manga.slug)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-primary link-underline"
                  >
                    Buka halaman MangaDex
                  </a>
                ) : null}
              </div>
            ) : (
              <ol className="mt-5 divide-y divide-border border-y border-border">
                {chapters.map((chapter) => {
                  const isCurrent = progress?.chapter_id === chapter.id;
                  return (
                    <li key={chapter.id}>
                      <Link
                        href={chapterPath(manga.slug, chapter.chapter_number)}
                        className="group flex min-h-14 items-center gap-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="w-14 shrink-0 font-display text-lg text-primary">
                          {formatChapterNumber(chapter.chapter_number)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block line-clamp-1 font-medium group-hover:text-primary">
                            {chapter.title || `Chapter ${formatChapterNumber(chapter.chapter_number)}`}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {formatDate(chapter.published_at, true)}
                          </span>
                        </span>
                        {isCurrent ? <Badge variant="outline">Terakhir dibaca</Badge> : null}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="mt-12">
              <CommentSection mangaId={manga.id} path={path} />
            </div>
          </div>

          <aside className="min-w-0">
            <div className="border-t border-border pt-5 lg:border-t-0 lg:pt-0">
              <h2 className="font-display text-2xl font-semibold">Serupa dengan ini</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Berdasarkan genre yang sama dan rating pembaca.
              </p>
              {similar.length === 0 ? (
                <p className="mt-5 text-sm text-muted-foreground">
                  Belum ada judul lain dengan genre yang beririsan.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {similar.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/manga/${item.slug}`}
                        className="group flex gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="w-12 shrink-0 overflow-hidden rounded-[4px] border border-border">
                          <MangaCover src={item.cover_url} title={item.title} sizes="48px" />
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-2 font-medium leading-snug group-hover:text-primary">
                            {item.title}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.genres.slice(0, 2).map((genre) => genre.name).join(" · ")}
                          </p>
                          {item.latestChapter ? (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Chapter {formatChapterNumber(item.latestChapter.chapter_number)}
                            </p>
                          ) : null}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
