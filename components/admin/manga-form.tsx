"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageSquare, UploadSimple } from "@phosphor-icons/react";
import { toast } from "sonner";

import { saveMangaAction } from "@/actions/admin";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { compressImage } from "@/lib/image-client";
import { getPublicStorageUrl } from "@/lib/storage-url";
import { uploadToBucket } from "@/lib/upload-client";
import { mangaStatusLabels, mangaTypeLabels } from "@/lib/site";
import type { Manga, MangaStatus, MangaType } from "@/types";
import { slugify } from "@/lib/utils";

type GenreOption = { id: string; name: string; slug: string };

export function MangaForm({
  manga,
  genreIds,
  genres,
}: {
  manga?: Manga;
  genreIds: string[];
  genres: GenreOption[];
}) {
  const [state, formAction] = useActionState(saveMangaAction, {});
  const [title, setTitle] = useState(manga?.title ?? "");
  const [slug, setSlug] = useState(manga?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(manga));
  const effectiveSlug = slugEdited ? slug : slugify(title);
  const [coverUrl, setCoverUrl] = useState(manga?.cover_url ?? "");
  const [coverPreview, setCoverPreview] = useState(manga?.cover_url ?? "");
  const [coverProgress, setCoverProgress] = useState(0);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      router.push("/admin/manga");
    }
    if (state.error) toast.error(state.error);
  }, [state, router]);

  async function handleCover(file: File | undefined) {
    if (!file) return;
    setCoverError(null);

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setCoverError("Gunakan JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setCoverError("Ukuran file maksimal 8 MB.");
      return;
    }
    if (!effectiveSlug) {
      setCoverError("Isi judul atau slug terlebih dahulu.");
      return;
    }

    setCoverUploading(true);
    setCoverProgress(0);

    try {
      const compressed = await compressImage(file, {
        maxWidth: 900,
        maxHeight: 1350,
        quality: 0.86,
      });
      const path = `${effectiveSlug}/cover.webp`;
      await uploadToBucket({
        bucket: "manga-covers",
        path,
        file: compressed.blob,
        upsert: true,
        onProgress: setCoverProgress,
      });
      const url = `${getPublicStorageUrl("manga-covers", path)}?v=${Date.now()}`;
      setCoverUrl(url);
      setCoverPreview(url);
      toast.success("Cover terunggah.");
    } catch (error) {
      setCoverError(error instanceof Error ? error.message : "Cover belum bisa diunggah.");
    } finally {
      setCoverUploading(false);
    }
  }

  return (
    <form action={formAction} className="grid gap-8 lg:grid-cols-[1fr_18rem]">
      {manga ? <input type="hidden" name="id" value={manga.id} /> : null}
      <input type="hidden" name="cover_url" value={coverUrl} />
      <input type="hidden" name="slug" value={effectiveSlug} />

      <div className="space-y-6">
        <FormFeedback error={state.error} success={state.success} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="title">Judul</Label>
            <Input
              id="title"
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={200}
              className="mt-2"
              aria-invalid={Boolean(state.fieldErrors?.title)}
            />
            <FieldError messages={state.fieldErrors?.title} />
          </div>

          <div>
            <Label htmlFor="slug-field">Slug</Label>
            <Input
              id="slug-field"
              value={effectiveSlug}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(slugify(event.target.value));
              }}
              required
              maxLength={80}
              className="mt-2"
              aria-describedby="slug-help"
              aria-invalid={Boolean(state.fieldErrors?.slug)}
            />
            <p id="slug-help" className="mt-1.5 text-xs text-muted-foreground">
              Alamat: /manga/{effectiveSlug || "judul-manga"}
            </p>
            <FieldError messages={state.fieldErrors?.slug} />
          </div>

          <div>
            <Label htmlFor="alternative_title">Judul alternatif</Label>
            <Input
              id="alternative_title"
              name="alternative_title"
              defaultValue={manga?.alternative_title ?? ""}
              maxLength={200}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="author">Penulis</Label>
            <Input
              id="author"
              name="author"
              defaultValue={manga?.author ?? ""}
              maxLength={100}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="artist">Ilustrator</Label>
            <Input
              id="artist"
              name="artist"
              defaultValue={manga?.artist ?? ""}
              maxLength={100}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="type">Jenis</Label>
            <select
              id="type"
              name="type"
              defaultValue={manga?.type ?? "manga"}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {(Object.keys(mangaTypeLabels) as MangaType[]).map((value) => (
                <option key={value} value={value}>
                  {mangaTypeLabels[value]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="status">Status</Label>
            <select
              id="status"
              name="status"
              defaultValue={manga?.status ?? "ongoing"}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {(Object.keys(mangaStatusLabels) as MangaStatus[]).map((value) => (
                <option key={value} value={value}>
                  {mangaStatusLabels[value]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="release_year">Tahun rilis</Label>
            <Input
              id="release_year"
              name="release_year"
              type="number"
              min={1900}
              max={2100}
              defaultValue={manga?.release_year ?? ""}
              className="mt-2"
              aria-invalid={Boolean(state.fieldErrors?.release_year)}
            />
            <FieldError messages={state.fieldErrors?.release_year} />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="synopsis">Sinopsis</Label>
            <Textarea
              id="synopsis"
              name="synopsis"
              defaultValue={manga?.synopsis ?? ""}
              maxLength={5000}
              className="mt-2 min-h-40"
            />
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Genre</legend>
          <p className="mt-1 text-xs text-muted-foreground">Pilih minimal satu genre.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {genres.map((genre) => (
              <label
                key={genre.id}
                className="flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm hover:bg-secondary"
              >
                <input
                  type="checkbox"
                  name="genre_ids"
                  value={genre.id}
                  defaultChecked={genreIds.includes(genre.id)}
                  className="size-4 accent-[var(--primary)]"
                />
                {genre.name}
              </label>
            ))}
          </div>
          <FieldError messages={state.fieldErrors?.genre_ids} />
        </fieldset>

        <div className="flex items-center gap-3 rounded-md border border-border p-3">
          <input
            id="is_featured"
            name="is_featured"
            type="checkbox"
            defaultChecked={manga?.is_featured ?? false}
            className="size-4 accent-[var(--primary)]"
          />
          <div>
            <Label htmlFor="is_featured">Tampilkan sebagai pilihan rak</Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Judul ini dapat muncul di banner beranda.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
          <SubmitButton
            disabled={coverUploading || !coverUrl}
            pendingLabel="Menyimpan manga..."
          >
            <UploadSimple className="size-4" aria-hidden="true" />
            {manga ? "Simpan perubahan" : "Terbitkan manga"}
          </SubmitButton>
          <Button type="button" variant="ghost" onClick={() => router.push("/admin/manga")}>
            Batal
          </Button>
          {!coverUrl ? (
            <p className="text-xs text-muted-foreground">Unggah cover sebelum menyimpan.</p>
          ) : null}
        </div>
      </div>

      <aside>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium">Cover</p>
          <p className="mt-1 text-xs text-muted-foreground">Rasio 2:3, maksimal 8 MB.</p>

          <div className="mt-3 aspect-[2/3] overflow-hidden rounded-md border border-border bg-muted">
            {coverPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverPreview}
                alt="Pratinjau cover manga"
                width={300}
                height={450}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-xs text-muted-foreground">
                <ImageSquare className="size-8" aria-hidden="true" />
                Belum ada cover
              </div>
            )}
          </div>

          <label
            htmlFor="cover-file"
            className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-input px-3 text-sm font-medium hover:bg-secondary"
          >
            <UploadSimple className="size-4" aria-hidden="true" />
            {coverUrl ? "Ganti cover" : "Pilih cover"}
          </label>
          <input
            id="cover-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => void handleCover(event.target.files?.[0])}
          />

          {coverUploading ? (
            <div className="mt-3">
              <div
                className="h-1.5 overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-valuenow={coverProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progres unggah cover"
              >
                <div className="h-full bg-primary transition-[width]" style={{ width: `${coverProgress}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Mengunggah {coverProgress}%</p>
            </div>
          ) : null}

          {coverError ? (
            <p role="alert" className="mt-3 text-xs text-destructive">
              {coverError}
            </p>
          ) : null}

        </div>
      </aside>
    </form>
  );
}
