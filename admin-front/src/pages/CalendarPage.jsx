import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { SwitchField } from '@lumen/ui/components/Field';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { useMediaQuery } from '@lumen/ui/hooks/useMediaQuery';
import { addDays, startOfWeek } from '@lumen/ui/lib/calendar';
import { formatDate } from '@lumen/shared-utils/format';
import { FilterTabs } from '@/components/FilterTabs.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { calendarQuery } from '@/features/adminQueries.js';
import { Agenda } from '@/features/bookings/Agenda.jsx';
import { BookingDrawer } from '@/features/bookings/BookingDrawer.jsx';
import { isActive } from '@/features/bookings/schedule.js';
import { TimeGrid } from '@/features/bookings/TimeGrid.jsx';
import { useBookingConfig } from '@/features/bookings/useBookingConfig.js';
import { useNow } from '@/features/bookings/useNow.js';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** View and date from the address, with the dates they cover. */
function useCalendarState(today) {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'day' ? 'day' : 'week';
  const asked = params.get('date') ?? '';
  const date = ISO_DATE.test(asked) && !Number.isNaN(Date.parse(asked)) ? asked : today;
  const first = view === 'day' ? date : startOfWeek(date);
  const length = view === 'day' ? 1 : 7;
  return {
    view,
    date,
    dates: Array.from({ length }, (_, index) => addDays(first, index)),
    go: (next) => setParams({ view, date, ...next }, { replace: true }),
    step: (direction) =>
      setParams({ view, date: addDays(date, direction * length) }, { replace: true }),
  };
}

export default function CalendarPage() {
  const { t } = useTranslation();
  const { lang } = useSite();
  const now = useNow();
  const { view, dates, go, step } = useCalendarState(now.today);
  const config = useBookingConfig();
  const hasRoom = useMediaQuery('(min-width: 64rem)');
  const [showCancelled, setShowCancelled] = useState(false);
  const [open, setOpen] = useState(null);
  const { data, isError, refetch, isPlaceholderData } = useQuery({
    ...calendarQuery(dates[0], dates.at(-1)),
    placeholderData: keepPreviousData,
  });
  const bookings = (data ?? []).filter((booking) => showCancelled || isActive(booking));
  const Layout = hasRoom || view === 'day' ? TimeGrid : Agenda;
  const range =
    view === 'day' ? formatDate(dates[0], lang) : `${formatDate(dates[0], lang)} – ${formatDate(dates[6], lang)}`;
  return (
    <>
      <ScreenHeading title={t('admin.screen.calendar')} className="mb-4">
        <IconButton label={t(`admin.calendar.previous.${view}`)} variant="outline" onClick={() => step(-1)}>
          <ChevronLeftIcon aria-hidden />
        </IconButton>
        <Button variant="outline" onClick={() => go({ date: now.today })}>
          {t('admin.calendar.today')}
        </Button>
        <IconButton label={t(`admin.calendar.next.${view}`)} variant="outline" onClick={() => step(1)}>
          <ChevronRightIcon aria-hidden />
        </IconButton>
      </ScreenHeading>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
        <FilterTabs
          label={t('admin.calendar.view')}
          value={view}
          onChange={(next) => go({ view: next })}
          options={['week', 'day'].map((value) => ({ value, label: t(`admin.calendar.${value}`) }))}
        />
        <p role="status" className="type-figure grow font-medium">
          {range}
        </p>
        <SwitchField
          label={t('admin.calendar.showCancelled')}
          checked={showCancelled}
          onChange={(event) => setShowCancelled(event.target.checked)}
        />
      </div>
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : !data ? (
        <Skeleton className="h-[36rem]" />
      ) : (
        <div aria-busy={isPlaceholderData || undefined} className={isPlaceholderData ? 'opacity-55' : undefined}>
          <Layout
            {...{ dates, bookings, config, now }}
            onOpen={setOpen}
            onDay={(date) => go({ view: 'day', date })}
          />
        </div>
      )}
      <BookingDrawer booking={open} onClose={() => setOpen(null)} />
    </>
  );
}
