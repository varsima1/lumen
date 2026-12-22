/** Shown when settings or texts cannot be loaded, so it cannot depend on either. */
export function Unavailable({ onRetry }) {
  return (
    <div role="alert" className="grid min-h-dvh content-center justify-items-start gap-4 p-6 sm:p-16">
      <h1 className="text-3xl font-semibold">პანელი დროებით მიუწვდომელია</h1>
      <p lang="en" className="text-muted-foreground">
        The admin panel is temporarily unavailable.
      </p>
      <p lang="ru" className="text-muted-foreground">
        Панель временно недоступна.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-md bg-foreground px-6 font-semibold text-background"
      >
        თავიდან ცდა / Retry / Повторить
      </button>
    </div>
  );
}
