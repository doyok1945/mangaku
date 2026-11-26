"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageSquare, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";

import { removeAvatarAction, uploadAvatarAction } from "@/actions/profile";
import { FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Label } from "@/components/ui/label";
import { getInitials } from "@/lib/utils";

export function AvatarForm({
  avatarUrl,
  name,
}: {
  avatarUrl: string | null;
  name: string;
}) {
  const [state, formAction] = useActionState(uploadAvatarAction, {});
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      // Clear the local blob after the signed URL has been refreshed.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreview(null);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    }
    if (state.error) toast.error(state.error);
  }, [state, router]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return (
    <div>
      <div className="flex items-center gap-4">
        <Avatar className="size-20">
          {preview || avatarUrl ? (
            <AvatarImage src={preview ?? avatarUrl ?? undefined} alt="" />
          ) : null}
          <AvatarFallback className="text-lg">{getInitials(name)}</AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium">Foto profil</p>
          <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, atau WebP. Maksimal 3 MB.</p>
        </div>
      </div>

      <form action={formAction} className="mt-4 space-y-3">
        <FormFeedback error={state.error} success={state.success} />
        <div>
          <Label htmlFor="avatar">Pilih gambar</Label>
          <input
            ref={inputRef}
            id="avatar"
            name="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) {
                setPreview(null);
                return;
              }
              setPreview(URL.createObjectURL(file));
            }}
            className="mt-2 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-medium file:text-secondary-foreground"
          />
        </div>
        <SubmitButton variant="outline" pendingLabel="Mengunggah foto...">
          <ImageSquare className="size-4" aria-hidden="true" />
          Unggah foto
        </SubmitButton>
      </form>

      {avatarUrl ? (
        <ConfirmAction
          title="Hapus foto profil?"
          description="Foto akan diganti dengan inisial nama Anda."
          confirmLabel="Hapus foto"
          action={removeAvatarAction}
          trigger={
            <Button type="button" variant="ghost" className="mt-2 text-muted-foreground">
              <Trash className="size-4" aria-hidden="true" />
              Hapus foto
            </Button>
          }
        />
      ) : null}
    </div>
  );
}
