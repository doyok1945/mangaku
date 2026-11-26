import "server-only";

import type {
  AdminChapterEdit,
  AdminChapterRow,
  AdminCommentRow,
  AdminMangaDetail,
  AdminMangaRow,
  AdminRatingRow,
  AdminReportRow,
  AdminStats,
  AdminUserRow,
  Genre,
  Manga,
} from "@/types";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export async function getAdminStats(): Promise<AdminStats> {
  const admin = await createServerSupabase();
  const { data, error } = await admin.rpc("admin_dashboard_stats");
  if (error) throw new Error(error.message);

  const stats = (data ?? {}) as Record<string, unknown>;
  return {
    totalMangas: Number(stats.totalMangas ?? 0),
    totalChapters: Number(stats.totalChapters ?? 0),
    totalUsers: Number(stats.totalUsers ?? 0),
    totalReaders: Number(stats.totalReaders ?? 0),
    totalComments: Number(stats.totalComments ?? 0),
    openReports: Number(stats.openReports ?? 0),
  };
}

export async function getAdminMangas(): Promise<AdminMangaRow[]> {
  const admin = createAdminSupabase();
  const [{ data: mangas, error }, { data: chapters, error: chapterError }] = await Promise.all([
    admin.from("mangas").select("*").order("updated_at", { ascending: false }),
    admin.from("chapters").select("manga_id"),
  ]);

  if (error) throw new Error(error.message);
  if (chapterError) throw new Error(chapterError.message);

  const counts = new Map<string, number>();
  for (const chapter of chapters ?? []) {
    counts.set(chapter.manga_id, (counts.get(chapter.manga_id) ?? 0) + 1);
  }

  return (mangas ?? []).map((manga) => ({
    ...manga,
    chapterCount: counts.get(manga.id) ?? 0,
  }));
}

export async function getAdminManga(id: string): Promise<AdminMangaDetail | null> {
  const admin = createAdminSupabase();
  const [{ data: manga, error }, { data: links }, { count }] = await Promise.all([
    admin.from("mangas").select("*").eq("id", id).maybeSingle(),
    admin.from("manga_genres").select("genre_id").eq("manga_id", id),
    admin.from("chapters").select("*", { count: "exact", head: true }).eq("manga_id", id),
  ]);

  if (error) throw new Error(error.message);
  if (!manga) return null;

  return {
    manga,
    genreIds: (links ?? []).map((link) => link.genre_id),
    chapterCount: count ?? 0,
  };
}

export async function getAdminGenres(): Promise<Array<Genre & { mangaCount: number }>> {
  const admin = createAdminSupabase();
  const [{ data: genres, error }, { data: links, error: linkError }] = await Promise.all([
    admin.from("genres").select("*").order("name"),
    admin.from("manga_genres").select("genre_id"),
  ]);

  if (error) throw new Error(error.message);
  if (linkError) throw new Error(linkError.message);

  const counts = new Map<string, number>();
  for (const link of links ?? []) {
    counts.set(link.genre_id, (counts.get(link.genre_id) ?? 0) + 1);
  }

  return (genres ?? []).map((genre) => ({
    ...genre,
    mangaCount: counts.get(genre.id) ?? 0,
  }));
}

export async function getAdminChapters(mangaId?: string): Promise<AdminChapterRow[]> {
  const admin = createAdminSupabase();
  let query = admin
    .from("chapters")
    .select("*")
    .order("published_at", { ascending: false })
    .limit(100);

  if (mangaId) query = query.eq("manga_id", mangaId);

  const { data: chapters, error } = await query;
  if (error) throw new Error(error.message);
  if (!chapters || chapters.length === 0) return [];

  const mangaIds = [...new Set(chapters.map((chapter) => chapter.manga_id))];
  const chapterIds = chapters.map((chapter) => chapter.id);

  const [{ data: mangas }, { data: pages }] = await Promise.all([
    admin.from("mangas").select("id, title, slug").in("id", mangaIds),
    admin.from("chapter_pages").select("chapter_id").in("chapter_id", chapterIds),
  ]);

  const mangaMap = new Map((mangas ?? []).map((manga) => [manga.id, manga]));
  const pageCounts = new Map<string, number>();
  for (const page of pages ?? []) {
    pageCounts.set(page.chapter_id, (pageCounts.get(page.chapter_id) ?? 0) + 1);
  }

  return chapters.map((chapter) => ({
    ...chapter,
    manga: mangaMap.get(chapter.manga_id) ?? null,
    pageCount: pageCounts.get(chapter.id) ?? 0,
  }));
}

export async function getAdminChapter(id: string): Promise<AdminChapterEdit | null> {
  const admin = createAdminSupabase();
  const { data: chapter, error } = await admin
    .from("chapters")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!chapter) return null;

  const [{ data: manga, error: mangaError }, { data: pages, error: pagesError }] =
    await Promise.all([
      admin.from("mangas").select("id, title, slug").eq("id", chapter.manga_id).maybeSingle(),
      admin
        .from("chapter_pages")
        .select("*")
        .eq("chapter_id", chapter.id)
        .order("page_number", { ascending: true }),
    ]);

  if (mangaError) throw new Error(mangaError.message);
  if (pagesError) throw new Error(pagesError.message);
  if (!manga) return null;

  return { chapter, manga, pages: pages ?? [] };
}

