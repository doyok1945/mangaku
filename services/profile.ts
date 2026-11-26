import "server-only";

import { createServerSupabase } from "@/lib/supabase/server";

export type ProfileStats = {
  saved: number;
  reading: number;
  completed: number;
  history: number;
};

export async function getProfileStats(userId: string): Promise<ProfileStats> {
  const db = await createServerSupabase();

  const [saved, reading, completed, history] = await Promise.all([
    db.from("bookmarks").select("*", { count: "exact", head: true }).eq("user_id", userId),
    db
      .from("bookmarks")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "reading"),
    db
      .from("bookmarks")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "completed"),
    db
      .from("reading_history")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId),
  ]);

  return {
    saved: saved.count ?? 0,
    reading: reading.count ?? 0,
    completed: completed.count ?? 0,
    history: history.count ?? 0,
  };
}
