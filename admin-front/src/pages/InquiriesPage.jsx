import { InboxIcon, TableIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { Inbox } from '@/features/inquiries/Inbox.jsx';
import { ResourceList } from '@/features/list/ResourceList.jsx';
import { RESOURCES } from '@/features/resources/index.js';

/** Inbox for daily work, table for sorting, exact filters and changes to many requests at once. */
export default function InquiriesPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const asTable = !id && params.get('view') === 'table';
  if (asTable)
    return (
      <ResourceList
        resource="inquiries"
        config={RESOURCES.inquiries}
        headingActions={
          <Button variant="outline" to="/inquiries">
            <InboxIcon aria-hidden />
            {t('admin.requests.asInbox')}
          </Button>
        }
      />
    );
  return (
    <Inbox
      headingActions={
        <Button variant="outline" to="/inquiries?view=table">
          <TableIcon aria-hidden />
          {t('admin.requests.asTable')}
        </Button>
      }
    />
  );
}
