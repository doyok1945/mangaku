import { getSupabaseProjectHost } from "@/lib/supabase/config";

export function createContentSecurityPolicy(nonce: string, isHttps = false) {
  const host = getSupabaseProjectHost();
  const isDev = process.env.NODE_ENV !== "production";

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://${host}`,
    `media-src 'self' blob: https://${host}`,
    "font-src 'self' data:",
    `connect-src 'self' https://${host} wss://${host}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
    ...(!isDev && isHttps ? ["upgrade-insecure-requests"] : []),
  ];

  return directives.join("; ");
}
