import { Skeleton } from "@/components/ui/skeleton";

export default function MangaDetailLoading() {
  return (
    <div aria-busy="true" aria-label="Memuat detail manga">
      <div className="border-b border-border bg-card/35">
        <div className="container-page py-8 sm:py-12">
          <Skeleton className="h-3 w-52" />
          <div className="mt-6 grid gap-8 md:grid-cols-[13rem_1fr]">
            <Skeleton className="aspect-[2/3] w-full max-w-[15rem]" />
            <div>
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-4 h-14 w-4/5" />
              <Skeleton className="mt-4 h-4 w-64" />
              <Skeleton className="mt-6 h-24 w-full max-w-3xl" />
              <Skeleton className="mt-6 h-20 w-full max-w-2xl" />
            </div>
          </div>
        </div>
      </div>
      <div className="container-page py-10">
        <div className="grid gap-10 lg:grid-cols-[1.45fr_0.7fr]">
          <div>
            <Skeleton className="h-8 w-52" />
            <div className="mt-5 space-y-2">
              {Array.from({ length: 8 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full" />
              ))}
            </div>
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
      <p className="sr-only">Memuat detail manga dari Supabase.</p>
    </div>
  );
}
