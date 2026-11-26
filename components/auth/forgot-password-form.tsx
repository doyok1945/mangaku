"use client";

import { useActionState } from "react";

import { forgotPasswordAction } from "@/actions/auth";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(forgotPasswordAction, {});

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <FormFeedback error={state.error} success={state.success} />

      <div>
        <Label htmlFor="email">Email akun</Label>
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

      <SubmitButton className="w-full" pendingLabel="Mengirim tautan...">
        Kirim tautan pengaturan ulang
      </SubmitButton>
    </form>
  );
}
