import Image from "next/image";

import { cn } from "@/lib/utils";

type MangaCoverProps = {
  src: string | null;
  title: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  imageClassName?: string;
};

export function MangaCover({
  src,
  title,
  className,
  sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 220px",
  priority = false,
  imageClassName,
}: MangaCoverProps) {
  return (
    <div
      className={cn(
        "relative aspect-[2/3] w-full overflow-hidden rounded-md bg-secondary",
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={`Sampul ${title}`}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={src.startsWith("/api/mangadex/image")}
          className={cn("object-cover", imageClassName)}
        />
      ) : (
        <div className="flex h-full flex-col justify-between p-3">
          <span className="h-1 w-6 bg-primary" aria-hidden="true" />
          <span className="font-display text-lg leading-tight text-secondary-foreground">
            {title}
          </span>
          <span className="text-[10px] text-muted-foreground">Sampul belum tersedia</span>
        </div>
      )}
    </div>
  );
}
