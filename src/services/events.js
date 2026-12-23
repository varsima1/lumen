import { useEffect, useRef } from 'react';
import { api } from '@lumen/shared-utils/api';

/**
 * Reports a visit to the shop's own statistics: `product_view`, `category_view` or `vehicle_selected` with
 * the id of the record. It never disturbs the visitor, also where no API accepts it (the static preview).
 */
export const reportEvent = (metric, subject) => api.post('/events', { metric, subject }).catch(() => {});

/** Reports `subject` once when it is really on screen; loading data ahead of a click reports nothing. */
export function useReportedView(metric, subject) {
  const reported = useRef(null);
  useEffect(() => {
    if (!subject || reported.current === subject) return;
    reported.current = subject;
    reportEvent(metric, subject);
  }, [metric, subject]);
}
