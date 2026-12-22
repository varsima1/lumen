import { LayoutGridIcon, Rows3Icon, SlidersHorizontalIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { SearchableSelect } from '@lumen/ui/components/Select';
import { useSite } from '../../contexts/SiteContext.jsx';
import { layoutStore } from './layoutStore.js';

const LAYOUTS = [
  ['grid', LayoutGridIcon],
  ['list', Rows3Icon],
];

function LayoutSwitch() {
  const { t } = useTranslation();
  const current = layoutStore.use();
  return (
    <div role="group" aria-label={t('catalog.layout')} className="flex">
      {LAYOUTS.map(([layout, IconComponent]) => (
        <IconButton
          key={layout}
          label={t(`catalog.${layout}`)}
          pressed={current === layout}
          onClick={() => layoutStore.set(layout)}
          className="rounded-none text-muted-foreground aria-pressed:text-foreground aria-pressed:shadow-[inset_0_-2px_0_var(--brand-ink)] aria-pressed:[&_svg]:fill-none aria-pressed:[&_svg]:text-foreground"
        >
          <IconComponent strokeWidth={1.75} aria-hidden />
        </IconButton>
      ))}
    </div>
  );
}

/** Result count (`total` is null when unknown), sorting and layout. On small screens it stays in reach and opens the filters. */
export function CatalogToolbar({ total, sort = '', onSort, filterCount, onFilters }) {
  const { t } = useTranslation();
  const { settings } = useSite();
  const sorts = ['popular', 'newest', ...(settings.showPrices ? ['price_asc', 'price_desc'] : [])];
  const options = [
    { value: '', label: t('sort.relevance') },
    ...sorts.map((value) => ({ value, label: t(`sort.${value}`) })),
  ];
  return (
    <div className="sticky top-(--header-height) z-20 -mx-4 mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border bg-background px-4 py-2 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mb-8 lg:flex-nowrap lg:border-foreground/80 lg:px-0 lg:pt-0 lg:pb-3">
      <p role="status" className="type-figure w-full max-lg:order-last max-lg:text-sm lg:w-auto lg:grow">
        {total !== null && t('catalog.found', { count: total })}
      </p>
      <Button variant="outline" className="px-3.5 lg:hidden" onClick={onFilters}>
        <SlidersHorizontalIcon aria-hidden />
        {t('filters.title')}
        {filterCount > 0 && ` (${filterCount})`}
      </Button>
      <SearchableSelect
        label={t('sort.label')}
        labelHidden
        options={options}
        value={sort}
        onChange={(value) => onSort(value)}
        clearable={false}
        className="min-w-0 max-sm:grow max-sm:basis-44 sm:w-64"
      />
      <div className="max-lg:ml-auto max-sm:hidden">
        <LayoutSwitch />
      </div>
    </div>
  );
}
