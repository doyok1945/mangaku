"use client";

import { useActionState, useEffect, useState } from "react";
import { Flag } from "@phosphor-icons/react";
import { toast } from "sonner";

import { reportContentAction } from "@/actions/engagement";
import { FormFeedback } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ReportDialog({
  mangaId,
  commentId,
  label = "Laporkan",
  compact = true,
}: {
  mangaId?: string;
  commentId?: string;
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(reportContentAction, {});

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      // Close only after the server accepts the report.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
    }
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size={compact ? "sm" : "default"}
          className="text-muted-foreground"
        >
          <Flag className="size-4" aria-hidden="true" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Kirim laporan</DialogTitle>
          <DialogDescription>
            Admin akan meninjau laporan ini. Sertakan alasan yang jelas agar peninjauan lebih
            cepat.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4">
          {mangaId ? <input type="hidden" name="manga_id" value={mangaId} /> : null}
          {commentId ? <input type="hidden" name="comment_id" value={commentId} /> : null}
          <FormFeedback error={state.error} success={state.success} />

          <div>
            <Label htmlFor="report-reason">Alasan</Label>
            <select
              id="report-reason"
              name="reason"
              required
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Pilih alasan</option>
              <option value="Spam atau iklan">Spam atau iklan</option>
              <option value="Ujaran kebencian">Ujaran kebencian</option>
              <option value="Konten tidak pantas">Konten tidak pantas</option>
              <option value="Pelanggaran hak cipta">Pelanggaran hak cipta</option>
              <option value="Informasi menyesatkan">Informasi menyesatkan</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <Label htmlFor="report-details">Keterangan tambahan</Label>
            <Textarea
              id="report-details"
              name="details"
              placeholder="Jelaskan bagian yang bermasalah. Jangan sertakan data pribadi."
              maxLength={2000}
              className="mt-2"
            />
          </div>

          <SubmitButton className="w-full" pendingLabel="Mengirim laporan...">
            Kirim laporan
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
