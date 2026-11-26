"use client";

import { useActionState } from "react";

import { resetPasswordAction } from "@/actions/auth";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Label } from "@/components/ui/label";

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(resetPasswordAction, {});

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <FormFeedback error={state.error} success={state.success} />

      <div>
        <Label htmlFor="password">Kata sandi baru</Label>
        <div className="mt-2">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            required
            minLength={8}
            maxLength={72}
            aria-describedby="new-password-hint"
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
        </div>
        <p id="new-password-hint" className="mt-1.5 text-xs text-muted-foreground">
          Gunakan minimal 8 karakter, termasuk huruf dan angka.
        </p>
        <FieldError messages={state.fieldErrors?.password} />
      </div>

      <div>
        <Label htmlFor="confirmPassword">Ulangi kata sandi baru</Label>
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

      <SubmitButton className="w-full" pendingLabel="Menyimpan kata sandi...">
        Simpan kata sandi baru
      </SubmitButton>
    </form>
  );
}
