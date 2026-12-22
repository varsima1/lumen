import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CheckIcon, ImagesIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { FacetedFilter } from '@lumen/ui/components/FacetedFilter';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { TableToolbar } from '@lumen/ui/components/TableToolbar';
import { cn } from '@lumen/ui/lib/utils';
import { resourceListQuery } from '@/features/adminQueries.js';
import { useCan } from '@/features/useAdmin.js';
import { MediaThumb } from './MediaThumb.jsx';
import { UploadZone } from './UploadZone.jsx';

const PAGE_SIZE = 36;
const MAX_SHOWN = 200;
const GRID = 'grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6';

function MediaTile({ media, selected, onSelect }) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onSelect(media)}
        className="group relative block w-full text-left"
      >
        <MediaThumb
          media={media}
          className={cn(
            'aspect-square size-auto w-full outline-offset-2',
            selected && 'outline-2 outline-foreground',
          )}
        />
        <span className="mt-1.5 line-clamp-2 text-sm break-all group-hover:underline">{media.filename}</span>
        {selected && (
          <CheckIcon
            className="absolute top-2 right-2 size-7 rounded-md bg-foreground p-1 text-background"
            aria-hidden
          />
        )}
      </button>
    </li>
  );
}

/** Searchable library used by the media page and by every media field. */
export function MediaGrid({ kind: fixedKind, selected = [], onSelect, onUploaded }) {
  const { t } = useTranslation();
  const can = useCan();
  const [kind, setKind] = useState(fixedKind ?? '');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { data, isPending, isError, refetch } = useQuery({
    ...resourceListQuery('media', { q, kind, limit }),
    placeholderData: keepPreviousData,
  });
  return (
    <div className="space-y-5">
      {can('media:write') && <UploadZone kind={fixedKind} onUploaded={onUploaded} />}
      <TableToolbar search={q} onSearch={setQ} searchLabel={t('admin.media.search')}>
        {!fixedKind && (
          <FacetedFilter
            label={t('admin.field.type')}
            multiple={false}
            value={kind ? [kind] : []}
            onChange={([value = '']) => setKind(value)}
            options={[
              { value: 'image', label: t('admin.media.images') },
              { value: 'document', label: t('admin.media.documents') },
            ]}
          />
        )}
      </TableToolbar>
      {isError && <ErrorState onRetry={refetch} />}
      {isPending && !isError && (
        <div className={GRID}>
          {Array.from({ length: 12 }, (_, index) => (
            <Skeleton key={index} className="aspect-square" />
          ))}
        </div>
      )}
      {data?.data.length === 0 && <EmptyState icon={ImagesIcon} title={t('admin.media.empty')} />}
      {data?.data.length > 0 && (
        <ul className={GRID}>
          {data.data.map((media) => (
            <MediaTile
              key={media._id}
              {...{ media, onSelect }}
              selected={selected.some(({ _id }) => _id === media._id)}
            />
          ))}
        </ul>
      )}
      {data?.meta.total > limit && limit < MAX_SHOWN && (
        <Button variant="outline" onClick={() => setLimit(Math.min(limit + PAGE_SIZE, MAX_SHOWN))}>
          {t('admin.media.more')}
        </Button>
      )}
    </div>
  );
}
