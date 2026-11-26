"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

import type {
  ActionResult,
  ChapterCreateResult,
  MangaStatus,
  MangaType,
  UserRole,
} from "@/types";
import type { Json } from "@/types/database";
import { requireAdminAction } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { getSupabaseProjectHost } from "@/lib/supabase/config";
import { chapterNumberParam, chapterStorageSlug, isUuid, slugify } from "@/lib/utils";
import {
  chapterSchema,
  fieldErrors,
  genreSchema,
  mangaSchema,
  pageMetadataSchema,
} from "@/lib/validation";

function refreshCatalog() {
  revalidateTag("catalog", "max");
  revalidateTag("chapters", "max");
  revalidatePath("/");
  revalidatePath("/explore");
}

function isOwnCoverUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.hostname === getSupabaseProjectHost() &&
      url.pathname.startsWith("/storage/v1/object/public/manga-covers/")
    );
  } catch {
    return false;
  }
}

function coverStoragePath(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const prefix = "/storage/v1/object/public/manga-covers/";
    if (!url.pathname.startsWith(prefix)) return null;
    return decodeURIComponent(url.pathname.slice(prefix.length));
  } catch {
    return null;
  }
}

async function removeStorageFiles(bucket: string, paths: string[]) {
  if (paths.length === 0) return;
  const admin = createAdminSupabase();
  for (let index = 0; index < paths.length; index += 100) {
    await admin.storage.from(bucket).remove(paths.slice(index, index + 100));
  }
}

async function listStorageFiles(bucket: string, prefix: string): Promise<string[]> {
  const admin = createAdminSupabase();
  const files: string[] = [];

  async function walk(path: string) {
    const { data } = await admin.storage.from(bucket).list(path, { limit: 1000 });
    for (const item of data ?? []) {
      const child = path ? `${path}/${item.name}` : item.name;
      if (item.id) files.push(child);
      else await walk(child);
    }
  }

  await walk(prefix);
  return files;
}

async function removeMangaStorage(slug: string) {
  const [covers, pages] = await Promise.all([
    listStorageFiles("manga-covers", slug),
    listStorageFiles("manga-pages", slug),
  ]);
  await Promise.all([
    removeStorageFiles("manga-covers", covers),
    removeStorageFiles("manga-pages", pages),
  ]);
}

export async function saveMangaAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const id = String(formData.get("id") ?? "");
    const genreIds = formData
      .getAll("genre_ids")
      .map((value) => String(value))
      .filter(isUuid);

    const parsed = mangaSchema.safeParse({
      title: formData.get("title"),
      alternative_title: formData.get("alternative_title") || undefined,
      slug: formData.get("slug"),
      synopsis: formData.get("synopsis") || undefined,
      cover_url: formData.get("cover_url"),
      author: formData.get("author") || undefined,
      artist: formData.get("artist") || undefined,
      type: formData.get("type") as MangaType,
      status: formData.get("status") as MangaStatus,
      release_year: formData.get("release_year") || undefined,
      is_featured: formData.get("is_featured") === "on",
      genre_ids: genreIds,
    });

    if (!parsed.success) {
      return { error: "Periksa data manga.", fieldErrors: fieldErrors(parsed.error) };
    }
    if (!isOwnCoverUrl(parsed.data.cover_url)) {
      return {
        error: "Cover harus diunggah ke bucket manga-covers proyek ini.",
        fieldErrors: { cover_url: ["Unggah cover dari form ini."] },
      };
    }

    const admin = createAdminSupabase();
    const values = {
      title: parsed.data.title,
      alternative_title: parsed.data.alternative_title || null,
      slug: parsed.data.slug,
      synopsis: parsed.data.synopsis || null,
      cover_url: parsed.data.cover_url,
      author: parsed.data.author || null,
      artist: parsed.data.artist || null,
      type: parsed.data.type,
      status: parsed.data.status,
      release_year: parsed.data.release_year ?? null,
      is_featured: parsed.data.is_featured,
    };

    let mangaId = id;
    let previousCover: string | null = null;

    if (id) {
      if (!isUuid(id)) return { error: "Manga tidak valid." };

      const { data: existing } = await admin
        .from("mangas")
        .select("cover_url")
        .eq("id", id)
        .maybeSingle();
      previousCover = existing?.cover_url ?? null;

      const { error } = await admin.from("mangas").update(values).eq("id", id);
      if (error) {
        if (error.code === "23505") {
          return {
            error: "Slug sudah dipakai manga lain.",
            fieldErrors: { slug: ["Gunakan slug yang unik."] },
          };
        }
        return { error: "Manga belum bisa diperbarui." };
      }
    } else {
      const { data, error } = await admin
        .from("mangas")
        .insert(values)
        .select("id")
        .single();

      if (error || !data) {
        if (error?.code === "23505") {
          return {
            error: "Slug sudah dipakai manga lain.",
            fieldErrors: { slug: ["Gunakan slug yang unik."] },
          };
        }
        return { error: "Manga belum bisa ditambahkan." };
      }
      mangaId = data.id;
    }

    const { data: oldLinks } = await admin
      .from("manga_genres")
      .select("genre_id")
      .eq("manga_id", mangaId);
    const oldGenreIds = new Set((oldLinks ?? []).map((link) => link.genre_id));

    const { error: linkError } = await admin.from("manga_genres").upsert(
      genreIds.map((genreId) => ({ manga_id: mangaId, genre_id: genreId })),
      { onConflict: "manga_id,genre_id", ignoreDuplicates: true },
    );

    if (linkError) {
      if (!id) {
        await admin.from("mangas").delete().eq("id", mangaId);
        await removeStorageFiles(
          "manga-covers",
          [coverStoragePath(parsed.data.cover_url)].filter((path): path is string => Boolean(path)),
        );
      }
      return { error: "Genre manga belum bisa disimpan." };
    }

    const toRemove = [...oldGenreIds].filter((genreId) => !genreIds.includes(genreId));
    if (toRemove.length > 0) {
      await admin
        .from("manga_genres")
        .delete()
        .eq("manga_id", mangaId)
        .in("genre_id", toRemove);
    }

    if (previousCover && previousCover !== parsed.data.cover_url) {
      const oldPath = coverStoragePath(previousCover);
      if (oldPath) await removeStorageFiles("manga-covers", [oldPath]);
    }

    refreshCatalog();
    revalidatePath(`/manga/${parsed.data.slug}`);
    revalidatePath("/admin/manga");
    if (id) revalidatePath(`/admin/manga/${id}`);

    return {
      success: id ? "Manga diperbarui." : "Manga ditambahkan.",
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    return {
      error: error instanceof Error ? error.message : "Manga belum bisa disimpan.",
    };
  }
}

