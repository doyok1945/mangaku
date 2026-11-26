"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { changeUserRoleAction } from "@/actions/admin";
import { SubmitButton } from "@/components/auth/submit-button";
import { Label } from "@/components/ui/label";
import type { UserRole } from "@/types";

export function UserRoleForm({
  userId,
  role,
  disabled,
  label,
}: {
  userId: string;
  role: UserRole;
  disabled: boolean;
  label: string;
}) {
  const [state, formAction] = useActionState(changeUserRoleAction, {});

  useEffect(() => {
    if (state.success) toast.success(state.success);
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="flex items-end gap-2">
      <input type="hidden" name="user_id" value={userId} />
      <div>
        <Label htmlFor={`role-${userId}`} className="sr-only">
          Role {label}
        </Label>
        <select
          id={`role-${userId}`}
          name="role"
          defaultValue={role}
          disabled={disabled}
          className="h-11 rounded-md border border-input bg-background px-2 text-sm disabled:opacity-50"
        >
          <option value="user">Pembaca</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <SubmitButton variant="outline" size="sm" pendingLabel="..." disabled={disabled}>
        Ubah
      </SubmitButton>
    </form>
  );
}
