import { cn } from '@lumen/ui/lib/utils';

/**
 * Says what is missing and what to do next. `children` are the actions. Aligned to the start, like the
 * content it replaces.
 */
export function EmptyState({ icon: IconComponent, title, text, as: Heading = 'h2', className, children }) {
  return (
    <div
      className={cn('grid justify-items-start gap-3 border-t border-foreground/80 py-8 sm:py-12', className)}
    >
      {IconComponent && (
        <IconComponent className="mb-1 size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden />
      )}
      <Heading className="text-xl leading-tight font-semibold sm:text-2xl">{title}</Heading>
      {text && <p className="max-w-[60ch] text-muted-foreground">{text}</p>}
      {children && <div className="mt-3 flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}
