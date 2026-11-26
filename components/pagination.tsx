import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Pagination({
  currentPage,
  totalPages,
  pathname,
  params,
}: {
  currentPage: number;
  totalPages: number;
  pathname: string;
  params: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;

  const hrefFor = (page: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value && key !== "page") query.set(key, value);
    }
    if (page > 1) query.set("page", String(page));
    const suffix = query.toString();
    return suffix ? `${pathname}?${suffix}` : pathname;
  };

  const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => start + index);

  return (
    <nav aria-label="Navigasi halaman" className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
      <p className="text-sm text-muted-foreground">
        Halaman {currentPage} dari {totalPages}
      </p>
      <div className="flex max-w-full flex-wrap items-center justify-end gap-1">
        <Button asChild variant="outline" size="sm" aria-disabled={currentPage <= 1}>
          <Link
            href={hrefFor(Math.max(1, currentPage - 1))}
            className={cn(currentPage <= 1 && "pointer-events-none opacity-50")}
          >
            Sebelumnya
          </Link>
        </Button>
        {pages.map((page) => (
          <Link
            key={page}
            href={hrefFor(page)}
            aria-current={page === currentPage ? "page" : undefined}
            className={cn(
              "inline-flex size-11 items-center justify-center rounded-md text-sm font-medium",
              page === currentPage
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {page}
          </Link>
        ))}
        <Button asChild variant="outline" size="sm" aria-disabled={currentPage >= totalPages}>
          <Link
            href={hrefFor(Math.min(totalPages, currentPage + 1))}
            className={cn(currentPage >= totalPages && "pointer-events-none opacity-50")}
          >
            Berikutnya
          </Link>
        </Button>
      </div>
    </nav>
  );
}
