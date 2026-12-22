const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for existing calendar days only: `2027-02-31` is refused. */
export function isCalendarDate(value) {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
