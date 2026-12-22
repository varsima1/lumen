import { Trash2Icon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { RowActions } from '@lumen/ui/components/RowActions';
import { formatDateTime } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { useScreenTitle } from '@/features/layout/ScreenTitle.jsx';
import { useRemoval } from '@/features/removal/useRemoval.jsx';
import { ContactActions } from '@/features/requests/ContactActions.jsx';
import { Facts } from '@/features/requests/Facts.jsx';
import { INQUIRY_COURSE } from '@/features/requests/lifecycle.js';
import { Notes } from '@/features/requests/Notes.jsx';
import { StatusActions } from '@/features/requests/StatusActions.jsx';
import { StatusCourse } from '@/features/requests/StatusCourse.jsx';
import { useCan, useEnums } from '@/features/useAdmin.js';
import { InquiryItems } from './InquiryItems.jsx';

export function InquiryDetail({ record, onRemoved }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const { label } = useEnums();
  const canWrite = useCan()('inquiries:write');
  const removal = useRemoval('inquiries', { onRemoved });
  useScreenTitle(record.number);
  return (
    <article className="@container space-y-7">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl leading-tight font-semibold">{record.name}</h2>
          <p className="mt-1 text-muted-foreground">
            {[label('requestType', record.type), record.number, formatDateTime(record.createdAt, lang)].join(
              ' · ',
            )}
          </p>
        </div>
        {canWrite && (
          <RowActions
            name={record.number}
            items={[
              {
                label: t('admin.action.delete'),
                icon: Trash2Icon,
                danger: true,
                onSelect: () => removal.ask('delete', { id: record._id, name: record.number }),
              },
            ]}
          />
        )}
      </header>
      <StatusCourse course={INQUIRY_COURSE} status={record.status} enumName="status" />
      {canWrite && (
        <StatusActions resource="inquiries" record={record} course={INQUIRY_COURSE} enumName="status" />
      )}
      <ContactActions record={record} />
      <Facts
        items={[
          [t('form.message'), record.message],
          [
            t('admin.field.vehicle'),
            [record.vehicle?.label, record.vehicle?.year].filter(Boolean).join(', '),
          ],
          [t('admin.field.language'), record.lang && t(`admin.language.${record.lang}`)],
        ]}
      />
      {record.items.length > 0 && <InquiryItems record={record} />}
      <Notes resource="inquiries" record={record} canWrite={canWrite} />
      {removal.dialog}
    </article>
  );
}
