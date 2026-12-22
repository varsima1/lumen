import { cn } from '@lumen/ui/lib/utils';
import { Button } from './button.jsx';

/** Drawn by CSS: the number is already part of the accessible name. */
const COUNT_BUBBLE =
  'data-count:after:absolute data-count:after:top-1 data-count:after:right-0.5 data-count:after:grid data-count:after:h-4.5 data-count:after:min-w-4.5 data-count:after:place-items-center data-count:after:rounded-full data-count:after:bg-brand data-count:after:px-1 data-count:after:text-xs data-count:after:leading-none data-count:after:text-white data-count:after:content-[attr(data-count)]';

/**
 * Square button with only an icon. `label` is its accessible name and tooltip, `count` adds a bubble,
 * `pressed` makes it a toggle.
 */
export function IconButton({
  label,
  count,
  pressed,
  variant = 'ghost',
  size = 'icon',
  className,
  children,
  ...props
}) {
  return (
    <Button
      variant={variant}
      size={size}
      aria-label={count ? `${label} (${count})` : label}
      aria-pressed={pressed}
      title={label}
      data-count={count > 99 ? '99+' : count || undefined}
      className={cn(COUNT_BUBBLE, pressed && '[&_svg]:fill-current [&_svg]:text-brand-ink', className)}
      {...props}
    >
      {children}
    </Button>
  );
}
