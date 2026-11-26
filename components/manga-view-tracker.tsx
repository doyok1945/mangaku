"use client";

import { useEffect, useRef } from "react";

export function MangaViewTracker({ mangaId }: { mangaId: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;

    void fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ manga_id: mangaId }),
      keepalive: true,
    }).catch(() => {
      // A failed view write must not block the page.
    });
  }, [mangaId]);

  return null;
}
