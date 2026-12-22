import { useEffect, useRef, useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useLocation } from 'react-router';
import { DURATION, EASE } from '@lumen/design-tokens/motion';
import { cn } from '@lumen/ui/lib/utils';
import { useMotionReady } from '@lumen/ui/motion/MotionProvider';
import { CatalogPanel } from './CatalogPanel.jsx';
import { NAV_ITEM } from './navItem.js';

/** Catalogue panel of the desktop header, opened by click or keyboard. */
export function CatalogMenu({ label, current }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const ready = useMotionReady();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => !rootRef.current?.contains(event.target) && setOpen(false);
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function onKeyDown(event) {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    setOpen(true);
    // The panel exists after this update.
    requestAnimationFrame(() => rootRef.current?.querySelector('[data-level="root"]')?.focus());
  }

  return (
    <div
      ref={rootRef}
      onBlur={({ relatedTarget, currentTarget }) =>
        relatedTarget && !currentTarget.contains(relatedTarget) && setOpen(false)
      }
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? 'catalog-menu' : undefined}
        data-current={current || undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={onKeyDown}
        className={cn(NAV_ITEM, 'gap-1.5')}
      >
        {label}
        <ChevronDownIcon
          className={cn('size-4 transition-transform duration-200', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            key="panel"
            id="catalog-menu"
            data-menu-panel=""
            initial={ready && { clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{
              clipPath: 'inset(0 0 100% 0)',
              transition: { duration: DURATION.component, ease: EASE.inOut },
            }}
            transition={{ duration: DURATION.page, ease: EASE.out }}
            className="absolute inset-x-0 top-full max-h-[calc(100svh-var(--header-height))] overflow-y-auto border-b border-border bg-background text-foreground"
          >
            <CatalogPanel />
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
