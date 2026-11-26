"use client";

import { useActionState } from "react";

import { resendVerificationAction } from "@/actions/auth";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ResendVerificationForm({ defaultEmail }: { defaultEmail: string }) {
  const [state, formAction] = useActionState(resendVerificationAction, {});

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <FormFeedback error={state.error} success={state.success} />

      <div>
        <Label htmlFor="resend-email">Email akun</Label>
        <Input
          id="resend-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={defaultEmail}
          placeholder="nama@email.com"
          required
          maxLength={254}
          className="mt-2"
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
        <FieldError messages={state.fieldErrors?.email} />
      </div>

      <SubmitButton variant="outline" className="w-full" pendingLabel="Mengirim ulang...">
        Kirim ulang tautan verifikasi
      </SubmitButton>
    </form>
  );
}
