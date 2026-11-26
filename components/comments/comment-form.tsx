"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

import { addCommentAction } from "@/actions/engagement";
import { FieldError, FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CommentForm({
  mangaId,
  chapterId,
  path,
  isAuthenticated,
  loginHref,
}: {
  mangaId: string;
  chapterId?: string | null;
  path: string;
  isAuthenticated: boolean;
  loginHref: string;
}) {
  const [state, formAction] = useActionState(addCommentAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      toast.success(state.success);
      router.refresh();
    }
    if (state.error) toast.error(state.error);
  }, [state, router]);

  if (!isAuthenticated) {
    return (
      <div className="rounded-md border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          Masuk untuk ikut berdiskusi. Komentar akan tampil dengan username Anda.
        </p>
        <Button asChild variant="outline" className="mt-3">
          <Link href={loginHref}>Masuk untuk berkomentar</Link>
        </Button>
      </div>
    );
  }

  return (
    <form ref={formRef} action={formAction} className="rounded-md border border-border bg-card p-4">
      <input type="hidden" name="manga_id" value={mangaId} />
      {chapterId ? <input type="hidden" name="chapter_id" value={chapterId} /> : null}
      <input type="hidden" name="path" value={path} />
      <FormFeedback error={state.error} success={state.success} />
      <div className={state.error ? "mt-4" : ""}>
        <Label htmlFor="comment-content">Tulis komentar</Label>
        <Textarea
          id="comment-content"
          name="content"
          placeholder="Bagikan pendapat tanpa memuat spoiler besar."
          required
          maxLength={2000}
          className="mt-2 min-h-24 bg-background"
          aria-invalid={Boolean(state.fieldErrors?.content)}
        />
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <FieldError messages={state.fieldErrors?.content} />
          <p className="ml-auto text-xs text-muted-foreground">Maksimal 2000 karakter</p>
        </div>
      </div>
      <SubmitButton variant="outline" className="mt-3" pendingLabel="Mengirim...">
        Kirim komentar
      </SubmitButton>
    </form>
  );
}
