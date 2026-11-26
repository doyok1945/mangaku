"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ImageSquare,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import { createChapterAction } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { compressImage } from "@/lib/image-client";
import { removeUploadedPaths, uploadToBucket } from "@/lib/upload-client";
import { chapterStorageSlug, formatBytes } from "@/lib/utils";
import type { Manga } from "@/types";

type MangaOption = Pick<Manga, "id" | "title" | "slug">;

type UploadPage = {
  id: string;
  file: File;
  preview: string;
  width: number;
  height: number;
  size: number;
  progress: number;
  status: "idle" | "uploading" | "done";
};

export function ChapterUploadForm({ mangas }: { mangas: MangaOption[] }) {
  const [pages, setPages] = useState<UploadPage[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const pagesRef = useRef<UploadPage[]>([]);
  const router = useRouter();

  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  useEffect(() => {
    return () => {
      for (const page of pagesRef.current) URL.revokeObjectURL(page.preview);
    };
  }, []);

  const overallProgress = useMemo(() => {
    if (pages.length === 0) return 0;
    return Math.round(pages.reduce((sum, page) => sum + page.progress, 0) / pages.length);
  }, [pages]);

  async function handleFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;
    setError(null);

    if (pages.length + files.length > 100) {
      setError("Maksimal 100 halaman per chapter dalam satu unggahan.");
      return;
    }

    setPreparing(true);
    try {
      for (const file of files) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          setError(`${file.name} bukan JPG, PNG, atau WebP.`);
          continue;
        }
        if (file.size > 15 * 1024 * 1024) {
          setError(`${file.name} melebihi 15 MB.`);
          continue;
        }

        const compressed = await compressImage(file, {
          maxWidth: 1600,
          maxHeight: 16000,
          quality: 0.86,
        });
        const uploadFile = new File([compressed.blob], compressed.fileName, {
          type: "image/webp",
        });
        const preview = URL.createObjectURL(compressed.blob);
        const page: UploadPage = {
          id: crypto.randomUUID(),
          file: uploadFile,
          preview,
          width: compressed.width,
          height: compressed.height,
          size: compressed.blob.size,
          progress: 0,
          status: "idle",
        };
        setPages((current) => [...current, page]);
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "Gambar belum bisa disiapkan.",
      );
    } finally {
      setPreparing(false);
    }
  }

  function movePage(index: number, direction: -1 | 1) {
    setPages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removePage(id: string) {
    setPages((current) => {
      const page = current.find((item) => item.id === id);
      if (page) URL.revokeObjectURL(page.preview);
      return current.filter((item) => item.id !== id);
    });
  }

  function updatePage(id: string, patch: Partial<UploadPage>) {
    setPages((current) =>
      current.map((page) => (page.id === id ? { ...page, ...patch } : page)),
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || preparing) return;
    setError(null);

    if (pages.length === 0) {
      setError("Unggah minimal satu halaman.");
      return;
    }

    const data = new FormData(event.currentTarget);
    const mangaId = String(data.get("manga_id") ?? "");
    const manga = mangas.find((item) => item.id === mangaId);
    const rawNumber = String(data.get("chapter_number") ?? "").trim();
    const chapterNumber = Number(rawNumber);

    if (!manga) {
      setError("Pilih manga terlebih dahulu.");
      return;
    }
    if (!rawNumber || !Number.isFinite(chapterNumber) || chapterNumber < 0) {
      setError("Nomor chapter tidak valid.");
      return;
    }

    const folder = `${manga.slug}/${chapterStorageSlug(chapterNumber)}`;
    const paths = pages.map(
      (_, index) => `${folder}/${String(index + 1).padStart(3, "0")}.webp`,
    );

    setSubmitting(true);
    const uploaded: string[] = [];

    try {
      for (let index = 0; index < pages.length; index += 1) {
        const page = pages[index];
        updatePage(page.id, { status: "uploading", progress: 0 });
        await uploadToBucket({
          bucket: "manga-pages",
          path: paths[index],
          file: page.file,
          upsert: false,
          onProgress: (progress) => updatePage(page.id, { progress }),
        });
        uploaded.push(paths[index]);
        updatePage(page.id, { status: "done", progress: 100 });
      }

      const pagesMetadata = pages.map((page, index) => ({
        image_path: paths[index],
        width: page.width,
        height: page.height,
      }));

      const payload = new FormData();
      payload.set("manga_id", mangaId);
      payload.set("chapter_number", String(chapterNumber));
      payload.set("title", String(data.get("title") ?? ""));
      payload.set("pages", JSON.stringify(pagesMetadata));

      const result = await createChapterAction(payload);

      if (result.error || !result.chapterId) {
        await removeUploadedPaths("manga-pages", uploaded);
        setError(result.error ?? "Chapter belum bisa disimpan.");
        setSubmitting(false);
        return;
      }

      toast.success(result.success ?? "Chapter diterbitkan.");
      router.push(`/admin/chapters/${result.chapterId}`);
    } catch (uploadError) {
      if (uploaded.length > 0) {
        await removeUploadedPaths("manga-pages", uploaded);
      }
      setError(
        uploadError instanceof Error ? uploadError.message : "Chapter belum bisa diunggah.",
      );
      setSubmitting(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <Label htmlFor="manga_id">Manga</Label>
          <select
            id="manga_id"
            name="manga_id"
            required
            defaultValue=""
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="" disabled>
              Pilih manga
            </option>
            {mangas.map((manga) => (
              <option key={manga.id} value={manga.id}>
                {manga.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label htmlFor="chapter_number">Nomor chapter</Label>
          <Input
            id="chapter_number"
            name="chapter_number"
            type="number"
            min={0}
            step="any"
            required
            placeholder="contoh: 12 atau 12.5"
            className="mt-2"
          />
        </div>

        <div>
          <Label htmlFor="chapter_title">Judul chapter</Label>
          <Input
            id="chapter_title"
            name="title"
            maxLength={200}
            placeholder="Opsional"
            className="mt-2"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="chapter-pages">Gambar halaman</Label>
        <label
          htmlFor="chapter-pages"
          className="mt-2 flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card px-4 py-6 text-center hover:bg-secondary"
        >
          <ImageSquare className="size-8 text-muted-foreground" aria-hidden="true" />
          <span className="text-sm font-medium">Pilih banyak gambar sekaligus</span>
          <span className="text-xs text-muted-foreground">
            JPG, PNG, atau WebP. Maksimal 15 MB per gambar. Urutan dapat diubah setelah dipilih.
          </span>
        </label>
        <input
          id="chapter-pages"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(event) => {
            void handleFiles(event.target.files);
            event.target.value = "";
          }}
          disabled={preparing || submitting}
        />
      </div>

      {preparing ? (
        <p className="text-sm text-muted-foreground" role="status">
          Menyiapkan gambar...
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {pages.length > 0 ? (
        <section aria-labelledby="page-preview-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="page-preview-heading" className="font-display text-xl font-semibold">
                Pratinjau halaman
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {pages.length} halaman. Gunakan tombol naik dan turun untuk mengubah urutan.
              </p>
            </div>
            {submitting ? (
              <div className="w-full max-w-xs">
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-secondary"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={overallProgress}
                  aria-label="Progres unggah halaman"
                >
                  <div
                    className="h-full bg-primary transition-[width]"
                    style={{ width: `${overallProgress}%` }}
                  />
                </div>
                <p className="mt-1 text-right text-xs text-muted-foreground">
                  {overallProgress}%
                </p>
              </div>
            ) : null}
          </div>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {pages.map((page, index) => (
              <li key={page.id} className="flex gap-3 rounded-md border border-border bg-card p-3">
                <div className="w-16 shrink-0 overflow-hidden rounded-sm border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={page.preview}
                    alt={`Pratinjau halaman ${index + 1}`}
                    width={64}
                    height={96}
                    className="aspect-[2/3] w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Halaman {index + 1}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {page.width} × {page.height} · {formatBytes(page.size)}
                  </p>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${page.progress}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-2 flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      onClick={() => movePage(index, -1)}
                      disabled={index === 0 || submitting}
                      aria-label={`Naikkan halaman ${index + 1}`}
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      onClick={() => movePage(index, 1)}
                      disabled={index === pages.length - 1 || submitting}
                      aria-label={`Turunkan halaman ${index + 1}`}
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 text-muted-foreground"
                      onClick={() => removePage(page.id)}
                      disabled={submitting}
                      aria-label={`Hapus halaman ${index + 1}`}
                    >
                      <Trash className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
        <Button type="submit" disabled={submitting || preparing || pages.length === 0}>
          <UploadSimple className="size-4" aria-hidden="true" />
          {submitting
            ? `Mengunggah ${overallProgress}%`
            : `Terbitkan ${pages.length > 0 ? `${pages.length} halaman` : "chapter"}`}
        </Button>
        <p className="text-xs text-muted-foreground">
          Chapter baru disimpan setelah semua halaman berhasil diunggah. Jika gagal, file baru
          dibersihkan agar tidak menjadi chapter ganda.
        </p>
      </div>
    </form>
  );
}
