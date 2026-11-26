import type { MangaStatus, MangaType } from "@/types";

export const MANGADEX_API = "https://api.mangadex.org";
export const MANGADEX_WEB = "https://mangadex.org";
export const EXTERNAL_SLUG_PREFIX = "md-";
export const MANGADEX_USER_AGENT =
  process.env.MANGADEX_USER_AGENT?.trim() ||
  `MANGAKU/1.0 (+${process.env.NEXT_PUBLIC_SITE_URL ?? "https://mangaku-iota.vercel.app"})`;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isExternalMangaSlug(value: string) {
  if (!value.startsWith(EXTERNAL_SLUG_PREFIX)) return false;
  return UUID_PATTERN.test(value.slice(EXTERNAL_SLUG_PREFIX.length));
}

export function externalMangaSlug(mangaId: string) {
  return `${EXTERNAL_SLUG_PREFIX}${mangaId}`;
}

export function externalMangaIdFromSlug(slug: string) {
  if (!isExternalMangaSlug(slug)) return null;
  return slug.slice(EXTERNAL_SLUG_PREFIX.length);
}

export function mapMangaDexStatus(value: string): MangaStatus {
  switch (value) {
    case "completed":
    case "hiatus":
    case "cancelled":
      return value;
    default:
      return "ongoing";
  }
}

export function mapMangaDexType(originalLanguage: string): MangaType {
  switch (originalLanguage) {
    case "ko":
      return "manhwa";
    case "zh":
    case "zh-hk":
      return "manhua";
    case "ja":
      return "manga";
    default:
      return "comic";
  }
}

export function mangadexImageProxyUrl(value: string) {
  return `/api/mangadex/image?url=${encodeURIComponent(value)}`;
}

export function parseMangadexImageUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:") return null;
  if (url.username || url.password || url.port) return null;

  const host = url.hostname.toLowerCase();
  const allowedHost =
    host === "mangadex.org" ||
    host.endsWith(".mangadex.org") ||
    host === "mangadex.network" ||
    host.endsWith(".mangadex.network");

  if (!allowedHost) return null;

  const allowedPath =
    url.pathname.startsWith("/data/") ||
    url.pathname.startsWith("/data-saver/") ||
    url.pathname.startsWith("/covers/");

  return allowedPath ? url : null;
}

export function mangaDexTitle(title: Record<string, string> | undefined) {
  if (!title) return "Tanpa judul";
  return title.id || title.en || title.ja || Object.values(title)[0] || "Tanpa judul";
}

export function mangaDexDescription(description: Record<string, string> | undefined) {
  if (!description) return null;
  return description.id || description.en || Object.values(description)[0] || null;
}
