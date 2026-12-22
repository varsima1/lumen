import { useMemo, useState } from 'react';
import { SearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { filterOptions } from '@lumen/ui/hooks/useOptions';
import { formatDate } from '@lumen/shared-utils/format';
import { useSite } from '../../contexts/SiteContext.jsx';

const SEARCH_FROM = 6;
const FIRST = 10;

function useVehicleRows(vehicles) {
  const { t } = useTranslation();
  return useMemo(
    () =>
      vehicles.map((record) => {
        const { generation, engine } = record;
        const code = [...new Set([generation.name, generation.code])].filter(Boolean).join(' / ');
        const from = record.yearFrom ?? generation.yearFrom;
        const until = record.yearTo ?? generation.yearTo;
        const conditions = [
          ...(record.transmissions ?? []).map((value) => t(`transmission.${value}`)),
          ...(record.drivetrains ?? []).map((value) => t(`drivetrain.${value}`)),
        ];
        return {
          record,
          label: `${record.make.name} ${record.model.name}`,
          generation: code === record.model.name ? '' : code,
          years: from || until ? `${from ?? '…'}–${until ?? t('vehicle.present')}` : '',
          engine: engine?.name ?? t('compatibility.allEngines'),
          conditions: conditions.join(', '),
          keywords: [code, engine?.name, engine?.code, ...conditions].join(' '),
        };
      }),
    [vehicles, t],
  );
}

/** Every vehicle with evidence, one row each, with the source and the date it was checked. */
export function VehicleLedger({ vehicles }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const rows = useVehicleRows(vehicles);
  const found = useMemo(() => filterOptions(rows, query), [rows, query]);
  const shown = all || query ? found : found.slice(0, FIRST);
  return (
    <div>
      <p className="max-w-prose text-muted-foreground">{t('product.vehiclesText')}</p>
      {vehicles.length >= SEARCH_FROM && (
        <TextField
          label={t('product.findVehicle')}
          type="search"
          icon={SearchIcon}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mt-5 max-w-md"
        />
      )}
      <p role="status" className="sr-only">
        {query && t('catalog.found', { count: found.length })}
      </p>
      <ul className="mt-6 divide-y divide-border border-y border-border">
        {shown.map(({ record, label, generation, years, engine, conditions }) => (
          <li
            key={record._id}
            className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,5fr)]"
          >
            <span>
              <span className="font-semibold">{label}</span>
              <span className="block text-sm text-muted-foreground tabular-nums">
                {[generation, years].filter(Boolean).join(', ')}
              </span>
            </span>
            <span className="max-sm:text-sm">
              {engine}
              {conditions && <span className="block text-sm text-muted-foreground">{conditions}</span>}
            </span>
            <span className="text-sm text-muted-foreground">
              {t(`source.${record.sourceType}`)}
              {record.verifiedAt && <span className="block">{formatDate(record.verifiedAt, lang)}</span>}
              {record.isSample && record.sourceType !== 'sample' && <SampleBadge />}
            </span>
          </li>
        ))}
      </ul>
      {query && !found.length && (
        <p className="py-6 text-muted-foreground">{t('product.vehicleNotListed')}</p>
      )}
      {shown.length < found.length && (
        <Button variant="outline" className="mt-5" onClick={() => setAll(true)}>
          {t('filters.showAll', { count: found.length })}
        </Button>
      )}
    </div>
  );
}
