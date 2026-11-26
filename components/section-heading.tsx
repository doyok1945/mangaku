import Link from "next/link";

import { cn } from "@/lib/utils";

export function SectionHeading({
  kicker,
  title,
  description,
  href,
  actionLabel,
  className,
}: {
  kicker?: string;
  title: string;
  description?: string;
  href?: string;
  actionLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl">
        {kicker ? (
          <p className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-px w-7 bg-primary" aria-hidden="true" />
            {kicker}
          </p>
        ) : null}
        <h2 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">{title}</h2>
        {description ? (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {href && actionLabel ? (
        <Link
          href={href}
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary link-underline"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
