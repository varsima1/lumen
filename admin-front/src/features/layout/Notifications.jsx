import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { ResponsivePopover } from '@lumen/ui/components/ResponsivePopover';
import { cn } from '@lumen/ui/lib/utils';
import { api } from '@lumen/shared-utils/api';
import { formatDate, formatDateTime } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { notificationsQuery } from '@/features/adminQueries.js';

/** Text of a notification: dates and statuses inside it follow the interface language. */
export function describeNotification({ type, params }, t, lang) {
  return t(`admin.notification.${type}`, {
    ...params,
    ...(params.date && { date: formatDate(params.date, lang) }),
    ...(params.status && { status: t(`status.${params.status}`) }),
  });
}

function Item({ item, onOpen }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  return (
    <li className="border-b border-border last:border-0">
      <Link
        to={item.link ?? '/'}
        onClick={onOpen}
        className="flex gap-3 px-4 py-3 -outline-offset-2 hover:bg-muted"
      >
        <span
          aria-hidden
          className={cn('mt-2 size-2 shrink-0 rounded-full', item.read ? 'bg-transparent' : 'bg-brand-ink')}
        />
        <span className="min-w-0">
          <span className={cn('block leading-snug', !item.read && 'font-medium')}>
            {!item.read && <span className="sr-only">{t('admin.notifications.new')}: </span>}
            {describeNotification(item, t, lang)}
          </span>
          <time dateTime={item.createdAt} className="text-sm text-muted-foreground">
            {formatDateTime(item.createdAt, lang)}
          </time>
        </span>
      </Link>
    </li>
  );
}

export function Notifications() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data } = useQuery(notificationsQuery());
  const markRead = useMutation({
    mutationFn: () => api.post('/admin/notifications/read'),
    onSuccess: () => client.invalidateQueries({ queryKey: notificationsQuery().queryKey }),
  });
  const unread = data?.unread ?? 0;
  const items = data?.items ?? [];
  return (
    <ResponsivePopover
      open={open}
      onOpenChange={setOpen}
      align="end"
      title={t('admin.notifications.title')}
      className="w-96"
      trigger={
        <IconButton label={t('admin.notifications.title')} count={unread}>
          <BellIcon strokeWidth={1.75} aria-hidden />
        </IconButton>
      }
    >
      {({ sheet }) => (
        <>
          {(!sheet || unread > 0) && (
            <div className="flex min-h-13 items-center justify-between gap-3 border-b border-border pr-1.5 pl-4">
              {!sheet && <h2 className="font-semibold">{t('admin.notifications.title')}</h2>}
              {unread > 0 && (
                <Button variant="ghost" size="sm" busy={markRead.isPending} onClick={() => markRead.mutate()}>
                  {t('admin.notifications.markRead')}
                </Button>
              )}
            </div>
          )}
          {items.length ? (
            <ul className="max-h-[min(28rem,65dvh)] overflow-y-auto">
              {items.map((item) => (
                <Item key={item._id} item={item} onOpen={() => setOpen(false)} />
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-muted-foreground">{t('admin.notifications.empty')}</p>
          )}
        </>
      )}
    </ResponsivePopover>
  );
}