export async function deleteMangaAction(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const id = String(formData.get("manga_id") ?? "");
    if (!isUuid(id)) return { error: "Manga tidak valid." };

    const admin = createAdminSupabase();
    const { data: manga } = await admin.from("mangas").select("slug").eq("id", id).maybeSingle();
    if (!manga) return { error: "Manga tidak ditemukan." };

    const { error } = await admin.from("mangas").delete().eq("id", id);
    if (error) return { error: "Manga belum bisa dihapus." };

    await removeMangaStorage(manga.slug);
    refreshCatalog();
    revalidatePath("/admin/manga");
    return { success: "Manga dan seluruh file terkait dihapus." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Manga belum bisa dihapus.",
    };
  }
}

export async function saveGenreAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const id = String(formData.get("id") ?? "");
    const parsed = genreSchema.safeParse({
      name: formData.get("name"),
      slug: formData.get("slug") || slugify(String(formData.get("name") ?? "")),
    });

    if (!parsed.success) {
      return { error: "Periksa data genre.", fieldErrors: fieldErrors(parsed.error) };
    }

    const admin = createAdminSupabase();
    const result = id
      ? await admin.from("genres").update(parsed.data).eq("id", id)
      : await admin.from("genres").insert(parsed.data);

    if (result.error) {
      if (result.error.code === "23505") {
        return { error: "Nama atau slug genre sudah dipakai." };
      }
      return { error: "Genre belum bisa disimpan." };
    }

    refreshCatalog();
    revalidatePath("/admin/genres");
    return { success: id ? "Genre diperbarui." : "Genre ditambahkan." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Genre belum bisa disimpan.",
    };
  }
}

export async function deleteGenreAction(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const id = String(formData.get("genre_id") ?? "");
    if (!isUuid(id)) return { error: "Genre tidak valid." };

    const admin = createAdminSupabase();
    const { error } = await admin.from("genres").delete().eq("id", id);
    if (error) return { error: "Genre belum bisa dihapus." };

    refreshCatalog();
    revalidatePath("/admin/genres");
    return { success: "Genre dihapus." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Genre belum bisa dihapus." };
  }
}

