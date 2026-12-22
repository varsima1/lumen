import { cva } from 'class-variance-authority';
import { cn } from 'cn';
import { LoaderCircleIcon } from 'lucide-react';
import { Slot } from 'radix-ui';

import { useLumenUi } from '@lumen/ui/contexts/LumenUi';

const buttonVariants = cva(
  "group/button relative inline-flex max-w-full shrink-0 items-center justify-center rounded-md border border-transparent text-center leading-tight font-semibold transition-[background-color,border-color,color,opacity,translate] duration-150 select-none active:not-aria-[haspopup]:not-aria-disabled:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.125em]",
  {
    variants: {
      variant: {
        default: 'bg-brand text-white hover:bg-[color-mix(in_oklch,var(--brand),black_14%)]',
        dark: 'bg-foreground text-background hover:bg-[color-mix(in_oklch,var(--foreground),var(--background)_18%)]',
        outline:
          'border-input bg-transparent text-foreground hover:border-foreground hover:bg-muted aria-expanded:border-foreground aria-expanded:bg-muted',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_9%)]',
        ghost: 'text-foreground hover:bg-muted aria-expanded:bg-muted',
        onDark: 'border-white/45 text-white hover:border-white hover:bg-white/10 aria-expanded:bg-white/10',
        destructive:
          'border-destructive/50 bg-destructive/8 text-destructive hover:border-destructive hover:bg-destructive/14',
        link: 'text-foreground underline decoration-brand-ink decoration-2 underline-offset-[0.35em] hover:text-brand-ink',
      },
      size: {
        default: 'min-h-11 gap-2 px-5 py-2',
        sm: 'min-h-9 gap-1.5 px-3 py-1.5 text-sm',
        lg: 'min-h-13 gap-2.5 px-7 py-3 text-[1.0625rem]',
        icon: "size-11 p-0 [&_svg:not([class*='size-'])]:size-5",
        'icon-sm': "size-9 p-0 [&_svg:not([class*='size-'])]:size-4.5",
      },
    },
    compoundVariants: [{ variant: 'link', className: 'px-0' }],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

const EXTERNAL = /^([a-z][a-z+.-]*:|\/\/|#)/i;
const WEB = /^(https?:)?\/\//i;

/** `to` renders a router link (external addresses become anchors), `href` a plain anchor. */
function useButtonElement({ asChild, to, href }) {
  const { linkComponent } = useLumenUi();
  if (asChild) return [Slot.Root, {}];
  if (to && !EXTERNAL.test(to)) return [linkComponent, { to }];
  if (to || href)
    return ['a', { href: to ?? href, rel: WEB.test(to ?? href) ? 'noopener noreferrer' : undefined }];
  return ['button', { type: 'button' }];
}

/**
 * While `busy`, the label keeps its place and focus stays on the button, but clicks do nothing.
 */
function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  busy = false,
  to,
  href,
  onClick,
  children,
  ...props
}) {
  const [Comp, elementProps] = useButtonElement({ asChild, to, href });
  const handleClick = (event) => {
    if (busy) event.preventDefault();
    else onClick?.(event);
  };

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={busy || onClick ? handleClick : undefined}
      {...elementProps}
      {...props}
    >
      {busy && !asChild ? (
        <>
          <span className="inline-flex items-center gap-[inherit] opacity-0">{children}</span>
          <LoaderCircleIcon className="absolute size-5 animate-spin" aria-hidden />
        </>
      ) : (
        children
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
