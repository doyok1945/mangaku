import "server-only";

import type { NotificationItem } from "@/types";
import { createPublicSupabase } from "@/lib/supabase/public";
import { createServerSupabase } from "@/lib/supabase/server";

export async function getUnreadNotificationCount(userId: string) {
  const db = await createServerSupabase();
  const { count, error } = await db
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (error) return 0;
  return count ?? 0;
}

export async function getNotifications(userId: string): Promise<NotificationItem[]> {
  const db = await createServerSupabase();
  const { data, error } = await db
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  if (!data || data.length === 0) return [];

  const mangaIds = [...new Set(data.map((item) => item.manga_id).filter(Boolean))] as string[];
  const chapterIds = [
    ...new Set(data.map((item) => item.chapter_id).filter(Boolean)),
  ] as string[];
  const publicDb = createPublicSupabase();

  const [mangaResult, chapterResult] = await Promise.all([
    mangaIds.length > 0
      ? publicDb.from("mangas").select("id, title, slug").in("id", mangaIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string; slug: string }> }),
    chapterIds.length > 0
      ? publicDb.from("chapters").select("id, chapter_number, slug").in("id", chapterIds)
      : Promise.resolve({
          data: [] as Array<{ id: string; chapter_number: number; slug: string }>,
        }),
  ]);

  const mangaMap = new Map((mangaResult.data ?? []).map((manga) => [manga.id, manga]));
  const chapterMap = new Map((chapterResult.data ?? []).map((chapter) => [chapter.id, chapter]));

  return data.map((notification) => ({
    ...notification,
    manga: notification.manga_id ? mangaMap.get(notification.manga_id) ?? null : null,
    chapter: notification.chapter_id ? chapterMap.get(notification.chapter_id) ?? null : null,
  }));
}
