import type { NextRequest } from "next/server";

import { GET as callback } from "@/app/auth/callback/route";

export async function GET(request: NextRequest) {
  return callback(request);
}
