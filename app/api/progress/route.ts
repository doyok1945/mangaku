import { NextResponse, type NextRequest } from "next/server";

import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/http";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { progressSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  }

  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Permintaan ditolak." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`progress:${ip}`, 180, 60_000);
  if (!limit.success) {
    return NextResponse.json({ error: "Terlalu banyak pembaruan." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data progres tidak valid." }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Silakan masuk." }, { status: 401 });
  }

  const { error } = await supabase.rpc("record_reading_progress", {
    p_manga_id: parsed.data.manga_id,
    p_chapter_id: parsed.data.chapter_id,
    p_page: parsed.data.page,
    p_percentage: parsed.data.percentage,
  });

  if (error) {
    return NextResponse.json({ error: "Progres belum tersimpan." }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
