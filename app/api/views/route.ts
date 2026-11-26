import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";

import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/http";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicSupabase } from "@/lib/supabase/public";
import { isUuid } from "@/lib/utils";

const COOKIE_NAME = "gn99_viewer";

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  }

  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Permintaan ditolak." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`view:${ip}`, 40, 60_000);
  if (!limit.success) {
    return NextResponse.json({ error: "Terlalu banyak permintaan." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const mangaId =
    body && typeof body === "object" && "manga_id" in body
      ? String((body as { manga_id: unknown }).manga_id)
      : "";

  if (!isUuid(mangaId)) {
    return NextResponse.json({ error: "Manga tidak valid." }, { status: 400 });
  }

  const cookieStore = await cookies();
  const existing = cookieStore.get(COOKIE_NAME)?.value;
  const viewerKey = existing && isUuid(existing) ? existing : crypto.randomUUID();

  if (!existing || !isUuid(existing)) {
    cookieStore.set(COOKIE_NAME, viewerKey, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  const supabase = createPublicSupabase();
  const { data, error } = await supabase.rpc("record_manga_view", {
    p_manga_id: mangaId,
    p_viewer_key: viewerKey,
  });

  if (error) {
    return NextResponse.json({ error: "Kunjungan belum dicatat." }, { status: 400 });
  }

  return NextResponse.json({ views: data ?? 0 });
}
