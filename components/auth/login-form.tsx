"use client";

import { useActionState } from "react";
import Link from "next/link";

import { loginAction } from "@/actions/auth";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ next, linkError }: { next: string; linkError: string | null }) {
  const [state, formAction] = useActionState(loginAction, {});

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <input type="hidden" name="next" value={next} />
      <FormFeedback error={state.error ?? linkError} success={state.success} />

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
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Kata sandi</Label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-primary link-underline"
          >
            Lupa kata sandi?
          </Link>
        </div>
        <div className="mt-2">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Kata sandi akun"
            required
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
        </div>
        <FieldError messages={state.fieldErrors?.password} />
      </div>

      <SubmitButton className="w-full" pendingLabel="Memeriksa akun...">
        Masuk
      </SubmitButton>
    </form>
  );
}
