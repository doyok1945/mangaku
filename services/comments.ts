import "server-only";

import type { CommentWithProfile } from "@/types";
import type { Paginated } from "@/types";
import { createPublicSupabase } from "@/lib/supabase/public";

type CommentQuery = {
  mangaId: string;
  chapterId?: string | null;
  page?: number;
  pageSize?: number;
};

export async function getComments({
  mangaId,
  chapterId = null,
  page = 1,
  pageSize = 20,
}: CommentQuery): Promise<Paginated<CommentWithProfile>> {
  const db = createPublicSupabase();
  const safePage = Math.max(page, 1);
  const safeSize = Math.min(Math.max(pageSize, 1), 50);
  const from = (safePage - 1) * safeSize;

  let query = db
    .from("comments")
    .select("*", { count: "exact" })
    .eq("manga_id", mangaId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false });

  query = chapterId ? query.eq("chapter_id", chapterId) : query.is("chapter_id", null);

  const { data, count, error } = await query.range(from, from + safeSize - 1);
  if (error) throw new Error(error.message);

  const comments = data ?? [];
  if (comments.length === 0) {
    return {
      items: [],
      page: safePage,
      pageSize: safeSize,
      total: count ?? 0,
      totalPages: Math.ceil((count ?? 0) / safeSize),
    };
  }

  const profileIds = [...new Set(comments.map((comment) => comment.user_id))];
  const { data: profiles } = await db
    .from("profiles")
    .select("id, username, full_name, avatar_url")
    .in("id", profileIds);

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  return {
    items: comments.map((comment) => ({
      ...comment,
      profile: profileMap.get(comment.user_id) ?? null,
    })),
    page: safePage,
    pageSize: safeSize,
    total: count ?? 0,
    totalPages: Math.ceil((count ?? 0) / safeSize),
  };
}
