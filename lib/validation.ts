import { z } from "zod";

const username = z
  .string()
  .trim()
  .min(3, "Username minimal 3 karakter.")
  .max(24, "Username maksimal 24 karakter.")
  .regex(/^[A-Za-z0-9_]+$/, "Gunakan huruf, angka, atau garis bawah.");

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email wajib diisi.")
  .email("Format email belum benar.")
  .max(254, "Email terlalu panjang.");

const password = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(72, "Kata sandi maksimal 72 karakter.")
  .regex(/[a-zA-Z]/, "Kata sandi harus mengandung huruf.")
  .regex(/[0-9]/, "Kata sandi harus mengandung angka.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Kata sandi wajib diisi."),
  next: z.string().optional(),
});

export const registerSchema = z
  .object({
    username,
    fullName: z.string().trim().max(100, "Nama maksimal 100 karakter.").optional(),
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak sama.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z
  .object({
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak sama.",
    path: ["confirmPassword"],
  });

export const resendVerificationSchema = z.object({
  email,
});

export const profileSchema = z.object({
  username,
  full_name: z.string().trim().max(100, "Nama maksimal 100 karakter.").optional(),
});

export const mangaSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi.").max(200),
  alternative_title: z.string().trim().max(200).optional(),
  slug: z
    .string()
    .trim()
    .min(1, "Slug wajib diisi.")
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung."),
  synopsis: z.string().trim().max(5000, "Sinopsis maksimal 5000 karakter.").optional(),
  cover_url: z.string().trim().url("Cover belum diunggah.").max(1000),
  author: z.string().trim().max(100).optional(),
  artist: z.string().trim().max(100).optional(),
  type: z.enum(["manga", "manhwa", "manhua", "comic"]),
  status: z.enum(["ongoing", "completed", "hiatus", "cancelled"]),
  release_year: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    z
      .number()
      .int("Tahun rilis harus bilangan bulat.")
      .min(1900, "Tahun rilis tidak valid.")
      .max(2100, "Tahun rilis tidak valid.")
      .optional(),
  ),
  is_featured: z.coerce.boolean().default(false),
  genre_ids: z.array(z.string().uuid()).min(1, "Pilih minimal satu genre."),
});

export const genreSchema = z.object({
  name: z.string().trim().min(1, "Nama genre wajib diisi.").max(60),
  slug: z
    .string()
    .trim()
    .min(1, "Slug wajib diisi.")
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug tidak valid."),
});

export const chapterSchema = z.object({
  manga_id: z.string().uuid("Pilih manga."),
  chapter_number: z.coerce
    .number()
    .min(0, "Nomor chapter tidak valid.")
    .max(999999, "Nomor chapter terlalu besar."),
  title: z.string().trim().max(200).optional(),
});

export const ratingSchema = z.object({
  manga_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
});

export const commentSchema = z.object({
  manga_id: z.string().uuid(),
  chapter_id: z.string().uuid().nullable().optional(),
  content: z
    .string()
    .trim()
    .min(1, "Tulis komentar terlebih dahulu.")
    .max(2000, "Komentar maksimal 2000 karakter."),
});

export const reportSchema = z.object({
  manga_id: z.string().uuid().optional(),
  comment_id: z.string().uuid().optional(),
  reason: z.string().trim().min(3, "Alasan minimal 3 karakter.").max(500),
  details: z.string().trim().max(2000).optional(),
});

export const progressSchema = z.object({
  manga_id: z.string().uuid(),
  chapter_id: z.string().uuid(),
  page: z.coerce.number().int().min(1).max(10000),
  percentage: z.coerce.number().min(0).max(100),
});

export const pageMetadataSchema = z.object({
  image_path: z.string().min(1).max(1000),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type MangaInput = z.infer<typeof mangaSchema>;
export type ChapterInput = z.infer<typeof chapterSchema>;

export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "form";
    errors[key] = [...(errors[key] ?? []), issue.message];
  }
  return errors;
}
