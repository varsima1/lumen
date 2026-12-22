import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { missingTranslationsQuery, overridesQuery } from '@/features/adminQueries.js';
import { FilterTabs } from '@/components/FilterTabs.jsx';
import { Panel } from '@/components/Panel.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { useAdminMutation, useCan } from '@/features/useAdmin.js';
import { useDebounced } from '@lumen/shared-utils/useDebounced';
import { api } from '@lumen/shared-utils/api';
import { LANGUAGE_CODES, LANGUAGES } from '@lumen/shared-contracts/languages';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Modal } from '@lumen/ui/components/Modal';
import { Badge } from '@lumen/ui/components/Badge';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { CheckboxField, TextArea, TextField } from '@lumen/ui/components/Field';
import { flatten } from '@lumen/shared-utils/flatten';
import { loadAllMessages } from '@/lib/messages.js';

const SHOWN = 100;

function useRows() {
  const builtIn = useQuery({ queryKey: ['messages', 'all'], queryFn: loadAllMessages, staleTime: Infinity });
  const overrides = useQuery(overridesQuery());
  const rows = useMemo(() => {
    if (!builtIn.data || !overrides.data) return null;
    const flat = Object.fromEntries(LANGUAGE_CODES.map((code) => [code, flatten(builtIn.data[code])]));
    const changed = new Map(overrides.data.map(({ key, value }) => [key, value]));
    return Object.keys(flat.ka).map((key) => ({
      key,
      original: Object.fromEntries(LANGUAGE_CODES.map((code) => [code, flat[code][key] ?? ''])),
      override: changed.get(key),
    }));
  }, [builtIn.data, overrides.data]);
  return {
    rows,
    isError: builtIn.isError || overrides.isError,
    refetch: () => {
      builtIn.refetch();
      overrides.refetch();
    },
  };
}

function EditDialog({ row, onClose }) {
  const { t } = useTranslation();
  const [value, setValue] = useState(() =>
    Object.fromEntries(LANGUAGE_CODES.map((code) => [code, row.override?.[code] ?? ''])),
  );
  const save = useAdminMutation((next) => api.put(`/admin/translations/${row.key}`, { value: next }), {
    success: t('common.saved'),
    onSuccess: onClose,
  });
  return (
    <Modal
      open
      onClose={onClose}
      title={row.key}
      footer={
        <>
          {row.override && (
            <Button variant="outline" onClick={() => save.mutate({})}>
              {t('admin.translations.reset')}
            </Button>
          )}
          <Button busy={save.isPending} onClick={() => save.mutate(value)}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {LANGUAGES.map(({ code, name }) => (
          <TextArea
            key={code}
            lang={code}
            rows={2}
            label={name}
            hint={`${t('admin.translations.original')}: ${row.original[code]}`}
            value={value[code]}
            onChange={(event) => setValue({ ...value, [code]: event.target.value })}
          />
        ))}
        <p className="text-sm text-muted-foreground">{t('admin.translations.placeholders')}</p>
      </div>
    </Modal>
  );
}

function InterfaceTexts() {
  const { t } = useTranslation();
  const canWrite = useCan()('translations:write');
  const { rows, isError, refetch } = useRows();
  const [text, setText] = useState('');
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [editing, setEditing] = useState(null);
  const query = useDebounced(text).trim().toLowerCase();
  if (isError) return <ErrorState onRetry={refetch} />;
  if (!rows) return <Skeleton className="h-96" />;
  const found = rows.filter(
    ({ key, original, override }) =>
      (!onlyChanged || override) &&
      (!query ||
        [key, ...Object.values(original), ...Object.values(override ?? {})].some((item) =>
          String(item).toLowerCase().includes(query),
        )),
  );
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <TextField
          label={t('admin.table.search')}
          labelHidden
          type="search"
          placeholder={t('admin.table.search')}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="w-full max-w-md"
        />
        <CheckboxField
          label={t('admin.translations.onlyChanged')}
          checked={onlyChanged}
          onChange={(event) => setOnlyChanged(event.target.checked)}
        />
        <p className="text-sm text-muted-foreground">{t('admin.table.total', { count: found.length })}</p>
      </div>
      <div className="relative overflow-x-auto border-t border-foreground/80">
        <table className="w-full min-w-4xl text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="px-3 py-3 font-medium">{t('admin.field.key')}</th>
              {LANGUAGES.map(({ code, name }) => (
                <th key={code} className="px-3 font-medium">
                  {name}
                </th>
              ))}
              <th>
                <span className="sr-only">{t('admin.table.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {found.slice(0, SHOWN).map((row) => (
              <tr key={row.key} className="border-b border-border align-top last:border-0">
                <td className="px-3 py-2.5">
                  <code>{row.key}</code>
                  {row.override && (
                    <Badge tone="ok" className="ml-2">
                      {t('admin.translations.changed')}
                    </Badge>
                  )}
                </td>
                {LANGUAGE_CODES.map((code) => (
                  <td key={code} lang={code} className="max-w-72 px-3 py-2.5">
                    {row.override?.[code] || row.original[code] || (
                      <Badge tone="warn">{t('admin.form.notTranslated')}</Badge>
                    )}
                  </td>
                ))}
                <td>
                  {canWrite && (
                    <IconButton
                      label={`${t('admin.action.edit')}: ${row.key}`}
                      onClick={() => setEditing(row)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </IconButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {found.length > SHOWN && (
        <p className="mt-3 text-sm text-muted-foreground">{t('admin.translations.refine', { count: SHOWN })}</p>
      )}
      {editing && <EditDialog key={editing.key} row={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function MissingContent() {
  const { t } = useTranslation();
  const { data, isError, refetch } = useQuery(missingTranslationsQuery());
  if (isError) return <ErrorState onRetry={refetch} />;
  if (!data) return <Skeleton className="h-60" />;
  if (!data.total)
    return (
      <p className="border-l-2 border-success py-1 pl-4 font-medium">
        {t('admin.translations.complete')}
      </p>
    );
  return (
    <div className="space-y-10">
      {data.groups.map(({ resource, total, items }) => (
        <Panel key={resource} title={`${t(`admin.resource.${resource}`)} (${total})`}>
          <ul>
            {items.map(({ id, label, missing }) => (
              <li
                key={id}
                className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-border py-2.5 last:border-0"
              >
                <Link to={`/${resource}/${id}`} className="font-medium underline-offset-4 hover:underline">
                  {label}
                </Link>
                <span className="flex flex-wrap gap-1.5">
                  {missing.map(({ field, lang }) => (
                    <Badge key={field + lang} tone="warn">
                      {t(`admin.field.${field}`)}: {lang.toUpperCase()}
                    </Badge>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}

const VIEWS = { interface: InterfaceTexts, content: MissingContent };

export default function TranslationsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'content' ? 'content' : 'interface';
  const View = VIEWS[view];
  return (
    <>
      <ScreenHeading title={t('admin.screen.translations')} text={t('admin.translations.text')}>
        <Button variant="outline" to="/settings#section-languages">
          {t('admin.translations.languages')}
        </Button>
      </ScreenHeading>
      <FilterTabs
        label={t('admin.table.view')}
        className="mb-5"
        value={view}
        onChange={(next) => setParams({ view: next })}
        options={Object.keys(VIEWS).map((value) => ({ value, label: t(`admin.translations.${value}`) }))}
      />
      <View />
    </>
  );
}
