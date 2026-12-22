import { addDays } from '@lumen/ui/lib/calendar';
import { todayIso } from '@lumen/shared-utils/format';

/** The API stores only days with events; a chart needs every day of the period. */
export function fillDays(points, from, until = todayIso()) {
  const counts = new Map(points.map(({ _id, count }) => [_id, count]));
  const days = [];
  for (let day = from.slice(0, 10); day <= until; day = addDays(day, 1))
    days.push({ day, count: counts.get(day) ?? 0 });
  return days;
}
