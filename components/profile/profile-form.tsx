"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateProfileAction } from "@/actions/profile";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Profile } from "@/types";

export function ProfileForm({ profile }: { profile: Profile | null }) {
  const [state, formAction] = useActionState(updateProfileAction, {});
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      router.refresh();
    }
    if (state.error) toast.error(state.error);
  }, [state, router]);

  return (
    <form action={formAction} className="space-y-4">
      <FormFeedback error={state.error} success={state.success} />

      <div>
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          defaultValue={profile?.username ?? ""}
          required
          minLength={3}
          maxLength={24}
          pattern="[A-Za-z0-9_]+"
          className="mt-2"
          aria-describedby="profile-username-hint"
          aria-invalid={Boolean(state.fieldErrors?.username)}
        />
        <p id="profile-username-hint" className="mt-1.5 text-xs text-muted-foreground">
          Huruf, angka, atau garis bawah. Username tampil di komentar.
        </p>
        <FieldError messages={state.fieldErrors?.username} />
      </div>

      <div>
        <Label htmlFor="full_name">Nama tampilan</Label>
        <Input
          id="full_name"
          name="full_name"
          defaultValue={profile?.full_name ?? ""}
          maxLength={100}
          className="mt-2"
          aria-invalid={Boolean(state.fieldErrors?.full_name)}
        />
        <FieldError messages={state.fieldErrors?.full_name} />
      </div>

      <SubmitButton pendingLabel="Menyimpan profil...">Simpan profil</SubmitButton>
    </form>
  );
}
