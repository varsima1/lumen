import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { formatDate, formatNumber } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { fillDays } from './days.js';

function DaysTable({ days, id }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const filled = days.filter(({ count }) => count).reverse();
  return (
    <details className="text-sm">
      <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4">
        {t('admin.analytics.table')}
      </summary>
      <div className="max-h-64 overflow-y-auto" tabIndex={0} role="region" aria-labelledby={id}>
        <table className="w-full text-left" aria-labelledby={id}>
          <tbody>
            {filled.map(({ day, count }) => (
              <tr key={day} className="border-b border-border">
                <th scope="row" className="py-1.5 font-normal">
                  {formatDate(day, lang)}
                </th>
                <td className="type-figure text-right">{formatNumber(count, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filled.length && <p className="text-muted-foreground">{t('admin.analytics.empty')}</p>}
      </div>
    </details>
  );
}

/** One measure per day on a zero baseline. The line above the columns names the day under the pointer. */
export function DailyChart({ title, points, from }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const id = useId();
  const [active, setActive] = useState(null);
  const days = fillDays(points, from);
  const total = days.reduce((sum, { count }) => sum + count, 0);
  const max = Math.max(...days.map(({ count }) => count));
  const shown = days[active];
  return (
    <figure className="min-w-0 border-t border-border pt-3">
      <figcaption id={id} className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{title}</span>
        <span className="type-figure text-2xl font-semibold">{formatNumber(total, lang)}</span>
      </figcaption>
      <p className="type-figure h-6 text-sm font-normal text-muted-foreground" aria-hidden>
        {shown
          ? `${formatDate(shown.day, lang)}: ${formatNumber(shown.count, lang)}`
          : max > 0 && t('admin.analytics.max', { count: max })}
      </p>
      <div
        aria-hidden
        onPointerLeave={() => setActive(null)}
        className="mt-1 flex h-28 items-end border-b border-input"
      >
        {days.map(({ day, count }, index) => (
          <div
            key={day}
            onPointerEnter={() => setActive(index)}
            className={cn(
              'flex h-full min-w-0 flex-1 items-end justify-center px-px',
              active === index && 'bg-muted',
            )}
          >
            <div
              className="w-full max-w-4 rounded-t-[4px] bg-chart-1"
              style={{ height: max ? `${(count / max) * 100}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-sm text-muted-foreground" aria-hidden>
        <span>{formatDate(from, lang)}</span>
        <span>{formatDate(days.at(-1).day, lang)}</span>
      </div>
      <DaysTable days={days} id={id} />
    </figure>
  );
}
