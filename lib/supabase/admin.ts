import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import { supabaseUrl } from "@/lib/supabase/config";

export function createAdminSupabase() {
  const secret = process.env.SUPABASE_SECRET_KEY;

  if (!secret || secret.startsWith("ISI_")) {
    throw new Error(
      "SUPABASE_SECRET_KEY belum diatur. Kunci ini hanya boleh tersedia di server.",
    );
  }

  return createClient<Database>(supabaseUrl, secret, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
