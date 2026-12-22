import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cn } from '@lumen/ui/lib/utils';
import { formatDateTime, formatPrice } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { WorkStatus } from '@/features/table/WorkStatus.jsx';
import { useEnums } from '@/features/useAdmin.js';

function Row({ inquiry, current, search }) {
  const { lang, pick } = useSite();
  const { label } = useEnums();
  const isNew = inquiry.status === 'new';
  const first = inquiry.items?.[0];
  const subject = first
    ? `${pick(first.name)}${inquiry.items.length > 1 ? ` +${inquiry.items.length - 1}` : ''}`
    : inquiry.message;
  return (
    <li className="relative border-b border-border">
      {current && (
        <span
          aria-hidden
          className="absolute inset-y-3 left-0 w-1.5 bg-brand-ink [clip-path:polygon(60%_0,100%_0,40%_100%,0_100%)]"
        />
      )}
      <Link
        to={{ pathname: `/inquiries/${inquiry._id}`, search }}
        aria-current={current ? 'true' : undefined}
        className={cn(
          'block py-3 pr-3 pl-4 -outline-offset-2 transition-colors',
          current ? 'bg-muted' : 'hover:bg-muted/60',
        )}
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className={cn('min-w-0', isNew ? 'font-semibold' : 'font-medium')}>{inquiry.name}</span>
          <time dateTime={inquiry.createdAt} className="type-figure shrink-0 text-sm text-muted-foreground">
            {formatDateTime(inquiry.createdAt, lang)}
          </time>
        </span>
        <span className="line-clamp-2 text-[0.9375rem] text-muted-foreground">
          {subject || label('requestType', inquiry.type)}
        </span>
        <span className="mt-1 flex items-baseline justify-between gap-3 text-sm">
          <WorkStatus name="status" value={inquiry.status} />
          {inquiry.estimatedTotalTetri > 0 && (
            <span className="type-figure">{formatPrice(inquiry.estimatedTotalTetri)}</span>
          )}
        </span>
      </Link>
    </li>
  );
}

export function InquiryList({ inquiries, currentId, search, busy }) {
  const { t } = useTranslation();
  return (
    <ul
      aria-label={t('admin.resource.inquiries')}
      aria-busy={busy || undefined}
      className={cn('border-t border-foreground/80', busy && 'opacity-55')}
    >
      {inquiries.map((inquiry) => (
        <Row key={inquiry._id} {...{ inquiry, search }} current={inquiry._id === currentId} />
      ))}
    </ul>
  );
}
