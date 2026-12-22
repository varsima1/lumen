import { cn } from '@lumen/ui/lib/utils';

/** Technical data as a ruled definition list. `rows` are `[label, text]`. */
export function FactList({ rows, dense = false, className }) {
  if (!rows.length) return null;
  return (
    <dl className={cn('divide-y divide-border border-y border-border', className)}>
      {rows.map(([label, value]) => (
        <div
          key={label}
          className={cn(
            'grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-5',
            dense ? 'py-2 text-sm' : 'py-3',
          )}
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