export async function createChapterAction(formData: FormData): Promise<ChapterCreateResult> {
  const uploadedPaths: string[] = [];

  try {
    await requireAdminAction();
    const parsed = chapterSchema.safeParse({
      manga_id: formData.get("manga_id"),
      chapter_number: formData.get("chapter_number"),
      title: formData.get("title") || undefined,
    });

    if (!parsed.success) {
      return { error: "Periksa data chapter.", fieldErrors: fieldErrors(parsed.error) };
    }

    let pagesInput: unknown;
    try {
      pagesInput = JSON.parse(String(formData.get("pages") ?? "[]"));
    } catch {
      return { error: "Daftar halaman tidak valid." };
    }

    const pagesParsed = z.array(pageMetadataSchema).min(1).max(500).safeParse(pagesInput);
    if (!pagesParsed.success) {
      return { error: "Unggah minimal satu halaman yang valid." };
    }

    const admin = createAdminSupabase();
    const { data: manga, error: mangaError } = await admin
      .from("mangas")
      .select("id, title, slug")
      .eq("id", parsed.data.manga_id)
      .maybeSingle();

    if (mangaError || !manga) return { error: "Manga tidak ditemukan." };

    const prefix = `${manga.slug}/${chapterStorageSlug(parsed.data.chapter_number)}/`;
    const uniquePaths = new Set<string>();

    for (const page of pagesParsed.data) {
      if (
        !page.image_path.startsWith(prefix) ||
        page.image_path.includes("..") ||
        page.image_path.includes("//")
      ) {
        return { error: "Path halaman tidak sesuai dengan manga dan chapter." };
      }
      if (uniquePaths.has(page.image_path)) {
        return { error: "Ada path halaman yang duplikat." };
      }
      uniquePaths.add(page.image_path);
    }

    uploadedPaths.push(...uniquePaths);
    const chapterSlug = `${manga.slug}-chapter-${chapterNumberParam(
      parsed.data.chapter_number,
    ).replace(/\./g, "-")}`;

    const sessionClient = await createServerSupabase();
    const { data: chapterId, error } = await sessionClient.rpc("create_chapter_with_pages", {
      p_manga_id: parsed.data.manga_id,
      p_chapter_number: parsed.data.chapter_number,
      p_title: parsed.data.title || null,
      p_slug: chapterSlug,
      p_pages: pagesParsed.data as unknown as Json,
    });

    if (error || !chapterId) {
      await removeStorageFiles("manga-pages", uploadedPaths);
      if (error?.code === "23505") {
        return {
          error:
            "Chapter dengan nomor ini sudah ada. Pilih nomor lain atau kelola chapter yang sudah diterbitkan.",
        };
      }
      return { error: "Chapter belum bisa disimpan." };
    }

    refreshCatalog();
    revalidatePath(`/manga/${manga.slug}`);
    revalidatePath("/admin/chapters");
    return { success: "Chapter berhasil diterbitkan.", chapterId };
  } catch (error) {
    if (uploadedPaths.length > 0) {
      await removeStorageFiles("manga-pages", uploadedPaths).catch(() => undefined);
    }
    return {
      error: error instanceof Error ? error.message : "Chapter belum bisa disimpan.",
    };
  }
}

export async function deleteChapterAction(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const id = String(formData.get("chapter_id") ?? "");
    if (!isUuid(id)) return { error: "Chapter tidak valid." };

    const admin = createAdminSupabase();
    const { data: chapter } = await admin
      .from("chapters")
      .select("chapter_number, manga_id")
      .eq("id", id)
      .maybeSingle();
    if (!chapter) return { error: "Chapter tidak ditemukan." };

    const { data: manga } = await admin
      .from("mangas")
      .select("slug")
      .eq("id", chapter.manga_id)
      .maybeSingle();

    const { error } = await admin.from("chapters").delete().eq("id", id);
    if (error) return { error: "Chapter belum bisa dihapus." };

    if (manga) {
      const files = await listStorageFiles(
        "manga-pages",
        `${manga.slug}/${chapterStorageSlug(chapter.chapter_number)}`,
      );
      await removeStorageFiles("manga-pages", files);
      revalidatePath(`/manga/${manga.slug}`);
    }

    refreshCatalog();
    revalidatePath("/admin/chapters");
    return { success: "Chapter dan halamannya dihapus." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Chapter belum bisa dihapus.",
    };
  }
}

export async function reorderChapterPagesAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const chapterId = String(formData.get("chapter_id") ?? "");
    if (!isUuid(chapterId)) return { error: "Chapter tidak valid." };

    let pageIds: unknown;
    try {
      pageIds = JSON.parse(String(formData.get("page_ids") ?? "[]"));
    } catch {
      return { error: "Urutan halaman tidak valid." };
    }

    const parsed = z.array(z.string().uuid()).min(1).safeParse(pageIds);
    if (!parsed.success) return { error: "Urutan halaman tidak valid." };

    const sessionClient = await createServerSupabase();
    const { error } = await sessionClient.rpc("reorder_chapter_pages", {
      p_chapter_id: chapterId,
      p_page_ids: parsed.data,
    });

    if (error) return { error: "Urutan halaman belum bisa disimpan." };

    revalidatePath(`/admin/chapters/${chapterId}`);
    revalidatePath("/read", "layout");
    return { success: "Urutan halaman disimpan." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Urutan halaman belum bisa disimpan.",
    };
  }
}

