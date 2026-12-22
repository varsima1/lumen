import { cn } from '@lumen/ui/lib/utils';

/** Facts as label and value. Items are `[label, value]`; empty values are left out. */
export function Facts({ items, className }) {
  return (
    <dl className={cn('grid gap-x-6 @sm:grid-cols-[minmax(7rem,2fr)_5fr]', className)}>
      {items
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="pt-2 text-sm text-muted-foreground @sm:border-b @sm:border-border @sm:py-2.5">
              {label}
            </dt>
            <dd className="min-w-0 border-b border-border pt-0.5 pb-2 break-words whitespace-pre-line @sm:py-2.5">
              {value}
            </dd>
          </div>
        ))}
    </dl>
  );
}