export async function getAdminComments(): Promise<AdminCommentRow[]> {
  const admin = createAdminSupabase();
  const { data: comments, error } = await admin
    .from("comments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  if (!comments || comments.length === 0) return [];

  const userIds = [...new Set(comments.map((comment) => comment.user_id))];
  const mangaIds = [...new Set(comments.map((comment) => comment.manga_id))];

  const [{ data: profiles }, { data: mangas }] = await Promise.all([
    admin.from("profiles").select("id, username, full_name").in("id", userIds),
    admin.from("mangas").select("id, title").in("id", mangaIds),
  ]);

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const mangaMap = new Map((mangas ?? []).map((manga) => [manga.id, manga]));

  return comments.map((comment) => ({
    ...comment,
    profile: profileMap.get(comment.user_id) ?? null,
    mangaTitle: mangaMap.get(comment.manga_id)?.title ?? "Manga tidak ditemukan",
  }));
}

export async function getAdminUsers(page = 1): Promise<{ users: AdminUserRow[]; total: number }> {
  const admin = createAdminSupabase();
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 50 });
  if (error) throw new Error(error.message);

  const users = data.users ?? [];
  const userIds = users.map((user) => user.id);
  const { data: profiles } = await admin
    .from("profiles")
    .select("*")
    .in("id", userIds);

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  return {
    users: users.map((user) => {
      const profile = profileMap.get(user.id);
      return {
        id: user.id,
        username: profile?.username ?? "pembaca",
        full_name: profile?.full_name ?? null,
        avatar_url: profile?.avatar_url ?? null,
        role: profile?.role ?? "user",
        created_at: profile?.created_at ?? user.created_at,
        updated_at: profile?.updated_at ?? user.updated_at ?? user.created_at,
        email: user.email ?? null,
        lastSignInAt: user.last_sign_in_at ?? null,
      };
    }),
    total: data.total ?? users.length,
  };
}

export async function getAdminReports(): Promise<AdminReportRow[]> {
  const admin = createAdminSupabase();
  const { data: reports, error } = await admin
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  if (!reports || reports.length === 0) return [];

  const reporterIds = [...new Set(reports.map((report) => report.reporter_id))];
  const mangaIds = [...new Set(reports.map((report) => report.manga_id).filter(Boolean))] as string[];
  const commentIds = [
    ...new Set(reports.map((report) => report.comment_id).filter(Boolean)),
  ] as string[];

  const [{ data: profiles }, { data: mangas }, { data: comments }] = await Promise.all([
    admin.from("profiles").select("id, username, full_name").in("id", reporterIds),
    mangaIds.length > 0
      ? admin.from("mangas").select("id, title, slug").in("id", mangaIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string; slug: string }> }),
    commentIds.length > 0
      ? admin.from("comments").select("id, content").in("id", commentIds)
      : Promise.resolve({ data: [] as Array<{ id: string; content: string }> }),
  ]);

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const mangaMap = new Map((mangas ?? []).map((manga) => [manga.id, manga]));
  const commentMap = new Map((comments ?? []).map((comment) => [comment.id, comment]));

  return reports.map((report) => ({
    ...report,
    reporter: profileMap.get(report.reporter_id) ?? null,
    manga: report.manga_id ? mangaMap.get(report.manga_id) ?? null : null,
    commentContent: report.comment_id ? commentMap.get(report.comment_id)?.content ?? null : null,
  }));
}

export async function getAdminRatings(): Promise<AdminRatingRow[]> {
  const admin = createAdminSupabase();
  const { data: ratings, error } = await admin
    .from("ratings")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  if (!ratings || ratings.length === 0) return [];

  const userIds = [...new Set(ratings.map((rating) => rating.user_id))];
  const mangaIds = [...new Set(ratings.map((rating) => rating.manga_id))];

  const [{ data: profiles }, { data: mangas }] = await Promise.all([
    admin.from("profiles").select("id, username, full_name").in("id", userIds),
    admin.from("mangas").select("id, title, slug").in("id", mangaIds),
  ]);

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const mangaMap = new Map((mangas ?? []).map((manga) => [manga.id, manga]));

  return ratings.map((rating) => ({
    ...rating,
    profile: profileMap.get(rating.user_id) ?? null,
    manga: rating.manga_id ? mangaMap.get(rating.manga_id) ?? null : null,
  }));
}

export async function getAdminMangaOptions(): Promise<
  Array<Pick<Manga, "id" | "title" | "slug">>
> {
  const admin = createAdminSupabase();
  const { data, error } = await admin.from("mangas").select("id, title, slug").order("title");
  if (error) throw new Error(error.message);
  return data ?? [];
}
