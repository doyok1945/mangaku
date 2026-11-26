"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { sendAccountPasswordResetAction } from "@/actions/profile";
import { FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";

export function AccountPassword({ email }: { email: string }) {
  const [state, formAction] = useActionState(sendAccountPasswordResetAction, {});

  useEffect(() => {
    if (state.success) toast.success(state.success);
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="space-y-3">
      <FormFeedback error={state.error} success={state.success} />
      <p className="text-sm leading-relaxed text-muted-foreground">
        Kami mengirim tautan pengaturan ulang ke <span className="text-foreground">{email}</span>.
        Kata sandi tidak pernah ditampilkan atau disimpan oleh aplikasi.
      </p>
      <SubmitButton variant="outline" pendingLabel="Mengirim tautan...">
        Kirim tautan atur ulang
      </SubmitButton>
    </form>
  );
}
