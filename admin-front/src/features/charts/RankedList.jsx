import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatNumber } from '@lumen/shared-utils/format';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';

/** Ordered magnitudes, e.g. the most viewed products. Items are `{ label, count, to? }`. */
export function RankedList({ title, items }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const max = Math.max(...items.map(({ count }) => count), 1);
  return (
    <Panel title={title}>
      {!items.length && <p className="text-muted-foreground">{t('admin.analytics.empty')}</p>}
      <ol className="space-y-3">
        {items.map(({ label, count, to }, index) => (
          <li key={`${label}${index}`}>
            <div className="flex justify-between gap-4">
              {to ? (
                <Link to={to} className="min-w-0 underline-offset-4 hover:underline">
                  {label}
                </Link>
              ) : (
                <span className="min-w-0 break-words">{label}</span>
              )}
              <span className="type-figure">{formatNumber(count, lang)}</span>
            </div>
            <div aria-hidden className="mt-1 h-1.5">
              <div className="h-full rounded-r-[4px] bg-chart-1" style={{ width: `${(count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
