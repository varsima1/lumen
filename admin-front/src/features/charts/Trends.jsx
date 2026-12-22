import { useTranslation } from 'react-i18next';
import { DailyChart } from './DailyChart.jsx';

const SERIES = ['views', 'inquiries', 'bookings'];

/** Three measures of different scale, so each has a chart of its own. */
export function Trends({ report }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-3">
      {SERIES.map((name) => (
        <DailyChart
          key={name}
          title={t(`admin.analytics.${name}`)}
          points={report.series[name]}
          from={report.from}
        />
      ))}
    </div>
  );
}
