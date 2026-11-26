"use client";

import Link from "next/link";
import { ArrowsLeftRight, Columns, Rows, Sun } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { ReaderSettings } from "@/components/reader/types";

export function ReaderSettingsDialog({
  open,
  onOpenChange,
  settings,
  onChange,
  isWide,
  isAuthenticated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: ReaderSettings;
  onChange: (next: ReaderSettings) => void;
  isWide: boolean;
  isAuthenticated: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pengaturan baca</DialogTitle>
          <DialogDescription>
            Pilihan disimpan di perangkat ini. Progres bacaan tetap disimpan ke akun.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <fieldset>
            <legend className="text-sm font-medium">Mode baca</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={settings.mode === "vertical"}
                onClick={() => onChange({ ...settings, mode: "vertical" })}
                className={cn(
                  "flex min-h-16 items-center gap-2 rounded-md border px-3 text-left text-sm",
                  settings.mode === "vertical"
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border hover:bg-secondary",
                )}
              >
                <Rows className="size-5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block font-medium">Webtoon</span>
                  <span className="block text-xs text-muted-foreground">Gulir vertikal</span>
                </span>
              </button>
              <button
                type="button"
                aria-pressed={settings.mode === "paged"}
                onClick={() => onChange({ ...settings, mode: "paged" })}
                className={cn(
                  "flex min-h-16 items-center gap-2 rounded-md border px-3 text-left text-sm",
                  settings.mode === "paged"
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border hover:bg-secondary",
                )}
              >
                <Columns className="size-5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block font-medium">Halaman</span>
                  <span className="block text-xs text-muted-foreground">Satu per satu</span>
                </span>
              </button>
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium">Arah baca</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={settings.direction === "ltr"}
                onClick={() => onChange({ ...settings, direction: "ltr" })}
                className={cn(
                  "min-h-11 rounded-md border px-3 text-sm",
                  settings.direction === "ltr"
                    ? "border-primary bg-primary/10"
                    : "border-border hover:bg-secondary",
                )}
              >
                Kiri ke kanan
              </button>
              <button
                type="button"
                aria-pressed={settings.direction === "rtl"}
                onClick={() => onChange({ ...settings, direction: "rtl" })}
                className={cn(
                  "min-h-11 rounded-md border px-3 text-sm",
                  settings.direction === "rtl"
                    ? "border-primary bg-primary/10"
                    : "border-border hover:bg-secondary",
                )}
              >
                Kanan ke kiri
              </button>
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-4 rounded-md border border-border p-3">
            <div>
              <Label htmlFor="double-page">Dua halaman</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                {isWide ? "Aktif saat mode halaman." : "Tersedia pada layar lebar."}
              </p>
            </div>
            <Switch
              id="double-page"
              checked={settings.doublePage}
              disabled={!isWide}
              onCheckedChange={(checked) => onChange({ ...settings, doublePage: checked })}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="reader-width">Lebar gambar</Label>
              <span className="text-xs text-muted-foreground">{settings.width}px</span>
            </div>
            <Slider
              id="reader-width"
              className="mt-3"
              min={420}
              max={1100}
              step={20}
              value={[settings.width]}
              onValueChange={([value]) => onChange({ ...settings, width: value })}
              aria-label="Lebar gambar"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Berlaku pada mode webtoon. Di layar kecil gambar tetap mengikuti lebar layar.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="reader-brightness" className="flex items-center gap-2">
                <Sun className="size-4" aria-hidden="true" />
                Kecerahan
              </Label>
              <span className="text-xs text-muted-foreground">{settings.brightness}%</span>
            </div>
            <Slider
              id="reader-brightness"
              className="mt-3"
              min={40}
              max={100}
              step={5}
              value={[settings.brightness]}
              onValueChange={([value]) => onChange({ ...settings, brightness: value })}
              aria-label="Kecerahan gambar"
            />
          </div>

          <div className="rounded-md bg-secondary p-3 text-xs leading-relaxed text-secondary-foreground">
            <p className="flex items-center gap-2 font-medium">
              <ArrowsLeftRight className="size-4" aria-hidden="true" />
              Navigasi papan tombol
            </p>
            <p className="mt-1 text-muted-foreground">
              Panah kiri dan kanan untuk berpindah halaman, spasi untuk halaman berikutnya, F untuk
              layar penuh, dan Escape untuk keluar.
            </p>
          </div>

          {!isAuthenticated ? (
            <p className="text-sm text-muted-foreground">
              <Link href="/login" className="font-medium text-primary link-underline">
                Masuk
              </Link>{" "}
              agar halaman terakhir tersimpan ke akun.
            </p>
          ) : null}

          <Button type="button" variant="outline" className="w-full" onClick={() => onOpenChange(false)}>
            Tutup pengaturan
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
