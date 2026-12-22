import { useController, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useContentLanguages } from './ContentLanguage.jsx';
import { getPath } from './fieldTypes.js';
import { AttributesInput } from './fields/AttributesInput.jsx';
import {
  BooleanInput,
  ColorInput,
  DateInput,
  DateTimeInput,
  EmailInput,
  IconInput,
  MultiSelectInput,
  NumberInput,
  PasswordInput,
  SelectInput,
  TagsInput,
  TextAreaInput,
  TextInput,
  TimeInput,
} from './fields/BasicFields.jsx';
import { ListInput } from './fields/ListInput.jsx';
import { LocalizedInput } from './fields/LocalizedInput.jsx';
import { MediaInput, MediaListInput } from './fields/MediaInput.jsx';
import { PermissionsInput } from './fields/PermissionsInput.jsx';
import { ReferenceInput, ReferencesInput } from './fields/ReferenceInput.jsx';
import { SectionsInput } from './fields/SectionsInput.jsx';
import { messageOf, validateField } from './validation.js';

const CONTROLS = {
  text: TextInput,
  slug: TextInput,
  link: TextInput,
  email: EmailInput,
  password: PasswordInput,
  number: NumberInput,
  price: NumberInput,
  date: DateInput,
  plainDate: DateInput,
  datetime: DateTimeInput,
  time: TimeInput,
  textarea: TextAreaInput,
  note: TextAreaInput,
  boolean: BooleanInput,
  select: SelectInput,
  multiselect: MultiSelectInput,
  tags: TagsInput,
  color: ColorInput,
  icon: IconInput,
  localized: LocalizedInput,
  localizedArea: LocalizedInput,
  markdown: LocalizedInput,
  media: MediaInput,
  document: MediaInput,
  mediaList: MediaListInput,
  permissions: PermissionsInput,
  reference: ReferenceInput,
  references: ReferencesInput,
};
/** Controls that manage several form values themselves. */
const COMPOSITE = {
  list: ListInput,
  localizedList: ListInput,
  sections: SectionsInput,
  attributes: AttributesInput,
};
const LOCALIZED = new Set(['localized', 'localizedArea', 'markdown']);
const NEEDS_PREFIX = new Set(['reference', 'references']);

function ControlledField({ field, name, prefix, shell }) {
  const { control } = useFormContext();
  const { field: bound } = useController({
    control,
    name,
    rules: { validate: (value) => validateField(field, value) },
  });
  const Control = CONTROLS[field.type];
  return (
    <Control control={bound} field={field} {...shell} {...(NEEDS_PREFIX.has(field.type) && { prefix })} />
  );
}

export function FormField({ field, prefix = '' }) {
  const { t } = useTranslation();
  const { formState } = useFormContext();
  const sideBySide = useContentLanguages().length > 1 && LOCALIZED.has(field.type);
  if (field.hidden) return null;
  const name = `${prefix}${field.name}`;
  const label = t(field.label ?? `admin.field.${field.name.split('.').at(-1)}`);
  const shell = {
    label,
    hint: field.hint && t(`admin.hint.${field.hint}`),
    error: messageOf(getPath(formState.errors, name)),
    required: field.required,
  };
  const Composite = COMPOSITE[field.type];
  return (
    <div className={field.wide || Composite || sideBySide ? 'col-span-full min-w-0' : 'min-w-0'}>
      {Composite ? (
        <Composite field={field} name={name} {...shell} />
      ) : (
        <ControlledField {...{ field, name, prefix, shell }} />
      )}
    </div>
  );
}
