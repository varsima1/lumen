import { formatTime } from '@lumen/shared-utils/format';

/** Monday first, as weeks are read in Georgia. */
export const weekOrder = (hours) => [...hours].sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7));

/** "09:30–19:30", or null on a closed day. */
export const timeRange = ({ closed, open, close }) =>
  closed ? null : `${formatTime(open)}–${formatTime(close)}`;

/** Joins neighbouring days with the same hours: `[{ from, to, range }]`. */
export function groupedHours(hours) {
  const groups = [];
  for (const entry of weekOrder(hours)) {
    const range = timeRange(entry);
    const last = groups.at(-1);
    if (last && last.range === range) last.to = entry.day;
    else groups.push({ from: entry.day, to: entry.day, range });
  }
  return groups;
}
