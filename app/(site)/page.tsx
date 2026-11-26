import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Books, DeviceMobile, BookmarkSimple } from "@phosphor-icons/react/dist/ssr";

import { ConfigNotice } from "@/components/config-notice";
import { ContinueReading } from "@/components/continue-reading";
import { EmptyState } from "@/components/empty-state";
import {
  ExternalCatalogSection,
  ExternalCatalogSkeleton,
} from "@/components/external-catalog-section";
import { MangaCard } from "@/components/manga-card";
import { MangaCover } from "@/components/manga-cover";
import { SectionHeading } from "@/components/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { mangaStatusLabels, mangaTypeLabels, siteConfig } from "@/lib/site";
import {
  chapterPath,
  formatChapterNumber,
  formatCount,
  formatRelativeDate,
} from "@/lib/utils";
import {
  getContinueReading,
  getHomeData,
  getRecommendations,
} from "@/services/mangas";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} | ${siteConfig.tagline}` },
  description: siteConfig.description,
};

export default async function HomePage() {
  if (!isSupabaseConfigured) return <ConfigNotice />;

  const session = await getCurrentUser();
  const userId = session?.user.id ?? null;

  const [home, continueReading, recommendations] = await Promise.all([
    getHomeData(),
    userId ? getContinueReading() : Promise.resolve([]),
    getRecommendations(userId, 6),
  ]);

  const hero =
    home.featured[0] ?? home.latest[0] ?? home.popular[0] ?? home.topRated[0] ?? null;
  const sideCovers =
    home.featured.length > 1 ? home.featured.slice(1, 3) : home.latest.slice(1, 3);
  const hasCatalog = Boolean(hero);
  const latestItems = home.latest.slice(0, 10);
  const trendingItems = home.trending.slice(0, 5);
  const topRatedItems = home.topRated.slice(0, 5);
  const popularLead = home.popular[0] ?? null;
  const popularRest = home.popular.slice(1, 5);
  const heroHref = hero
    ? hero.latestChapter
      ? chapterPath(hero.slug, hero.latestChapter.chapter_number)
      : `/manga/${hero.slug}`
    : "/explore";

  return (
    <>
      <section className="border-b border-border">
        <div className="container-page grid gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
          <div>
            <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="h-px w-8 bg-primary" aria-hidden="true" />
              Rak baca digital
            </p>
            <h1 className="display-xl mt-5 max-w-[13ch]">
              Satu rak untuk semua cerita.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Manga, manhwa, manhua, dan komik dalam satu tempat. Atur cara baca, simpan
              halaman terakhir, dan lanjutkan dari perangkat mana pun.
            </p>

            <form action="/explore" method="get" className="mt-8 max-w-xl">
              <label htmlFor="home-search" className="mb-2 block text-sm font-medium">
                Cari judul di katalog
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="home-search"
                  name="q"
                  type="search"
                  placeholder="Ketik judul manga atau komik"
                  className="h-12 bg-card"
                />
                <Button type="submit" size="lg" className="shrink-0">
                  Cari judul
                </Button>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild variant="outline">
                <Link href="/explore">Buka seluruh katalog</Link>
              </Button>
              {continueReading[0]?.chapter ? (
                <Button asChild variant="ghost">
                  <Link
                    href={chapterPath(
                      continueReading[0].manga.slug,
                      continueReading[0].chapter.chapter_number,
                    )}
                  >
                    Lanjutkan bacaan
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </div>

            <ul className="mt-10 grid gap-3 border-t border-border pt-5 text-sm text-muted-foreground sm:grid-cols-3">
              <li className="flex items-start gap-2">
                <Books className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                Mode webtoon dan halaman
              </li>
              <li className="flex items-start gap-2">
                <BookmarkSimple className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                Progres tersimpan otomatis
              </li>
              <li className="flex items-start gap-2">
                <DeviceMobile className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                Bisa dipasang sebagai aplikasi
              </li>
            </ul>
          </div>

          {hero ? (
            <article className="mx-auto w-full max-w-lg lg:max-w-none">
              <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-3">
                <div>
                  <Link
                    href={`/manga/${hero.slug}`}
                    className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Detail ${hero.title}`}
                  >
                    <MangaCover
                      src={hero.cover_url}
                      title={hero.title}
                      priority
                      sizes="(max-width: 1024px) 70vw, 360px"
                      className="border border-border"
                    />
                  </Link>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {hero.latestChapter
                      ? `Chapter ${formatChapterNumber(hero.latestChapter.chapter_number)} · ${formatRelativeDate(hero.latestChapter.published_at)}`
                      : "Chapter pertama belum diterbitkan"}
                  </p>
                </div>

                <div className="flex flex-col gap-3 pt-10">
                  {sideCovers.map((manga) => (
                    <Link
                      key={manga.id}
                      href={`/manga/${manga.slug}`}
                      className="rounded-sm border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Detail ${manga.title}`}
                    >
                      <MangaCover src={manga.cover_url} title={manga.title} sizes="104px" />
                    </Link>
                  ))}
                  <div className="mt-1 border-t border-border pt-3">
                    <p className="font-display text-3xl leading-none text-primary">
                      {String(home.featured.length > 0 ? home.featured.length : home.latest.length).padStart(2, "0")}
                    </p>
                    <p className="mt-1 text-[11px] leading-tight text-muted-foreground">
                      {home.featured.length > 0 ? "judul pilihan" : "judul terbaru"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-border pt-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-primary">
                      {home.featured.length > 0 ? "Pilihan rak" : "Baru di rak"}
                    </p>
                    <Link href={`/manga/${hero.slug}`} className="group mt-1 block">
                      <h2 className="line-clamp-2 font-display text-2xl font-semibold leading-tight group-hover:text-primary">
                        {hero.title}
                      </h2>
                    </Link>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="outline">{mangaTypeLabels[hero.type]}</Badge>
                      <Badge variant="muted">{mangaStatusLabels[hero.status]}</Badge>
                      {hero.external ? <Badge variant="secondary">MangaDex</Badge> : null}
                    </div>
                    {hero.genres.length > 0 ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {hero.genres.slice(0, 3).map((genre) => genre.name).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  <Button asChild>
                    <Link href={heroHref}>
                      {hero.latestChapter ? "Baca chapter terbaru" : "Lihat detail"}
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ) : (
            <EmptyState
              title="Rak masih kosong"
              description={
                session?.profile?.role === "admin"
                  ? "Belum ada manga yang diterbitkan. Buka dashboard admin untuk menambah judul dan chapter pertama."
                  : "Belum ada judul lokal. Koleksi online MangaDex sudah dapat dibaca."
              }
              actionHref={
                session?.profile?.role === "admin" ? "/admin/manga/new" : "/explore?source=mangadex"
              }
              actionLabel={
                session?.profile?.role === "admin"
                  ? "Tambah manga pertama"
                  : "Jelajahi koleksi online"
              }
            />
          )}
        </div>
      </section>

      {continueReading.length > 0 ? <ContinueReading items={continueReading} /> : null}

      <Suspense fallback={<ExternalCatalogSkeleton />}>
        <ExternalCatalogSection />
      </Suspense>

      {home.latestChapters.length > 0 ? (
        <section className="container-page section-space">
          <div className="grid gap-10 lg:grid-cols-[1.55fr_0.8fr]">
            <div>
              <SectionHeading
                kicker="Baru terbit"
                title="Chapter terbaru"
                description="Urutan rilis terbaru dari seluruh katalog."
                href="/explore?sort=latest"
                actionLabel="Lihat katalog terbaru"
              />

              <ol className="mt-6 divide-y divide-border border-y border-border">
                {home.latestChapters.map(({ chapter, manga }) => (
                  <li key={chapter.id}>
                    <Link
                      href={chapterPath(manga.slug, chapter.chapter_number)}
                      className="group grid grid-cols-[2.6rem_1fr] items-center gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[2.6rem_2.5rem_1fr_auto]"
                    >
                      <span className="font-display text-xl text-primary">
                        {formatChapterNumber(chapter.chapter_number)}
                      </span>
                      <div className="hidden w-10 overflow-hidden rounded-[4px] border border-border sm:block">
                        <MangaCover src={manga.cover_url} title={manga.title} sizes="40px" />
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-medium group-hover:text-primary">
                          {manga.title}
                        </p>
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          Chapter {formatChapterNumber(chapter.chapter_number)}
                          {chapter.title ? ` · ${chapter.title}` : ""}
                        </p>
                      </div>
                      <span className="col-start-2 text-xs text-muted-foreground sm:col-start-auto">
                        {formatRelativeDate(chapter.published_at)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>

            <aside className="lg:border-l lg:border-border lg:pl-8">
              <div className="border-t border-border pt-5 lg:border-t-0 lg:pt-0">
                <h2 className="font-display text-2xl font-semibold">Jelajahi genre</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Diurutkan dari jumlah judul dalam koleksi.
                </p>
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {home.genres.slice(0, 8).map((genre) => (
                    <li key={genre.id}>
                      <Link
                        href={`/explore?genre=${genre.slug}`}
                        className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm hover:text-primary"
                      >
                        <span>{genre.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {genre.mangaCount} judul
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {home.genres.length > 8 ? (
                  <Link
                    href="/explore"
                    className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-primary link-underline"
                  >
                    Semua genre
                  </Link>
                ) : null}
              </div>
            </aside>
          </div>
        </section>
      ) : null}

      {latestItems.length > 0 ? (
        <section className="border-y border-border bg-card/35">
          <div className="container-page section-space">
            <SectionHeading
              kicker="Rak terbaru"
              title="Judul yang baru masuk"
              description="Koleksi terbaru yang bisa langsung dibuka."
              href="/explore?sort=latest"
              actionLabel="Semua judul terbaru"
            />
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
              {latestItems.map((manga, index) => (
                <MangaCard
                  key={manga.id}
                  manga={manga}
                  priority={index < 2}
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 210px"
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {trendingItems.length > 0 ? (
        <section className="container-page section-space">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              kicker="Sedang ramai"
              title="Paling banyak dibuka"
              description="Judul yang diperbarui dalam 30 hari terakhir, diurutkan dari jumlah pembaca."
            />
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Jumlah pembaca dihitung dari kunjungan unik harian ke halaman detail.
            </p>
          </div>

          <ol className="mt-7 grid border-t border-border md:grid-cols-2 md:gap-x-10">
            {trendingItems.map((manga, index) => (
              <li key={manga.id} className="border-b border-border">
                <Link
                  href={`/manga/${manga.slug}`}
                  className="group grid grid-cols-[2.6rem_3.5rem_1fr_auto] items-center gap-3 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-display text-3xl leading-none text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="w-14 overflow-hidden rounded-[4px] border border-border">
                    <MangaCover src={manga.cover_url} title={manga.title} sizes="56px" />
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-1 font-display text-lg font-semibold group-hover:text-primary">
                      {manga.title}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {manga.genres.slice(0, 2).map((genre) => genre.name).join(" · ") ||
                        mangaTypeLabels[manga.type]}
                    </p>
                    {manga.latestChapter ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Chapter {formatChapterNumber(manga.latestChapter.chapter_number)}
                      </p>
                    ) : null}
                  </div>
                  <span className="text-right text-xs text-muted-foreground">
                    {formatCount(manga.views)}
                    <span className="block">pembaca</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {popularLead ? (
        <section className="border-y border-border bg-card/35">
          <div className="container-page section-space">
            <SectionHeading
              kicker="Paling dibaca"
              title="Rak populer"
              description="Judul dengan kunjungan tertinggi di MANGAKU."
              href="/explore?sort=popular"
              actionLabel="Urutkan katalog dari terpopuler"
            />

            <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
              <article className="grid gap-5 sm:grid-cols-[13rem_1fr]">
                <Link
                  href={`/manga/${popularLead.slug}`}
                  className="block max-w-[13rem] rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Detail ${popularLead.title}`}
                >
                  <MangaCover
                    src={popularLead.cover_url}
                    title={popularLead.title}
                    sizes="(max-width: 640px) 55vw, 208px"
                  />
                </Link>
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline">{mangaTypeLabels[popularLead.type]}</Badge>
                    <Badge variant="muted">{mangaStatusLabels[popularLead.status]}</Badge>
                  </div>
                  <Link href={`/manga/${popularLead.slug}`} className="group mt-3 block">
                    <h3 className="font-display text-3xl font-semibold leading-tight group-hover:text-primary">
                      {popularLead.title}
                    </h3>
                  </Link>
                  {popularLead.alternative_title ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {popularLead.alternative_title}
                    </p>
                  ) : null}
                  <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                    {popularLead.synopsis ?? "Sinopsis belum ditambahkan."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span>{formatCount(popularLead.views)} pembaca</span>
                    {popularLead.rating_count > 0 ? (
                      <span>
                        {Number(popularLead.rating).toFixed(1)}/5 dari{" "}
                        {formatCount(popularLead.rating_count)} rating
                      </span>
                    ) : null}
                  </div>
                  <Button asChild className="mt-5">
                    <Link
                      href={
                        popularLead.latestChapter
                          ? chapterPath(
                              popularLead.slug,
                              popularLead.latestChapter.chapter_number,
                            )
                          : `/manga/${popularLead.slug}`
                      }
                    >
                      {popularLead.latestChapter ? "Baca sekarang" : "Lihat detail"}
                    </Link>
                  </Button>
                </div>
              </article>

              <ol className="divide-y divide-border border-y border-border lg:border-t-0 lg:pt-0">
                {popularRest.map((manga, index) => (
                  <li key={manga.id}>
                    <Link
                      href={`/manga/${manga.slug}`}
                      className="group flex items-center gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="w-5 text-xs text-muted-foreground">{index + 2}</span>
                      <div className="w-10 overflow-hidden rounded-[4px] border border-border">
                        <MangaCover src={manga.cover_url} title={manga.title} sizes="40px" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 font-medium group-hover:text-primary">
                          {manga.title}
                        </p>
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {manga.genres.slice(0, 2).map((genre) => genre.name).join(" · ")}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatCount(manga.views)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      ) : null}

      {topRatedItems.length > 0 ? (
        <section className="container-page section-space">
          <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <SectionHeading
                kicker="Penilaian pembaca"
                title="Rating tertinggi"
                description="Hanya judul dengan rating pembaca yang masuk peringkat ini."
              />
              <Button asChild variant="outline" className="mt-5">
                <Link href="/explore?sort=rating">Lihat semua rating</Link>
              </Button>
            </div>
            <ol className="divide-y divide-border border-y border-border">
              {topRatedItems.map((manga, index) => (
                <li key={manga.id}>
                  <Link
                    href={`/manga/${manga.slug}`}
                    className="group grid grid-cols-[1.5rem_2.8rem_1fr_auto] items-center gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="text-xs text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="w-11 overflow-hidden rounded-[4px] border border-border">
                      <MangaCover src={manga.cover_url} title={manga.title} sizes="44px" />
                    </div>
                    <div className="min-w-0">
                      <p className="line-clamp-1 font-medium group-hover:text-primary">
                        {manga.title}
                      </p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {manga.rating_count} rating ·{" "}
                        {manga.genres.slice(0, 2).map((genre) => genre.name).join(" · ")}
                      </p>
                    </div>
                    <span className="font-display text-xl text-primary">
                      {Number(manga.rating).toFixed(1)}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {recommendations.items.length > 0 && hasCatalog ? (
        <section className="border-y border-border bg-card/35">
          <div className="container-page section-space">
            <SectionHeading
              kicker={recommendations.personalized ? "Dari rak Anda" : "Mulai dari sini"}
              title={
                recommendations.personalized
                  ? "Rekomendasi berdasarkan genre simpanan"
                  : "Judul dengan penilaian terbaik"
              }
              description={
                recommendations.personalized
                  ? "Dipilih dari genre yang ada di perpustakaan Anda, tanpa mengulang judul yang sudah disimpan."
                  : "Belum ada cukup data perpustakaan untuk rekomendasi personal. Ini judul dengan rating tertinggi."
              }
              href="/explore?sort=rating"
              actionLabel="Telusuri pilihan lain"
            />
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
              {recommendations.items.map((manga) => (
                <MangaCard
                  key={manga.id}
                  manga={manga}
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 170px"
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {home.genres.length > 0 ? (
        <section className="container-page section-space">
          <SectionHeading
            kicker="Genre"
            title="Temukan sesuai selera"
            description="Jelajahi judul dari genre yang paling banyak tersedia."
          />
          <ul className="mt-8 grid gap-x-10 border-t border-border sm:grid-cols-2 lg:grid-cols-3">
            {home.genres.map((genre) => (
              <li key={genre.id} className="border-b border-border">
                <Link
                  href={`/explore?genre=${genre.slug}`}
                  className="group flex min-h-14 items-center justify-between gap-4 py-3"
                >
                  <span className="font-display text-lg group-hover:text-primary">
                    {genre.name}
                  </span>
                  <span className="text-xs text-muted-foreground">{genre.mangaCount} judul</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
