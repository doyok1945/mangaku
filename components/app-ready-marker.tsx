"use client";

import { useEffect } from "react";

/**
 * Native Android shell waits for this marker before removing its loading screen.
 * It is deliberately invisible and does not affect layout.
 */
export function AppReadyMarker() {
  useEffect(() => {
    document.documentElement.dataset.mangakuReady = "true";
  }, []);

  return null;
}
