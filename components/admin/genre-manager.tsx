"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";

import { deleteGenreAction, saveGenreAction } from "@/actions/admin";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Genre } from "@/types";

type GenreRow = Genre & { mangaCount: number };

export function GenreManager({ genres }: { genres: GenreRow[] }) {
  return (
    <div className="space-y-6">
      <GenreCreateForm />
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <ul className="divide-y divide-border">
          {genres.map((genre) => (
            <GenreItem key={genre.id} genre={genre} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function GenreCreateForm() {
  const [state, formAction] = useActionState(saveGenreAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      toast.success(state.success);
      router.refresh();
    }
    if (state.error) toast.error(state.error);
  }, [state, router]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="rounded-lg border border-border bg-card p-4"
    >
      <h2 className="font-display text-xl font-semibold">Tambah genre</h2>
      <FormFeedback error={state.error} success={state.success} />
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <Label htmlFor="new-genre-name">Nama</Label>
          <Input
            id="new-genre-name"
            name="name"
            required
            maxLength={60}
            placeholder="Misalnya: Slice of Life"
            className="mt-2"
            aria-invalid={Boolean(state.fieldErrors?.name)}
          />
          <FieldError messages={state.fieldErrors?.name} />
        </div>
        <div>
          <Label htmlFor="new-genre-slug">Slug</Label>
          <Input
            id="new-genre-slug"
            name="slug"
            maxLength={60}
            placeholder="otomatis dari nama"
            className="mt-2"
            aria-invalid={Boolean(state.fieldErrors?.slug)}
          />
          <FieldError messages={state.fieldErrors?.slug} />
        </div>
        <SubmitButton pendingLabel="Menambah...">
          <Plus className="size-4" aria-hidden="true" />
          Tambah
        </SubmitButton>
      </div>
    </form>
  );
}

function GenreItem({ genre }: { genre: GenreRow }) {
  const [editing, setEditing] = useState(false);
  const [state, formAction] = useActionState(saveGenreAction, {});
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      // Return to the read view after the server confirms the save.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditing(false);
      toast.success(state.success);
      router.refresh();
    }
    if (state.error) toast.error(state.error);
  }, [state, router]);

  return (
    <li className="px-4 py-3">
      {editing ? (
        <form action={formAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
          <input type="hidden" name="id" value={genre.id} />
          <div>
            <Label htmlFor={`genre-name-${genre.id}`}>Nama</Label>
            <Input
              id={`genre-name-${genre.id}`}
              name="name"
              defaultValue={genre.name}
              required
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor={`genre-slug-${genre.id}`}>Slug</Label>
            <Input
              id={`genre-slug-${genre.id}`}
              name="slug"
              defaultValue={genre.slug}
              required
              className="mt-2"
            />
          </div>
          <SubmitButton size="sm" pendingLabel="Menyimpan...">
            Simpan
          </SubmitButton>
          <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
            Batal
          </Button>
          <div className="sm:col-span-4">
            <FormFeedback error={state.error} />
            <FieldError messages={state.fieldErrors?.name ?? state.fieldErrors?.slug} />
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium">{genre.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              /{genre.slug} · {genre.mangaCount} judul
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <PencilSimple className="size-4" aria-hidden="true" />
              Edit
            </Button>
            <ConfirmAction
              title={`Hapus genre ${genre.name}?`}
              description={`Genre dilepas dari ${genre.mangaCount} judul. Manga dan chapter tidak dihapus.`}
              confirmLabel="Hapus genre"
              fields={{ genre_id: genre.id }}
              action={deleteGenreAction}
              trigger={
                <Button variant="ghost" size="sm" className="text-destructive">
                  <Trash className="size-4" aria-hidden="true" />
                  Hapus
                </Button>
              }
            />
          </div>
        </div>
      )}
    </li>
  );
}
