import { CheckCircle, WarningCircle } from "@phosphor-icons/react/dist/ssr";

export function FormFeedback({
  error,
  success,
}: {
  error?: string | null;
  success?: string | null;
}) {
  if (!error && !success) return null;

  if (error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
      >
        <WarningCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-md border border-primary/40 bg-primary/10 px-3 py-2.5 text-sm text-foreground"
    >
      <CheckCircle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <p>{success}</p>
    </div>
  );
}

export function FieldError({ messages }: { messages?: string[] }) {
  if (!messages || messages.length === 0) return null;
  return (
    <p className="mt-1.5 text-xs leading-relaxed text-destructive" id={undefined}>
      {messages.join(" ")}
    </p>
  );
}
