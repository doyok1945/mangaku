"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionResult } from "@/types";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/http";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  fieldErrors,
} from "@/lib/validation";
import { safeNextPath } from "@/lib/utils";

async function actionContext() {
  const headerStore = await headers();
  const ip = getClientIp(headerStore);
  const forwardedHost = headerStore.get("x-forwarded-host");
  const host = forwardedHost ?? headerStore.get("host");
  const protocol = headerStore.get("x-forwarded-proto") ?? "http";
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ?? (host ? `${protocol}://${host}` : "http://localhost:3000");

  return { ip, origin };
}

function requireConfigured(): ActionResult | null {
  if (!isSupabaseConfigured) {
    return {
      error:
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di .env.local.",
    };
  }
  return null;
}

export async function loginAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const configurationError = requireConfigured();
  if (configurationError) return configurationError;

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error), error: "Periksa kembali data Anda." };
  }

  const { ip } = await actionContext();
  const limit = checkRateLimit(`login:${ip}`, 12, 60_000);
  if (!limit.success) {
    return { error: "Terlalu banyak percobaan masuk. Tunggu satu menit lalu coba lagi." };
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return { error: "Email belum diverifikasi. Buka tautan verifikasi di kotak masuk Anda." };
    }
    return { error: "Email atau kata sandi salah." };
  }

  revalidatePath("/", "layout");
  redirect(safeNextPath(parsed.data.next, "/"));
}

export async function registerAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const configurationError = requireConfigured();
  if (configurationError) return configurationError;

  if (formData.get("accept_terms") !== "on") {
    return {
      error: "Setujui ketentuan penggunaan dan kebijakan privasi untuk melanjutkan.",
      fieldErrors: {
        accept_terms: ["Persetujuan ini diperlukan sebelum akun dibuat."],
      },
    };
  }

  const parsed = registerSchema.safeParse({
    username: formData.get("username"),
    fullName: formData.get("fullName") ?? undefined,
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error), error: "Periksa kembali data Anda." };
  }

  const { ip, origin } = await actionContext();
  const limit = checkRateLimit(`register:${ip}`, 5, 10 * 60_000);
  if (!limit.success) {
    return { error: "Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti." };
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        username: parsed.data.username,
        full_name: parsed.data.fullName ?? "",
      },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/verify-email?verified=1")}`,
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (error.code === "email_address_invalid") {
      return {
        error: "Alamat email ditolak. Gunakan domain email yang valid dan aktif.",
        fieldErrors: { email: ["Gunakan alamat email yang valid."] },
      };
    }
    if (error.code === "over_email_send_rate_limit") {
      return {
        error:
          "Batas pengiriman email Supabase tercapai. Tunggu beberapa saat atau gunakan SMTP kustom.",
      };
    }
    if (message.includes("already") || message.includes("registered")) {
      return { error: "Email ini sudah terdaftar. Masuk atau gunakan lupa kata sandi." };
    }
    return { error: "Pendaftaran belum berhasil. Periksa data dan coba lagi." };
  }

  if (data.user && data.user.identities?.length === 0) {
    return { error: "Email ini sudah terdaftar. Masuk atau gunakan lupa kata sandi." };
  }

  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }

  redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function logoutAction() {
  if (isSupabaseConfigured) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function forgotPasswordAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const configurationError = requireConfigured();
  if (configurationError) return configurationError;

  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error), error: "Periksa alamat email Anda." };
  }

  const { ip, origin } = await actionContext();
  const limit = checkRateLimit(`forgot:${ip}`, 5, 10 * 60_000);
  if (!limit.success) {
    return { error: "Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi." };
  }

  const supabase = await createServerSupabase();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
  });

  return {
    success:
      "Jika email terdaftar, tautan pengaturan ulang sudah dikirim. Periksa kotak masuk dan folder spam.",
  };
}

export async function resendVerificationAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const configurationError = requireConfigured();
  if (configurationError) return configurationError;

  const parsed = resendVerificationSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error), error: "Periksa alamat email Anda." };
  }

  const { ip, origin } = await actionContext();
  const limit = checkRateLimit(`resend:${ip}`, 3, 10 * 60_000);
  if (!limit.success) {
    return { error: "Tunggu beberapa menit sebelum meminta tautan baru lagi." };
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/verify-email?verified=1")}`,
    },
  });

  if (error) {
    if (error.code === "over_email_send_rate_limit") {
      return {
        error:
          "Batas pengiriman email tercapai. Tunggu beberapa saat atau konfigurasikan SMTP kustom.",
      };
    }
    return { error: "Tautan verifikasi belum bisa dikirim. Coba lagi beberapa saat lagi." };
  }

  return { success: "Tautan verifikasi baru sudah dikirim. Periksa kotak masuk Anda." };
}

export async function resetPasswordAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const configurationError = requireConfigured();
  if (configurationError) return configurationError;

  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error), error: "Periksa kembali kata sandi." };
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Sesi pengaturan ulang sudah berakhir. Minta tautan baru dari halaman lupa kata sandi.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { error: "Kata sandi belum bisa diperbarui. Minta tautan baru lalu coba lagi." };
  }

  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login?message=password-updated");
}
