"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import type { ActionResult, RatingState } from "@/types";
import { requireUserAction } from "@/lib/auth";
import { getClientIp } from "@/lib/http";
import { checkRateLimit } from "@/lib/rate-limit";
import { createServerSupabase } from "@/lib/supabase/server";
import { safeNextPath, isUuid } from "@/lib/utils";
import {
  commentSchema,
  fieldErrors,
  ratingSchema,
  reportSchema,
} from "@/lib/validation";

function revalidateCommunityPath(rawPath: string) {
  const path = safeNextPath(rawPath, "/");
  if (path.startsWith("/manga/") || path.startsWith("/read/")) {
    revalidatePath(path);
  }
}

export async function rateMangaAction(
  _previous: RatingState,
  formData: FormData,
): Promise<RatingState> {
  try {
    const session = await requireUserAction();
    const parsed = ratingSchema.safeParse({
      manga_id: formData.get("manga_id"),
      rating: formData.get("rating"),
    });

    if (!parsed.success) {
      return { error: "Pilih rating antara 1 dan 5." };
    }

    const supabase = await createServerSupabase();
    const { data: existing, error: readError } = await supabase
      .from("ratings")
      .select("id")
      .eq("manga_id", parsed.data.manga_id)
      .maybeSingle();

    if (readError) return { error: "Rating Anda belum bisa diperiksa." };

    if (existing) {
      const { error } = await supabase
        .from("ratings")
        .update({ rating: parsed.data.rating })
        .eq("id", existing.id);

      if (error) return { error: "Rating belum bisa diperbarui." };
    } else {
      const { error } = await supabase.from("ratings").insert({
        user_id: session.user.id,
        manga_id: parsed.data.manga_id,
        rating: parsed.data.rating,
      });

      if (error) {
        if (error.code === "23505") {
          const { error: updateError } = await supabase
            .from("ratings")
            .update({ rating: parsed.data.rating })
            .eq("manga_id", parsed.data.manga_id)
            .eq("user_id", session.user.id);
          if (updateError) return { error: "Rating belum bisa diperbarui." };
        } else {
          return { error: "Rating belum bisa disimpan." };
        }
      }
    }

    revalidateCommunityPath(String(formData.get("path") ?? ""));
    return { success: "Rating Anda tersimpan.", rating: parsed.data.rating };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Rating belum bisa disimpan.",
    };
  }
}

export async function addCommentAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const session = await requireUserAction();
    const headerStore = await headers();
    const ip = getClientIp(headerStore);
    const limit = checkRateLimit(`comment:${session.user.id}:${ip}`, 8, 5 * 60_000);
    if (!limit.success) {
      return { error: "Terlalu banyak komentar dalam waktu singkat. Tunggu beberapa menit." };
    }

    const chapterId = String(formData.get("chapter_id") ?? "");
    const parsed = commentSchema.safeParse({
      manga_id: formData.get("manga_id"),
      chapter_id: chapterId ? chapterId : null,
      content: formData.get("content"),
    });

    if (!parsed.success) {
      return { error: "Periksa komentar Anda.", fieldErrors: fieldErrors(parsed.error) };
    }

    const supabase = await createServerSupabase();
    const { error } = await supabase.from("comments").insert({
      user_id: session.user.id,
      manga_id: parsed.data.manga_id,
      chapter_id: parsed.data.chapter_id ?? null,
      content: parsed.data.content,
    });

    if (error) return { error: "Komentar belum bisa dikirim." };

    revalidateCommunityPath(String(formData.get("path") ?? ""));
    return { success: "Komentar terkirim." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Komentar belum bisa dikirim.",
    };
  }
}

export async function deleteCommentAction(formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireUserAction();
    const commentId = String(formData.get("comment_id") ?? "");
    if (!isUuid(commentId)) return { error: "Komentar tidak valid." };

    const supabase = await createServerSupabase();
    const { error } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId)
      .eq("user_id", session.user.id);

    if (error) return { error: "Komentar belum bisa dihapus." };

    revalidateCommunityPath(String(formData.get("path") ?? ""));
    return { success: "Komentar dihapus." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Komentar belum bisa dihapus.",
    };
  }
}

export async function reportContentAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const session = await requireUserAction();
    const mangaId = String(formData.get("manga_id") ?? "");
    const commentId = String(formData.get("comment_id") ?? "");
    const parsed = reportSchema.safeParse({
      manga_id: mangaId || undefined,
      comment_id: commentId || undefined,
      reason: formData.get("reason"),
      details: formData.get("details") || undefined,
    });

    if (!parsed.success) {
      return { error: "Periksa laporan Anda.", fieldErrors: fieldErrors(parsed.error) };
    }

    const supabase = await createServerSupabase();
    const { error } = await supabase.from("reports").insert({
      reporter_id: session.user.id,
      manga_id: parsed.data.manga_id ?? null,
      comment_id: parsed.data.comment_id ?? null,
      reason: parsed.data.reason,
      details: parsed.data.details ?? null,
    });

    if (error) {
      if (error.code === "23505") {
        return { success: "Laporan untuk komentar ini sudah pernah dikirim." };
      }
      return { error: "Laporan belum bisa dikirim." };
    }

    return { success: "Laporan diterima dan akan ditinjau admin." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Laporan belum bisa dikirim.",
    };
  }
}
