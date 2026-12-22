import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatNumber } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { useCan } from '@/features/useAdmin.js';

const WORK = [
  ['newInquiries', '/inquiries?show=new', 'inquiries:read'],
  ['pendingBookings', '/bookings?status=pending', 'bookings:read'],
  ['drafts', '/products?status=draft', 'catalog:read'],
  ['missingTranslations', '/translations?view=content', 'translations:read'],
];

/** Work waiting for somebody, as one line of links. A zero steps back. */
export function Attention({ counts }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const can = useCan();
  const figures = { ...counts, drafts: counts.products - counts.published };
  return (
    <ul className="flex flex-wrap gap-x-10 border-y border-border">
      {WORK.filter(([, , permission]) => can(permission)).map(([key, to]) => (
        <li key={key}>
          <Link
            to={to}
            className="group flex min-h-14 items-center gap-2.5 text-muted-foreground hover:text-foreground"
          >
            <span
              className={`type-figure text-3xl font-semibold ${figures[key] ? 'text-foreground' : ''}`}
            >
              {formatNumber(figures[key], lang)}
            </span>
            <span className="max-w-32 leading-tight underline-offset-4 group-hover:underline">
              {t(`admin.dashboard.${key}`)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
