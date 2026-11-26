import type { Tables } from "@/types/database";

export type Profile = Tables<"profiles">;
export type Manga = Tables<"mangas">;
export type Genre = Tables<"genres">;
export type Chapter = Tables<"chapters">;
export type ChapterPage = Tables<"chapter_pages">;
export type Bookmark = Tables<"bookmarks">;
export type ReadingProgress = Tables<"reading_progress">;
export type ReadingHistory = Tables<"reading_history">;
export type Rating = Tables<"ratings">;
export type Comment = Tables<"comments">;
export type Notification = Tables<"notifications">;
export type Report = Tables<"reports">;
export type MangaType = Manga["type"];
export type MangaStatus = Manga["status"];
export type LibraryStatus = Bookmark["status"];
export type UserRole = Profile["role"];

export type MangaWithMeta = Manga & {
  genres: Array<Pick<Genre, "id" | "name" | "slug">>;
  latestChapter: Chapter | null;
  external?: boolean;
};

export type ContinueReadingItem = {
  manga: Manga;
  chapter: Chapter | null;
  pageNumber: number;
  progressPercentage: number;
  updatedAt: string;
};

export type GenreWithCount = Pick<Genre, "id" | "name" | "slug"> & {
  mangaCount: number;
};

export type SearchResult = Pick<
  Manga,
  "id" | "title" | "slug" | "cover_url" | "type" | "status" | "rating"
> & {
  latestChapter: Pick<Chapter, "chapter_number" | "slug" | "title"> | null;
  source?: "mangadex";
};

export type RecommendationData = {
  items: MangaWithMeta[];
  personalized: boolean;
};

export type HomeData = {
  featured: MangaWithMeta[];
  latest: MangaWithMeta[];
  popular: MangaWithMeta[];
  trending: MangaWithMeta[];
  topRated: MangaWithMeta[];
  latestChapters: Array<{ chapter: Chapter; manga: Manga }>;
  genres: GenreWithCount[];
};

export type MangaDetailData = {
  manga: MangaWithMeta;
  chapters: Chapter[];
  similar: MangaWithMeta[];
  bookmark: Bookmark | null;
  progress: ReadingProgress | null;
  userRating: Rating | null;
};

export type ReaderData = {
  manga: Manga;
  chapter: Chapter;
  pages: ChapterPage[];
  previousChapter: Chapter | null;
  nextChapter: Chapter | null;
  initialPage: number;
  progressPercentage: number;
  isAuthenticated: boolean;
  external?: boolean;
  attribution?: string | null;
};

export type LibraryItem = {
  manga: Manga;
  status: LibraryStatus;
  latestChapter: Chapter | null;
  progress: ReadingProgress | null;
  chapter: Chapter | null;
};

export type HistoryItem = {
  manga: Manga;
  chapter: Chapter | null;
  lastReadAt: string;
  pageNumber: number;
  progressPercentage: number;
};

export type CommentWithProfile = Comment & {
  profile: Pick<Profile, "id" | "username" | "full_name" | "avatar_url"> | null;
};

export type NotificationItem = Notification & {
  manga: Pick<Manga, "id" | "title" | "slug"> | null;
  chapter: Pick<Chapter, "chapter_number" | "slug"> | null;
};

export type AdminStats = {
  totalMangas: number;
  totalChapters: number;
  totalUsers: number;
  totalReaders: number;
  totalComments: number;
  openReports: number;
};

export type AdminMangaRow = Manga & {
  chapterCount: number;
};

export type AdminMangaDetail = {
  manga: Manga;
  genreIds: string[];
  chapterCount: number;
};

export type AdminChapterRow = Chapter & {
  manga: Pick<Manga, "id" | "title" | "slug"> | null;
  pageCount: number;
};

export type AdminChapterEdit = {
  chapter: Chapter;
  manga: Pick<Manga, "id" | "title" | "slug">;
  pages: ChapterPage[];
};

export type AdminRatingRow = Rating & {
  profile: Pick<Profile, "username" | "full_name"> | null;
  manga: Pick<Manga, "title" | "slug"> | null;
};

export type AdminCommentRow = Comment & {
  profile: Pick<Profile, "username" | "full_name"> | null;
  mangaTitle: string;
};

export type AdminUserRow = Profile & {
  email: string | null;
  lastSignInAt: string | null;
};

export type AdminReportRow = Report & {
  reporter: Pick<Profile, "username" | "full_name"> | null;
  manga: Pick<Manga, "title" | "slug"> | null;
  commentContent: string | null;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type ActionResult = {
  success?: string;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export type ChapterCreateResult = ActionResult & {
  chapterId?: string;
};

export type BookmarkState = ActionResult & {
  bookmarked?: boolean;
};

export type RatingState = ActionResult & {
  rating?: number;
};
