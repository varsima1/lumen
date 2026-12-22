import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDate, formatDateTime, formatTime } from '@lumen/shared-utils/format';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { resourceListQuery } from '@/features/adminQueries.js';
import { Facts } from '@/features/requests/Facts.jsx';
import { WorkStatus } from '@/features/table/WorkStatus.jsx';
import { useCan } from '@/features/useAdmin.js';

const DETAILS = {
  bookings: ({ serviceName, date, startMinute }, lang) =>
    `${serviceName}, ${formatDate(date, lang)}, ${formatTime(startMinute)}`,
  inquiries: ({ createdAt }, lang) => formatDateTime(createdAt, lang),
};

function Requests({ resource, customer, title, enumName }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const allowed = useCan()(`${resource}:read`);
  const { data } = useQuery({ ...resourceListQuery(resource, { customer }), enabled: allowed });
  if (!allowed) return null;
  return (
    <Panel title={title}>
      {data?.data.length === 0 && <p className="text-muted-foreground">{t('table.emptyTitle')}</p>}
      <ul>
        {data?.data.map((item) => (
          <li
            key={item._id}
            className="flex flex-wrap items-center justify-between gap-x-5 border-b border-border py-2 last:border-0"
          >
            <span>
              <Link
                to={`/${resource}/${item._id}`}
                className="inline-flex min-h-8 items-center font-medium underline underline-offset-4"
              >
                {item.number}
              </Link>
              <span className="block text-sm text-muted-foreground">{DETAILS[resource](item, lang)}</span>
            </span>
            <WorkStatus name={enumName} value={item.status} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function CustomerSummary({ record }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  return (
    <div className="space-y-10">
      <div className="@container border-t border-border">
        <Facts
          items={[
            [t('form.email'), record.email],
            [t('admin.field.createdAt'), formatDateTime(record.createdAt, lang)],
            [t('admin.field.lastLoginAt'), record.lastLoginAt && formatDateTime(record.lastLoginAt, lang)],
            [t('garage.title'), record.garage?.map(({ label }) => label).join('\n')],
          ]}
        />
      </div>
      <Requests
        resource="inquiries"
        customer={record._id}
        title={t('account.inquiries')}
        enumName="status"
      />
      <Requests
        resource="bookings"
        customer={record._id}
        title={t('account.bookings')}
        enumName="bookingStatus"
      />
    </div>
  );
}
