import { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate, monthTitle, todayIso } from '@lumen/shared-utils/format';
import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import {
  addDays,
  addMonths,
  clampDate,
  monthGrid,
  monthOf,
  startOfWeek,
  weekdayOf,
} from '@lumen/ui/lib/calendar';
import { cn } from '@lumen/ui/lib/utils';
import { IconButton } from './IconButton.jsx';

const WEEK = [1, 2, 3, 4, 5, 6, 0];

/**
 * One month as an accessible grid. Arrow keys move by day and week, Home/End to the ends of the week,
 * Page Up/Down by month (with Shift by year). Closed days stay focusable and say that they are unavailable.
 * `value`, `min`, `max` are YYYY-MM-DD; `closedDays` are weekday numbers (0 = Sunday); `isClosed(iso)`.
 */
export function Calendar({ value, onChange, min, max, closedDays = [], isClosed, className }) {
  const { t } = useTranslation();
  const { lang } = useLumenUi();
  const titleId = useId();
  const gridRef = useRef(null);
  const moveFocus = useRef(false);
  const today = todayIso();
  const [cursor, setCursor] = useState(() => clampDate(value || today, min, max));

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current.querySelector('[tabindex="0"]')?.focus();
  }, [cursor]);

  const outside = (iso) => Boolean((min && iso < min) || (max && iso > max));
  const unavailable = (iso) =>
    outside(iso) || closedDays.includes(weekdayOf(iso)) || Boolean(isClosed?.(iso));
  const go = (iso, focus) => {
    moveFocus.current = focus;
    setCursor(clampDate(iso, min, max));
  };

  function onKeyDown(event) {
    const step = event.shiftKey ? 12 : 1;
    const target = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      Home: () => startOfWeek(cursor),
      End: () => addDays(startOfWeek(cursor), 6),
      PageUp: () => addMonths(cursor, -step),
      PageDown: () => addMonths(cursor, step),
    }[event.key];
    if (!target) return;
    event.preventDefault();
    go(target(), true);
  }

  const [year, month] = cursor.split('-').map(Number);
  const dayLabel = (iso) =>
    [
      `${t(`weekday.${weekdayOf(iso)}`)}, ${formatDate(iso, lang)}`,
      iso === today && t('calendar.today'),
      unavailable(iso) && t('calendar.unavailable'),
    ]
      .filter(Boolean)
      .join(', ');

  return (
    <div className={cn('w-full max-w-[21.5rem] p-3', className)}>
      <div className="flex items-center justify-between gap-2">
        <IconButton
          label={t('calendar.previousMonth')}
          disabled={Boolean(min) && monthOf(cursor) <= monthOf(min)}
          onClick={() => go(addMonths(cursor, -1))}
        >
          <ChevronLeftIcon aria-hidden />
        </IconButton>
        <p id={titleId} aria-live="polite" className="type-item text-center">
          {monthTitle(month - 1, year, lang)}
        </p>
        <IconButton
          label={t('calendar.nextMonth')}
          disabled={Boolean(max) && monthOf(cursor) >= monthOf(max)}
          onClick={() => go(addMonths(cursor, 1))}
        >
          <ChevronRightIcon aria-hidden />
        </IconButton>
      </div>
      <table
        ref={gridRef}
        role="grid"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="mt-1 w-full table-fixed"
      >
        <thead>
          <tr>
            {WEEK.map((day) => (
              <th key={day} scope="col" className="h-9 text-sm font-medium text-muted-foreground">
                <abbr title={t(`weekday.${day}`)} className="no-underline">
                  {t(`calendar.short.${day}`)}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(cursor).map((week, index) => (
            <tr key={index}>
              {week.map((iso, column) => (
                <td
                  key={column}
                  role="gridcell"
                  aria-selected={iso ? iso === value : undefined}
                  className="p-0"
                >
                  {iso && (
                    <button
                      type="button"
                      tabIndex={iso === cursor ? 0 : -1}
                      aria-label={dayLabel(iso)}
                      aria-disabled={unavailable(iso) || undefined}
                      aria-current={iso === today ? 'date' : undefined}
                      data-autofocus={iso === cursor || undefined}
                      onClick={() => !unavailable(iso) && onChange(iso)}
                      className={cn(
                        'relative grid h-11 w-full place-items-center rounded-md tabular-nums',
                        iso === value
                          ? 'bg-brand font-semibold text-white'
                          : unavailable(iso)
                            ? 'cursor-default text-muted-foreground opacity-60'
                            : 'font-medium hover:bg-muted',
                        unavailable(iso) && !outside(iso) && 'line-through decoration-1',
                        iso === today &&
                          'after:absolute after:bottom-1.5 after:h-0.5 after:w-4 after:bg-current',
                      )}
                    >
                      {Number(iso.slice(8))}
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
