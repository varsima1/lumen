import { useEffect, useState } from 'react';
import { todayIso } from '@lumen/shared-utils/format';

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tbilisi',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
function read() {
  const [hours, minutes] = clock.format(new Date()).split(':').map(Number);
  return { today: todayIso(), minute: hours * 60 + minutes };
}

/** Date and minute in the workshop, refreshed every minute. */
export function useNow() {
  const [now, setNow] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setNow(read()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
