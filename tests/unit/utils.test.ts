import { describe, expect, it, vi } from "vitest";

import {
  chapterPath,
  chapterStorageSlug,
  formatChapterNumber,
  safeNextPath,
  sanitizeSearchTerm,
  slugify,
} from "../../lib/utils";
import { checkRateLimit } from "../../lib/rate-limit";
import { createContentSecurityPolicy } from "../../lib/security";
import { isSameOrigin } from "../../lib/http";

describe("slugify", () => {
  it("creates URL-safe slugs", () => {
    expect(slugify("Baca Komik: Petualangan 99!")).toBe("baca-komik-petualangan-99");
  });

  it("strips diacritics and trims separators", () => {
    expect(slugify("  Café déjà vu  ")).toBe("cafe-deja-vu");
  });
});

describe("chapter paths", () => {
  it("uses a dot for decimal routes", () => {
    expect(chapterPath("solo-leveling", 12.5)).toBe("/read/solo-leveling/12.5");
  });

  it("does not use locale commas or thousands separators in routes", () => {
    const path = chapterPath("manga", 1000);
    expect(path).toBe("/read/manga/1000");
    expect(path).not.toContain(",");
    expect(path).not.toContain(".");
  });

  it("builds stable storage folders from chapter numbers", () => {
    expect(chapterStorageSlug(1)).toBe("chapter-001");
    expect(chapterStorageSlug(1.5)).toBe("chapter-1-5");
    expect(chapterStorageSlug(12)).toBe("chapter-012");
  });

  it("keeps Indonesian number formatting for display only", () => {
    expect(formatChapterNumber(1.5)).toBe("1,5");
  });
});

describe("safeNextPath", () => {
  it("accepts local paths", () => {
    expect(safeNextPath("/library")).toBe("/library");
  });

  it("rejects protocol-relative and external paths", () => {
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("\\\\evil")).toBe("/");
  });
});

describe("sanitizeSearchTerm", () => {
  it("removes PostgREST filter syntax", () => {
    expect(sanitizeSearchTerm("solo,leveling%()")).toBe("solo leveling");
  });

  it("limits length", () => {
    expect(sanitizeSearchTerm("a".repeat(200))).toHaveLength(100);
  });
});

describe("rate limit", () => {
  it("blocks after the configured limit", () => {
    const key = `unit-${crypto.randomUUID()}`;
    expect(checkRateLimit(key, 2, 60_000).success).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).success).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).success).toBe(false);
  });
});

describe("same-origin checks", () => {
  const request = (headers: Record<string, string>) =>
    new Request("http://127.0.0.1:3100/api/progress", {
      method: "POST",
      headers,
    });

  it("accepts a same-origin referer when Origin is omitted", () => {
    expect(isSameOrigin(request({ referer: "http://127.0.0.1:3100/read/a/1" }))).toBe(true);
  });

  it("accepts browser same-origin fetch metadata", () => {
    expect(isSameOrigin(request({ "sec-fetch-site": "same-origin" }))).toBe(true);
  });

  it("rejects a cross-origin referer", () => {
    expect(isSameOrigin(request({ referer: "https://evil.example/page" }))).toBe(false);
  });

  it("rejects a cross-origin origin header", () => {
    expect(isSameOrigin(request({ origin: "https://evil.example" }))).toBe(false);
  });
});

describe("content security policy", () => {
  it("contains a nonce and disallows framing", () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      const policy = createContentSecurityPolicy("abc123", true);
      expect(policy).toContain("'nonce-abc123'");
      expect(policy).toContain("frame-ancestors 'none'");
      expect(policy).toContain("object-src 'none'");
      expect(policy).toContain("upgrade-insecure-requests");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("does not upgrade requests on local HTTP", () => {
    expect(createContentSecurityPolicy("abc123", false)).not.toContain(
      "upgrade-insecure-requests",
    );
  });
});
