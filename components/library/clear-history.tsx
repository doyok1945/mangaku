"use client";

import { Trash } from "@phosphor-icons/react";

import { clearHistoryAction } from "@/actions/library";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Button } from "@/components/ui/button";

export function ClearHistory() {
  return (
    <ConfirmAction
      title="Hapus seluruh riwayat baca?"
      description="Daftar riwayat akan dikosongkan. Progres per judul dan perpustakaan tidak terhapus, sehingga Anda masih dapat melanjutkan dari halaman terakhir."
      confirmLabel="Hapus riwayat"
      action={clearHistoryAction}
      trigger={
        <Button variant="outline" size="sm">
          <Trash className="size-4" aria-hidden="true" />
          Hapus riwayat
        </Button>
      }
    />
  );
}
