import { describe, expect, it } from "vitest";

import {
  externalMangaIdFromSlug,
  externalMangaSlug,
  isExternalMangaSlug,
  mangadexImageProxyUrl,
  mapMangaDexStatus,
  mapMangaDexType,
  parseMangadexImageUrl,
} from "@/lib/mangadex";

const MANGA_ID = "80574056-3d37-4a6e-be91-13b838669691";

describe("MangaDex identifiers", () => {
  it("builds and parses an external manga slug", () => {
    const slug = externalMangaSlug(MANGA_ID);
    expect(slug).toBe(`md-${MANGA_ID}`);
    expect(isExternalMangaSlug(slug)).toBe(true);
    expect(externalMangaIdFromSlug(slug)).toBe(MANGA_ID);
  });

  it("rejects local and malformed slugs", () => {
    expect(isExternalMangaSlug("one-piece")).toBe(false);
    expect(isExternalMangaSlug("md-not-a-uuid")).toBe(false);
    expect(externalMangaIdFromSlug("one-piece")).toBeNull();
  });
});

describe("MangaDex metadata mapping", () => {
  it("maps statuses and original languages", () => {
    expect(mapMangaDexStatus("completed")).toBe("completed");
    expect(mapMangaDexStatus("hiatus")).toBe("hiatus");
    expect(mapMangaDexStatus("unknown")).toBe("ongoing");
    expect(mapMangaDexType("ja")).toBe("manga");
    expect(mapMangaDexType("ko")).toBe("manhwa");
    expect(mapMangaDexType("zh")).toBe("manhua");
    expect(mapMangaDexType("th")).toBe("comic");
  });
});

describe("MangaDex image proxy", () => {
  it("allows covers and at-home image hosts", () => {
    expect(
      parseMangadexImageUrl(
        `https://uploads.mangadex.org/covers/${MANGA_ID}/cover.jpg.512.jpg`,
      ),
    ).not.toBeNull();
    expect(
      parseMangadexImageUrl(
        "https://cmdxd98sb0x3yprd.mangadex.network/data/hash/page.png",
      ),
    ).not.toBeNull();
    expect(
      parseMangadexImageUrl(
        "https://cmdxd98sb0x3yprd.mangadex.network/data-saver/hash/page.jpg",
      ),
    ).not.toBeNull();
  });

  it("rejects arbitrary hosts, insecure URLs, and unrelated paths", () => {
    expect(parseMangadexImageUrl("http://uploads.mangadex.org/covers/a.jpg")).toBeNull();
    expect(parseMangadexImageUrl("https://example.com/covers/a.jpg")).toBeNull();
    expect(
      parseMangadexImageUrl("https://uploads.mangadex.org.evil.example/covers/a.jpg"),
    ).toBeNull();
    expect(parseMangadexImageUrl("https://uploads.mangadex.org/api/a.jpg")).toBeNull();
  });

  it("creates a same-origin proxy URL", () => {
    const source = `https://uploads.mangadex.org/covers/${MANGA_ID}/cover.jpg.512.jpg`;
    expect(mangadexImageProxyUrl(source)).toBe(
      `/api/mangadex/image?url=${encodeURIComponent(source)}`,
    );
  });
});
