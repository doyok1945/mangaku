export function getClientIp(headers: Pick<Headers, "get">) {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return headers.get("x-real-ip") ?? "unknown";
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expectedHost =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    new URL(request.url).host;

  if (!origin) {
    // Modern browsers do not always send Origin on same-origin fetch POSTs.
    // Sec-Fetch-Site is browser controlled and cannot be set by page script.
    if (request.headers.get("sec-fetch-site") === "same-origin") return true;

    const referer = request.headers.get("referer");
    if (!referer) return false;

    try {
      return new URL(referer).host === expectedHost;
    } catch {
      return false;
    }
  }

  try {
    return new URL(origin).host === expectedHost;
  } catch {
    return false;
  }
}
