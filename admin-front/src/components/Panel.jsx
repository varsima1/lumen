import { cn } from '@lumen/ui/lib/utils';

/** Titled part of a screen, opened by a strong line instead of a box. */
export function Panel({ title, text, actions, as: Heading = 'h2', className, children }) {
  return (
    <section className={cn('min-w-0 border-t border-foreground/80 pt-4', className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          {title && <Heading className="type-item text-lg">{title}</Heading>}
          {actions}
          {text && <p className="max-w-[70ch] basis-full text-sm text-muted-foreground">{text}</p>}
        </div>
      )}
      {children}
    </section>
  );
}
