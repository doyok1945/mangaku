import { NextResponse, type NextRequest } from "next/server";

import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/http";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { searchExternalMangas } from "@/services/mangadex";
import { searchMangas } from "@/services/mangas";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 },
    );
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`search:${ip}`, 90, 60_000);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Terlalu banyak pencarian. Coba lagi sebentar." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) },
      },
    );
  }

  const query = request.nextUrl.searchParams.get("q") ?? "";

  const [localResult, externalResult] = await Promise.allSettled([
    searchMangas(query),
    searchExternalMangas(query),
  ]);

  if (localResult.status === "rejected" && externalResult.status === "rejected") {
    return NextResponse.json(
      { error: "Pencarian sedang tidak tersedia." },
      { status: 500 },
    );
  }

  const local = localResult.status === "fulfilled" ? localResult.value : [];
  const external = externalResult.status === "fulfilled" ? externalResult.value : [];
  const seen = new Set(local.map((item) => item.slug));
  const results = [
    ...local,
    ...external.filter((item) => !seen.has(item.slug)),
  ].slice(0, 10);

  return NextResponse.json(
    { results },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    },
  );
}
