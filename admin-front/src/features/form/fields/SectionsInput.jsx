import { useState } from 'react';
import { ChevronDown, Copy, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cx } from '@lumen/shared-utils/cx';
import { useMeta } from '@/features/useAdmin.js';
import { FormField } from '@/features/form/FormField.jsx';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Badge } from '@lumen/ui/components/Badge';
import { useSite } from '@/contexts/SiteContext.jsx';
import { sectionFields } from '@/features/form/sectionFields.js';
import { MoveButtons } from './ListInput.jsx';

function SectionCard({ name, index, list, expanded, onToggle }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const { sectionTypes } = useMeta();
  const { getValues } = useFormContext();
  const section = useWatch({ name: `${name}.${index}` }) ?? {};
  const typeName = t(`admin.section.${section.type}`);
  const duplicate = () =>
    list.insert(index + 1, { ...structuredClone(getValues(`${name}.${index}`)), id: crypto.randomUUID() });
  return (
    <li className={'border-b border-border'}>
      <div className="flex flex-wrap items-center gap-x-1 py-1">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggle}
          className="flex min-h-11 min-w-0 grow basis-48 items-center gap-3 text-left"
        >
          <ChevronDown className={cx('size-4 shrink-0 transition', !expanded && '-rotate-90')} aria-hidden />
          <span className="min-w-0">
            <span className="block font-semibold">{typeName}</span>
            <span className="block text-sm text-muted-foreground">{pick(section.data?.title)}</span>
          </span>
          {!section.visible && <Badge>{t('admin.form.hidden')}</Badge>}
        </button>
        <MoveButtons name={typeName} index={index} count={list.fields.length} move={list.move} />
        <IconButton
          label={`${t(section.visible ? 'admin.action.hide' : 'admin.action.show')}: ${typeName}`}
          onClick={() => list.update(index, { ...getValues(`${name}.${index}`), visible: !section.visible })}
        >
          {section.visible ? (
            <Eye strokeWidth={1.75} aria-hidden />
          ) : (
            <EyeOff strokeWidth={1.75} aria-hidden />
          )}
        </IconButton>
        <IconButton label={`${t('admin.action.duplicate')}: ${typeName}`} onClick={duplicate}>
          <Copy strokeWidth={1.75} aria-hidden />
        </IconButton>
        <IconButton label={`${t('admin.action.remove')}: ${typeName}`} className="text-danger" onClick={() => list.remove(index)}>
          <Trash2 strokeWidth={1.75} aria-hidden />
        </IconButton>
      </div>
      {expanded && (
        <div className="grid gap-4 pt-2 pb-6 pl-7 @md:grid-cols-2">
          {sectionFields(sectionTypes[section.type]).map((field) => (
            <FormField key={field.name} field={field} prefix={`${name}.${index}.data.`} />
          ))}
        </div>
      )}
    </li>
  );
}

/** Page builder: an ordered list of blocks, each edited with fields described by the server. */
export function SectionsInput({ name }) {
  const { t } = useTranslation();
  const { control } = useFormContext();
  const { sectionTypes } = useMeta();
  const [expanded, setExpanded] = useState(null);
  const list = useFieldArray({ control, name, keyName: 'fieldKey' });
  function add(type) {
    const id = crypto.randomUUID();
    list.append({ id, type, visible: true, data: {} });
    setExpanded(id);
  }
  return (
    <div className="space-y-4">
      {!list.fields.length && <p className="text-muted-foreground">{t('admin.form.noSections')}</p>}
      <ol className="border-t border-border">
        {list.fields.map((item, index) => (
          <SectionCard
            key={item.fieldKey}
            {...{ name, index, list }}
            expanded={expanded === item.id}
            onToggle={() => setExpanded(expanded === item.id ? null : item.id)}
          />
        ))}
      </ol>
      <div>
        <p className="mb-2 text-sm font-medium">{t('admin.form.addSection')}</p>
        <div className="flex flex-wrap gap-2">
          {Object.keys(sectionTypes).map((type) => (
            <Button key={type} variant="outline" onClick={() => add(type)}>
              <Plus strokeWidth={1.75} aria-hidden />
              {t(`admin.section.${type}`)}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
