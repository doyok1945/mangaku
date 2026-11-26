"use server";

import { revalidatePath } from "next/cache";

import type { ActionResult, BookmarkState } from "@/types";
import type { LibraryStatus } from "@/types";
import { requireUserAction } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { isUuid } from "@/lib/utils";

const libraryStatuses: LibraryStatus[] = ["reading", "completed", "plan_to_read", "on_hold"];

export async function toggleBookmarkAction(
  _previous: BookmarkState,
  formData: FormData,
): Promise<BookmarkState> {
  try {
    const session = await requireUserAction();
    const mangaId = String(formData.get("manga_id") ?? "");
    const slug = String(formData.get("slug") ?? "");

    if (!isUuid(mangaId)) {
      return { error: "Manga tidak valid." };
    }

    const supabase = await createServerSupabase();
    const { data: existing, error: readError } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("manga_id", mangaId)
      .maybeSingle();

    if (readError) return { error: "Bookmark belum bisa diperiksa." };

    if (existing) {
      const { error } = await supabase.from("bookmarks").delete().eq("id", existing.id);
      if (error) return { error: "Bookmark belum bisa dihapus." };

      revalidatePath("/library");
      if (slug) revalidatePath(`/manga/${slug}`);
      return { success: "Dihapus dari perpustakaan.", bookmarked: false };
    }

    const { error } = await supabase.from("bookmarks").insert({
      user_id: session.user.id,
      manga_id: mangaId,
      status: "plan_to_read",
    });

    if (error) return { error: "Judul belum bisa disimpan." };

    revalidatePath("/library");
    if (slug) revalidatePath(`/manga/${slug}`);
    return { success: "Disimpan ke perpustakaan.", bookmarked: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Bookmark belum bisa diperbarui.",
    };
  }
}

export async function setLibraryStatusAction(
  _previous: BookmarkState,
  formData: FormData,
): Promise<BookmarkState> {
  try {
    await requireUserAction();
    const mangaId = String(formData.get("manga_id") ?? "");
    const status = String(formData.get("status") ?? "") as LibraryStatus;

    if (!isUuid(mangaId) || !libraryStatuses.includes(status)) {
      return { error: "Status perpustakaan tidak valid." };
    }

    const supabase = await createServerSupabase();
    const { error } = await supabase
      .from("bookmarks")
      .update({ status })
      .eq("manga_id", mangaId);

    if (error) return { error: "Status belum bisa diperbarui." };

    revalidatePath("/library");
    return { success: "Status rak diperbarui." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Status belum bisa diperbarui.",
    };
  }
}

export async function removeFromLibraryAction(formData: FormData): Promise<ActionResult> {
  try {
    await requireUserAction();
    const mangaId = String(formData.get("manga_id") ?? "");
    if (!isUuid(mangaId)) return { error: "Manga tidak valid." };

    const supabase = await createServerSupabase();
    const { error } = await supabase.from("bookmarks").delete().eq("manga_id", mangaId);
    if (error) return { error: "Judul belum bisa dihapus dari rak." };

    revalidatePath("/library");
    return { success: "Judul dihapus dari perpustakaan." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Judul belum bisa dihapus dari rak.",
    };
  }
}

export async function markNotificationReadAction(formData: FormData) {
  const session = await requireUserAction();
  const notificationId = String(formData.get("notification_id") ?? "");
  if (!isUuid(notificationId)) return;

  const supabase = await createServerSupabase();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", session.user.id);

  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function markAllNotificationsReadAction() {
  const session = await requireUserAction();
  const supabase = await createServerSupabase();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", session.user.id)
    .eq("is_read", false);

  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function clearHistoryAction(_formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireUserAction();
    const supabase = await createServerSupabase();
    const { error } = await supabase
      .from("reading_history")
      .delete()
      .eq("user_id", session.user.id);

    if (error) return { error: "Riwayat belum bisa dihapus." };

    revalidatePath("/history");
    return { success: "Riwayat baca dihapus." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Riwayat belum bisa dihapus." };
  }
}
