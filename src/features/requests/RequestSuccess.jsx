import { useEffect, useRef } from 'react';
import { CheckIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';

/**
 * Confirmation with the reference number. It takes the focus, because it replaces the form that had it.
 * `children` are details or next steps.
 */
export function RequestSuccess({ number, title, text, className, children }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  useEffect(() => {
    ref.current.focus({ preventScroll: true });
    if (ref.current.getBoundingClientRect().top < 0) ref.current.scrollIntoView({ block: 'center' });
  }, []);
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={title ?? t('request.sentTitle')}
      className={cn('outline-none', className)}
    >
      <CheckIcon className="size-9 text-success" strokeWidth={2} aria-hidden />
      <h2 className="type-title mt-4">{title ?? t('request.sentTitle')}</h2>
      <p className="mt-3 max-w-[52ch] text-lg text-muted-foreground">{text}</p>
      <p className="mt-7 border-y border-border py-4">
        <span className="block text-sm text-muted-foreground">{t('request.number')}</span>
        <strong className="type-figure text-2xl">{number}</strong>
      </p>
      {children && <div className="mt-6">{children}</div>}
    </section>
  );
}
