import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { importsQuery } from '@/features/adminQueries.js';
import { FileButton } from '@/components/FileButton.jsx';
import { Panel } from '@/components/Panel.jsx';
import { ImportStatus } from '@/features/imports/ImportStatus.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { useAdminMutation, useCan, useMeta } from '@/features/useAdmin.js';
import { api, downloadUrl } from '@lumen/shared-utils/api';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { SearchableSelect } from '@lumen/ui/components/Select';
import { useSite } from '@/contexts/SiteContext.jsx';
import { formatDateTime } from '@lumen/shared-utils/format';

function UploadForm({ dataset }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const upload = useAdminMutation(
    () => {
      const body = new FormData();
      body.append('dataset', dataset);
      body.append('file', file);
      return api.post('/admin/imports', body);
    },
    { onSuccess: ({ _id }) => navigate(`/imports/${_id}`) },
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        upload.mutate();
      }}
      className="space-y-4"
    >
      <div>
        <FileButton accept=".csv,.xlsx" onFiles={([chosen]) => setFile(chosen)}>
          {t('admin.imports.chooseFile')}
        </FileButton>
        <p className="mt-2 text-sm text-muted-foreground">{file?.name ?? t('admin.imports.fileHint')}</p>
      </div>
      <Button type="submit" disabled={!file} busy={upload.isPending}>
        <FileUp aria-hidden />
        {t('admin.imports.upload')}
      </Button>
    </form>
  );
}

function DownloadLinks({ path, label }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex gap-2">
        {['csv', 'xlsx'].map((format) => (
          <Button key={format} variant="outline" href={downloadUrl(path, { format })} download>
            <Download aria-hidden />
            {format === 'csv' ? 'CSV' : 'Excel'}
          </Button>
        ))}
      </div>
    </div>
  );
}

function History() {
  const { t } = useTranslation();
  const { lang } = useSite();
  const { data, isError, refetch } = useQuery(importsQuery());
  if (isError) return <ErrorState onRetry={refetch} />;
  if (!data) return <Skeleton className="h-40" />;
  if (!data.length) return <EmptyState icon={FileUp} title={t('admin.imports.empty')} />;
  return (
    <ul>
      {data.map((job) => (
        <li
          key={job._id}
          className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-border py-3 last:border-0"
        >
          <span className="min-w-0">
            <Link to={`/imports/${job._id}`} className="font-medium underline-offset-4 hover:underline">
              {job.filename}
            </Link>
            <span className="block text-sm text-muted-foreground">
              {t(`admin.dataset.${job.dataset}`)}, {job.user?.name}, {formatDateTime(job.createdAt, lang)}
            </span>
          </span>
          <ImportStatus job={job} />
        </li>
      ))}
    </ul>
  );
}

export default function ImportsPage() {
  const { t } = useTranslation();
  const can = useCan();
  const [params, setParams] = useSearchParams();
  const datasets = Object.entries(useMeta().datasets).filter(([, { area }]) => can(`${area}:read`));
  const dataset = datasets.some(([key]) => key === params.get('dataset'))
    ? params.get('dataset')
    : datasets[0]?.[0];
  if (!dataset) return <ScreenHeading title={t('admin.screen.imports')} />;
  const { columns, required, area } = Object.fromEntries(datasets)[dataset];
  return (
    <>
      <ScreenHeading title={t('admin.screen.imports')} text={t('admin.imports.text')}>
        <SearchableSelect
          label={t('admin.imports.dataset')}
          labelHidden
          className="w-72"
          value={dataset}
          onChange={(value) => setParams({ dataset: value })}
          options={datasets.map(([key]) => ({ value: key, label: t(`admin.dataset.${key}`) }))}
        />
      </ScreenHeading>
      <div className="grid items-start gap-10 lg:grid-cols-2">
        {can('imports:write') && can(`${area}:write`) && (
          <Panel title={t('admin.imports.import')} text={t('admin.imports.importText')}>
            <UploadForm key={dataset} dataset={dataset} />
          </Panel>
        )}
        <Panel title={t('admin.imports.export')}>
          <div className="space-y-5">
            <DownloadLinks path={`/admin/imports/export/${dataset}`} label={t('admin.imports.exportText')} />
            <DownloadLinks
              path={`/admin/imports/template/${dataset}`}
              label={t('admin.imports.templateText')}
            />
            <details>
              <summary className="min-h-11 cursor-pointer content-center font-medium">{t('admin.imports.columns')}</summary>
              <p className="mt-2 text-sm leading-relaxed">
                {columns.map((column) => (
                  <code
                    key={column}
                    className={
                      required.includes(column) ? 'mr-2 inline-block font-bold' : 'mr-2 inline-block'
                    }
                  >
                    {column}
                    {required.includes(column) && ' *'}
                  </code>
                ))}
              </p>
            </details>
          </div>
        </Panel>
      </div>
      <Panel title={t('admin.imports.history')} className="mt-10">
        <History />
      </Panel>
    </>
  );
}
