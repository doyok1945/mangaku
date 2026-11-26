import { Skeleton } from "@/components/ui/skeleton";

export default function ReaderLoading() {
  return (
    <div className="reader-shell min-h-dvh" aria-busy="true" aria-label="Memuat chapter">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-3">
        <Skeleton className="size-10 bg-white/10" />
        <div className="flex-1">
          <Skeleton className="h-4 w-40 bg-white/10" />
          <Skeleton className="mt-2 h-3 w-24 bg-white/10" />
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-2xl space-y-1 px-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[70dvh] w-full bg-white/5" />
        ))}
      </div>
      <p className="sr-only">Memuat gambar chapter dari Supabase Storage.</p>
    </div>
  );
}
