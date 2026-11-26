"use client";

import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/types/database";
import {
  assertSupabaseConfigured,
  supabasePublishableKey,
  supabaseUrl,
} from "@/lib/supabase/config";

let browserClient: ReturnType<typeof createBrowserClient<Database>> | null = null;

export function createBrowserSupabase() {
  assertSupabaseConfigured();

  if (!browserClient) {
    browserClient = createBrowserClient<Database>(supabaseUrl, supabasePublishableKey);
  }

  return browserClient;
}
