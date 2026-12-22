import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { DatePicker } from '@lumen/ui/components/DatePicker';
import { FacetedFilter } from '@lumen/ui/components/FacetedFilter';
import { AsyncSelect } from '@lumen/ui/components/Select';
import { recordQuery } from '@/features/adminQueries.js';
import { useReferenceLoader } from '@/features/form/fields/ReferenceInput.jsx';
import { useCan, useEnums } from '@/features/useAdmin.js';

/** The address holds only the id, so the name of the chosen record is loaded. */
function ReferenceFilter({ filter, label, value, onChange }) {
  const { option, ...loader } = useReferenceLoader(filter.resource);
  const { data } = useQuery({ ...recordQuery(filter.resource, value), gcTime: 60_000, staleTime: 60_000 });
  return (
    <AsyncSelect
      {...loader}
      label={label}
      labelHidden
      placeholder={label}
      className="w-full sm:w-52"
      value={value && data ? option(data) : null}
      onChange={(chosen) => onChange(chosen?.value ?? null)}
    />
  );
}

function OptionFilter({ filter, label, values, onChange }) {
  const { t } = useTranslation();
  const enums = useEnums();
  if (filter.boolean)
    return (
      <FacetedFilter
        label={label}
        multiple={false}
        value={values}
        onChange={onChange}
        options={[
          { value: 'true', label: t('common.yes') },
          { value: 'false', label: t('common.no') },
        ]}
      />
    );
  const options = filter.enum
    ? enums.options(filter.enum)
    : filter.values.map((value) => ({ value, label: t(`${filter.labels}.${value}`) }));
  return <FacetedFilter {...{ label, options, onChange }} value={values} />;
}

/** Filters from the resource definition: lists of values, yes or no, related records and dates. */
export function ListFilters({ filters = [], state }) {
  const { t } = useTranslation();
  const can = useCan();
  return filters
    .filter(({ permission }) => can(permission))
    .map((filter) => {
      const { key } = filter;
      const props = {
        filter,
        label: t(filter.label ?? `admin.field.${key}`),
        onChange: (value) => state.update({ [key]: value }),
      };
      if (filter.resource) return <ReferenceFilter key={key} {...props} value={state.params[key]} />;
      if (filter.date)
        return (
          <DatePicker
            key={key}
            label={props.label}
            labelHidden
            placeholder={props.label}
            clearable
            className="w-full sm:w-52"
            value={state.params[key]}
            onChange={props.onChange}
          />
        );
      return <OptionFilter key={key} {...props} values={state.valuesOf(key)} />;
    });
}
