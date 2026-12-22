import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { importQuery, isBusy } from '@/features/adminQueries.js';
import { Panel } from '@/components/Panel.jsx';
import { ImportStatus } from '@/features/imports/ImportStatus.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { useAdminMutation, useCan } from '@/features/useAdmin.js';
import { api, downloadUrl } from '@lumen/shared-utils/api';
import { Button } from '@lumen/ui/components/button';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { SearchableSelect } from '@lumen/ui/components/Select';
import { useConfirm } from '@lumen/ui/contexts/Confirm';
import NotFound from './NotFound.jsx';

const SHOWN_ERRORS = 50;

const isEqual = (a, b = {}) =>
  Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((key) => a[key] === b[key]);

function Preview({ job }) {
  const { t } = useTranslation();
  return (
    <Panel title={t('admin.imports.preview')} text={t('admin.imports.rows', { count: job.total })}>
      <div className="relative overflow-x-auto">
        <table className="text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              {job.headers.map((header, index) => (
                <th key={index} className="px-3 py-2 font-medium whitespace-nowrap">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {job.preview.map((cells, row) => (
              <tr key={row} className="border-b border-border">
                {job.headers.map((_, index) => (
                  <td key={index} className="max-w-60 truncate px-3 py-2">
                    {cells[index]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Results({ job }) {
  const { t } = useTranslation();
  const errors = job.rowErrors ?? [];
  return (
    <Panel title={t('admin.imports.result')}>
      <div role="status">
        <ImportStatus job={job} />
      </div>
      {isBusy(job) && (
        <progress
          value={job.processed}
          max={job.total || 1}
          aria-label={t('admin.imports.progress')}
          className="mt-4 h-2 w-full accent-(--brand)"
        />
      )}
      {job.failure && (
        <p role="alert" className="mt-3 font-medium text-danger">
          {t(`errors.${job.failure}`, { defaultValue: t('errors.import_failed') })}
        </p>
      )}
      {errors.length > 0 && (
        <>
          <table className="mt-4 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                {['row', 'column', 'problem', 'value'].map((key) => (
                  <th key={key} className="py-2 pr-3 font-medium">
                    {t(`admin.imports.${key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {errors.slice(0, SHOWN_ERRORS).map((error, index) => (
                <tr key={index} className="border-b border-border">
                  <td className="py-2 pr-3 tabular-nums">{error.row}</td>
                  <td className="pr-3">
                    <code>{error.column}</code>
                  </td>
                  <td className="pr-3">{t(`errors.${error.code}`, { defaultValue: t('errors.invalid') })}</td>
                  <td className="pr-3">{error.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <a
            href={downloadUrl(`/admin/imports/${job._id}/errors`)}
            download
            className="mt-4 inline-flex items-center gap-2 font-medium underline underline-offset-4"
          >
            <Download className="size-4" aria-hidden />
            {t('admin.imports.downloadErrors')}
          </a>
        </>
      )}
    </Panel>
  );
}

function RunForm({ job }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const [mapping, setMapping] = useState(job.mapping ?? {});
  const [mode, setMode] = useState(job.updateOnly ? 'update' : job.mode);
  const [fields, setFields] = useState({});
  const run = useAdminMutation(
    (dryRun) => api.post(`/admin/imports/${job._id}/run`, { mapping, mode, dryRun }),
    { onError: (error) => setFields(error.fields ?? {}) },
  );
  const headers = job.headers.map((header) => ({ value: header, label: header }));
  const busy = run.isPending || isBusy(job);
  // The server imports only what a check with the same choices has shown.
  const isChecked = job.previewed && mode === job.mode && isEqual(mapping, job.mapping);
  function map(column, header) {
    const { [column]: _removed, ...rest } = mapping;
    setMapping(header ? { ...rest, [column]: header } : rest);
    setFields({});
  }
  async function start() {
    if (
      await confirm({
        title: t('admin.imports.confirmTitle'),
        text: t('admin.imports.confirmText', { count: job.total }),
        action: t('admin.imports.run'),
      })
    )
      run.mutate(false);
  }
  return (
    <Panel title={t('admin.imports.mapping')} text={t('admin.imports.mappingText')}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {job.columns.map((column) => (
          <SearchableSelect
            key={column}
            label={<code>{column}</code>}
            required={job.required.includes(column)}
            options={headers}
            value={mapping[column] ?? null}
            onChange={(header) => map(column, header)}
            placeholder={t('admin.imports.skip')}
            error={fields[`mapping.${column}`]}
            disabled={busy}
          />
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-end gap-3">
        {!job.updateOnly && (
          <SearchableSelect
            label={t('admin.imports.mode')}
            required
            searchable={false}
            className="w-full sm:w-80"
            value={mode ?? null}
            onChange={(value) => {
              setMode(value);
              setFields({});
            }}
            options={['upsert', 'create', 'update'].map((value) => ({
              value,
              label: t(`admin.importMode.${value}`),
            }))}
            placeholder={t('admin.imports.chooseMode')}
            error={fields.mode}
            disabled={busy}
          />
        )}
        <Button variant="dark" busy={busy} onClick={() => run.mutate(true)}>
          {t('admin.imports.check')}
        </Button>
        <Button disabled={busy || !isChecked} onClick={start}>
          {t('admin.imports.run')}
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{t('admin.imports.checkHint')}</p>
    </Panel>
  );
}

export default function ImportPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const canWrite = useCan()('imports:write');
  const { data: job, error, refetch } = useQuery(importQuery(id));
  if (error?.status === 404) return <NotFound />;
  if (error && !job)
    return (
      <ErrorState onRetry={refetch} />
    );
  if (!job)
    return (
      <Skeleton className="h-96" />
    );
  return (
    <>
      <ScreenHeading title={job.filename} text={t(`admin.dataset.${job.dataset}`)}>
        <Link to="/imports" className="inline-flex min-h-11 items-center gap-2 font-medium">
          <ArrowLeft className="size-4" aria-hidden />
          {t('admin.screen.imports')}
        </Link>
      </ScreenHeading>
      <div className="space-y-10">
        {job.status !== 'ready' && <Results job={job} />}
        {canWrite && <RunForm job={job} />}
        <Preview job={job} />
      </div>
    </>
  );
}
