"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import sharp from "sharp";

import type { ActionResult } from "@/types";
import { requireUserAction } from "@/lib/auth";
import { getClientIp } from "@/lib/http";
import { checkRateLimit } from "@/lib/rate-limit";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { fieldErrors, profileSchema } from "@/lib/validation";

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function updateProfileAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const session = await requireUserAction();
    const parsed = profileSchema.safeParse({
      username: formData.get("username"),
      full_name: formData.get("full_name") || undefined,
    });

    if (!parsed.success) {
      return { error: "Periksa kembali profil Anda.", fieldErrors: fieldErrors(parsed.error) };
    }

    const supabase = await createServerSupabase();
    const { error } = await supabase
      .from("profiles")
      .update({
        username: parsed.data.username,
        full_name: parsed.data.full_name ?? null,
      })
      .eq("id", session.user.id);

    if (error) {
      if (error.code === "23505") {
        return {
          error: "Username itu sudah dipakai.",
          fieldErrors: { username: ["Pilih username lain."] },
        };
      }
      return { error: "Profil belum bisa diperbarui." };
    }

    revalidatePath("/profile");
    revalidatePath("/", "layout");
    return { success: "Profil diperbarui." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Profil belum bisa diperbarui.",
    };
  }
}

export async function uploadAvatarAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const session = await requireUserAction();
    const file = formData.get("avatar");

    if (!(file instanceof File) || file.size === 0) {
      return { error: "Pilih gambar terlebih dahulu." };
    }
    if (!allowedImageTypes.has(file.type)) {
      return { error: "Gunakan gambar JPG, PNG, atau WebP." };
    }
    if (file.size > 3 * 1024 * 1024) {
      return { error: "Ukuran gambar maksimal 3 MB." };
    }

    const input = Buffer.from(await file.arrayBuffer());
    const output = await sharp(input, { failOn: "error" })
      .rotate()
      .resize(512, 512, { fit: "cover", position: "attention" })
      .webp({ quality: 82 })
      .toBuffer();

    const admin = createAdminSupabase();
    const path = `${session.user.id}/avatar.webp`;
    const { error: uploadError } = await admin.storage
      .from("user-avatars")
      .upload(path, output, { contentType: "image/webp", upsert: true });

    if (uploadError) {
      return { error: "Foto profil belum bisa diunggah." };
    }

    const supabase = await createServerSupabase();
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: path })
      .eq("id", session.user.id);

    if (updateError) {
      return { error: "Foto terunggah, tetapi profil belum bisa diperbarui." };
    }

    revalidatePath("/profile");
    revalidatePath("/", "layout");
    return { success: "Foto profil diperbarui." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Foto profil belum bisa diperbarui.",
    };
  }
}

export async function removeAvatarAction(_formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireUserAction();
    const admin = createAdminSupabase();
    await admin.storage.from("user-avatars").remove([`${session.user.id}/avatar.webp`]);

    const supabase = await createServerSupabase();
    const { error } = await supabase
      .from("profiles")
      .update({ avatar_url: null })
      .eq("id", session.user.id);

    if (error) return { error: "Foto profil belum bisa dihapus." };

    revalidatePath("/profile");
    revalidatePath("/", "layout");
    return { success: "Foto profil dihapus." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Foto profil belum bisa dihapus.",
    };
  }
}

export async function sendAccountPasswordResetAction(
  _previous: ActionResult,
): Promise<ActionResult> {
  try {
    const session = await requireUserAction();
    const headerStore = await headers();
    const ip = getClientIp(headerStore);
    const limit = checkRateLimit(`account-reset:${session.user.id}:${ip}`, 3, 10 * 60_000);
    if (!limit.success) {
      return { error: "Tunggu beberapa menit sebelum meminta tautan baru lagi." };
    }

    if (!session.user.email) {
      return { error: "Akun ini tidak memiliki alamat email." };
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ??
      `${headerStore.get("x-forwarded-proto") ?? "http"}://${headerStore.get("host") ?? "localhost:3000"}`;

    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.resetPasswordForEmail(session.user.email, {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
    });

    if (error) return { error: "Tautan pengaturan ulang belum bisa dikirim." };

    return {
      success: "Tautan pengaturan ulang kata sandi sudah dikirim ke email akun Anda.",
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Tautan belum bisa dikirim.",
    };
  }
}
