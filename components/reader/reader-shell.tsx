"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowsOut,
  CaretLeft,
  CaretRight,
  Gear,
  ListNumbers,
  X,
} from "@phosphor-icons/react";

import type { ReaderData } from "@/types";
import type { ReaderSettings } from "@/components/reader/types";
import { defaultReaderSettings } from "@/components/reader/types";
import { PageListDialog } from "@/components/reader/page-list-dialog";
import { ReaderSettingsDialog } from "@/components/reader/reader-settings";
import { Button } from "@/components/ui/button";
import { chapterPath, clamp, formatChapterNumber } from "@/lib/utils";
import { getMangaPageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";

const SETTINGS_KEY = "gn99-reader-settings-v1";

function loadSettings(): ReaderSettings {
  if (typeof window === "undefined") return defaultReaderSettings;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultReaderSettings;
    const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
    return {
      mode: parsed.mode === "paged" ? "paged" : "vertical",
      direction: parsed.direction === "rtl" ? "rtl" : "ltr",
      doublePage: Boolean(parsed.doublePage),
      width: clamp(Number(parsed.width) || defaultReaderSettings.width, 420, 1100),
      brightness: clamp(Number(parsed.brightness) || 100, 40, 100),
    };
  } catch {
    return defaultReaderSettings;
  }
}

