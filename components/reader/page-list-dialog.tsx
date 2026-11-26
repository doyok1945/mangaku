"use client";

import type { ChapterPage } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function PageListDialog({
  open,
  onOpenChange,
  pages,
  currentPage,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: ChapterPage[];
  currentPage: number;
  onSelect: (page: number) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Daftar halaman</DialogTitle>
          <DialogDescription>
            Pilih halaman untuk langsung membukanya. Total {pages.length} halaman.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
          {pages.map((page) => (
            <button
              key={page.id}
              type="button"
              onClick={() => {
                onSelect(page.page_number);
                onOpenChange(false);
              }}
              aria-current={page.page_number === currentPage ? "page" : undefined}
              className={cn(
                "flex h-11 items-center justify-center rounded-sm border text-sm font-medium",
                page.page_number === currentPage
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background hover:bg-secondary",
              )}
            >
              {page.page_number}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
