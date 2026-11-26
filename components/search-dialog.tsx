"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MagnifyingGlass, WarningCircle } from "@phosphor-icons/react";

import type { SearchResult } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MangaCover } from "@/components/manga-cover";
import { mangaStatusLabels, mangaTypeLabels } from "@/lib/site";
import { chapterPath, formatChapterNumber } from "@/lib/utils";

type SearchStatus = "idle" | "loading" | "success" | "error";

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const trimmed = query.trim();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        setOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open || trimmed.length < 2) return;

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setStatus("loading");
      setError(null);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const payload = (await response.json()) as {
          results?: SearchResult[];
          error?: string;
        };

        if (!response.ok) {
          setStatus("error");
          setError(payload.error ?? "Pencarian sedang tidak tersedia.");
          return;
        }

        setResults(payload.results ?? []);
        setStatus("success");
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        setStatus("error");
        setError("Tidak dapat menghubungi server. Periksa koneksi Anda.");
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, trimmed, retryToken]);

  const displayStatus: SearchStatus = trimmed.length < 2 ? "idle" : status;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="hidden h-11 min-w-56 items-center gap-2 rounded-md border border-border bg-card px-3 text-left text-sm text-muted-foreground transition-colors hover:border-input hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex"
          aria-label="Cari manga"
        >
          <MagnifyingGlass className="size-4" aria-hidden="true" />
          <span>Cari manga atau komik</span>
          <kbd className="ml-auto rounded-[3px] border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
            Ctrl K
          </kbd>
        </button>
      </DialogTrigger>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Cari manga"
        >
          <MagnifyingGlass className="size-5" aria-hidden="true" />
        </Button>
      </DialogTrigger>

      <DialogContent className="top-[12%] max-h-[80dvh] translate-y-0 overflow-y-auto p-0 sm:top-[15%]">
        <DialogHeader className="border-b border-border p-4 pr-14">
          <DialogTitle className="text-xl">Cari di rak</DialogTitle>
          <DialogDescription>
            Ketik minimal dua huruf. Hasil diambil dari katalog lokal dan MangaDex.
          </DialogDescription>
        </DialogHeader>

        <div className="px-4 pt-1">
          <label htmlFor="global-search" className="sr-only">
            Judul manga
          </label>
          <Input
            id="global-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Judul manga, manhwa, manhua..."
            autoFocus
            autoComplete="off"
            className="h-12"
          />
        </div>

        <div className="min-h-40 px-4 pb-4">
          {displayStatus === "idle" ? (
            <p className="px-1 py-8 text-sm leading-relaxed text-muted-foreground">
              Mulai dengan judul yang Anda ingat. Pencarian mencakup judul utama dan judul
              alternatif.
            </p>
          ) : null}

          {displayStatus === "loading" ? (
            <div className="space-y-3 py-4" aria-live="polite">
              <p className="text-sm text-muted-foreground">Mencari...</p>
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex gap-3">
                  <Skeleton className="h-20 w-14 shrink-0" />
                  <div className="flex-1 space-y-2 pt-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {displayStatus === "error" ? (
            <div className="flex items-start gap-2 py-8 text-sm text-destructive" role="alert">
              <WarningCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <div>
                <p>{error}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => setRetryToken((current) => current + 1)}
                >
                  Coba lagi
                </Button>
              </div>
            </div>
          ) : null}

          {displayStatus === "success" && results.length === 0 ? (
            <div className="py-8">
              <p className="font-medium">Tidak ada judul yang cocok.</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Coba kata yang lebih pendek atau periksa ejaan judul.
              </p>
            </div>
          ) : null}

          {displayStatus === "success" && results.length > 0 ? (
            <ul className="divide-y divide-border" aria-label="Hasil pencarian">
              {results.map((result) => (
                <li key={result.id} className="flex items-center gap-3 py-3">
                  <Link
                    href={`/manga/${result.slug}`}
                    onClick={() => setOpen(false)}
                    className="group flex min-w-0 flex-1 gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <MangaCover
                      src={result.cover_url}
                      title={result.title}
                      className="w-14 shrink-0"
                      sizes="56px"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-medium leading-snug group-hover:text-primary">
                        {result.title}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">{mangaTypeLabels[result.type]}</Badge>
                        <Badge variant="muted">{mangaStatusLabels[result.status]}</Badge>
                        {result.source === "mangadex" ? (
                          <Badge variant="secondary">MangaDex</Badge>
                        ) : null}
                      </div>
                      {result.latestChapter ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Chapter {formatChapterNumber(result.latestChapter.chapter_number)}
                          {result.latestChapter.title ? `: ${result.latestChapter.title}` : ""}
                        </p>
                      ) : result.source === "mangadex" ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Buka detail untuk memuat daftar chapter.
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">Belum ada chapter</p>
                      )}
                    </div>
                  </Link>
                  {result.latestChapter ? (
                    <Link
                      href={chapterPath(result.slug, result.latestChapter.chapter_number)}
                      onClick={() => setOpen(false)}
                      className="hidden min-h-11 items-center self-center text-xs font-medium text-primary link-underline sm:inline-flex"
                    >
                      Baca
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
