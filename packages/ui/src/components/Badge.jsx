import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';

const TONES = {
  neutral: 'bg-secondary text-secondary-foreground',
  accent: 'bg-brand text-white',
  ok: 'bg-success/12 text-success',
  warn: 'bg-warning/12 text-warning',
  bad: 'bg-danger/10 text-danger',
};
const DOTS = {
  neutral: 'bg-muted-foreground',
  accent: 'bg-brand-ink',
  ok: 'bg-success',
  warn: 'bg-warning',
  bad: 'bg-danger',
};

/** Small label on a surface. At most one per object; for states prefer `StatusBadge`. */
export const Badge = ({ tone = 'neutral', className, children }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-sm leading-snug font-medium',
      TONES[tone],
      className,
    )}
  >
    {children}
  </span>
);

/** State as a coloured dot and a word, without a box. */
export const StatusBadge = ({ tone = 'neutral', className, children }) => (
  <span className={cn('inline-flex items-baseline gap-2 leading-snug', className)}>
    <span className={cn('size-2 shrink-0 -translate-y-px rounded-full', DOTS[tone])} aria-hidden />
    {children}
  </span>
);

/** Marks development records, so nobody mistakes them for real products or verifications. */
export function SampleBadge({ className }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        'inline-flex items-center border-l-2 border-warning pl-1.5 text-sm leading-tight text-warning',
        className,
      )}
    >
      {t('common.sample')}
    </span>
  );
}
