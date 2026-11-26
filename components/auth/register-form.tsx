"use client";

import { useActionState } from "react";
import Link from "next/link";

import { registerAction } from "@/actions/auth";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, {});

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <FormFeedback error={state.error} success={state.success} />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            name="username"
            autoComplete="username"
            placeholder="misalnya: ngawi_reader"
            required
            minLength={3}
            maxLength={24}
            pattern="[A-Za-z0-9_]+"
            className="mt-2"
            aria-describedby="username-hint"
            aria-invalid={Boolean(state.fieldErrors?.username)}
          />
          <p id="username-hint" className="mt-1.5 text-xs text-muted-foreground">
            3 sampai 24 karakter. Huruf, angka, atau garis bawah.
          </p>
          <FieldError messages={state.fieldErrors?.username} />
        </div>

        <div>
          <Label htmlFor="fullName">Nama tampilan</Label>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            placeholder="Nama yang terlihat publik"
            maxLength={100}
            className="mt-2"
            aria-invalid={Boolean(state.fieldErrors?.fullName)}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Boleh dikosongkan. Username tetap dipakai.
          </p>
          <FieldError messages={state.fieldErrors?.fullName} />
        </div>
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nama@email.com"
          required
          maxLength={254}
          className="mt-2"
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
        <FieldError messages={state.fieldErrors?.email} />
      </div>

      <div>
        <Label htmlFor="password">Kata sandi</Label>
        <div className="mt-2">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            required
            minLength={8}
            maxLength={72}
            aria-describedby="password-hint"
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
        </div>
        <p id="password-hint" className="mt-1.5 text-xs text-muted-foreground">
          Gunakan minimal 8 karakter, termasuk huruf dan angka.
        </p>
        <FieldError messages={state.fieldErrors?.password} />
      </div>

      <div>
        <Label htmlFor="confirmPassword">Ulangi kata sandi</Label>
        <div className="mt-2">
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Ketik ulang kata sandi"
            required
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
          />
        </div>
        <FieldError messages={state.fieldErrors?.confirmPassword} />
      </div>

      <div>
        <div className="flex items-start gap-3">
          <input
            id="accept_terms"
            name="accept_terms"
            type="checkbox"
            required
            className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
            aria-invalid={Boolean(state.fieldErrors?.accept_terms)}
          />
          <label htmlFor="accept_terms" className="text-sm leading-relaxed text-muted-foreground">
            Saya menyetujui{" "}
            <Link href="/terms" className="text-primary link-underline">
              ketentuan penggunaan
            </Link>{" "}
            dan{" "}
            <Link href="/privacy" className="text-primary link-underline">
              kebijakan privasi
            </Link>
            .
          </label>
        </div>
        <FieldError messages={state.fieldErrors?.accept_terms} />
      </div>

      <SubmitButton className="w-full" pendingLabel="Membuat akun...">
        Buat akun
      </SubmitButton>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Setelah mendaftar, kami mengirim tautan verifikasi ke email Anda. Akun aktif setelah email
        diverifikasi.
      </p>
    </form>
  );
}
