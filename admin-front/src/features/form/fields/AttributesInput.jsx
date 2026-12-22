import { useQuery } from '@tanstack/react-query';
import { useController, useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { categoryAttributesQuery } from '@/features/adminQueries.js';
import { SwitchField, TextField } from '@lumen/ui/components/Field';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { MultiSelect, SearchableSelect } from '@lumen/ui/components/Select';
import { useSite } from '@/contexts/SiteContext.jsx';
import { messageOf } from '@/features/form/validation.js';

function AttributeControl({ definition, name }) {
  const { pick } = useSite();
  const { control, formState } = useFormContext();
  const { field } = useController({
    control,
    name: `${name}.${definition.key}`,
    rules: definition.required && definition.type !== 'boolean' ? { required: 'required' } : undefined,
  });
  const shell = {
    label: `${pick(definition.label)}${definition.unit ? `, ${definition.unit}` : ''}`,
    required: definition.required,
    error: messageOf(formState.errors[name]?.[definition.key]),
  };
  const options = definition.options.map((option) => ({
    value: option.value,
    label: pick(option.label) || option.value,
  }));
  if (definition.type === 'boolean')
    return (
      <SwitchField
        className="self-end"
        label={shell.label}
        checked={Boolean(field.value)}
        onChange={(event) => field.onChange(event.target.checked)}
      />
    );
  if (definition.type === 'select')
    return (
      <SearchableSelect
        {...shell}
        options={options}
        value={field.value ?? null}
        onChange={(value) => field.onChange(value ?? '')}
      />
    );
  if (definition.type === 'multiselect')
    return (
      <MultiSelect
        {...shell}
        options={options}
        value={options.filter(({ value }) => field.value?.includes(value))}
        onChange={(chosen) => field.onChange(chosen.map(({ value }) => value))}
      />
    );
  return (
    <TextField
      {...shell}
      inputMode={definition.type === 'number' ? 'decimal' : undefined}
      {...field}
      value={field.value ?? ''}
    />
  );
}

/** Technical characteristics defined by the chosen category and its parents. */
export function AttributesInput({ name }) {
  const { t } = useTranslation();
  const category = useWatch({ name: 'category' })?._id;
  const { data, isPending } = useQuery(categoryAttributesQuery(category));
  if (!category) return <p className="text-muted-foreground">{t('admin.form.categoryFirst')}</p>;
  if (isPending) return <Skeleton className="h-28" />;
  if (!data.length) return <p className="text-muted-foreground">{t('admin.form.noAttributes')}</p>;
  return (
    <div className="grid gap-4 @md:grid-cols-2">
      {data.map((definition) => (
        <AttributeControl key={definition.key} definition={definition} name={name} />
      ))}
    </div>
  );
}
