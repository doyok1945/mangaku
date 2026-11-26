import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import {
  assertSupabaseConfigured,
  supabasePublishableKey,
  supabaseUrl,
} from "@/lib/supabase/config";

let publicClient: ReturnType<typeof createClient<Database>> | null = null;

export function createPublicSupabase() {
  assertSupabaseConfigured();

  if (!publicClient) {
    publicClient = createClient<Database>(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return publicClient;
}
