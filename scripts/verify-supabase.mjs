#!/usr/bin/env node
/**
 * Read-only Supabase readiness check.
 * Run: npm run db:verify
 * It never writes rows or storage objects.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
const secretReady = Boolean(secret && !secret.startsWith("ISI_"));

if (!url || !publishable || publishable.startsWith("ISI_")) {
  console.error("FAIL: NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY wajib diisi.");
  process.exit(1);
}

const results = [];

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `: ${detail}` : ""}`);
}

async function request(
  path,
  { key = publishable, method = "GET", headers = {}, body } = {},
) {
  const response = await fetch(`${url}${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      ...headers,
    },
    ...(body ? { body } : {}),
  });
  const text = await response.text();
  return { status: response.status, text };
}

const tables = [
  "profiles",
  "mangas",
  "genres",
  "manga_genres",
  "chapters",
  "chapter_pages",
  "bookmarks",
  "reading_progress",
  "reading_history",
  "ratings",
  "comments",
  "notifications",
  "reports",
  "manga_views",
];

const tableKey = secretReady ? secret : publishable;
for (const table of tables) {
  const { status, text } = await request(
    `/rest/v1/${table}?select=*&limit=0`,
    { key: tableKey, headers: { Prefer: "count=exact" } },
  );
  record(
    `tabel ${table}`,
    status === 200 || status === 206,
    `HTTP ${status}${status >= 400 ? ` ${text.slice(0, 120)}` : ""}`,
  );
}

const publicManga = await request("/rest/v1/mangas?select=id,title,slug&limit=1");
record("baca katalog publik", publicManga.status === 200, `HTTP ${publicManga.status}`);

const anonymousBookmarks = await request("/rest/v1/bookmarks?select=id&limit=1");
record(
  "RLS menolak bookmark anonim",
  anonymousBookmarks.status === 401 || anonymousBookmarks.status === 403,
  `HTTP ${anonymousBookmarks.status}`,
);

const anonymousAdminRpc = await request("/rest/v1/rpc/admin_dashboard_stats", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{}",
});
record(
  "RPC admin menolak anonim",
  anonymousAdminRpc.status === 401 || anonymousAdminRpc.status === 403,
  `HTTP ${anonymousAdminRpc.status}`,
);

const authSettings = await request("/auth/v1/settings");
record("Auth Supabase merespons", authSettings.status === 200, `HTTP ${authSettings.status}`);

if (!secretReady) {
  record("secret key server tersedia", false, "SUPABASE_SECRET_KEY belum diisi");
} else {
  const buckets = await fetch(`${url}/storage/v1/bucket`, {
    headers: {
      apikey: secret,
      Authorization: `Bearer ${secret}`,
    },
  });
  const bucketText = await buckets.text();
  let bucketIds = [];
  try {
    bucketIds = JSON.parse(bucketText).map((bucket) => bucket.id);
  } catch {
    // Keep the empty list and report the HTTP status.
  }

  record("secret key dapat membaca bucket", buckets.status === 200, `HTTP ${buckets.status}`);
  for (const bucket of ["manga-covers", "manga-pages", "user-avatars"]) {
    record(`bucket ${bucket}`, bucketIds.includes(bucket));
  }

  const users = await fetch(`${url}/auth/v1/admin/users?page=1&per_page=1`, {
    headers: {
      apikey: secret,
      Authorization: `Bearer ${secret}`,
    },
  });
  record("secret key dapat membaca Auth admin", users.status === 200, `HTTP ${users.status}`);
}

const failed = results.filter((result) => !result.ok);
console.log("");
console.log(`${results.length - failed.length}/${results.length} pemeriksaan lulus.`);
if (failed.length > 0) {
  console.error(
    "Periksa langkah konfigurasi Supabase di README.md dan jalankan supabase/verify-schema.sql.",
  );
  process.exit(1);
}
console.log("Koneksi Supabase siap.");
