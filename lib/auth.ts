import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import type { Profile } from "@/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export type SessionContext = {
  user: User;
  profile: Profile | null;
};

export const getCurrentUser = cache(async (): Promise<SessionContext | null> => {
  if (!isSupabaseConfigured) return null;

  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    return { user, profile };
  } catch {
    return null;
  }
});

export async function requireUser(nextPath = "/") {
  const session = await getCurrentUser();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return session;
}

export async function requireAdmin() {
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=%2Fadmin");
  }
  if (session.profile?.role !== "admin") {
    redirect("/");
  }
  return session;
}

export async function requireAdminAction() {
  const session = await getCurrentUser();
  if (!session) {
    throw new Error("Silakan masuk terlebih dahulu.");
  }
  if (session.profile?.role !== "admin") {
    throw new Error("Akses admin diperlukan.");
  }
  return session;
}

export async function requireUserAction() {
  const session = await getCurrentUser();
  if (!session) {
    throw new Error("Silakan masuk terlebih dahulu.");
  }
  return session;
}

export const getAvatarUrl = cache(async (avatarPath: string | null) => {
  if (!avatarPath) return null;
  if (avatarPath.startsWith("https://")) return avatarPath;

  try {
    const admin = createAdminSupabase();
    const { data } = await admin.storage.from("user-avatars").createSignedUrl(avatarPath, 3600);
    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
});

export function displayName(profile: Pick<Profile, "username" | "full_name"> | null) {
  return profile?.full_name?.trim() || profile?.username || "Pembaca";
}
