import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { cn } from '@lumen/ui/lib/utils';
import { FormField } from '@/features/form/FormField.jsx';
import { readFields } from '@/features/form/fieldTypes.js';
import { FieldGroup } from './FieldGroup.jsx';

const TEXT_ITEM = [{ name: 'text', type: 'localized', label: 'admin.field.item', wide: true }];

export function MoveButtons({ index, count, move, name = index + 1 }) {
  const { t } = useTranslation();
  return (
    <>
      <IconButton
        label={`${t('admin.action.moveUp')}: ${name}`}
        disabled={index === 0}
        onClick={() => move(index, index - 1)}
      >
        <ArrowUpIcon strokeWidth={1.75} aria-hidden />
      </IconButton>
      <IconButton
        label={`${t('admin.action.moveDown')}: ${name}`}
        disabled={index === count - 1}
        onClick={() => move(index, index + 1)}
      >
        <ArrowDownIcon strokeWidth={1.75} aria-hidden />
      </IconButton>
    </>
  );
}

function Item({ field, fields, name, index, list }) {
  const { t } = useTranslation();
  const { getValues } = useFormContext();
  const title = field.rowLabel ? t(field.rowLabel(getValues(`${name}.${index}`))) : index + 1;
  return (
    <li className="border-b border-border py-4 last:border-b-0">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <p className="type-figure font-medium">{title}</p>
        {!field.fixed && (
          <div className="flex">
            <MoveButtons index={index} count={list.fields.length} move={list.move} />
            <IconButton
              label={`${t('admin.action.remove')}: ${title}`}
              className="text-danger"
              onClick={() => list.remove(index)}
            >
              <Trash2Icon strokeWidth={1.75} aria-hidden />
            </IconButton>
          </div>
        )}
      </div>
      <div className={cn('grid min-w-0 gap-4', field.columns ?? '@md:grid-cols-2')}>
        {fields.map((child) => (
          <FormField key={child.name} field={child} prefix={`${name}.${index}.`} />
        ))}
      </div>
    </li>
  );
}

/** Repeating group of fields: variants, approvals, opening hours, menu entries and similar. */
export function ListInput({ field, name, ...shell }) {
  const { t } = useTranslation();
  const { control } = useFormContext();
  const list = useFieldArray({ control, name, keyName: 'fieldKey' });
  const isTexts = field.type === 'localizedList';
  const fields = isTexts ? TEXT_ITEM : field.fields;
  const add = () => list.append(readFields(fields, undefined));
  return (
    <FieldGroup {...shell}>
      {list.fields.length > 0 && (
        <ol className="border-t border-border">
          {list.fields.map((item, index) => (
            <Item key={item.fieldKey} {...{ field, fields, name, index, list }} />
          ))}
        </ol>
      )}
      {!field.fixed && (
        <Button variant="outline" onClick={add}>
          <PlusIcon aria-hidden />
          {t('admin.action.add')}
        </Button>
      )}
    </FieldGroup>
  );
}
