interface Props {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

/** Hata ya da uyarı satırı; isteğe bağlı "Tekrar dene" düğmesiyle. */
export function Notice({ message, onRetry, retryLabel = "Tekrar dene" }: Props) {
  return (
    <div role="alert" className="flex items-start gap-3 border-l-4 border-flag bg-surface px-3.5 py-3 text-[0.95rem]">
      <p className="flex-1 text-pretty">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="shrink-0 font-semibold text-plate underline underline-offset-4 dark:text-taxi">
          {retryLabel}
        </button>
      )}
    </div>
  );
}
