import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { Panel } from '@/components/Panel.jsx';

/** A few rows of `{ key, label, note?, value, to? }` with the way to the complete list. */
export function ShortList({ title, items, all, empty }) {
  const { t } = useTranslation();
  return (
    <Panel
      title={title}
      actions={
        all && (
          <Button variant="link" to={all} className="px-0">
            {t('admin.dashboard.all')}
          </Button>
        )
      }
    >
      {!items.length && <p className="text-muted-foreground">{empty ?? t('admin.dashboard.nothing')}</p>}
      <ul>
        {items.map(({ key, label, note, value, to }) => (
          <li
            key={key}
            className="flex min-h-11 items-center justify-between gap-4 border-b border-border py-1.5 last:border-0"
          >
            <span className="min-w-0 break-words">
              {to ? (
                <Link to={to} className="underline-offset-4 hover:underline">
                  {label}
                </Link>
              ) : (
                label
              )}
              {note && <span className="block text-sm text-muted-foreground">{note}</span>}
            </span>
            <span className="type-figure shrink-0">{value}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
