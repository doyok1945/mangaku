export function AdminPageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="max-w-2xl">
        {kicker ? (
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-px w-6 bg-primary" aria-hidden="true" />
            {kicker}
          </p>
        ) : null}
        <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
