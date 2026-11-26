"use client";

import { createBrowserSupabase } from "@/lib/supabase/client";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/config";

function encodeStoragePath(path: string) {
  return path
    .replace(/^\/+/, "")
    .split("/")
    .map(encodeURIComponent)
    .join("/");
}

export async function uploadToBucket({
  bucket,
  path,
  file,
  contentType = "image/webp",
  upsert = false,
  onProgress,
}: {
  bucket: "manga-covers" | "manga-pages" | "user-avatars";
  path: string;
  file: Blob;
  contentType?: string;
  upsert?: boolean;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  const supabase = createBrowserSupabase();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Sesi admin tidak ditemukan. Masuk ulang.");
  }

  const url = `${supabaseUrl}/storage/v1/object/${bucket}/${encodeStoragePath(path)}`;

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.setRequestHeader("Authorization", `Bearer ${session.access_token}`);
    request.setRequestHeader("apikey", supabasePublishableKey);
    request.setRequestHeader("Content-Type", contentType);
    request.setRequestHeader("x-upsert", upsert ? "true" : "false");

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.(Math.round((event.loaded / event.total) * 100));
    };

    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress?.(100);
        resolve();
        return;
      }

      let message = "Upload gambar gagal.";
      try {
        const payload = JSON.parse(request.responseText) as { message?: string; error?: string };
        message = payload.message ?? payload.error ?? message;
      } catch {
        // Keep the generic message when the response is not JSON.
      }
      reject(new Error(message));
    };

    request.onerror = () => reject(new Error("Koneksi upload terputus."));
    request.onabort = () => reject(new Error("Upload dibatalkan."));
    request.send(file);
  });
}

export async function removeUploadedPaths(
  bucket: "manga-covers" | "manga-pages" | "user-avatars",
  paths: string[],
) {
  if (paths.length === 0) return;
  const supabase = createBrowserSupabase();
  await supabase.storage.from(bucket).remove(paths);
}
