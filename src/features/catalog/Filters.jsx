import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { CheckboxField, SwitchField } from '@lumen/ui/components/Field';
import { useSite } from '../../contexts/SiteContext.jsx';
import { activeVehicleStore, vehicleParams } from '../vehicles/garage.js';
import { VehicleDialog } from '../vehicles/VehicleDialog.jsx';
import { FilterGroup, NumberChoice, OptionChecks, RangeFields } from './FilterParts.jsx';

/** Up to this many different numbers are offered as buttons instead of two limits. */
const MAX_NUMBER_BUTTONS = 8;

function VehicleFilter({ catalog }) {
  const { t } = useTranslation();
  const vehicle = activeVehicleStore.use();
  const [open, setOpen] = useState(false);
  const { compatible, update, vehicleKeys } = catalog;
  const none = Object.fromEntries(vehicleKeys.map((key) => [key, null]));
  return (
    <div className="border-t border-foreground/80 pt-4 pb-3">
      <p className={vehicle ? 'font-semibold' : 'text-muted-foreground'}>
        {vehicle?.label ?? t('filters.noVehicle')}
      </p>
      {(vehicle || compatible) && (
        <SwitchField
          checked={compatible}
          onChange={() =>
            update(compatible ? none : { ...none, ...vehicleParams(vehicle), compatible: true })
          }
          label={t('filters.compatibleOnly')}
          className="mt-2"
        />
      )}
      <Button variant="link" onClick={() => setOpen(true)}>
        {t(vehicle ? 'product.changeVehicle' : 'garage.choose')}
      </Button>
      <VehicleDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function NumberFilter({ attribute, title, catalog }) {
  const { params, update } = catalog;
  const key = `attr.${attribute.key}`;
  const [from = '', to = ''] = (params[key] ?? '').split('..');
  const numbers = attribute.values.map(({ value }) => value).sort((a, b) => a - b);
  const buttons = numbers.length <= MAX_NUMBER_BUTTONS && from === to;
  return (
    <FilterGroup title={title} count={params[key] ? 1 : 0}>
      {buttons ? (
        <NumberChoice
          title={title}
          values={numbers}
          unit={attribute.unit}
          selected={from ? Number(from) : null}
          onChange={(value) => update({ [key]: value === null ? null : `${value}..${value}` })}
        />
      ) : (
        <RangeFields
          title={title}
          min={numbers[0]}
          max={numbers.at(-1)}
          value={[from, to]}
          unit={attribute.unit}
          onApply={([low, high]) => update({ [key]: low || high ? `${low}..${high}` : null })}
        />
      )}
    </FilterGroup>
  );
}

function AttributeFilter({ attribute, catalog, open }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const { values, toggle } = catalog;
  const key = `attr.${attribute.key}`;
  const title = pick(attribute.label);
  if (attribute.type === 'number') return <NumberFilter {...{ attribute, title, catalog }} />;
  const options = attribute.values.map(({ value, count }) => ({
    value: String(value),
    count,
    label:
      typeof value === 'boolean'
        ? t(value ? 'common.yes' : 'common.no')
        : pick(attribute.options.find((option) => option.value === value)?.label) || String(value),
  }));
  return (
    <FilterGroup title={title} count={values(key).length} open={open}>
      <OptionChecks
        title={title}
        options={options}
        selected={values(key)}
        onToggle={(value) => toggle(key, value)}
      />
    </FilterGroup>
  );
}

/** Group of a simple facet. One possible value cannot narrow anything and is left out, unless chosen. */
function FacetGroup({ id, options, catalog, open, children }) {
  const { t } = useTranslation();
  const selected = catalog.values(id);
  if (options.length < 2 && !selected.length) return null;
  const title = t(`filters.${id}`);
  return (
    <FilterGroup title={title} count={selected.length} open={open}>
      <OptionChecks
        title={title}
        options={options}
        selected={selected}
        onToggle={(value) => catalog.toggle(id, value)}
      />
      {children}
    </FilterGroup>
  );
}

/** Required characteristics decide what fits a car (viscosity, position), so they come first. */
const byImportance = (attributes) =>
  [...attributes].sort((a, b) => Number(Boolean(b.required)) - Number(Boolean(a.required)));

/** Filters derived from the products of the current section. In a category its own characteristics lead. */
export function Filters({ facets, catalog, hideBrand, inCategory }) {
  const { t } = useTranslation();
  const { settings } = useSite();
  const { params, update } = catalog;
  const asOptions = (list, label = String) =>
    list.map(({ _id, count }) => ({ value: _id, count, label: label(_id) }));

  const attributes = byImportance(facets.attributes).map((attribute, index) => (
    <AttributeFilter
      key={attribute.key}
      attribute={attribute}
      catalog={catalog}
      open={inCategory && index < 3}
    />
  ));
  const brands = !hideBrand && (
    <FacetGroup
      key="brand"
      id="brand"
      catalog={catalog}
      options={facets.brands.map(({ slug, name, count }) => ({ value: slug, label: name, count }))}
    />
  );
  const price = settings.showPrices && (facets.price || params.priceMin || params.priceMax) && (
    <FilterGroup key="price" title={t('filters.price')} count={params.priceMin || params.priceMax ? 1 : 0}>
      <RangeFields
        title={t('filters.price')}
        min={Math.floor((facets.price?.min ?? 0) / 100)}
        max={Math.ceil((facets.price?.max ?? 0) / 100)}
        unit="₾"
        value={[params.priceMin ?? '', params.priceMax ?? '']}
        onApply={([priceMin, priceMax]) => update({ priceMin, priceMax })}
      />
    </FilterGroup>
  );

  return (
    <div>
      <VehicleFilter catalog={catalog} />
      {inCategory ? [attributes, brands, price] : [brands, price]}
      <FacetGroup id="approval" catalog={catalog} options={asOptions(facets.approvals)} open={inCategory}>
        {params.approval && (
          <CheckboxField
            checked={params.approvedOnly === 'true'}
            onChange={(event) => update({ approvedOnly: event.target.checked })}
            label={t('filters.approvedOnly')}
            className="mt-2 border-t border-border pt-2"
          />
        )}
      </FacetGroup>
      <FacetGroup
        id="availability"
        catalog={catalog}
        options={asOptions(facets.availability, (value) => t(`availability.${value}`))}
        open={false}
      />
      <FacetGroup id="package" catalog={catalog} options={asOptions(facets.packages)} open={false} />
      {!inCategory && attributes}
      {(facets.discounted > 0 || params.discount) && (
        <div className="border-t border-border py-2">
          <SwitchField
            checked={params.discount === 'true'}
            onChange={(event) => update({ discount: event.target.checked })}
            label={t('filters.discount')}
          />
        </div>
      )}
    </div>
  );
}
