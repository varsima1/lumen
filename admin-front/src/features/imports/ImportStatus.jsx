import { useTranslation } from 'react-i18next';
import { Badge } from '@lumen/ui/components/Badge';
import { isBusy } from '@/features/adminQueries.js';

const TONES = { completed: 'ok', failed: 'bad' };

export function ImportStatus({ job }) {
  const { t } = useTranslation();
  const percent = job.total ? Math.round((job.processed / job.total) * 100) : 0;
  const finished = job.status === 'completed';
  return (
    <span className="flex flex-wrap items-center gap-2 text-sm">
      {finished && <span className="text-muted-foreground">{t('admin.imports.counts', job.counts)}</span>}
      {finished && job.dryRun && <Badge>{t('admin.imports.dryRun')}</Badge>}
      <Badge tone={finished && job.counts.failed ? 'warn' : (TONES[job.status] ?? 'neutral')}>
        {t(`admin.importStatus.${job.status}`)}
        {isBusy(job) && ` ${percent}%`}
      </Badge>
    </span>
  );
}
