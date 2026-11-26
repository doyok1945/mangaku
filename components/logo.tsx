import Link from "next/link";

import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 36"
      className={cn("h-8 w-7", className)}
      aria-hidden="true"
      fill="none"
    >
      <path d="M6 2.5h21v31H6z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6 2.5v31" stroke="var(--primary)" strokeWidth="3.2" />
      <path d="M12 10h9M12 15h9M12 20h6" stroke="currentColor" strokeWidth="1.6" />
      <path d="M27 2.5v9l-3-2-3 2v-9" fill="var(--primary)" />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-h-11 items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      aria-label="MANGAKU, ke beranda"
    >
      <LogoMark className="transition-transform duration-200 group-hover:-rotate-2" />
      {!compact ? (
        <span className="font-display text-[1.35rem] font-semibold leading-none tracking-[-0.035em]">
          MANGA<span className="text-primary">KU</span>
        </span>
      ) : null}
    </Link>
  );
}
