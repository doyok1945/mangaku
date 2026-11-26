import { supabaseUrl } from "@/lib/supabase/config";

export function getPublicStorageUrl(bucket: string, path: string) {
  const clean = path.replace(/^\/+/, "");
  const encoded = clean.split("/").map(encodeURIComponent).join("/");
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${encoded}`;
}

export function getMangaPageUrl(path: string) {
  return getPublicStorageUrl("manga-pages", path);
}

export function getMangaCoverUrl(path: string) {
  return getPublicStorageUrl("manga-covers", path);
}
