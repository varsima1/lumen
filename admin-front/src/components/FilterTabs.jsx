import { cn } from '@lumen/ui/lib/utils';

/** Views of one list as underlined buttons. Options are `{ value, label, count? }`. */
export function FilterTabs({ label, options, value, onChange, className }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex gap-6 overflow-x-auto border-b border-border', className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'min-h-11 shrink-0 border-b-2 font-medium -outline-offset-2 transition-colors',
              active
                ? 'border-brand-ink text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
            {option.count > 0 && <span className="type-figure ml-1.5 text-sm">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
