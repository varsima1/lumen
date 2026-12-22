import { useWatch } from 'react-hook-form';
import { AsyncSelect, DependentSelect, MultiSelect } from '@lumen/ui/components/Select';
import { api } from '@lumen/shared-utils/api';
import { useSite } from '@/contexts/SiteContext.jsx';
import { toOption } from '@/features/references.js';

/** Loads selectable records of a resource, e.g. brands or vehicle engines. */
export function useReferenceLoader(resource, params) {
  const { pick } = useSite();
  return {
    queryKey: ['admin', 'reference', resource, params ?? null],
    load: (q, signal) =>
      api
        .list(`/admin/${resource}`, { q, limit: 30, ...params }, { signal })
        .then(({ data }) => data.map((record) => toOption(resource, record, pick))),
    option: (record) => (record ? toOption(resource, record, pick) : null),
  };
}

function PlainReference({ control, field, prefix: _prefix, ...shell }) {
  const { option, ...loader } = useReferenceLoader(field.resource);
  return (
    <AsyncSelect
      {...shell}
      {...loader}
      value={option(control.value)}
      onBlur={control.onBlur}
      onChange={(chosen) => control.onChange(chosen?.record ?? null)}
      clearable={!field.required}
    />
  );
}

/** Waits for the parent field and is cleared when the parent changes. */
function ChildReference({ control, field, prefix, ...shell }) {
  const parent = useWatch({ name: `${prefix}${field.dependsOn}` })?._id;
  const { option, ...loader } = useReferenceLoader(field.resource, { [field.dependsOn]: parent });
  return (
    <DependentSelect
      {...shell}
      {...loader}
      parent={parent}
      value={option(control.value)}
      onBlur={control.onBlur}
      onChange={(chosen) => control.onChange(chosen?.record ?? null)}
      clearable={!field.required}
    />
  );
}

export const ReferenceInput = (props) =>
  props.field.dependsOn ? <ChildReference {...props} /> : <PlainReference {...props} />;

export function ReferencesInput({ control, field, prefix: _prefix, ...shell }) {
  const { option, ...loader } = useReferenceLoader(field.resource);
  return (
    <MultiSelect
      {...shell}
      {...loader}
      value={(control.value ?? []).map(option)}
      onBlur={control.onBlur}
      onChange={(chosen) => control.onChange(chosen.map(({ record }) => record))}
    />
  );
}
