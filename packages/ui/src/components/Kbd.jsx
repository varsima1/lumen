import { cn } from '@lumen/ui/lib/utils';

/** Keyboard key, for example `<Kbd>Ctrl K</Kbd>`. */
export const Kbd = ({ className, ...props }) => (
  <kbd
    data-slot="kbd"
    className={cn(
      'inline-flex min-h-6 shrink-0 items-center rounded-sm border border-border bg-muted px-1.5 font-sans text-sm text-muted-foreground',
      className,
    )}
    {...props}
  />
);
