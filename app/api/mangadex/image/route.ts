import { NextResponse, type NextRequest } from "next/server";

import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/http";
import {
  MANGADEX_USER_AGENT,
  parseMangadexImageUrl,
} from "@/lib/mangadex";

export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 30_000_000;

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return NextResponse.json({ error: "URL gambar tidak diberikan." }, { status: 400 });
  }

  const imageUrl = parseMangadexImageUrl(rawUrl);
  if (!imageUrl) {
    return NextResponse.json({ error: "URL gambar tidak diizinkan." }, { status: 400 });
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`mangadex-image:${ip}`, 600, 60_000);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan gambar." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) },
      },
    );
  }

  try {
    const response = await fetch(imageUrl, {
      headers: {
        Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
        "User-Agent": MANGADEX_USER_AGENT,
      },
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok || !response.body) {
      return NextResponse.json(
        { error: "Gambar MangaDex tidak tersedia." },
        { status: 502 },
      );
    }

    const finalUrl = parseMangadexImageUrl(response.url);
    if (!finalUrl) {
      return NextResponse.json(
        { error: "Gambar dialihkan ke alamat yang tidak diizinkan." },
        { status: 502 },
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return NextResponse.json(
        { error: "Respons bukan gambar." },
        { status: 502 },
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar terlalu besar." },
        { status: 413 },
      );
    }

    const headers = new Headers({
      "Content-Type": contentType,
      "Content-Length": String(buffer.byteLength),
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    });

    return new NextResponse(buffer, { status: 200, headers });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil gambar MangaDex." },
      { status: 502 },
    );
  }
}