export function ReaderShell({ data }: { data: ReaderData }) {
  const {
    manga,
    chapter,
    pages,
    previousChapter,
    nextChapter,
    initialPage,
    isAuthenticated,
    external = false,
    attribution,
  } = data;

  const totalPages = pages.length;
  const [settings, setSettings] = useState<ReaderSettings>(defaultReaderSettings);
  const [hydrated, setHydrated] = useState(false);
  const [currentPage, setCurrentPage] = useState(() =>
    clamp(initialPage, 1, Math.max(totalPages, 1)),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const [imageStates, setImageStates] = useState<Record<number, "loading" | "loaded" | "error">>(
    {},
  );
  const [retryVersions, setRetryVersions] = useState<Record<number, number>>({});

  const resolvePageUrl = useCallback(
    (page: ReaderData["pages"][number]) =>
      external ? page.image_path : getMangaPageUrl(page.image_path),
    [external],
  );

  const pageImageUrl = useCallback(
    (page: ReaderData["pages"][number]) => {
      const source = resolvePageUrl(page);
      const version = retryVersions[page.page_number] ?? 0;
      if (version === 0) return source;
      return `${source}${source.includes("?") ? "&" : "?"}retry=${version}`;
    },
    [resolvePageUrl, retryVersions],
  );

  const markImage = useCallback(
    (pageNumber: number, state: "loading" | "loaded" | "error") => {
      setImageStates((current) => ({ ...current, [pageNumber]: state }));
    },
    [],
  );

  const retryImage = useCallback((pageNumber: number) => {
    setImageStates((current) => ({ ...current, [pageNumber]: "loading" }));
    setRetryVersions((current) => ({
      ...current,
      [pageNumber]: (current[pageNumber] ?? 0) + 1,
    }));
  }, []);

  const pageRefs = useRef(new Map<number, HTMLDivElement>());
  const currentPageRef = useRef(currentPage);
  const isAuthenticatedRef = useRef(isAuthenticated);
  const userScrolledRef = useRef(false);

  const effectiveDouble = settings.doublePage && isWide && settings.mode === "paged";
  const spreadStart = effectiveDouble && currentPage % 2 === 0 ? currentPage - 1 : currentPage;
  const spreadEnd = effectiveDouble ? Math.min(spreadStart + 1, totalPages) : currentPage;
  const progressPercentage = totalPages > 0 ? (spreadEnd / totalPages) * 100 : 0;

  const displayedPages = useMemo(() => {
    if (totalPages === 0) return [];
    if (effectiveDouble) {
      return pages.slice(spreadStart - 1, spreadStart + 1);
    }
    return pages.slice(currentPage - 1, currentPage);
  }, [currentPage, effectiveDouble, pages, spreadStart, totalPages]);

  useEffect(() => {
    // Read device-only preferences after hydration to avoid a server mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(loadSettings());
    setHydrated(true);
    setIsWide(window.matchMedia("(min-width: 900px)").matches);
    setFullscreenSupported(Boolean(document.fullscreenEnabled));

    const media = window.matchMedia("(min-width: 900px)");
    const onChange = (event: MediaQueryListEvent) => setIsWide(event.matches);
    media.addEventListener("change", onChange);

    const onFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      media.removeEventListener("change", onChange);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    const markScrolled = () => {
      userScrolledRef.current = true;
    };
    window.addEventListener("wheel", markScrolled, { passive: true });
    window.addEventListener("touchmove", markScrolled, { passive: true });
    window.addEventListener("keydown", markScrolled);
    return () => {
      window.removeEventListener("wheel", markScrolled);
      window.removeEventListener("touchmove", markScrolled);
      window.removeEventListener("keydown", markScrolled);
    };
  }, []);

  const updateSettings = useCallback((next: ReaderSettings) => {
    setSettings(next);
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Private mode can reject storage. Settings still apply for this visit.
    }
  }, []);

  const scrollToPage = useCallback((pageNumber: number) => {
    const element = pageRefs.current.get(pageNumber);
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top, behavior: "smooth" });
  }, []);

  const goToPage = useCallback(
    (pageNumber: number) => {
      const next = clamp(pageNumber, 1, Math.max(totalPages, 1));
      setCurrentPage(next);
      if (settings.mode === "vertical") {
        window.requestAnimationFrame(() => scrollToPage(next));
      } else {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    },
    [scrollToPage, settings.mode, totalPages],
  );

  const pageStep = effectiveDouble ? 2 : 1;

  const goNext = useCallback(() => {
    goToPage((effectiveDouble ? spreadStart : currentPage) + pageStep);
  }, [currentPage, effectiveDouble, goToPage, pageStep, spreadStart]);

  const goPrevious = useCallback(() => {
    goToPage((effectiveDouble ? spreadStart : currentPage) - pageStep);
  }, [currentPage, effectiveDouble, goToPage, pageStep, spreadStart]);

  const saveProgress = useCallback(
    async (pageNumber: number, keepalive = false) => {
      if (!isAuthenticatedRef.current || totalPages === 0) return;
      const percentage = clamp((pageNumber / totalPages) * 100, 0, 100);

      try {
        await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            manga_id: manga.id,
            chapter_id: chapter.id,
            page: pageNumber,
            percentage,
          }),
          keepalive,
        });
      } catch {
        // Reading continues even when the progress beacon fails.
      }
    },
    [chapter.id, manga.id, totalPages],
  );

  useEffect(() => {
    if (!hydrated || settings.mode !== "vertical" || totalPages === 0) return;
    window.requestAnimationFrame(() => scrollToPage(currentPageRef.current));
  }, [hydrated, scrollToPage, settings.mode, totalPages]);

  useEffect(() => {
    if (!hydrated || settings.mode !== "vertical" || totalPages === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!userScrolledRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length === 0) return;
        const page = Number((visible[0].target as HTMLElement).dataset.page);
        if (Number.isFinite(page) && page > 0) setCurrentPage(page);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.05, 0.25] },
    );

    for (const element of pageRefs.current.values()) observer.observe(element);
    return () => observer.disconnect();
  }, [hydrated, settings.mode, totalPages]);

  useEffect(() => {
    if (!hydrated || !isAuthenticated || totalPages === 0) return;
    const timer = window.setTimeout(() => {
      void saveProgress(currentPageRef.current);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [currentPage, hydrated, isAuthenticated, saveProgress, totalPages]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const onPageHide = () => {
      void saveProgress(currentPageRef.current, true);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        void saveProgress(currentPageRef.current, true);
      }
    };

    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isAuthenticated, saveProgress]);

  useEffect(() => {
    if (settings.mode !== "paged" || totalPages === 0) return;
    const target = pages[Math.min(currentPage, totalPages - 1)];
    if (target) {
      const image = new Image();
      image.src = resolvePageUrl(target);
    }
  }, [currentPage, pages, resolvePageUrl, settings.mode, totalPages]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }

      if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }

      if (settings.mode !== "paged") return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        if (settings.direction === "rtl") goPrevious();
        else goNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (settings.direction === "rtl") goNext();
        else goPrevious();
      } else if (event.key === " ") {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrevious, settings.direction, settings.mode]);

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = (event: React.TouchEvent) => {
    if (settings.mode !== "paged") return;
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    if (settings.mode !== "paged" || !touchStart.current) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    touchStart.current = null;

    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;

    const nextBySwipe = settings.direction === "rtl" ? dx > 0 : dx < 0;
    if (nextBySwipe) goNext();
    else goPrevious();
  };

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Some embedded browsers reject fullscreen. The control remains available.
    }
  }

  const exitHref = `/manga/${manga.slug}`;

  return (
    <div className="reader-shell min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0a08]">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-2 px-2 sm:px-4">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="text-[#f2eadc] hover:bg-white/10 hover:text-white"
          >
            <Link href={exitHref} aria-label="Kembali ke detail manga" onClick={() => void saveProgress(currentPageRef.current, true)}>
              <X className="size-5" aria-hidden="true" />
            </Link>
          </Button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-base font-semibold text-[#f2eadc] sm:text-lg">
              {manga.title}
            </h1>
            <p className="truncate text-xs text-[#b8ad9d]">
              Chapter {formatChapterNumber(chapter.chapter_number)}
              {chapter.title ? ` · ${chapter.title}` : ""}
            </p>
          </div>

          <p className="hidden text-xs text-[#b8ad9d] sm:block" aria-live="polite">
            {totalPages > 0 ? `${spreadStart}-${spreadEnd} / ${totalPages}` : "Tanpa halaman"}
          </p>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-[#f2eadc] hover:bg-white/10 hover:text-white"
            onClick={() => setPagesOpen(true)}
            aria-label="Buka daftar halaman"
            disabled={totalPages === 0}
          >
            <ListNumbers className="size-5" aria-hidden="true" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-[#f2eadc] hover:bg-white/10 hover:text-white"
            onClick={() => setSettingsOpen(true)}
            aria-label="Pengaturan baca"
          >
            <Gear className="size-5" aria-hidden="true" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden text-[#f2eadc] hover:bg-white/10 hover:text-white sm:inline-flex"
            onClick={() => void toggleFullscreen()}
            disabled={!fullscreenSupported}
            aria-label={fullscreen ? "Keluar dari layar penuh" : "Masuk layar penuh"}
            aria-pressed={fullscreen}
          >
            <ArrowsOut className="size-5" aria-hidden="true" />
          </Button>
        </div>
        <div className="h-0.5 bg-white/10" aria-hidden="true">
          <div
            className="h-full bg-[#e8b25c] transition-[width] duration-200"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </header>

      <main
        id="main"
        className="pb-[calc(7rem+env(safe-area-inset-bottom))]"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        style={{ filter: `brightness(${settings.brightness}%)` }}
      >
        {totalPages === 0 ? (
          <div className="mx-auto flex min-h-[60dvh] max-w-lg flex-col items-center justify-center px-6 text-center">
            <p className="font-display text-3xl text-[#f2eadc]">Halaman belum tersedia</p>
            <p className="mt-3 text-sm leading-relaxed text-[#b8ad9d]">
              Chapter ini belum memiliki gambar. Kembali ke detail manga atau coba chapter lain.
            </p>
            <Button asChild className="mt-5">
              <Link href={exitHref}>Kembali ke detail</Link>
            </Button>
          </div>
        ) : settings.mode === "vertical" ? (
          <div
            className="mx-auto w-full px-0 sm:px-4"
            style={{ maxWidth: `${settings.width}px` }}
          >
            {pages.map((page, index) => {
              const state = imageStates[page.page_number] ?? "loading";
              return (
                <div
                  key={page.id}
                  ref={(element) => {
                    if (element) pageRefs.current.set(page.page_number, element);
                    else pageRefs.current.delete(page.page_number);
                  }}
                  id={`page-${page.page_number}`}
                  data-page={page.page_number}
                  className="relative scroll-mt-16 bg-[#15120e]"
                  style={{
                    contentVisibility: "auto",
                    containIntrinsicSize: `${page.width ?? 900}px ${page.height ?? 1300}px`,
                  }}
                >
                  {state === "error" ? (
                    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-6 text-center" role="alert">
                      <p className="text-sm text-[#f2eadc]">
                        Halaman {page.page_number} gagal dimuat.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => retryImage(page.page_number)}
                        className="border-white/20 text-[#f2eadc] hover:bg-white/10 hover:text-white"
                      >
                        Coba lagi
                      </Button>
                    </div>
                  ) : (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pageImageUrl(page)}
                        alt={`Halaman ${page.page_number} dari ${manga.title} chapter ${formatChapterNumber(chapter.chapter_number)}`}
                        width={page.width ?? 900}
                        height={page.height ?? 1300}
                        loading={index < 2 ? "eager" : "lazy"}
                        fetchPriority={index === 0 ? "high" : "auto"}
                        decoding="async"
                        draggable={false}
                        onLoad={() => markImage(page.page_number, "loaded")}
                        onError={() => markImage(page.page_number, "error")}
                        className="block h-auto w-full select-none object-contain"
                      />
                      {state === "loading" && index < 2 ? (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#15120e]/70">
                          <span className="text-xs text-[#b8ad9d]">Memuat halaman</span>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="relative flex min-h-[calc(100dvh-9rem)] items-center justify-center px-3 py-5 sm:px-16">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={goPrevious}
              disabled={spreadStart <= 1}
              aria-label="Halaman sebelumnya"
              className="absolute left-1 z-10 text-[#f2eadc] hover:bg-white/10 hover:text-white disabled:opacity-30 sm:left-4"
            >
              <CaretLeft className="size-7" aria-hidden="true" />
            </Button>

            <div
              className={cn(
                "flex w-full items-center justify-center gap-1",
                effectiveDouble && settings.direction === "rtl" && "flex-row-reverse",
              )}
            >
              {displayedPages.map((page) => {
                const state = imageStates[page.page_number] ?? "loading";
                return (
                  <div key={page.id} className="relative min-w-0 flex-1">
                    {state === "error" ? (
                      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-6 text-center" role="alert">
                        <p className="text-sm text-[#f2eadc]">
                          Halaman {page.page_number} gagal dimuat.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => retryImage(page.page_number)}
                          className="border-white/20 text-[#f2eadc] hover:bg-white/10 hover:text-white"
                        >
                          Coba lagi
                        </Button>
                      </div>
                    ) : (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pageImageUrl(page)}
                          alt={`Halaman ${page.page_number} dari ${manga.title} chapter ${formatChapterNumber(chapter.chapter_number)}`}
                          width={page.width ?? 900}
                          height={page.height ?? 1300}
                          loading="eager"
                          fetchPriority="high"
                          decoding="async"
                          draggable={false}
                          onLoad={() => markImage(page.page_number, "loaded")}
                          onError={() => markImage(page.page_number, "error")}
                          className="mx-auto block h-auto max-h-[calc(100dvh-11rem)] w-auto max-w-full select-none object-contain"
                        />
                        {state === "loading" ? (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#15120e]/70">
                            <span className="text-xs text-[#b8ad9d]">Memuat halaman</span>
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={goNext}
              disabled={spreadEnd >= totalPages}
              aria-label="Halaman berikutnya"
              className="absolute right-1 z-10 text-[#f2eadc] hover:bg-white/10 hover:text-white disabled:opacity-30 sm:right-4"
            >
              <CaretRight className="size-7" aria-hidden="true" />
            </Button>
          </div>
        )}

        <div className="mx-auto max-w-4xl px-4 pb-10 pt-12">
          <div className="grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-2">
            {previousChapter ? (
              <Link
                href={chapterPath(manga.slug, previousChapter.chapter_number)}
                onClick={() => void saveProgress(currentPageRef.current, true)}
                className="group rounded-md border border-white/15 p-4 hover:border-[#e8b25c]"
              >
                <span className="flex items-center gap-2 text-xs text-[#b8ad9d]">
                  <CaretLeft className="size-4" aria-hidden="true" />
                  Chapter sebelumnya
                </span>
                <span className="mt-1 block font-medium text-[#f2eadc] group-hover:text-[#e8b25c]">
                  Chapter {formatChapterNumber(previousChapter.chapter_number)}
                </span>
              </Link>
            ) : (
              <div className="rounded-md border border-white/10 p-4 opacity-60">
                <span className="text-xs text-[#b8ad9d]">Chapter sebelumnya</span>
                <span className="mt-1 block text-sm text-[#f2eadc]">Ini chapter pertama</span>
              </div>
            )}

            {nextChapter ? (
              <Link
                href={chapterPath(manga.slug, nextChapter.chapter_number)}
                onClick={() => void saveProgress(currentPageRef.current, true)}
                className="group rounded-md border border-white/15 p-4 text-right hover:border-[#e8b25c]"
              >
                <span className="flex items-center justify-end gap-2 text-xs text-[#b8ad9d]">
                  Chapter selanjutnya
                  <CaretRight className="size-4" aria-hidden="true" />
                </span>
                <span className="mt-1 block font-medium text-[#f2eadc] group-hover:text-[#e8b25c]">
                  Chapter {formatChapterNumber(nextChapter.chapter_number)}
                </span>
              </Link>
            ) : (
              <div className="rounded-md border border-white/10 p-4 text-right opacity-60">
                <span className="text-xs text-[#b8ad9d]">Chapter selanjutnya</span>
                <span className="mt-1 block text-sm text-[#f2eadc]">Chapter terbaru</span>
              </div>
            )}
          </div>
          <p className="mt-6 text-center text-xs leading-relaxed text-[#b8ad9d]">
            {isAuthenticated
              ? "Halaman terakhir tersimpan otomatis ke akun Anda."
              : "Masuk agar halaman terakhir tersimpan ke akun dan muncul di Lanjutkan bacaan."}
          </p>
          {attribution ? (
            <p className="mt-2 text-center text-xs leading-relaxed text-[#b8ad9d]">
              {attribution}
            </p>
          ) : null}
        </div>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0a08] pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-2">
          <Button
            asChild={Boolean(previousChapter)}
            variant="ghost"
            size="icon"
            disabled={!previousChapter}
            className="text-[#f2eadc] hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            {previousChapter ? (
              <Link
                href={chapterPath(manga.slug, previousChapter.chapter_number)}
                aria-label={`Chapter sebelumnya, chapter ${formatChapterNumber(previousChapter.chapter_number)}`}
                onClick={() => void saveProgress(currentPageRef.current, true)}
              >
                <CaretLeft className="size-5" aria-hidden="true" />
              </Link>
            ) : (
              <span>
                <CaretLeft className="size-5" aria-hidden="true" />
                <span className="sr-only">Tidak ada chapter sebelumnya</span>
              </span>
            )}
          </Button>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={goPrevious}
              disabled={spreadStart <= 1}
              className="text-[#f2eadc] hover:bg-white/10 hover:text-white disabled:opacity-30"
              aria-label="Halaman sebelumnya"
            >
              <CaretLeft className="size-5" aria-hidden="true" />
            </Button>
            <button
              type="button"
              onClick={() => setPagesOpen(true)}
              className="inline-flex min-h-11 min-w-20 items-center justify-center rounded-sm px-2 py-2 text-xs font-medium text-[#f2eadc] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8b25c]"
              aria-label={`Halaman ${spreadStart} sampai ${spreadEnd} dari ${totalPages}. Buka daftar halaman`}
            >
              <span aria-live="polite">
                {totalPages > 0 ? `${spreadStart}-${spreadEnd} / ${totalPages}` : "0 / 0"}
              </span>
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={goNext}
              disabled={spreadEnd >= totalPages}
              className="text-[#f2eadc] hover:bg-white/10 hover:text-white disabled:opacity-30"
              aria-label="Halaman berikutnya"
            >
              <CaretRight className="size-5" aria-hidden="true" />
            </Button>
          </div>

          <Button
            asChild={Boolean(nextChapter)}
            variant="ghost"
            size="icon"
            disabled={!nextChapter}
            className="text-[#f2eadc] hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            {nextChapter ? (
              <Link
                href={chapterPath(manga.slug, nextChapter.chapter_number)}
                aria-label={`Chapter selanjutnya, chapter ${formatChapterNumber(nextChapter.chapter_number)}`}
                onClick={() => void saveProgress(currentPageRef.current, true)}
              >
                <CaretRight className="size-5" aria-hidden="true" />
              </Link>
            ) : (
              <span>
                <CaretRight className="size-5" aria-hidden="true" />
                <span className="sr-only">Tidak ada chapter selanjutnya</span>
              </span>
            )}
          </Button>
        </div>
      </footer>

      <ReaderSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onChange={updateSettings}
        isWide={isWide}
        isAuthenticated={isAuthenticated}
      />
      <PageListDialog
        open={pagesOpen}
        onOpenChange={setPagesOpen}
        pages={pages}
        currentPage={spreadStart}
        onSelect={goToPage}
      />
    </div>
  );
}