export async function deleteChapterPageAction(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const pageId = String(formData.get("page_id") ?? "");
    if (!isUuid(pageId)) return { error: "Halaman tidak valid." };

    const admin = createAdminSupabase();
    const { data: page } = await admin
      .from("chapter_pages")
      .select("id, chapter_id, image_path")
      .eq("id", pageId)
      .maybeSingle();
    if (!page) return { error: "Halaman tidak ditemukan." };

    const { data: chapter } = await admin
      .from("chapters")
      .select("id, manga_id")
      .eq("id", page.chapter_id)
      .maybeSingle();
    if (!chapter) return { error: "Chapter tidak ditemukan." };

    const { data: manga } = await admin
      .from("mangas")
      .select("slug")
      .eq("id", chapter.manga_id)
      .maybeSingle();

    const { error } = await admin.from("chapter_pages").delete().eq("id", pageId);
    if (error) return { error: "Halaman belum bisa dihapus." };

    const { data: remaining } = await admin
      .from("chapter_pages")
      .select("id")
      .eq("chapter_id", page.chapter_id)
      .order("page_number", { ascending: true });

    if (remaining && remaining.length > 0) {
      const sessionClient = await createServerSupabase();
      await sessionClient.rpc("reorder_chapter_pages", {
        p_chapter_id: page.chapter_id,
        p_page_ids: remaining.map((item) => item.id),
      });
    }

    await removeStorageFiles("manga-pages", [page.image_path]);
    revalidatePath(`/admin/chapters/${page.chapter_id}`);
    if (manga) revalidatePath(`/manga/${manga.slug}`);
    revalidateTag("chapters", "max");
    revalidatePath("/");
    return { success: "Halaman dihapus dan urutan diperbarui." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Halaman belum bisa dihapus.",
    };
  }
}

export async function moderateCommentAction(formData: FormData) {
  await requireAdminAction();
  const commentId = String(formData.get("comment_id") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!isUuid(commentId)) return;

  const admin = createAdminSupabase();

  if (action === "delete") {
    await admin.from("comments").delete().eq("id", commentId);
  } else if (action === "hide" || action === "show") {
    await admin
      .from("comments")
      .update({ is_hidden: action === "hide" })
      .eq("id", commentId);
  }

  revalidatePath("/admin/comments");
  revalidatePath("/", "layout");
}

export async function updateReportStatusAction(formData: FormData) {
  const session = await requireAdminAction();
  const reportId = String(formData.get("report_id") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!isUuid(reportId) || !["open", "reviewed", "dismissed"].includes(status)) return;

  const admin = createAdminSupabase();
  await admin
    .from("reports")
    .update({
      status: status as "open" | "reviewed" | "dismissed",
      resolved_at: status === "open" ? null : new Date().toISOString(),
      resolved_by: status === "open" ? null : session.user.id,
    })
    .eq("id", reportId);

  revalidatePath("/admin/reports");
  revalidatePath("/admin");
}

export async function deleteRatingAction(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const ratingId = String(formData.get("rating_id") ?? "");
    if (!isUuid(ratingId)) return { error: "Rating tidak valid." };

    const admin = createAdminSupabase();
    const { data: rating } = await admin
      .from("ratings")
      .select("manga_id")
      .eq("id", ratingId)
      .maybeSingle();

    const { error } = await admin.from("ratings").delete().eq("id", ratingId);
    if (error) return { error: "Rating belum bisa dihapus." };

    if (rating) {
      const { data: manga } = await admin
        .from("mangas")
        .select("slug")
        .eq("id", rating.manga_id)
        .maybeSingle();
      if (manga) revalidatePath(`/manga/${manga.slug}`);
    }

    revalidatePath("/admin/ratings");
    return { success: "Rating dihapus dan rata-rata diperbarui." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Rating belum bisa dihapus." };
  }
}

export async function changeUserRoleAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const session = await requireAdminAction();
    const userId = String(formData.get("user_id") ?? "");
    const role = String(formData.get("role") ?? "") as UserRole;

    if (!isUuid(userId) || !["user", "admin"].includes(role)) {
      return { error: "Data pengguna tidak valid." };
    }
    if (userId === session.user.id) {
      return { error: "Anda tidak dapat mengubah role akun sendiri." };
    }

    const sessionClient = await createServerSupabase();
    const { error } = await sessionClient.rpc("admin_set_user_role", {
      p_user_id: userId,
      p_role: role,
    });

    if (error) return { error: "Role pengguna belum bisa diubah." };

    revalidatePath("/admin/users");
    return { success: "Role pengguna diperbarui." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Role pengguna belum bisa diubah.",
    };
  }
}
