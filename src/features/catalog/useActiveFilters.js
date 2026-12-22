import { useTranslation } from 'react-i18next';
import { useSite } from '../../contexts/SiteContext.jsx';

const rangeText = (from, to, unit) =>
  `${from && to ? (from === to ? from : `${from}–${to}`) : from ? `≥ ${from}` : `≤ ${to}`}${unit ? ` ${unit}` : ''}`;

/** Applied filters as `[{ key, label, remove }]`, in the words of the filter panel. */
export function useActiveFilters(catalog, facets) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const { params, activeKeys, values, toggle, update, compatible, vehicleKeys } = catalog;
  const { priceMin, priceMax } = params;

  function describe(key, value) {
    if (key === 'brand') return facets.brands.find(({ slug }) => slug === value)?.name ?? value;
    if (key === 'availability') return t(`availability.${value}`);
    if (['discount', 'featured', 'approvedOnly'].includes(key)) return t(`filters.${key}`);
    if (!key.startsWith('attr.')) return value;
    const attribute = facets.attributes.find((item) => `attr.${item.key}` === key);
    const text = value.includes('..')
      ? rangeText(...value.split('..'), attribute?.unit)
      : ['true', 'false'].includes(value)
        ? t(value === 'true' ? 'common.yes' : 'common.no')
        : pick(attribute?.options.find((option) => option.value === value)?.label) || value;
    return attribute ? `${pick(attribute.label)}: ${text}` : text;
  }

  const active = activeKeys
    .filter((key) => !['priceMin', 'priceMax'].includes(key))
    .flatMap((key) =>
      values(key).map((value) => ({
        key: `${key}-${value}`,
        label: describe(key, value),
        remove: () => toggle(key, value),
      })),
    );
  if (priceMin || priceMax)
    active.push({
      key: 'price',
      label: `${t('filters.price')}: ${rangeText(priceMin, priceMax, '₾')}`,
      remove: () => update({ priceMin: null, priceMax: null }),
    });
  if (compatible)
    active.push({
      key: 'vehicle',
      label: t('filters.compatibleOnly'),
      remove: () => update(Object.fromEntries(vehicleKeys.map((key) => [key, null]))),
    });
  return active;
}
