export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://kxwjxzgmkajpduktnyuk.supabase.co";

export const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

function isPlaceholder(value: string) {
  return !value || value.startsWith("ISI_") || value === "your-publishable-key";
}

export const isSupabaseConfigured = !isPlaceholder(supabasePublishableKey);

export function assertSupabaseConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di .env.local.",
    );
  }
}

export function getSupabaseProjectHost() {
  try {
    return new URL(supabaseUrl).hostname;
  } catch {
    return "kxwjxzgmkajpduktnyuk.supabase.co";
  }
}
