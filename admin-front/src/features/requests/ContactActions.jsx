import { MailIcon, PhoneIcon, UserRoundIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { useCan } from '@/features/useAdmin.js';

/** Ways to reach the person who sent a request. */
export function ContactActions({ record }) {
  const { t } = useTranslation();
  const can = useCan();
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" href={`tel:${record.phone.replace(/[^+\d]/g, '')}`}>
        <PhoneIcon aria-hidden />
        <span className="type-figure">{record.phone}</span>
      </Button>
      {record.email && (
        <Button variant="outline" href={`mailto:${record.email}`} className="break-all">
          <MailIcon aria-hidden />
          {record.email}
        </Button>
      )}
      {record.customer && can('customers:read') && (
        <Button variant="ghost" to={`/customers/${record.customer}`}>
          <UserRoundIcon aria-hidden />
          {t('admin.link.customer')}
        </Button>
      )}
    </div>
  );
}
