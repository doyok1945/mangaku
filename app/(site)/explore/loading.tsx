import { Skeleton } from "@/components/ui/skeleton";

export default function ExploreLoading() {
  return (
    <div className="container-page py-10 sm:py-14" aria-busy="true" aria-label="Memuat katalog">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-4 h-12 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl" />
      <Skeleton className="mt-8 h-40 w-full" />
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index}>
            <Skeleton className="aspect-[2/3] w-full" />
            <Skeleton className="mt-3 h-5 w-4/5" />
            <Skeleton className="mt-2 h-3 w-3/5" />
            <Skeleton className="mt-3 h-3 w-2/5" />
          </div>
        ))}
      </div>
      <p className="sr-only">Memuat katalog dari Supabase.</p>
    </div>
  );
}
